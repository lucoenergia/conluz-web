# UI spec document — API errors

| | |
| --- | --- |
| **Prefix** | `UI-ERR` |
| **Status** | Active |
| **Routes** | Every screen that shows the message of an API error detail |
| **Roles** | Any caller |
| **Domain rules** | `lucoenergia/conluz`: PLT-002, API-003, API-004, SUP-014, SUP-015, SUP-019, SUP-020, PLT-006, SHA-021, EPR-001 |
| **Design reference** | n/a |
| **Last reviewed against code** | #472 |

## Purpose

Tell the user why a request was refused in the app's own words and register, and where they can fix
it. The catalogue in `src/errors/apiErrorCatalogue.ts` holds the app's text for each error code it
maps; the server's message is only the fallback for the codes it does not.

Screens that word a code their own way, such as the member invitation actions or the import rows
of UI-MBR-023 and UI-SUP-008, are covered by the exception in UI-ERR-001. UI-SUP-009 applies
UI-ERR-001 and UI-ERR-002 to the supply forms. A too-long value in an import row is worded by the
import's own rules (UI-SUP-022, UI-MBR-046).

This document covers only the rules #232, #324, #253, #378, #411, #463 and #472 introduced, and
#358's exception to UI-ERR-003.

## Rules

### UI-ERR-001 — A code in the catalogue is shown with the catalogue's text

- **Status:** Active
- **Rule:** When the UI shows the message of an API error detail whose code has a catalogue entry, it
  MUST NOT show the server's message. It MUST show the catalogue's text, unless the screen words that
  code with its own text.
- **Rationale:** The app owns its wording and register; the server's text is a fallback, not copy.
- **Implements:** n/a
- **Source:** #232

### UI-ERR-002 — A code about one input is shown on that input

- **Status:** Active
- **Rule:** When an API error detail whose code has a catalogue entry refers to exactly one input of
  the form that sent the request — the input the code names, or the one named by its `field` param —
  the UI MUST show the message as an error on that input and MUST keep every value the user typed.
- **Rationale:** The user must see what to fix where they fix it, without retyping.
- **Implements:** n/a
- **Source:** #232

### UI-ERR-003 — A code outside the catalogue is shown with the server's message

- **Status:** Active
- **Rule:** When the UI shows the message of an API error detail whose code has no catalogue entry,
  it MUST show the server's message, unless the screen's own rule words such a refusal with a
  message of its own (UI-MBR-044).
- **Rationale:** An unmapped code still carries the reason the request was refused, and the server's
  message is the only text that states it. A screen that checks every input before sending can
  word what is left itself.
- **Implements:** n/a
- **Source:** #232; changed in #358 (the investment editor's exception)

### UI-ERR-004 — Every energy metrics period code has a catalogue entry

- **Status:** Active
- **Rule:** Every `ENERGY_METRICS_PERIOD_*` code MUST have a catalogue entry.
- **Rationale:** The client translates by code; without an entry, UI-ERR-003 would show the
  server's English message.
- **Implements:** n/a
- **Source:** #324, lucoenergia/conluz#409

### UI-ERR-005 — `SUPPLY_ALREADY_HAS_PLANT` has a catalogue entry

- **Status:** Active
- **Rule:**
  - `SUPPLY_ALREADY_HAS_PLANT` MUST have a catalogue entry, which takes no params: "Este punto de
    suministro ya pertenece a otra planta."
  - The plant create and edit forms MUST show a refusal's error detail by UI-ERR-001 and UI-ERR-003,
    and their own generic text when the refusal carries none.
- **Rationale:** The client translates by code; without an entry, a community admin who picks a
  supply that already belongs to another plant would read the server's English message (UI-ERR-003).
  The forms showed one generic text for every refusal, which never says that this one cannot be
  retried.
- **Implements:** PLT-002
- **Source:** #253, lucoenergia/conluz#411

### UI-ERR-006 — The too-long period refusal states the limit it carries

