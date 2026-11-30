import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import { todayInAppTimeZone } from "../../utils/zonedTime";

/**
 * Whether a coefficient date field holds a usable value: present, a valid
 * date, not after today in the app's time zone (the backend's "today"), and
 * free of any picker-reported error. The
 * `dateValidationError` check exists because typed text can momentarily
 * satisfy `isValid()`/`isAfter()` while MUI's own `onError` still flags it —
 * `maxDate` alone isn't trusted to catch everything a user can type.
 */
export function isCoefficientDateValid(date: Dayjs | null, dateValidationError: string | null): boolean {
  return date !== null && date.isValid() && !date.isAfter(dayjs(todayInAppTimeZone()), "day") && dateValidationError === null;
}

/**
 * The visible reason a confirm/apply control stays disabled, or null once
 * the date is valid and nothing is pending. `pendingReason` is the caller's
 * own in-flight copy ("Guardando…", "Aplicando la fecha…", …) — everything
 * else about the rule is shared and must not drift between the batch bar and
 * the row-level date dialogs.
 */
export function getCoefficientDateDisabledReason(
  date: Dayjs | null,
  dateValidationError: string | null,
  isPending: boolean,
  pendingReason: string,
): string | null {
  if (!date) return "Selecciona una fecha";
  if (!isCoefficientDateValid(date, dateValidationError)) return "La fecha no puede ser futura ni inválida";
  if (isPending) return pendingReason;
  return null;
}

/**
 * Whether a date dialog's field differs from the date it opened with, by
 * calendar day: closing it then asks before discarding (UI-OVL-003).
 */
export function dateChanged(selected: Dayjs | null, initial: Dayjs | null): boolean {
  if (selected === null || initial === null) return selected !== initial;
  return !selected.isSame(initial, "day");
}
