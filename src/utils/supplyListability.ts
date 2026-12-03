import type { SupplyResponse } from "../api/models";

type SupplyStatus = Pick<SupplyResponse, "enabled" | "statusEffectiveDate">;

/**
 * Whether "Mi consumo y ahorro" offers a supply (UI-HIS-001): an enabled one,
 * or a disabled one whose exit is dated. A supply that left keeps its figures
 * until its exit (ADR-0007, SEM-005). One disabled before status changes were
 * dated has no active hour, so no figures at all (SUP-016).
 */
export function isListableInAnalysis(supply: SupplyStatus): boolean {
  return supply.enabled || !!supply.statusEffectiveDate;
}

/**
 * Whether "Datos de hoy" offers a supply (UI-TDY-002, UI-TDY-003): only an
 * enabled one. A supply out of its community today receives no share of the
 * production, whenever it left.
 */
export function isListableToday(supply: SupplyStatus): boolean {
  return supply.enabled;
}

/**
 * The order a supply selector lists supplies in (UI-HIS-001): the enabled ones
 * first, as the listing returns them, then the disabled ones, the most recent
 * exit first. For `Array.prototype.sort`, which is stable, so the listing's
 * order survives among enabled supplies.
 */
export function byListingOrder(a: SupplyStatus, b: SupplyStatus): number {
  if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
  if (a.enabled) return 0;
  // Calendar dates ("YYYY-MM-DD") order as strings; an undated exit goes last.
  return (b.statusEffectiveDate ?? "").localeCompare(a.statusEffectiveDate ?? "");
}
