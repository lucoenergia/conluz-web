import type { RestError, RestErrorDetail, RestErrorDetailCode } from "../api/models";
import { isPasswordRule, PASSWORD_POLICY_GENERIC_MESSAGE, PASSWORD_RULE_MESSAGES } from "../utils/passwordPolicy";
import { PASSWORD_UNCHANGED_MESSAGE, throttledMessage } from "./authErrors";
import { LAST_ACTIVE_ADMIN_EXPLANATION, resendLimitMessage } from "./membershipErrorMessages";
import { DISTRIBUTOR_FILE_SENT_ON_IN_FUTURE_MESSAGE, MISSING_CAU_MESSAGE } from "./sharingAgreementFileCopy";
import { CIL_FORMAT_MESSAGE, CIL_IN_USE_MESSAGE } from "./plantCil";
import { SURPLUS_CLAIM_CIL_REQUIRED_MESSAGE, SURPLUS_CLAIM_MONTH_NOT_CLOSED_MESSAGE } from "./surplusClaim";
import { incompleteText, labelsForMissingFields, missingFieldNamesFrom } from "../utils/integrationStatus";
import { CONTACT_CHANNEL_MESSAGES } from "../utils/contactChannelRules";
import { formatLocalDate, NUMERIC_CALENDAR_DATE } from "../utils/formatCalendarDate";

/**
 * code -> Spanish message template. Templates may reference `{paramName}`
 * placeholders, interpolated from the detail's `params` map.
 *
 * Scoped to the codes reachable from the endpoints this app actually calls
 * today. File generation (#149) reaches PLANT_MISSING_REGULATORY_CODE, worded
 * by the same constant the file panel and the next step show before the call.
 *
 * SHARING_AGREEMENT_COEFFICIENT_SUM_INVALID was added ahead of the
 * publish/file-validate flow that surfaces it, so the catalogue didn't need
 * touching again once that flow landed (it has, via publish — see below). It
 * is unrelated to the save-success `coefficientSumWarning` string (a
 * different, code-less field — see useSharingAgreementCoefficientMutations's
 * replaceCoefficients).
 *
 * The publish/revert-to-draft lifecycle (see useSharingAgreementMutations)
 * added SHARING_AGREEMENT_HAS_NO_COEFFICIENTS, SHARING_AGREEMENT_NOT_PUBLISHED,
 * SHARING_AGREEMENT_NOT_REVERTIBLE, and SHARING_AGREEMENT_HAS_APPLIED_COEFFICIENTS.
 * The revert-to-draft 409 for "not in PUBLISHED status" could plausibly come
 * back as either SHARING_AGREEMENT_NOT_PUBLISHED or SHARING_AGREEMENT_NOT_REVERTIBLE
 * — the API description doesn't bind one specifically to that case — so both
 * are mapped rather than guessing.
 *
 * The 8 SHARING_AGREEMENT_* coefficient-lifecycle codes below (activate/
 * deactivate/close/reopen) use a function template instead of a plain string.
 * `interpolate` (below) silently renders a literal `{key}` when a referenced
 * param is absent — acceptable for the older codes above, whose params are
 * always present when the code fires, but not for these: the params key that
 * would name the affected supply is unconfirmed (`cups`, by report — never
 * verified against a real 409). A function template sidesteps `interpolate`
 * entirely and degrades to a generic, supply-less sentence if `cups` is
 * missing or the key guess is wrong — silently, by design, never a literal
 * placeholder. Check this against a real 409 the next time the backend is
 * running; if `cups` isn't the actual key, every one of these messages is
 * quietly generic today.
 *
 * SHARING_AGREEMENT_COEFFICIENT_OVERLAP_CONFLICT is a residual, batch-wide
 * guard (surfaces once a whole batch's cascading splices conflict, not a
 * single coefficient's own two neighbouring dates) and never names a single
 * CUPS, so it stays a plain string rather than joining withOptionalCups.
 */
type ApiErrorTemplate = string | ((params: Record<string, string> | undefined) => string);

/** `full` runs only when params.cups is present and non-empty; otherwise `generic`. */
/** A refused enable, naming the fields in `params.missingFields`, or none when it is absent. */
const incompleteConfig: ApiErrorTemplate = (params) =>
  incompleteText(labelsForMissingFields(missingFieldNamesFrom(params?.missingFields)));

/** `params.n` as a length, or undefined when it is absent or not a count. */
function lengthParam(params: Record<string, string> | undefined): number | undefined {
  const n = Number(params?.n);
  return params?.n !== undefined && Number.isInteger(n) && n >= 0 ? n : undefined;
}

function withOptionalCups(full: (cups: string) => string, generic: string): ApiErrorTemplate {
  return (params) => {
    const cups = params?.cups;
    return cups ? full(cups) : generic;
  };
}

/** `full` gets `params.headers` (comma-separated) as «a», «b»; without any, `generic`. */
function withHeaders(full: (headers: string) => string, generic: string): ApiErrorTemplate {
  return (params) => {
    const headers = (params?.headers ?? "")
      .split(",")
      .map((header) => header.trim())
      .filter(Boolean);
    return headers.length > 0 ? full(headers.map((header) => `«${header}»`).join(", ")) : generic;
  };
}

// A CSV import refused as a whole. Function templates where the code carries
// params, so an absent one degrades to a sentence without the list or the
// limit rather than a literal placeholder.
const IMPORT_INVALID_ENCODING =
  "No se ha podido leer el archivo. Guárdalo desde Excel como «CSV UTF-8» o «CSV (delimitado por punto y coma)»; «Texto Unicode» no sirve.";
const IMPORT_AMBIGUOUS_SEPARATOR =
  "No se ha podido saber si las columnas se separan con «;» o con «,». Usa un solo separador, como en la plantilla.";