- **Status:** Active
- **Rule:**
  - When `params.amount` is a whole number from 1 up (the contract's string, or a number) and
    `params.unit` is `MONTHS` or `DAYS`, the `ENERGY_METRICS_PERIOD_TOO_LONG` entry MUST read "El
    periodo puede abarcar como máximo {amount} {meses|días}.", with "1 mes" and "1 día" singular.
  - Without params, or with an amount or unit it cannot read, the entry MUST read "El periodo es
    demasiado largo.".
  - The server's message MUST never be shown for this code.
- **Rationale:** One code carries two limits: 24 months on most operations, and 31 days on the
  hourly series. A fixed limit in the text would be wrong for one of them. A sentence without a
  limit is less useful than one with the right limit, but never misleading.
- **Implements:** EPR-005 (lucoenergia/conluz#545, #546), under which the refusal carries the limit
  it enforces.
- **Source:** #378, lucoenergia/conluz#546

### UI-ERR-007 — The too-long value refusal states the limit and the length it carries

- **Status:** Active
- **Rule:**
  - `FIELD_TOO_LONG` MUST have a catalogue entry that states the `maxLength` and `n` it carries,
    when both are whole numbers from 1 up (the contract's strings, or numbers): "La dirección puede
    tener como máximo {maxLength} caracteres. Ahora tiene {n}." when `field` is `address`, and
    "Este campo puede tener como máximo {maxLength} caracteres. Ahora tiene {n}." otherwise.
  - Without readable params, it MUST read "El texto es demasiado largo.".
  - The supply, plant, community, member record and member registration forms MUST show it on the
    address input when `field` is `address` (UI-ERR-002), and MUST clear it when the address is
    edited. The supply, plant and community forms MUST also move focus to that input, as they do for
    the other refusals they place on an input; the member forms place theirs without moving focus.
- **Rationale:** The backend answers every length violation with this one code, so the text cannot
  hold a fixed limit: the user needs the limit and how far over it they are. The address is the
  only field that sends it today, and naming it says what to shorten.
- **Implements:** API-003, API-004
- **Source:** #411, lucoenergia/conluz#574

### UI-ERR-008 — The too-large file refusal states the limit it carries

- **Status:** Active
- **Rule:**
  - When `params.maxFileSizeBytes` is a whole number from 1 up (the contract's string, or a
    number), the `REQUEST_PAYLOAD_TOO_LARGE` entry MUST read "El fichero es demasiado grande: puede
    ocupar como máximo {n} MB.", with {n} the limit in MB of 1024 × 1024 bytes and at most one
    decimal.
  - Without params, or with a limit it cannot read, the entry MUST read "El fichero es demasiado
    grande.".
  - The limit MUST NOT be written into the text: it comes only from the refusal.
  - The server's message MUST never be shown for this code.
- **Rationale:** The limit is the server's configuration and can change without a web release; a
  fixed limit in the text could be wrong. A sentence without a limit is less useful than one with
  the right limit, but never misleading. The code is shared by every upload.
- **Implements:** n/a
- **Source:** #463, lucoenergia/conluz#643

### UI-ERR-009 — The supply status codes, and their effects on plants and coefficients, have catalogue entries

- **Status:** Active
- **Rule:** Each of these codes MUST have a catalogue entry, its dates as dd/mm/aaaa. Exclusive
  ends (`validTo`, `outTo`: the first day outside the period, EPR-001) are shown as the last day
  included, the day before:
  - `SUPPLY_STATUS_DATE_IN_FUTURE`: "La fecha no puede ser posterior a hoy."
  - `SUPPLY_STATUS_DATE_BEFORE_PREVIOUS`: "La fecha no puede ser anterior a la del cambio de estado
    anterior del punto."
  - `SUPPLY_ALREADY_DISABLED`: "Este punto ya está dado de baja."
  - `SUPPLY_ALREADY_ENABLED`: "Este punto ya está activo."
  - `SUPPLY_STATUS_CHANGE_NOT_FOUND`: "Este punto no tiene ningún cambio de estado que corregir."
  - `SUPPLY_OUT_PERIOD_OVERLAPS_PARTITION_COEFFICIENT`: "El punto tiene un coeficiente mayor que 0
    en un acuerdo de reparto entre el {validFrom} y el {validTo − 1 día}. Sácalo del reparto con un
    nuevo acuerdo, o elige una fecha posterior a ese periodo.", with "desde el {validFrom},
    sin fecha de fin" when `validTo` is null, and no period without a readable `validFrom`.
  - `SUPPLY_DISABLED`: "Este punto de suministro está dado de baja, así que no puede tener una
    planta." The plant create and edit forms MUST show it on the supply input, which takes focus
    (UI-ERR-002).
  - `SUPPLY_OUT_OF_COMMUNITY`: "{CUPS}: el punto está fuera de la comunidad entre el {outFrom} y el
    {outTo − 1 día}, así que no puede recibir un coeficiente mayor que 0.", a null `outFrom` read as
    "desde siempre" and a null `outTo` as "sin fecha de fin" ("desde el {outFrom}, sin fecha de
    fin", "desde siempre hasta el {outTo − 1 día}", "desde siempre, sin fecha de fin"); without `cups`, the
    sentence alone. The coefficient date flow shows it on the row it names, and its preview and the
    coefficient dialogs in their lists of refusals.
  - `SUPPLY_HAS_PLANTS` keeps the deletion's text (UI-SUP-004); the status overlay words it its own
    way (UI-SUP-039).
- **Rationale:** The client translates by code; without an entry, UI-ERR-003 would show the
  server's English message. A coefficient refused for its supply's out period may be one the request
  did not name, so its text names the CUPS itself. "entre el A y el B" reads B as included: shown
  raw, an exclusive end would send an admin to pick the day after `validTo`, which is already a
  valid date, and lose a day of figures.
- **Implements:** SUP-014, SUP-015, SUP-019, PLT-006, SHA-021, EPR-001
- **Source:** #472, lucoenergia/conluz#647, lucoenergia/conluz#649

## States

| State | Rendered |
| --- | --- |
| Error, code in the catalogue | The catalogue's text, or the screen's own text for that code, where the screen shows errors or on the input the code refers to |
| Error, code not in the catalogue | The server's message, where the screen shows errors |
