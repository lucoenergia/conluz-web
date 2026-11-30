import type { ImportSupplyHourlyCurveResponse, RestError } from "../../api/models";
import { addDays, calendarDayOf, dayName } from "../../components/period/historicalPeriod";
import { getFirstCataloguedErrorMessage, translateErrorDetail } from "../../errors/apiErrorCatalogue";

/** The most entries the backend lists for a refused file (lucoenergia/conluz#643). */
export const MAX_LISTED_ENTRIES = 20;

export const UPLOAD_FAILED = "No se ha podido subir la curva horaria. Inténtalo de nuevo.";
const INVALID_ENTRIES = "El fichero tiene filas o días no válidos.";
const FIRST_ENTRIES_ONLY = `Se muestran como máximo los ${MAX_LISTED_ENTRIES} primeros.`;
const INVALID_ENTRY = "La fila o el día no es válido.";

export interface HourlyCurveUploadRefusal {
  summary: string;
  /** The invalid rows and days, in the order the server listed them; empty for a refusal of the whole file. */
  lines: { line: string | undefined; message: string }[];
}

/**
 * How a refused upload reads (UI-SUP-034). A file with invalid rows or days
 * lists each one with its line, in the order received, under a summary the
 * app writes itself: the server's own summary follows the browser's language,
 * and the count it states is not carried anywhere the app could word it. With
 * exactly as many entries as the server lists at most, there may be more.
 * Any other refusal is one catalogue message.
 */
export function hourlyCurveUploadRefusal(error: unknown): HourlyCurveUploadRefusal {
  const details = (error as { response?: { data?: RestError } } | null | undefined)?.response?.data?.errors ?? [];
  if (!details.some((detail) => detail.params?.line !== undefined)) {
    return { summary: getFirstCataloguedErrorMessage(error, UPLOAD_FAILED), lines: [] };
  }
  return {
    summary: details.length === MAX_LISTED_ENTRIES ? `${INVALID_ENTRIES} ${FIRST_ENTRIES_ONLY}` : INVALID_ENTRIES,
    // The catalogue's wording only: the server's message is in the browser's language.
    lines: details.map((detail) => ({
      line: detail.params?.line,
      message: translateErrorDetail({ ...detail, message: "" }, INVALID_ENTRY),
    })),
  };
}

const HOURS = new Intl.NumberFormat("es-ES");

/**
 * "Se han guardado 745 horas, del 1 de octubre de 2026 al 31 de octubre de
 * 2026." (UI-SUP-035) The period is half-open: its last day is the day before
 * `endDate`, both read in the app's time zone. Days the file skipped are not
 * counted.
 */
export const importedSentence = ({ hours, startDate, endDate }: ImportSupplyHourlyCurveResponse): string =>
  `Se han guardado ${HOURS.format(hours)} ${hours === 1 ? "hora" : "horas"}, del ${dayName(calendarDayOf(startDate))} al ${dayName(addDays(calendarDayOf(endDate), -1))}.`;