const IMPORT_MALFORMED_FILE = "El archivo no es un CSV válido. Revisa que no haya comillas sin cerrar.";
const IMPORT_UNKNOWN_HEADERS = withHeaders(
  (headers) => `Estas columnas no se reconocen: ${headers}. Usa las cabeceras de la plantilla, con las mismas mayúsculas.`,
  "Hay columnas que no se reconocen. Usa las cabeceras de la plantilla, con las mismas mayúsculas.",
);
const IMPORT_DUPLICATED_HEADERS = withHeaders(
  (headers) => `Estas columnas aparecen más de una vez: ${headers}. Deja cada una solo una vez.`,
  "Hay columnas que aparecen más de una vez. Deja cada una solo una vez.",
);
const IMPORT_MISSING_HEADERS = withHeaders(
  (headers) => `Faltan estas columnas obligatorias: ${headers}.`,
  "Faltan columnas obligatorias. Usa las cabeceras de la plantilla.",
);
const IMPORT_TOO_MANY_ROWS: ApiErrorTemplate = (params) =>
  params?.maxRows
    ? `El archivo tiene más de ${params.maxRows} filas. Divídelo en varios archivos.`
    : "El archivo tiene demasiadas filas. Divídelo en varios archivos.";

/**
 * A refused period that runs past the limit the endpoint enforces, which
 * `params` states (lucoenergia/conluz#546): `amount` with `unit` MONTHS or
 * DAYS -- 24 months on most operations, 31 days on the hourly series. The
 * contract writes `amount` as a string ("31"); a number is read too. Anything
 * else, or no params, gives a sentence without a limit, never a wrong one.
 */
const PERIOD_TOO_LONG: ApiErrorTemplate = (params) => {
  const amount = positiveCount((params as Record<string, unknown> | undefined)?.amount);
  const unit = params?.unit === "MONTHS" ? { one: "mes", many: "meses" } : params?.unit === "DAYS" ? { one: "día", many: "días" } : undefined;
  if (amount === undefined || !unit) return "El periodo es demasiado largo.";
  return `El periodo puede abarcar como máximo ${amount} ${amount === 1 ? unit.one : unit.many}.`;
};

/** A whole number from 1 up, given as a number or as its digits; otherwise undefined. */
export function positiveCount(value: unknown): number | undefined {
  const count = typeof value === "number" ? value : typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN;
  return Number.isInteger(count) && count >= 1 ? count : undefined;
}

/**
 * A value longer than its limit (lucoenergia/conluz#574; #411). One code for
 * every field, so the text states the limit and the length its params carry,
 * and names the address, the one field that sends it today.
 */
const FIELD_TOO_LONG: ApiErrorTemplate = (params) => {
  const raw = params as Record<string, unknown> | undefined;
  const maxLength = positiveCount(raw?.maxLength);
  const length = positiveCount(raw?.n);
  if (maxLength === undefined || length === undefined) return "El texto es demasiado largo.";
  const subject = params?.field === "address" ? "La dirección" : "Este campo";
  return `${subject} puede tener como máximo ${maxLength} caracteres. Ahora tiene ${length}.`;
};

/**
 * A file larger than the server takes (lucoenergia/conluz#643; #463), which
 * states its limit in bytes, `params.maxFileSizeBytes`. Said in MB of 1024 KB,
 * as the server counts them. Anything else, or no params, gives a sentence
 * without a limit, never a wrong one.
 */
const MEGABYTES = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });
const REQUEST_PAYLOAD_TOO_LARGE: ApiErrorTemplate = (params) => {
  const bytes = positiveCount((params as Record<string, unknown> | undefined)?.maxFileSizeBytes);
  if (bytes === undefined) return "El fichero es demasiado grande.";
  return `El fichero es demasiado grande: puede ocupar como máximo ${MEGABYTES.format(bytes / (1024 * 1024))} MB.`;
};

// An hourly curve file refused row by row or day by day (lucoenergia/conluz#643;
// #463). The overlay prefixes each with its line, so none says it. Function
// templates where the code carries params, so an absent one degrades to a
// sentence without it rather than a literal placeholder.
const HOURLY_CURVE_COLUMNS: Readonly<Record<string, string>> = {
  AE_KWH: "consumo de la red (AE_kWh)",
  AS_KWH: "excedentes (AS_KWh)",
  AE_AUTOCONS_KWH: "autoconsumo (AE_AUTOCONS_kWh)",
};
const NON_NEGATIVE_DECIMAL = "tiene que ser un número igual o mayor que cero, con coma decimal";

/** `params.date`, a local date, in the long form; undefined when absent or unreadable. */
function dayParam(params: Record<string, string> | undefined): string | undefined {
  const day = formatLocalDate(params?.date);
  return day === "-" ? undefined : day;
}

const HOURLY_CURVE_VALUE_INVALID: ApiErrorTemplate = (params) => {
  const column = params?.column;
  const label = column ? (HOURLY_CURVE_COLUMNS[column.toUpperCase()] ?? column) : undefined;
  const value = params?.value;
  if (value && label) return `«${value}» no es un valor válido de ${label}: ${NON_NEGATIVE_DECIMAL}.`;
  if (label) return `El valor de ${label} no es válido: ${NON_NEGATIVE_DECIMAL}.`;
  if (value) return `«${value}» no es un valor válido: ${NON_NEGATIVE_DECIMAL}.`;
  return `Hay un valor que no es válido: ${NON_NEGATIVE_DECIMAL}.`;
};

const HOURLY_CURVE_DAY_HOURS_INVALID: ApiErrorTemplate = (params) => {
  const raw = params as Record<string, unknown> | undefined;
  const day = dayParam(params);
  const expected = positiveCount(raw?.expected);
  const found = positiveCount(raw?.found);
  if (!day || expected === undefined || found === undefined)
    return "Un día no tiene exactamente una fila por cada una de sus horas.";
  return `El día ${day} tiene que tener una fila por cada una de sus ${expected} horas, y tiene ${found}.`;
};

const HOURLY_CURVE_DAY_NOT_ENDED: ApiErrorTemplate = (params) => {
  const day = dayParam(params);
  return day
    ? `El día ${day} aún no ha terminado: solo puedes subir días pasados.`
    : "Un día aún no ha terminado: solo puedes subir días pasados.";
};

/** A local date param as dd/mm/aaaa; undefined when absent, null or unreadable. */
function numericDayParam(value: string | null | undefined): string | undefined {
  const day = formatLocalDate(value, NUMERIC_CALENDAR_DATE);
  return day === "-" ? undefined : day;
}

