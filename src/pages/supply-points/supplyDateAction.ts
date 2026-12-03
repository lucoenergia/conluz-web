import type { RestErrorDetailCode } from "../../api/models";
import { getFirstApiErrorCode, getFirstApiErrorMessage } from "../../errors/apiErrorCatalogue";

/**
 * Helpers shared by the supply's dated actions -- the transfer (UI-SUP-027)
 * and the status changes (#472): each sends a day that is today or earlier in
 * the app's time zone, and shows a refused day on its own input.
 */

/** Said on the date input when it holds no valid day. */
export const INVALID_DATE_MESSAGE = "Indica una fecha válida.";

/**
 * Why the date cannot be sent, or null when it can: an empty or invalid day,
 * or one later than `today` (both YYYY-MM-DD in the app's time zone).
 */
export function dateProblemOf(date: string | null, today: string, laterMessage: string): string | null {
  if (date === null) return INVALID_DATE_MESSAGE;
  if (date > today) return laterMessage;
  return null;
}

/** A refusal shown on one input, or on the form when it names none. */
export type FieldRefusal<F extends string> = { field: F; message: string } | { form: string };

/**
 * Where a refusal is shown: on the input whose codes include its code, with the
 * catalogue text, or on the form with `generic`.
 */
export function fieldRefusalOf<F extends string>(
  error: unknown,
  codesByField: Readonly<Record<F, readonly RestErrorDetailCode[]>>,
  generic: string,
): FieldRefusal<F> {
  const code = getFirstApiErrorCode(error);
  if (code) {
    for (const field of Object.keys(codesByField) as F[]) {
      if (codesByField[field].includes(code)) return { field, message: getFirstApiErrorMessage(error, generic) };
    }
  }
  return { form: generic };
}

/**
 * Focuses a date picker inside `container`. The picker's field is a row of
 * spinbuttons, one per section; the first is where typing a date starts.
 */
export function focusDateField(container: HTMLElement | null): void {
  container?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus();
}
