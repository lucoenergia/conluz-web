import type { SupplyResponse } from "../api/models";

type SupplyStatus = Pick<SupplyResponse, "enabled" | "statusEffectiveDate">;

/** Whether "Mi consumo y ahorro" offers a supply (UI-HIS-001). */
export function isListableInAnalysis(supply: SupplyStatus): boolean {
  return supply.enabled;
}

/** Whether "Datos de hoy" offers a supply (UI-TDY-002, UI-TDY-003). */
export function isListableToday(supply: SupplyStatus): boolean {
  return supply.enabled;
}
