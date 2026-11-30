import { todayInAppTimeZone } from "../../utils/zonedTime";

/**
 * Whether a coefficient date field holds a usable value: a day ("YYYY-MM-DD"),
 * not after today in the app's time zone (the backend's "today"), and free of
 * any picker-reported error. The `dateValidationError` check exists because
 * the picker reports a half-typed or refused date through `onError`, and
 * `maxDate` alone isn't trusted to catch everything a user can type.
 */
export function isCoefficientDateValid(date: string | null, dateValidationError: string | null): boolean {
  return date !== null && date <= todayInAppTimeZone() && dateValidationError === null;
}

/**
 * Whether a date field holds nothing at all: no day, and no half-typed date
 * the picker refuses. A field the admin has started typing in is invalid, not
 * missing.
 */
export function isDateMissing(date: string | null, dateValidationError: string | null): boolean {
  return date === null && dateValidationError === null;
}

/**
 * The visible reason a confirm/apply control stays disabled, or null once
 * the date is valid and nothing is pending. `pendingReason` is the caller's
 * own in-flight copy ("Guardando…", "Aplicando la fecha…", …) — everything
 * else about the rule is shared and must not drift between the batch bar and
 * the row-level date dialogs.
 */
export function getCoefficientDateDisabledReason(
  date: string | null,
  dateValidationError: string | null,
  isPending: boolean,
  pendingReason: string,
): string | null {
  if (isDateMissing(date, dateValidationError)) return "Selecciona una fecha";
  if (!isCoefficientDateValid(date, dateValidationError)) return "La fecha no puede ser futura ni inválida";
  if (isPending) return pendingReason;
  return null;
}

/**
 * Whether a date dialog's field differs from the date it opened with: closing
 * it then asks before discarding (UI-OVL-003). A half-typed date differs from
 * any day.
 */
export function dateChanged(selected: string | null, initial: string | null, dateValidationError: string | null = null): boolean {
  if (selected === null && dateValidationError !== null) return true;
  return selected !== initial;
}
