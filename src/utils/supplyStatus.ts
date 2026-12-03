import type { SupplyResponse } from "../api/models";
import { formatLocalDate, NUMERIC_CALENDAR_DATE } from "./formatCalendarDate";

/**
 * The three ways a supply's status changes (lucoenergia/conluz#647, #472):
 * it leaves its community, it rejoins it, or the date of its last change is
 * corrected.
 */
export type SupplyStatusAction = "disable" | "enable" | "correct";

/**
 * The name of a status action in a menu. A correction names the date it
 * corrects: the day the supply left, while it is out, or the day it rejoined.
 */
export function supplyStatusActionLabel(action: SupplyStatusAction, enabled: boolean): string {
  if (action === "disable") return "Dar de baja";
  if (action === "enable") return "Reactivar";
  return enabled ? "Corregir fecha de reactivación" : "Corregir fecha de baja";
}

/**
 * What a supply's row and detail header say about its status (UI-SUP-013):
 * nothing while it is in its community; since when it is out, once that day is
 * recorded (lucoenergia/conluz#647); "Dado de baja" for a supply disabled
 * before status changes were dated.
 */
export function supplyStatusLabel(supply: Pick<SupplyResponse, "enabled" | "statusEffectiveDate">): string | null {
  if (supply.enabled) return null;
  const since = formatLocalDate(supply.statusEffectiveDate, NUMERIC_CALENDAR_DATE);
  return since === "-" ? "Dado de baja" : `De baja desde el ${since}`;
}

/**
 * What "Mi consumo y ahorro" says under its selector about a supply that left
 * its community (UI-HIS-029): since when it is out, and that it has no data
 * from that day. Nothing for a supply in its community, nor for one whose exit
 * is not dated, which that page does not list.
 */
export function supplyExitNote(supply: Pick<SupplyResponse, "enabled" | "statusEffectiveDate">): string | null {
  if (supply.enabled || !supply.statusEffectiveDate) return null;
  const since = formatLocalDate(supply.statusEffectiveDate, NUMERIC_CALENDAR_DATE);
  return `Este punto está de baja desde el ${since}. Desde ese día no tiene datos.`;
}
