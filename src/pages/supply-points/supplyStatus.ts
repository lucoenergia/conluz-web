import type { RestErrorDetailCode } from "../../api/models";
import { getFirstApiErrorCode, getFirstCataloguedErrorMessage } from "../../errors/apiErrorCatalogue";
import type { SupplyStatusAction } from "../../utils/supplyStatus";
import { fieldRefusalOf, type FieldRefusal } from "./supplyDateAction";

/** What one status overlay says (#472). */
export interface SupplyStatusCopy {
  title: string;
  dateLabel: string;
  /** The consequences, one line each, as neutral text. */
  consequences: readonly string[];
  submit: string;
  submitting: string;
  /** The success message, naming the supply and the date sent. */
  success: (supplyName: string, date: string) => string;
}

const DISABLE_DATE_LABEL = "Fecha de baja (primer día fuera de la comunidad)";
const ENABLE_DATE_LABEL = "Fecha de reactivación";

const DISABLE: SupplyStatusCopy = {
  title: "Dar de baja el punto de suministro",
  dateLabel: DISABLE_DATE_LABEL,
  consequences: [
    "Desde esa fecha, el punto deja de contar en las cifras del miembro y de la comunidad. Hasta ese día sigue contando, también en el ahorro y la amortización.",
    "No se borra ningún dato, y puedes reactivarlo cuando quieras.",
    "Si el punto tiene un coeficiente mayor que 0 en un acuerdo de reparto, primero hay que sacarlo del reparto con un nuevo acuerdo.",
  ],
  submit: "Dar de baja",
  submitting: "Dando de baja...",
  success: (name, date) => `Has dado de baja el punto «${name}» desde el ${date}.`,
};

const ENABLE: SupplyStatusCopy = {
  title: "Reactivar el punto de suministro",
  dateLabel: ENABLE_DATE_LABEL,
  consequences: ["Desde esa fecha, el punto vuelve a contar en las cifras. El tiempo que estuvo de baja sigue sin contar."],
  submit: "Reactivar",
  submitting: "Reactivando...",
  success: (name, date) => `Has reactivado el punto «${name}» desde el ${date}.`,
};

const CORRECT_CONSEQUENCES = [
  "Solo se puede corregir el último cambio de estado del punto. Las cifras se recalculan con la nueva fecha.",
];
const correctSuccess = (name: string, date: string) => `Has corregido la fecha del punto «${name}» al ${date}.`;

/**
 * The overlay's texts for an action. A correction names the date it corrects,
 * which the supply's current status decides: the day it left while it is
 * out, the day it rejoined while it is in.
 */
export function supplyStatusCopy(action: SupplyStatusAction, enabled: boolean): SupplyStatusCopy {
  if (action === "disable") return DISABLE;
  if (action === "enable") return ENABLE;
  return {
    title: enabled ? "Corregir la fecha de reactivación" : "Corregir la fecha de baja",
    dateLabel: enabled ? ENABLE_DATE_LABEL : DISABLE_DATE_LABEL,
    consequences: CORRECT_CONSEQUENCES,
    submit: "Corregir fecha",
    submitting: "Corrigiendo...",
    success: correctSuccess,
  };
}

/** Said on the date input for a later day than today. */
export const STATUS_DATE_LATER = "La fecha no puede ser posterior a hoy.";

const GENERIC = "No se ha podido cambiar el estado del punto de suministro. Inténtalo de nuevo.";

/**
 * A plant's own supply cannot leave its community (SUP-020). "Dar de baja" is
 * not offered for one, so this answers only a plant attached while the overlay
 * was open. The deletion words the same code its own way (UI-SUP-004).
 */
export const PLANT_SUPPLY_DISABLE_REFUSAL =
  "Es el punto de suministro de una planta, así que no se puede dar de baja. Mueve la planta a otro punto o elimínala antes.";

/** The refusals about the date sent (lucoenergia/conluz#647). */
const DATE_CODES: readonly RestErrorDetailCode[] = ["SUPPLY_STATUS_DATE_IN_FUTURE", "SUPPLY_STATUS_DATE_BEFORE_PREVIOUS"];

/**
 * Where a refused status change is shown: a date refusal on the date input,
 * with the catalogue's text; any other in the overlay, above the submit, in
 * the catalogue's words, never the server's.
 */
export function supplyStatusRefusalOf(error: unknown): FieldRefusal<"date"> {
  if (getFirstApiErrorCode(error) === "SUPPLY_HAS_PLANTS") return { form: PLANT_SUPPLY_DISABLE_REFUSAL };
  const refusal = fieldRefusalOf<"date">(error, { date: DATE_CODES }, GENERIC);
  return "field" in refusal ? refusal : { form: getFirstCataloguedErrorMessage(error, GENERIC) };
}
