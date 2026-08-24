/**
 * Money is stored as integer piastres everywhere (EGP 320 -> 32000).
 * These helpers are the only place that should ever divide/multiply by 100.
 */

export function egpToPiastres(egp: number): number {
  return Math.round(egp * 100);
}

export function piastresToEgp(piastres: number): number {
  return piastres / 100;
}

export function formatEgp(piastres: number): string {
  const egp = piastresToEgp(piastres);
  return `EGP ${egp.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}
