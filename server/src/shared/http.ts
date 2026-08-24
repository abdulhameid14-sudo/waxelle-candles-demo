export class ApiError extends Error {
  status: number;
  code: string;
  field?: string;

  constructor(status: number, code: string, message: string, field?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.field = field;
  }

  static badRequest(message: string, field?: string) {
    return new ApiError(400, "bad_request", message, field);
  }
  static unauthorized(message = "You need to sign in to do that.") {
    return new ApiError(401, "unauthorized", message);
  }
  static forbidden(message = "You don't have permission to do that.") {
    return new ApiError(403, "forbidden", message);
  }
  static notFound(message = "We couldn't find that.") {
    return new ApiError(404, "not_found", message);
  }
  static conflict(message: string, field?: string) {
    return new ApiError(409, "conflict", message, field);
  }
  static unprocessable(message: string, field?: string) {
    return new ApiError(422, "unprocessable", message, field);
  }
  static serviceUnavailable(message: string) {
    return new ApiError(503, "service_unavailable", message);
  }

  toJSON() {
    return { error: { code: this.code, message: this.message, ...(this.field ? { field: this.field } : {}) } };
  }
}

export interface Pagination {
  page: number;
  perPage: number;
  skip: number;
  take: number;
}

export function parsePagination(query: Record<string, unknown>): Pagination {
  const page = Math.max(1, Number.parseInt(String(query.page ?? "1"), 10) || 1);
  const perPage = Math.min(100, Math.max(1, Number.parseInt(String(query.per_page ?? "20"), 10) || 20));
  return { page, perPage, skip: (page - 1) * perPage, take: perPage };
}

export function listEnvelope<T>(data: T[], pagination: Pagination, total: number) {
  return {
    data,
    meta: { page: pagination.page, per_page: pagination.perPage, total },
  };
}
