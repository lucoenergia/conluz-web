# UI spec document — Formatting of figures, dates and chart labels, and the days the app reads and sends

| | |
| --- | --- |
| **Prefix** | `UI-FMT` |
| **Status** | Active |
| **Routes** | Every route that shows a figure with a unit, a date or a time chart: `/`, `/plants`, `/plants/:plantId`, `/supply-points`, `/supply-points/:supplyPointId`, `/historical-analysis`, the sharing agreement screens, and every screen with a date picker |
| **Roles** | Every signed-in caller |
| **Domain rules** | n/a |
| **Design reference** | n/a |
| **Last reviewed against code** | #461 |

## Purpose

Show every figure, date and chart label the same way, wherever it appears and whatever device reads
it: Spanish number formatting with a decimal comma, one spacing between a value and its unit, and the
community's local time rather than the device's. The subject is how values are written, not which
values a screen shows. The same holds for the days the app reads and sends: "today" is the
community's, a local date is never read as an instant nor an instant as a local date, and a day the
admin picks goes out as the day picked.

## Rules

### UI-FMT-001 — Figures with units go through the shared formatters

- **Status:** Active
- **Rule:** A numeric value displayed with a unit (kWh, kW, %, €, €/kWh) MUST be formatted through the
  shared formatting helpers in `src/utils/` (`formatKilowattHours`, `formatAverageKilowattHours`,
  `formatKilowatts`, `formatPercentage`, `formatEuros`, `formatEurosPerKilowattHour`). Components MUST
  NOT format a displayed figure with `toFixed` or by interpolating the raw number. This includes chart
  axis labels and tooltips. A figure whose unit is stated once for its column, in a table header,
  MUST be formatted through the amount helpers (`formatKilowattHourAmount`,
  `formatAverageKilowattHourAmount`, `formatEuroAmount`), which write the number exactly as the
  unit-bearing helpers do, without the unit: an hourly average too small to show reads "menos de
  0,01", as "menos de 0,01 kWh" does with its unit.
- **Rationale:** One formatting path keeps the decimal separator, the precision and the unit spacing
  consistent: a figure built by hand rendered "12.57 kWh" where the shared formatter writes "12,57 kWh". It is
  also the single place to make locale-aware later. A helper's input scale is part of its contract:
  `formatPercentage` takes a 0–1 share, so a caller holding a 0–100 number divides it first. A bare
  figure written by hand would drift from the same figure written with its unit elsewhere on the
  page.
- **Implements:** n/a
- **Source:** #255, #361, #425

### UI-FMT-002 — Dates and chart time labels are in the app time zone

- **Status:** Active
- **Rule:** A displayed date, and a chart label for an hour, day, month or year, that is computed from
  an instant MUST be computed in `APP_TIME_ZONE` (`src/utils/formatCalendarDate.ts`), never in the
  device time zone. The same holds for a grouping that decides which day, month or year an instant
  belongs to. A local calendar date or local time the API sends without an offset is displayed as the
  date or time it names, with no time-zone conversion.
- **Rationale:** Community energy data is defined in the community's local time. Read in the device's
  zone, an instant near midnight lands on another day, a New Year's instant in another year, and an
  hourly chart is shifted, which makes it misleading. A value with no offset already names the
  community's local date or time, so converting it would move it instead.
- **Implements:** n/a
- **Source:** #255

### UI-FMT-003 — Each bar of an hourly chart carries its own hour

- **Status:** Active
- **Rule:** Each bar of an hourly chart MUST be labelled with the hour of its own data point, as the
  data point states it. A label MUST NOT be derived from the bar's position.
- **Rationale:** A day view where every bar shows the same hour cannot be read.
- **Implements:** n/a
- **Source:** #255

### UI-FMT-004 — "Today" and "now" are read in the app time zone

- **Status:** Active
- **Rule:** "Today" and "now" MUST be read in the application time zone through
  `src/utils/zonedTime.ts` (`todayInAppTimeZone`, `currentYearInAppTimeZone`, `nowInstant`). Any
  other module MUST NOT read the device clock: `dayjs()`, `new Date()` with no argument and
  `Date.now()` appear only there. Test files are exempt.
- **Rationale:** The backend validates dates in Madrid; the device's zone must never decide a day. A
  device behind Madrid refused Madrid's today after midnight there, and a device ahead of it accepted
  a day the backend then refused. The `conluz/no-device-clock` lint rule enforces the single reader.
- **Implements:** n/a
- **Source:** #461

### UI-FMT-005 — Local dates and instants each have their own formatter

- **Status:** Active
- **Rule:** A `format: date` value MUST be displayed with `formatLocalDate`, and an instant
  (`format: date-time`) with `formatCalendarDate`. Each rejects the other kind: in development and
  tests it throws; in production it logs the misuse and renders what it rendered before.
- **Rationale:** Local dates and instants are different types; mixing them shifts days. A local date
  read as an instant came out right only because UTC midnight falls on the same day in Madrid.
- **Implements:** n/a
- **Source:** #461

### UI-FMT-006 — A day the backend validates is picked with the shared picker

- **Status:** Active
- **Rule:** A date the backend validates MUST be picked with the shared picker (`AppDatePicker`,
  `src/components/AppDatePicker`), which works in "YYYY-MM-DD" and limits the future to Madrid's
  today. Any other day the app sends goes through it too, without the limit. A day MUST be sent as
  the "YYYY-MM-DD" picked, never converted through an instant; a stored instant MUST open in the
  picker as the day it falls on in Madrid. Only `AppDatePicker`, `CustomRangePicker` (a period to
  read) and the theme may import `@mui/x-date-pickers`.
- **Rationale:** One place encodes the time zone rules for every picker. Each dialog that built its
  own computed "today" from the device; the plant form sent its date as an instant, which the backend
  stored as the day before.
- **Implements:** n/a
- **Source:** #461

## States

Not applicable: these rules govern how values are written in every state of every screen that
shows them.

## Accepted exceptions

| Exception | Reason | Expires when | Source |
| --- | --- | --- | --- |
| The literal "100,0000 %" in the sharing agreement sentences (`sharingAgreementLifecycle.ts`, `sharingAgreementGapMessage.ts`) | Out of scope of #255. The literal already renders in the shared formatter's form. | #<issue> routes it through `formatPercentage` | #255 |
| `src/design-system/ConluzProvider.tsx` imports `@mui/x-date-pickers` (UI-FMT-006) | It mounts the date-picker locale for the Storybook catalogue and the Claude Design harness, which render outside `src/main.tsx`; it picks no day, and an import restriction keeps the app from importing it | `src/main.tsx` and the preview harness share one providers module, so pickers are imported in one place only | #446 |
