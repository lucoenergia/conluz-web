// Backend instants (validFrom, uploadedAt, createdAt, ...) are always
// Instant/UTC on the wire ("...Z" — Jackson never emits a preserved local
// offset for java.time.Instant). They're produced from a LocalDate via
// `appliedOn.atStartOfDay(zoneId).toInstant()` with `conluz.time.zone.id`
// = Europe/Madrid (see CoefficientActivationServiceImpl in the backend), so
// e.g. Madrid midnight on the 10th is genuinely "2026-09-09T22:00:00Z" on
// the wire. Trusting the raw YYYY-MM-DD prefix (the previous approach here)
// silently reads that as the 9th. Reinterpreting the instant in
// Europe/Madrid recovers the calendar day the backend actually meant.
export const APP_TIME_ZONE = "Europe/Madrid";

const LOCAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * A formatter given the other kind of date (UI-FMT-005): a local date where
 * an instant belongs, or the reverse. In development and tests it throws, so
 * the test of the screen that misuses it fails; in production it is logged
 * and the formatter goes on as it always did, so the screen never breaks.
 */
function misusedFormatter(message: string): void {
  if (!import.meta.env.PROD) throw new Error(message);
  console.error(message);
}

/**
 * Formats an ISO date-time string as a calendar date in the app's timezone
 * (Europe/Madrid), matching the zone the backend derived the instant from.
 * An instant only (`format: date-time`): a local date goes through
 * `formatLocalDate` (UI-FMT-005).
 */
export function formatCalendarDate(isoDateTime: string | undefined, options?: Intl.DateTimeFormatOptions): string {
  if (!isoDateTime) return "-";
  if (LOCAL_DATE.test(isoDateTime)) {
    misusedFormatter(`formatCalendarDate got a local date, "${isoDateTime}": format it with formatLocalDate (UI-FMT-005).`);
  }

  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("es-ES", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: APP_TIME_ZONE,
    ...options,
  });
}

/**
 * Formats a local calendar date as the API writes it (`format: date`,
 * "2026-03-01") in the same long form as `formatCalendarDate`. A local date
 * names a day, not an instant, so no time zone may move it: the day is read
 * from the text and formatted in UTC, where it was built. Any other shape
 * renders "-"; an instant (`format: date-time`) is a misuse, and goes
 * through `formatCalendarDate` (UI-FMT-005).
 */
export function formatLocalDate(localDate: string | null | undefined, options?: Intl.DateTimeFormatOptions): string {
  if (localDate?.includes("T")) {
    misusedFormatter(`formatLocalDate got an instant, "${localDate}": format it with formatCalendarDate (UI-FMT-005).`);
  }
  const match = localDate ? LOCAL_DATE.exec(localDate) : null;
  if (!match) return "-";

  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return "-";

  return date.toLocaleDateString("es-ES", {
    year: "numeric",
    month: "long",
    day: "numeric",
    ...options,
    timeZone: "UTC",
  });
}

/**
 * Short form — "20 abr 2024". For the detail headers, where dates sit in a
 * key-fact strip cell and in a four-column grid and the long form ("20 de abril
 * de 2024") wraps or truncates.
 */
export const SHORT_CALENDAR_DATE: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
};

/**
 * Numeric form -- "15/07/2026". For a supply's status dates, in its label and
 * in the messages and refusals about its status (#472).
 */
export const NUMERIC_CALENDAR_DATE: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
};

const TIME_OF_DAY = new Intl.DateTimeFormat("es-ES", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: APP_TIME_ZONE,
});

/**
 * Formats an ISO instant as the time of day in the app's timezone
 * (Europe/Madrid), never the device's: "00:30". For chart labels built from
 * instants; an hour that is already local is `formatHourOfDay`'s job.
 */
export function formatTimeOfDay(isoInstant: string | undefined): string {
  if (!isoInstant) return "-";

  const date = new Date(isoInstant);
  if (Number.isNaN(date.getTime())) return "-";

  return TIME_OF_DAY.format(date);
}