/**
 * The last day a period includes, as dd/mm/aaaa, from its exclusive end: the
 * first day outside it (EPR-001). Shown as is, "hasta el {end}" would read the
 * end as included. Undefined when absent, null or unreadable.
 */
function lastDayIncludedParam(exclusiveEnd: string | null | undefined): string | undefined {
  if (!exclusiveEnd || !numericDayParam(exclusiveEnd)) return undefined;
  const [year, month, day] = exclusiveEnd.split("-").map(Number);
  return numericDayParam(new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10));
}

/**
 * A coefficient refused for its supply's out period (lucoenergia/conluz#649),
 * from `outFrom`, null when the supply was out from the start of its history,
 * to `outTo`, the day it rejoined, null while it is still out. Named by its
 * CUPS, since it may be a coefficient the request did not name.
 */
const SUPPLY_OUT_OF_COMMUNITY: ApiErrorTemplate = (params) => {
  const from = numericDayParam(params?.outFrom);
  const to = lastDayIncludedParam(params?.outTo);
  const period =
    from && to
      ? `entre el ${from} y el ${to}`
      : from
        ? `desde el ${from}, sin fecha de fin`
        : to
          ? `desde siempre hasta el ${to}`
          : "desde siempre, sin fecha de fin";
  const text = `el punto está fuera de la comunidad ${period}, así que no puede recibir un coeficiente mayor que 0.`;
  return params?.cups ? `${params.cups}: ${text}` : `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
};

/**
 * A disabled supply with a coefficient above 0 over the status change's date
 * (lucoenergia/conluz#647): the coefficient's period, from `validFrom` to the
 * day before `validTo`, open-ended when `validTo` is null. `validTo` itself is
 * the first day a later date may take. Without a readable `validFrom` the
 * period is left out.
 */
const SUPPLY_OUT_PERIOD_OVERLAPS_PARTITION_COEFFICIENT: ApiErrorTemplate = (params) => {
  const from = numericDayParam(params?.validFrom);
  const to = lastDayIncludedParam(params?.validTo);
  const period = !from ? "" : to ? ` entre el ${from} y el ${to}` : ` desde el ${from}, sin fecha de fin`;
  return `El punto tiene un coeficiente mayor que 0 en un acuerdo de reparto${period}. Sácalo del reparto con un nuevo acuerdo, o elige una fecha posterior a ese periodo.`;
};

const API_ERROR_TEMPLATES: Partial<Record<Exclude<RestErrorDetailCode, null>, ApiErrorTemplate>> = {
  SHARING_AGREEMENT_NOT_DRAFT: "Este acuerdo ya no está en borrador, así que esta acción no está disponible.",
  SHARING_AGREEMENT_HAS_NO_COEFFICIENTS:
    "Este acuerdo todavía no tiene coeficientes, así que no se puede poner en vigor.",
  SHARING_AGREEMENT_NOT_PUBLISHED: "Este acuerdo no está vigente, por lo que no se puede volver a borrador.",
  SHARING_AGREEMENT_NOT_REVERTIBLE: "Este acuerdo no se puede volver a borrador.",
  SHARING_AGREEMENT_HAS_APPLIED_COEFFICIENTS:
    "Este acuerdo ya tiene coeficientes aplicados por la distribuidora, por lo que no se puede volver a borrador.",
  SHARING_AGREEMENT_NOT_OBSERVABLE: "El reparto observado solo está disponible para acuerdos vigentes o históricos.",
  // Said on the date input as well, by the edit form (#417).
  SHARING_AGREEMENT_DISTRIBUTOR_FILE_SENT_ON_IN_FUTURE: DISTRIBUTOR_FILE_SENT_ON_IN_FUTURE_MESSAGE,

  // Line-level distributor-file errors (carry params.line, and usually params.cups).
  DISTRIBUTOR_FILE_LINE_MALFORMED: "Línea {line}: el formato de la línea no es válido.",
  DISTRIBUTOR_FILE_CUPS_UNKNOWN: "Línea {line}: el CUPS {cups} no pertenece a ningún suministro de la comunidad.",
  DISTRIBUTOR_FILE_CUPS_LENGTH_INVALID: "Línea {line}: el CUPS {cups} no tiene una longitud válida.",
  DISTRIBUTOR_FILE_CUPS_DUPLICATE: "El CUPS {cups} aparece más de una vez en el fichero.",
  DISTRIBUTOR_FILE_VALUE_DECIMAL_SEPARATOR_INVALID:
    "Línea {line}: el separador decimal del coeficiente no es válido, es obligatorio usar la coma.",
  DISTRIBUTOR_FILE_VALUE_SCALE_INVALID: "Línea {line}: el coeficiente tiene más decimales de los seis permitidos.",

  // File-level distributor-file errors (no params.line).
  DISTRIBUTOR_FILE_COEFFICIENT_SUM_INVALID: "La suma de los coeficientes del fichero no es válida.",
  DISTRIBUTOR_FILE_FILENAME_SHAPE_INVALID:
    "El nombre del fichero «{filename}» no sigue el formato esperado: CAU_AAAA.txt. Reemplaza CAU por el código de la planta y AAAA por el año con cuatro dígitos.",
  DISTRIBUTOR_FILE_FILENAME_REGULATORY_CODE_MISMATCH:
    "El CAU del nombre del fichero no coincide con el de esta planta (esperado «{expected}», recibido «{actual}»).",
  DISTRIBUTOR_FILE_PLANT_REGULATORY_CODE_MISSING:
    "Esta planta no tiene código regulatorio asignado, por lo que no se puede validar el fichero. Añádelo desde la ficha de la planta.",

  // Manual-authoring duplicate, keyed by supplyId — distinct from the
  // file-path DISTRIBUTOR_FILE_CUPS_DUPLICATE (keyed by CUPS) above.
  SHARING_AGREEMENT_DUPLICATE_SUPPLY: "Hay un suministro repetido en el conjunto de coeficientes.",

  SHARING_AGREEMENT_COEFFICIENT_SUM_INVALID: "La suma de los coeficientes del acuerdo no es válida.",

  // Generating the distributor file for a plant with no CAU (#149). Not the
  // agreement's fault: the sentence sends the user to the plant.
  PLANT_MISSING_REGULATORY_CODE: MISSING_CAU_MESSAGE,

  // Generating the distributor file when supply codes are not valid CUPS
  // (#232). params.codes lists them, comma-separated, whenever the code fires.
  SUPPLY_CUPS_NOT_NORMALIZABLE:
    "El código de estos suministros no es un CUPS válido: {codes}. Un CUPS tiene 22 caracteres, o 20 si se completa con 0F, y no lleva espacios. Corrígelos y vuelve a intentarlo.",

  // Several of the community's supply codes normalize to the same CUPS
  // (#232). Refused by file generation and by the file upload, so it names
  // neither; params.cups is the CUPS, params.codes the supply codes.
  SUPPLY_CUPS_COLLISION:
    "Los suministros {codes} tienen el mismo CUPS ({cups}). Corrígelos para que cada uno tenga uno distinto.",

  // Deleting a plant that holds the community's sharing history
  // (lucoenergia/conluz#437; #290). A plant cannot be disabled, so neither
  // offers a way round it, nor a retry.
  PLANT_HAS_SHARING_AGREEMENTS:
    "No puedes eliminar esta planta porque tiene acuerdos de reparto: guarda el historial de reparto de la comunidad y hay que conservarla.",
  PLANT_HAS_PARTITION_COEFFICIENTS:
    "No puedes eliminar esta planta porque tiene coeficientes de reparto: guarda el historial de reparto de la comunidad y hay que conservarla.",

  // Creating or editing a plant on a supply that is already another plant's
  // own supply (lucoenergia/conluz#411; #253). A supply is the own supply of
  // at most one plant, so no retry would succeed.
  SUPPLY_ALREADY_HAS_PLANT: "Este punto de suministro ya pertenece a otra planta.",
  // ... or on a supply out of its community today (lucoenergia/conluz#647;
  // #472). Shown on the supply input.
  SUPPLY_DISABLED: "Este punto de suministro está dado de baja, así que no puede tener una planta.",

  // Creating or editing a plant with a CIL the backend refuses
  // (lucoenergia/conluz#567; #407). The form checks the format first, so
  // PLANT_CIL_INVALID covers a code the client accepted and the backend did
  // not, and shares the form's own words. Both are shown on the CIL input.
  PLANT_CIL_INVALID: CIL_FORMAT_MESSAGE,
  PLANT_CIL_ALREADY_IN_USE: CIL_IN_USE_MESSAGE,

  // The surplus claim of a plant (lucoenergia/conluz#629, #633; #455). Its
  // page never shows the month refusal, it falls back to the default month,
  // and shows the CIL refusal as its own notice; both are catalogued for any
  // other caller, the CIL refusal in the page's own words.
  SURPLUS_CLAIM_MONTH_NOT_CLOSED: SURPLUS_CLAIM_MONTH_NOT_CLOSED_MESSAGE,
  SURPLUS_CLAIM_CIL_REQUIRED: SURPLUS_CLAIM_CIL_REQUIRED_MESSAGE,

  // A supply's hourly curve upload (lucoenergia/conluz#643; #463). The whole
  // file: its format, its emptiness, a store that failed part way.
  HOURLY_CURVE_FILE_EMPTY: "El fichero no tiene ninguna hora: está vacío o solo tiene la cabecera.",
  HOURLY_CURVE_FILE_HEADER_INVALID:
    "Solo se admiten ficheros horarios descargados de e-distribución. Descárgalo desde «Datos horarios» con «Todas las magnitudes de energía».",
  HOURLY_CURVE_WRITE_FAILED:
    "No se ha podido guardar el fichero completo. Vuelve a subir el mismo fichero: hacerlo de nuevo es seguro.",
  // One row or day each, never naming the CUPS.
  HOURLY_CURVE_FILE_ROW_MALFORMED: "La fila no tiene las 7 columnas de la cabecera.",
  HOURLY_CURVE_FILE_CUPS_MISMATCH: "El CUPS no es el de este punto de suministro.",
  HOURLY_CURVE_FILE_DATE_INVALID: (params) =>
    params?.value
      ? `«${params.value}» no es una fecha con el formato dd/mm/aaaa.`
      : "La fecha no tiene el formato dd/mm/aaaa.",
  HOURLY_CURVE_FILE_HOUR_INVALID: (params) =>
    params?.value
      ? `«${params.value}» no es una hora válida: tiene que ser un número entero desde 1.`
      : "La hora no es válida: tiene que ser un número entero desde 1.",
  HOURLY_CURVE_FILE_VALUE_INVALID: HOURLY_CURVE_VALUE_INVALID,
  HOURLY_CURVE_FILE_OBTAIN_METHOD_INVALID: (params) =>
    params?.value
      ? `«${params.value}» tiene que ser R (real) o E (estimada).`
      : "El tipo de lectura tiene que ser R (real) o E (estimada).",
  HOURLY_CURVE_FILE_DAY_HOURS_INVALID: HOURLY_CURVE_DAY_HOURS_INVALID,
  HOURLY_CURVE_FILE_DAY_NOT_ENDED: HOURLY_CURVE_DAY_NOT_ENDED,

  // Any file upload larger than the server takes (UI-ERR-008).
  REQUEST_PAYLOAD_TOO_LARGE,

  // Deleting a supply that a plant or a sharing agreement still references
  // (lucoenergia/conluz#412; #290). A plant's own supply cannot leave its
  // community either (lucoenergia/conluz#647), so the plant has to go first;
  // a supply in an agreement stops counting once it is given its baja (#472).
  // "Dar de baja" words SUPPLY_HAS_PLANTS its own way (supplyStatus.ts).
  SUPPLY_HAS_PLANTS:
    "No puedes eliminar este punto de suministro porque tiene una planta asociada. Mueve la planta a otro punto o elimínala antes.",
  SUPPLY_HAS_PARTITION_COEFFICIENTS:
    "No puedes eliminar este punto de suministro porque forma parte de un acuerdo de reparto. Si quieres dejar de usarlo, dalo de baja con «Dar de baja» en su menú.",

  // A supply's dated status changes and their correction
  // (lucoenergia/conluz#647; #472). The date codes are shown on the date input;
  // the others say the screen was stale, and refresh it.
  SUPPLY_STATUS_DATE_IN_FUTURE: "La fecha no puede ser posterior a hoy.",
  SUPPLY_STATUS_DATE_BEFORE_PREVIOUS: "La fecha no puede ser anterior a la del cambio de estado anterior del punto.",
  SUPPLY_ALREADY_DISABLED: "Este punto ya está dado de baja.",
  SUPPLY_ALREADY_ENABLED: "Este punto ya está activo.",
  SUPPLY_STATUS_CHANGE_NOT_FOUND: "Este punto no tiene ningún cambio de estado que corregir.",
  SUPPLY_OUT_PERIOD_OVERLAPS_PARTITION_COEFFICIENT,

  // A coefficient above 0 whose period the date write places or extends over a
  // period its supply is out of its community (lucoenergia/conluz#649; #472),
  // reported per row.
  SUPPLY_OUT_OF_COMMUNITY,

  // Coefficient date-lifecycle codes (activate/deactivate/close/reopen). See
  // the file-level doc comment above for why these use withOptionalCups
  // instead of a plain interpolated string.
  SHARING_AGREEMENT_DATE_IN_FUTURE: withOptionalCups(
    (cups) => `La fecha indicada no puede ser una fecha futura (afecta a ${cups}).`,
    "La fecha indicada no puede ser una fecha futura.",
  ),
  // Since conluz#582 the bound is the coefficient's own end date, not the next
  // coefficient's start.
  SHARING_AGREEMENT_ACTIVATION_DATE_NOT_BEFORE_SUCCESSOR: withOptionalCups(
    (cups) => `La fecha debe ser anterior a la fecha de fin del coeficiente del punto de suministro con CUPS: ${cups}.`,
    "La fecha debe ser anterior a la fecha de fin de este coeficiente.",
  ),
  SHARING_AGREEMENT_CLOSURE_DATE_NOT_AFTER_ACTIVATION: withOptionalCups(
    (cups) => `La fecha de cierre debe ser posterior a la fecha de activación del coeficiente de ${cups}.`,
    "La fecha de cierre debe ser posterior a la fecha de activación de este coeficiente.",
  ),
  SHARING_AGREEMENT_COEFFICIENT_NOT_ACTIVE: withOptionalCups(
    (cups) => `El coeficiente de ${cups} no está activo, así que no se puede cerrar.`,
    "Este coeficiente no está activo, así que no se puede cerrar.",
  ),
  SHARING_AGREEMENT_COEFFICIENT_HAS_SUCCESSOR: withOptionalCups(
    (cups) =>
      `El coeficiente de ${cups} no se puede reabrir porque su cierre se generó automáticamente al activar otro coeficiente.`,
    "Este coeficiente no se puede reabrir porque su cierre se generó automáticamente al activar otro coeficiente.",
  ),
  SHARING_AGREEMENT_COEFFICIENT_NOT_IN_AGREEMENT: withOptionalCups(
    (cups) => `El coeficiente de ${cups} no pertenece a este acuerdo de reparto.`,
    "Uno de los coeficientes seleccionados no pertenece a este acuerdo de reparto.",
  ),
  SHARING_AGREEMENT_COEFFICIENT_PERIOD_OVERLAP: withOptionalCups(
    (cups) => `CUPS ${cups}: con esa fecha, su periodo se solaparía con otro coeficiente del mismo suministro.`,
    "Con esa fecha, el periodo de un coeficiente se solaparía con otro del mismo suministro.",
  ),
  // A leaving supply refused by set-dates (lucoenergia/conluz#583, #419).
  SHARING_AGREEMENT_LEAVING_SUPPLY_IN_AGREEMENT: withOptionalCups(
    (cups) => `Este punto tiene un coeficiente en este acuerdo, así que no sale del reparto (afecta a ${cups}).`,
    "Este punto tiene un coeficiente en este acuerdo, así que no sale del reparto.",
  ),
  SHARING_AGREEMENT_NO_COEFFICIENT_TO_CLOSE: withOptionalCups(
    (cups) => `Este punto no tiene ningún coeficiente anterior que cerrar (afecta a ${cups}).`,
    "Este punto no tiene ningún coeficiente anterior que cerrar.",
  ),
  SHARING_AGREEMENT_COEFFICIENT_OVERLAP_CONFLICT:
    "No se ha podido guardar: el cambio haría que se solapen dos periodos de un mismo suministro. Recarga la página y revisa las fechas.",

  // Password change and login throttling (#196). Function templates, like the
  // coefficient codes above, so an absent or unknown param degrades to a
  // generic sentence instead of a literal placeholder. The wait in the 429 is
  // only the body's here; src/errors/authErrors.ts also falls back to the
  // Retry-After header, which a screen handling the 429 itself should use.
  USER_CURRENT_PASSWORD_INCORRECT: "La contraseña actual no es correcta.",
  USER_PASSWORD_POLICY_VIOLATION: (params) => {
    const rule = params?.rule;
    return isPasswordRule(rule) ? PASSWORD_RULE_MESSAGES[rule] : PASSWORD_POLICY_GENERIC_MESSAGE;
  },
  AUTH_TOO_MANY_FAILED_ATTEMPTS: (params) => {
    const seconds = Number(params?.retryAfterSeconds);
    return throttledMessage(Number.isFinite(seconds) && seconds > 0 ? seconds : null);
  },

  // lucoenergia/conluz#342 (#211). The forced-change redirect never reads
  // USER_PASSWORD_CHANGE_REQUIRED: it follows mustChangePassword on the current
  // user. This is only the sentence a screen shows if a request is refused.
  USER_PASSWORD_UNCHANGED: PASSWORD_UNCHANGED_MESSAGE,
  USER_PASSWORD_CHANGE_REQUIRED: "Por seguridad, debes cambiar tu contraseña antes de continuar.",

  // A DNI/NIE/NIF whose format or control letter is wrong
  // (lucoenergia/conluz#398). The member registration and the admin invitation
  // show it on the DNI field (#276).
  USER_PERSONAL_ID_INVALID: "El DNI/NIE/NIF no es válido. Revisa los números y la letra.",

  // A Datadis save that omits the password when none is stored
  // (lucoenergia/conluz#404). The form shows it on the password field (#245).
  DATADIS_CONFIG_PASSWORD_REQUIRED:
    "No hay ninguna contraseña guardada. Introdúcela para guardar la configuración.",

  // The same refusal for a plant's Huawei configuration (lucoenergia/conluz#399).
  // The form on plant detail shows it on the password field (#192).
  HUAWEI_CONFIG_PASSWORD_REQUIRED:
    "No hay ninguna contraseña guardada. Introdúcela para guardar la configuración.",

  // An enable refused because the configuration lacks data
  // (lucoenergia/conluz#414). The cards word it the same way through
  // incompleteText, with an action to complete it (#192, #256).
  DATADIS_CONFIG_INCOMPLETE: incompleteConfig,
  HUAWEI_CONFIG_INCOMPLETE: incompleteConfig,

  // A refused channel in a list of contact channels (lucoenergia/conluz#462).
  // The channel editor (#296) shows it on the field it names, worded as its
  // own check of the same rule. The backend sends the limit but not the current
  // length, nor the channel's type: the editor adds both, as `n` and `type`,
  // from the channel it sent (getIndexedApiErrorDetails). CONTACT_CHANNELS_MISSING,
  // CONTACT_CHANNELS_TOO_MANY and CONTACT_CHANNEL_TYPE_INVALID cannot be reached
  // from it, so they have no entry.
  CONTACT_CHANNEL_LABEL_BLANK: CONTACT_CHANNEL_MESSAGES.labelBlank,
  CONTACT_CHANNEL_LABEL_TOO_LONG: (params) => CONTACT_CHANNEL_MESSAGES.labelTooLong(lengthParam(params)),
  CONTACT_CHANNEL_VALUE_BLANK: (params) => {
    const type = params?.type;
    return type === "PHONE" || type === "EMAIL" || type === "ADDRESS"
      ? CONTACT_CHANNEL_MESSAGES.valueBlank(type)
      : "Escribe el teléfono, el email o la dirección del canal.";
  },
  CONTACT_CHANNEL_VALUE_TOO_LONG: (params) => CONTACT_CHANNEL_MESSAGES.valueTooLong(lengthParam(params)),
  CONTACT_CHANNEL_SCHEDULE_TOO_LONG: (params) => CONTACT_CHANNEL_MESSAGES.scheduleTooLong(lengthParam(params)),
  CONTACT_CHANNEL_NOTES_TOO_LONG: (params) => CONTACT_CHANNEL_MESSAGES.notesTooLong(lengthParam(params)),
  CONTACT_CHANNEL_EMAIL_INVALID: CONTACT_CHANNEL_MESSAGES.emailInvalid,
  CONTACT_CHANNEL_PHONE_CHARACTERS_INVALID: CONTACT_CHANNEL_MESSAGES.phoneInvalid,
  CONTACT_CHANNEL_PHONE_TOO_FEW_DIGITS: CONTACT_CHANNEL_MESSAGES.phoneInvalid,

  // A member record saved without a contact email on a COMMUNITY_ADMIN
  // membership (lucoenergia/conluz#416). The record form shows it on the email
  // field (#272).
  MEMBERSHIP_WITHOUT_CONTACT_EMAIL:
    "Un administrador de la comunidad tiene que tener un email de contacto. Para quitárselo, cámbiale antes el rol a miembro.",

  // Registering and inviting members (lucoenergia/conluz#392, #393; #275).
  // Worded for registering a member and inviting a community admin who is
  // already in the community, whether a person, a local entity or a company
  // (#232). From a member invitation write it means the member accepted
  // meanwhile, which src/errors/membershipErrors.ts words itself, as it does
  // the invite case of MEMBERSHIP_WITHOUT_CONTACT_EMAIL above.
  MEMBERSHIP_ALREADY_EXISTS: "Ya forma parte de esta comunidad.",
  MEMBERSHIP_ALREADY_INVITED: "Este miembro ya tenía una invitación enviada.",
  MEMBERSHIP_NOT_INVITED: "Este miembro todavía no tiene ninguna invitación que reenviar.",
  MEMBERSHIP_DISABLED: "Este miembro está suspendido, así que no se le puede invitar.",
  MEMBERSHIP_INVITATION_UNAVAILABLE: "Ahora mismo no se pueden enviar invitaciones. Inténtalo más tarde.",
  // The wait from the body only, like AUTH_TOO_MANY_FAILED_ATTEMPTS; the
  // members page reads the Retry-After header as well.
  MEMBERSHIP_INVITATION_RESEND_LIMIT_REACHED: (params) => {
    const seconds = Number(params?.retryAfterSeconds);
    return resendLimitMessage(Number.isFinite(seconds) && seconds > 0 ? seconds : null);
  },

  // Sending or resending to a selection of members (lucoenergia/conluz#527,
  // #328). The selection codes refuse the whole request, before anything is
  // sent; MEMBERSHIP_NOT_FOUND comes only as one person's result.
  MEMBERSHIP_INVITATION_SELECTION_EMPTY: "No has seleccionado a nadie. Selecciona al menos un miembro.",
  MEMBERSHIP_INVITATION_SELECTION_TOO_LARGE: (params) =>
    `Puedes enviar hasta ${params?.maxUserIds ?? "50"} invitaciones a la vez. Quita a alguien de la selección.`,
  MEMBERSHIP_INVITATION_SELECTION_DUPLICATED: "La selección repite a algún miembro. Vuelve a seleccionarlos.",
  MEMBERSHIP_NOT_FOUND: "Ya no forma parte de esta comunidad.",

  // Removing a member who owns supplies in the community (lucoenergia/conluz#412).
  // The way out is changing the holder of their supplies first (#423).
  MEMBERSHIP_OWNS_SUPPLIES:
    "Este miembro es titular de puntos de suministro en esta comunidad. Si quieres que deje de tener acceso, suspéndelo. Para eliminarlo, cambia antes el titular de sus puntos de suministro.",
  // Demoting or removing the community's last active admin
  // (lucoenergia/conluz#449, #309).
  MEMBERSHIP_LAST_ACTIVE_ADMIN: LAST_ACTIVE_ADMIN_EXPLANATION,

  // A member import refused as a whole (lucoenergia/conluz#397; #284), and a
  // supply import (lucoenergia/conluz#532). The two refuse a file for the same
  // reasons, so they word them the same way.
  MEMBERSHIP_IMPORT_INVALID_ENCODING: IMPORT_INVALID_ENCODING,
  MEMBERSHIP_IMPORT_AMBIGUOUS_SEPARATOR: IMPORT_AMBIGUOUS_SEPARATOR,
  MEMBERSHIP_IMPORT_MALFORMED_FILE: IMPORT_MALFORMED_FILE,
  MEMBERSHIP_IMPORT_UNKNOWN_HEADERS: IMPORT_UNKNOWN_HEADERS,
  MEMBERSHIP_IMPORT_DUPLICATED_HEADERS: IMPORT_DUPLICATED_HEADERS,
  MEMBERSHIP_IMPORT_MISSING_HEADERS: IMPORT_MISSING_HEADERS,
  MEMBERSHIP_IMPORT_TOO_MANY_ROWS: IMPORT_TOO_MANY_ROWS,
  SUPPLY_IMPORT_INVALID_ENCODING: IMPORT_INVALID_ENCODING,
  SUPPLY_IMPORT_AMBIGUOUS_SEPARATOR: IMPORT_AMBIGUOUS_SEPARATOR,
  SUPPLY_IMPORT_MALFORMED_FILE: IMPORT_MALFORMED_FILE,
  SUPPLY_IMPORT_UNKNOWN_HEADERS: IMPORT_UNKNOWN_HEADERS,
  SUPPLY_IMPORT_DUPLICATED_HEADERS: IMPORT_DUPLICATED_HEADERS,
  SUPPLY_IMPORT_MISSING_HEADERS: IMPORT_MISSING_HEADERS,
  SUPPLY_IMPORT_TOO_MANY_ROWS: IMPORT_TOO_MANY_ROWS,

  // A supply refused for its CUPS or its owner (lucoenergia/conluz#532), by
  // its create, its edit or a row of the import. None echoes the value sent.
  SUPPLY_CUPS_INVALID: "El CUPS tiene que tener 20 o 22 caracteres, sin espacios.",
  SUPPLY_ALREADY_EXISTS: "Ya hay un punto de suministro con este CUPS en la comunidad.",
  SUPPLY_REGISTERED_IN_ANOTHER_COMMUNITY: "Este CUPS ya está registrado en otra comunidad.",
  SUPPLY_OWNER_NOT_FOUND: "No hay ningún miembro de la comunidad con ese DNI/NIE/NIF.",

  // A supply transfer refused for its new owner or its date
  // (lucoenergia/conluz#585, #423).
  SUPPLY_ALREADY_OWNED_BY_USER: "Este miembro ya es el titular del punto.",
  SUPPLY_TRANSFER_DATE_IN_FUTURE: "La fecha del cambio no puede ser posterior a hoy.",
  SUPPLY_TRANSFER_DATE_NOT_AFTER_PREVIOUS:
    "La fecha tiene que ser posterior a la del último cambio de titular de este punto.",

  // A refused energy metrics or consumption period (#324). Only TOO_LONG
  // carries params, the limit it enforces (#378). CONFLICTING and INCOMPLETE
  // come from how a screen built the request, never from anything the user
  // did, so they tell the user nothing to do.
  ENERGY_METRICS_PERIOD_CONFLICTING: "No se ha podido interpretar el periodo.",
  ENERGY_METRICS_PERIOD_INCOMPLETE: "No se ha podido interpretar el periodo: falta una de sus fechas.",
  ENERGY_METRICS_PERIOD_START_AFTER_END: "La fecha de inicio del periodo debe ser anterior a la de fin.",
  ENERGY_METRICS_PERIOD_START_IN_FUTURE: "Este periodo todavía no ha empezado.",
  ENERGY_METRICS_PERIOD_TOO_LONG: PERIOD_TOO_LONG,

  // A value longer than its limit, by any create or edit (#411).
  FIELD_TOO_LONG,

  // Creating or editing a community whose code or NIF another community
  // already has (#232). params.field names which: `code` or `legalId`. A
  // function template, so a missing or other value words both.
  COMMUNITY_ALREADY_EXISTS: (params) => {
    if (params?.field === "code") return "Ya hay otra comunidad con ese código.";
    if (params?.field === "legalId") return "Ya hay otra comunidad con ese NIF.";
    return "Ya hay otra comunidad con ese código o ese NIF.";
  },
};

function interpolate(template: string, params?: Record<string, string>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => params[key] ?? match);
}

/**
 * Translates a single error detail to Spanish. Falls back to the server's
 * `message` when `code` is null or has no registered template — the contract
 * documents `code` as null for errors not yet migrated to the typed shape.
 */
export function translateErrorDetail(detail: RestErrorDetail | null | undefined, fallback: string): string {
  if (!detail) return fallback;
  const template = detail.code ? API_ERROR_TEMPLATES[detail.code] : undefined;
  if (typeof template === "function") return template(detail.params ?? undefined);
  if (template) return interpolate(template, detail.params ?? undefined);
  return detail.message || fallback;
}

function extractRestError(error: unknown): RestError | undefined {
  return (error as { response?: { data?: RestError } } | null | undefined)?.response?.data;
}

/**
 * The code of the first error detail, for a screen that places one refusal
 * somewhere other than its generic error slot. `undefined` when the response
 * carries no detail or the detail no code.
 */
export function getFirstApiErrorCode(error: unknown): RestErrorDetailCode | undefined {
  return extractRestError(error)?.errors?.[0]?.code ?? undefined;
}

/**
 * The `field` param of the first error detail, which names the input a code
 * such as COMMUNITY_ALREADY_EXISTS is about. `undefined` when it is absent.
 */
export function getFirstApiErrorField(error: unknown): string | undefined {
  return extractRestError(error)?.errors?.[0]?.params?.field;
}

/**
 * Picks the first error detail off an API error response and translates it.
 * All this slice needs; a future multi-error consumer should call
 * `translateErrorDetail` directly per-detail instead of adding options here.
 */
export function getFirstApiErrorMessage(error: unknown, fallback: string): string {
  const firstDetail = extractRestError(error)?.errors?.[0];
  return translateErrorDetail(firstDetail, fallback);
}

/**
 * The catalogue's wording of the first error detail, or `fallback` when the
 * detail has no code or the catalogue has no template for it. Unlike
 * `getFirstApiErrorMessage`, it never shows the server's own `message`, which
 * is English and written for developers (#358).
 */
export function getFirstCataloguedErrorMessage(error: unknown, fallback: string): string {
  const firstDetail = extractRestError(error)?.errors?.[0];
  return translateErrorDetail(firstDetail ? { ...firstDetail, message: "" } : undefined, fallback);
}

export interface GroupedApiErrorLine {
  /** Null when params.line was present but unparseable — rendered last, never dropped. */
  line: number | null;
  message: string;
}

export interface GroupedApiErrors {
  fileLevel: string[];
  lineLevel: GroupedApiErrorLine[];
}

/**
 * Parses params.line defensively: absent -> undefined (caller treats the
 * detail as file-level); present but not a finite number -> null (caller
 * keeps it in the line-level group, sorted to the end) rather than throwing
 * or silently dropping the entry.
 */
function parseLine(raw: string | undefined): number | null | undefined {
  if (raw === undefined) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Translates every error detail in a RestError response and partitions them
 * by the presence of params.line, for the rejected-lines screen. Line-level
 * entries are ordered numerically (line 10 after line 9), with unparseable
 * line numbers grouped at the end rather than sorted lexicographically or
 * dropped.
 */
export function getGroupedApiErrorDetails(error: unknown): GroupedApiErrors {
  const details = extractRestError(error)?.errors ?? [];
  const fileLevel: string[] = [];
  const lineLevel: GroupedApiErrorLine[] = [];

  for (const detail of details) {
    const message = translateErrorDetail(detail, detail.message);
    const line = parseLine(detail.params?.line);
    if (line === undefined) {
      fileLevel.push(message);
    } else {
      lineLevel.push({ line, message });
    }
  }

  lineLevel.sort((a, b) => {
    if (a.line === null) return b.line === null ? 0 : 1;
    if (b.line === null) return -1;
    return a.line - b.line;
  });

  return { fileLevel, lineLevel };
}

export interface IndexedApiErrorDetail {
  /** The 0-based position, in the submitted list, of the item the detail is about. */
  index: number;
  code: RestErrorDetailCode | undefined;
  message: string;
}

export interface IndexedApiErrors {
  formLevel: string[];
  indexed: IndexedApiErrorDetail[];
}

/**
 * Translates every error detail in a RestError response and partitions them by
 * params.index, for a form that submits a list and places each refusal on the
 * item it names (the contact channels, #296). A detail with no index, or one
 * that is not a non-negative integer, is about the whole form: it is kept there
 * rather than dropped or put on the wrong item.
 *
 * `paramsFor` adds params the response does not carry but the form knows, from
 * the item it sent at that index (the contact channel's current length and
 * type). The response's own params win.
 */
export function getIndexedApiErrorDetails(
  error: unknown,
  paramsFor?: (index: number, code: RestErrorDetailCode | undefined) => Record<string, string>,
): IndexedApiErrors {
  const details = extractRestError(error)?.errors ?? [];
  const formLevel: string[] = [];
  const indexed: IndexedApiErrorDetail[] = [];

  for (const detail of details) {
    const raw = detail.params?.index;
    const index = raw === undefined || raw.trim() === "" ? NaN : Number(raw);
    if (Number.isInteger(index) && index >= 0) {
      const code = detail.code ?? undefined;
      const params = { ...paramsFor?.(index, code), ...detail.params };
      indexed.push({ index, code, message: translateErrorDetail({ ...detail, params }, detail.message) });
    } else {
      formLevel.push(translateErrorDetail(detail, detail.message));
    }
  }

  return { formLevel, indexed };
}

/** A refused row of a coefficient dates request, keyed by the ids the request sent. */
export interface CoefficientDatesRowErrorDetail {
  /** Set when the row is a coefficient of the agreement. */
  coefficientId: string | undefined;
  /** Set when the row is a leaving supply, the only id the request gave for it. */
  supplyId: string | undefined;
  message: string;
}

export interface CoefficientDatesErrorDetails {
  rows: CoefficientDatesRowErrorDetail[];
  /** Details that name no row: kept for the whole request, never dropped. */
  general: string[];
}

/**
 * Translates every error detail of a refused set-dates or preview-dates request
 * and places it on the row it names. The backend keys a row by
 * `params.coefficientId` or `params.supplyId` (lucoenergia/conluz#583); the
 * operation descriptions call the carrier `details`, but the contract and the
 * response put it in `errors[].params`. A detail the catalogue does not word
 * reads as `fallback`.
 */
export function getCoefficientDatesErrorDetails(error: unknown, fallback: string): CoefficientDatesErrorDetails {
  const details = extractRestError(error)?.errors ?? [];
  const rows: CoefficientDatesRowErrorDetail[] = [];
  const general: string[] = [];

  for (const detail of details) {
    // The catalogue's wording or the fallback: the server's own message is
    // English and written for developers (#358).
    const message = translateErrorDetail({ ...detail, message: "" }, fallback);
    const coefficientId = detail.params?.coefficientId || undefined;
    const supplyId = detail.params?.supplyId || undefined;
    if (coefficientId || supplyId) {
      rows.push({ coefficientId, supplyId, message });
    } else if (!general.includes(message)) {
      general.push(message);
    }
  }

  // A refusal is never silent, even one with no detail at all (a bare 400).
  if (rows.length === 0 && general.length === 0) general.push(fallback);

  return { rows, general };
}
