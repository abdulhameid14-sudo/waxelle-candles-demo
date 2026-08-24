import { createHash } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Storage is behind this interface so swapping the "local" dev driver for a
 * real S3/MinIO driver in production is a one-file change — nothing above
 * this layer knows or cares which one is active.
 */
export interface StorageProvider {
  /** Save a buffer, return the storage key to persist on the record. */
  put(buffer: Buffer, opts: { filename: string; contentType: string }): Promise<string>;
  /** Turn a storage key into a URL the front-end can load directly. */
  url(storageKey: string): string;
  /** Delete the underlying file. Caller is responsible for checking no other record still references this key — storage keys are content-hashed, so the same key can be shared across rows. */
  remove(storageKey: string): Promise<void>;
}

class LocalDiskStorage implements StorageProvider {
  private readonly dir: string;
  private readonly publicUrl: string;

  constructor(dir: string, publicUrl: string) {
    this.dir = dir;
    this.publicUrl = publicUrl.replace(/\/$/, "");
  }

  async put(buffer: Buffer, opts: { filename: string; contentType: string }): Promise<string> {
    await mkdir(this.dir, { recursive: true });
    const hash = createHash("sha256").update(buffer).digest("hex").slice(0, 16);
    // The stored extension (which determines the Content-Type this file is
    // later served with) is derived ONLY from the validated content type,
    // never from the client-supplied filename — a client that lies about
    // its filename (e.g. "evil.html" with contentType: image/jpeg) must
    // still be stored and served as the type it actually validated as.
    const key = `${hash}${extensionFor(opts.contentType)}`;
    await writeFile(path.join(this.dir, key), buffer);
    return key;
  }

  url(storageKey: string): string {
    return `${this.publicUrl}/${storageKey}`;
  }

  async remove(storageKey: string): Promise<void> {
    await rm(path.join(this.dir, storageKey), { force: true });
  }
}

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

function extensionFor(contentType: string): string {
  if (contentType === "image/png") return ".png";
  if (contentType === "image/webp") return ".webp";
  if (contentType === "image/gif") return ".gif";
  return ".jpg";
}

export function createStorage(): StorageProvider {
  const driver = process.env.STORAGE_DRIVER ?? "local";
  if (driver === "local") {
    const dir = process.env.UPLOADS_DIR ?? "./uploads";
    const publicUrl = process.env.PUBLIC_UPLOADS_URL ?? "http://localhost:4000/uploads";
    return new LocalDiskStorage(dir, publicUrl);
  }
  throw new Error(
    `STORAGE_DRIVER=${driver} is not implemented yet — add an S3/MinIO StorageProvider here for production.`,
  );
}

export const storage = createStorage();
