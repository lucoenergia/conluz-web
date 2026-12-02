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
