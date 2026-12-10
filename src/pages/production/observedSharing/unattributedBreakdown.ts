import type { UnallocatedShareResponse } from "../../../api/models";
import { toMillionths } from "./observedSharingFormat";

/**
 * What each figure of the unattributed production's breakdown measures (#486):
 * next to it, and in the help dialog (UI-AGR-038).
 */
export const BREAKDOWN_HELP = {
  registeredBeta: "El coeficiente del punto en este acuerdo.",
  withoutData:
    "La energía que le correspondía por su β registrada en los días en que Datadis no tiene sus datos, en puntos de la producción de la planta del periodo. Debajo: cuántos días son y qué parte de la producción cayó en ellos.",
  lacked:
    "En los días con datos, la energía que le correspondía por su β registrada menos la que recibió, en puntos de la producción de la planta del periodo. Positivo: recibió de menos. Negativo: recibió de más.",
  contribution:
    "Lo que el punto suma a la producción no atribuida: Sin datos + Le faltó. El total de esta columna es la producción no atribuida. Cada cifra se redondea por separado, así que una suma puede diferir en 0,1.",
  unregistered:
    "La parte del acuerdo que no está registrada para ningún punto, o que es de puntos que el análisis no puede observar.",
  total: "La suma de cada columna. El total de Aporte es la producción no atribuida. Cada cifra se redondea por separado, así que una suma puede diferir en 0,1.",
} as const;

/** The totals of the breakdown's columns, in millionths of the production. */
export interface BreakdownTotals {
  /** Σ of the supplies' share without data. */
  withoutData: number;
  /** Σ of what the supplies lacked (+) or had in excess (−): their deviations with the sign reversed. */
  lacked: number;
  /** The share registered for no supply, or of supplies the analysis cannot observe. */
  unregistered: number;
  /** Σ of the column Aporte: the three above, the unattributed production when the backend's parts add up to it. */
  contribution: number;
}

/**
 * The totals of the breakdown (UI-AGR-051), which "Qué revisar" states too
 * (UI-AGR-039): sums of the backend's values in millionths, nothing recomputed.
 */
export function breakdownTotals(share: UnallocatedShareResponse): BreakdownTotals {
  const withoutData = share.supplies.reduce((sum, supply) => sum + toMillionths(supply.shareWithoutData), 0);
  const lacked = share.supplies.reduce((sum, supply) => sum - toMillionths(supply.deviation), 0);
  const unregistered = toMillionths(share.unregisteredShare);
  return { withoutData, lacked, unregistered, contribution: withoutData + lacked + unregistered };
}
