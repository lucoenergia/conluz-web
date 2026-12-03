# UI spec document — Supplies

| | |
| --- | --- |
| **Prefix** | `UI-SUP` |
| **Status** | Active |
| **Routes** | `/supply-points`, `/supply-points?personId=…` (a member's supplies), `/supply-points/:supplyPointId`; creating and editing a supply open in the shared overlay over the list, and changing its holder or its status over the list or the detail page |
| **Roles** | Any member of the active community reads them. Deleting: a caller to whom the supply reports `canDelete`. Creating and importing, and seeing each supply's owner in the list: a caller to whom the active community reports `canManage`. Editing, and "Dar de baja", "Reactivar" and correcting the date of its last status change: a caller to whom the supply reports `canEdit`. Changing its holder: a caller to whom the supply reports `canTransferOwnership`. Uploading its hourly curve: a caller to whom the supply reports `canImportHourlyCurve`. The supply's figures, the "En este punto" summary and downloading its hourly Datadis curve: a caller to whom the supply reports `canRead`, disabled supplies included; "Ver análisis completo" the same, except for a supply disabled with no `statusEffectiveDate` (UI-SUP-015) |
| **Domain rules** | `lucoenergia/conluz`: SUP-001, SUP-002, SUP-004, SUP-005, SUP-006, SUP-007, SUP-008, SUP-009, SUP-010, MEM-026, EPR-003, SEM-001 (lucoenergia/conluz#408); DCX-003, DCX-005 (lucoenergia/conluz#636), DCX-006, DCX-007, DCX-008 (lucoenergia/conluz#640); HCU-001, HCU-002 (lucoenergia/conluz#643); SUP-013 to SUP-021 (lucoenergia/conluz#647, lucoenergia/conluz#649), SUP-022, SUP-023 (lucoenergia/conluz#656), ADR-0007, ADR-0008 |
| **Design reference** | Design system: `ResponsiveRecordList`, `ListTable`, `RecordList`, `FilterChipsBar` (the list; its shared rules are `record-lists.md`); the detail page's latest published month reuses `src/components/EnergyFigures/` (`PeriodHeader`, `PeriodUsageCard`, `PeriodTotals`), as the historical analysis page does; the "En este punto" summary reuses `DetailSummary` and `SummaryRow` (`src/components/DetailSummary/`), as the plant's "En esta planta" does, and the "Curva horaria" section `DetailSection`; its download opens in the shared `ResponsiveOverlay` with `MonthField`, and its upload in the same overlay; the status actions open `SupplyStatusOverlay`, on the same overlay, with `AppDatePicker` |
| **Last reviewed against code** | #474 |

## Purpose

Let a community admin delete a supply that nothing in the community depends on, and tell them how
to stop using one that something does. Deleting a member who owns supplies needs their supplies
deleted first (UI-MBR-015), so this is the step that makes that possible.

Let a community admin import a community's supplies from a CSV file with the same dialog as the
member import, the step that follows it during onboarding, and correct a supply refused for its
CUPS or its owner on the input concerned. Offer as owner only someone the backend accepts: a member
of the active community. Show a supply without a name by something that recognises it. Create and
edit a supply without leaving the list, and save it once however often the form is sent.

List a community's supplies, or one member's, with only what the supply itself says: how it is
named, its CUPS, its owner for whoever manages the community, whether a plant produces onto it, and
whether it has left the community.

Let a community admin make another member of the community a supply's holder, for example when
the holder changes at the distributor, saying beforehand what the change does to the history, to
the previous holder and to the data that keeps arriving. A member who owns supplies cannot be
removed (UI-MBR-015), so this is the other step that makes removing them possible.

Make the supply detail page the supply's record: what it is, its coefficients, and what it used and
saved in its latest published month, with the same figures the historical analysis page shows for
it, and a way into that page for whoever may read them. Lead to each of its sections from the top
of the page, since on a phone the sections below the first are otherwise not seen, and let whoever
may read the supply's figures take its raw hourly Datadis curve, a month at a time, to a spreadsheet.
Let a community admin upload the hours Datadis does not serve from a file downloaded from the
distributor, knowing beforehand which files are accepted, why a file was refused, and what was
stored.

Let a community admin record the day a supply left its community or rejoined it, and correct that
day, since a member's and the community's figures count a supply only while it is in its community;
show since when a supply is out; and, after a deletion that could not remove all of the supply's
data, tell them which data remains and that only support can remove it.

This document covers only the rules #290, #302, #324, #339, #348, #252, #388, #372, #411, #416,
#423, #457, #463 and #472 introduced.

## Rules

### UI-SUP-001 — Deletion is offered only from the supply's own `canDelete`

- **Status:** Active
- **Rule:**
  - "Eliminar punto de suministro" MUST be offered on a supply's row menu, in the community's
    supply list and in a member's supplies, and on the supply detail page, only when that
    supply's `capabilities.canDelete` is `true`.
  - A `canDelete` absent from the payload MUST count as `false`.
  - On the row menu, "Eliminar punto de suministro" goes last, below a divider, in the error colour.
- **Rationale:** The backend answers per supply who may delete it. A backend that predates the
  endpoint does not report the capability, and offering the action there would send a request the
  backend cannot answer.
- **Implements:** SUP-001
- **Source:** #290, lucoenergia/conluz#412; #348 (the card menu became a row menu, behaviour unchanged)

### UI-SUP-002 — The confirmation names what is deleted, and dismissing it sends nothing

- **Status:** Active
- **Rule:**
  - "Eliminar punto de suministro" MUST open a confirmation before any request is sent.
  - The confirmation MUST name the supply's CUPS, its name when it has one, and its owner, and say
    that the deletion cannot be undone.
  - It MUST also say that the supply's consumption and production data are deleted and cannot be
    recovered, and that Datadis data can only be synced again within its two-year window:
    "También se borrarán sus datos de consumo y de producción (Datadis y Shelly). No se pueden
    recuperar: los de Datadis solo se pueden volver a sincronizar si tienen menos de dos años."
    Shelly is named only as UI-INT-015 allows; otherwise the parenthesis reads "(Datadis)".
  - Cancelling or dismissing the confirmation MUST send nothing.
- **Rationale:** The deletion cannot be undone, and the CUPS alone is hard to recognise; the owner
  is who the admin is usually acting for (UI-MBR-015). Its measurements are purged with it
  (ADR-0008), and only the Datadis ones, within Datadis' two years, can be brought back.
- **Implements:** SUP-022
- **Source:** #290; #472 (the measurements line, lucoenergia/conluz#656)

### UI-SUP-003 — A deleted supply disappears from every read that showed it

- **Status:** Active
- **Rule:**
  - After a successful deletion, every read that names or counts the supply MUST be refreshed:
    the community's supply list, its owner's supplies, the communities' supply count, and the
    owner's energy metrics.
  - The supply's own detail MUST NOT be refetched. It is dropped where no screen reads it.
  - From the detail page, the screen MUST return to the supply list.
  - A success message MUST name the deleted supply's CUPS.
- **Rationale:** A supply left in a list after its deletion would offer actions that can only fail.
  Refetching the detail of a deleted supply can only answer 404.
- **Implements:** n/a
- **Source:** #290

### UI-SUP-004 — A refused deletion says why, and the supply stays

- **Status:** Active
- **Rule:**
  - A deletion refused with `SUPPLY_HAS_PLANTS` or `SUPPLY_HAS_PARTITION_COEFFICIENTS` MUST say why,
    and what to do instead:
    - `SUPPLY_HAS_PLANTS`: "No puedes eliminar este punto de suministro porque tiene una planta
      asociada. Mueve la planta a otro punto o elimínala antes."
    - `SUPPLY_HAS_PARTITION_COEFFICIENTS`: "No puedes eliminar este punto de suministro porque forma
      parte de un acuerdo de reparto. Si quieres dejar de usarlo, dalo de baja con «Dar de baja» en
      su menú."
  - A 403 MUST say the caller has no permission to delete the supply.
  - A 404 MUST say the supply no longer exists, and MUST refresh the reads that showed it, as
    UI-SUP-003 does. From the detail page, the screen returns to the supply list.
  - Any other failure MUST show a generic message.
  - After any refusal other than a 404 the supply MUST stay where it is.
- **Rationale:** A plant or a sharing agreement's coefficients keep the supply in use, and the
  backend keeps them as the community's records. Giving the supply its baja stops counting it and
  keeps them, but a plant's own supply cannot be given its baja (SUP-020), so the plant has to be
  moved or deleted first. A 404 means somebody else already deleted the supply, so the screen is
  stale.
- **Implements:** SUP-001, SUP-020
- **Source:** #290, lucoenergia/conluz#412; #348 (the card menu became a row menu, behaviour
  unchanged); #472 (what each code recommends, lucoenergia/conluz#647)

### UI-SUP-005 — The owner shown is their record in the supply's community

- **Status:** Active
- **Rule:**
  - The supply detail's "Propietario", the edit form's "Propietario" and the deletion
    confirmation's owner (UI-SUP-002) MUST be the full name of the supply's `ownerRecord`: the
    owner's member record in the supply's community. The supply's `user` carries the owner's id
    only.
  - The edit form's "Propietario" MUST be a read-only field (UI-FRM-003), never a selector. The
    detail and the deletion confirmation are unchanged.
  - When `ownerRecord` is null — the supply has no owner, or its owner has no membership in its
    community — the detail and the edit form MUST show no owner ("-") and the confirmation MUST
    name none.
- **Rationale:** One person may own supplies in several communities, each with its own record of
  them; the supply's community is the one whose record applies. Without a record there is nothing
  the community may show, and falling back to the account would disclose it. The edit form used to
  resolve the owner against the user listing instead (#388).
- **Implements:** MEM-026
- **Source:** #302, lucoenergia/conluz#448; #388 (extended to the edit form); #416 (the edit form's
  owner uses the shared read-only presentation)

### UI-SUP-006 — A consumption period that has not started yet is shown as empty

- **Status:** Removed (#252: the supply detail page no longer asks for a period of its own; its
  figures are the latest published month, which the server resolves, UI-SUP-014)
- **Rule:** On the supply detail page, a consumption refusal with
  `ENERGY_METRICS_PERIOD_START_IN_FUTURE` MUST be shown as an empty period, not as a load failure.
  Any other error MUST still be shown as a load failure. The page MUST decide by the error detail's
  code, never by the HTTP status or the message.
- **Rationale:** Under EPR-003 a period that has not started is refused; for the current month or
  year in its first hour, or a custom range starting later, that is "nothing yet", not a fault.
- **Implements:** EPR-003
- **Source:** #324, lucoenergia/conluz#409; removed in #252

### UI-SUP-007 — The supply import explains its columns and what it requires, in the member import's dialog

- **Status:** Active
- **Rule:**
  - The supply import MUST use the member import's dialog (UI-MBR-019, UI-MBR-020, UI-MBR-021):
    the community header, an info note, a column guide, a template download, and Cancelar and
    Importar.
  - The column guide MUST list `code`, `address` and `personalId` as required and `addressRef` and
    `name` as optional, in that order, each with a description and an example.
  - The template MUST be `plantilla-puntos-de-suministro.csv` and hold only the header line, in the
    member template's format (UTF-8 byte order mark, `;`, CRLF).
  - The note MUST say that each owner must already be a member of the community, so members are
    imported first; which Excel formats work; the 1000-row limit; and that importing the same file
    again is safe.
  - While the import runs, the dialog MUST NOT close.
- **Rationale:** The two imports are one onboarding task done one after the other, so the admin
  learns one pattern. An owner who is not a member yet is the most likely cause of a failed row, so
  the note says so before the file is sent.
- **Implements:** SUP-005, SUP-002
- **Source:** #339, lucoenergia/conluz#532

### UI-SUP-008 — A refused file is one notice; failed rows are listed by line, worded from their code

- **Status:** Active
- **Rule:**
  - A file refused as a whole with a `SUPPLY_IMPORT_*` code MUST keep the dialog on the guide, with
    the file still chosen, and show one error naming the cause (with the headers or the limit from
    `params`) and that no supply was created. Any other failure MUST say only that the import failed.
  - A result MUST show how many supplies were created and how many rows failed, and offer
    "Importar otro archivo" and "Cerrar".
  - Each failed row MUST be listed as "Línea L: <reason>". The reason MUST be built from the row's
    `code` and `errors`, by column and constraint. Only a code or a constraint the app does not know
    MAY fall back to the row's `message`.
  - Once the import has answered with a result, the supply list MUST be refreshed.
- **Rationale:** Line numbers let the admin fix the file. Text built by the client keeps the
  wording consistent with the rest of the app and translatable. A newer backend may add codes or
  constraints, and its message is better than none.
- **Implements:** SUP-005, SUP-006, SUP-007
- **Source:** #339, lucoenergia/conluz#532

### UI-SUP-022 — A row refused for a too-long value states the limit and the length

- **Status:** Active
- **Rule:**
  - A failed supply import row with constraint `FIELD_TOO_LONG` MUST name its column and state the
    `maxLength` and `n` it carries: "<Columna>: puede tener como máximo {maxLength} caracteres;
    tiene {n}.".
  - Without readable params, it MUST read "<Columna>: el texto es demasiado largo.", never the row's
    `message`.
- **Rationale:** The backend uses one generic code for every length limit, so the admin needs the
  limit and the length to fix the file. The constraint is a known one now, so it is worded by the
  app like the others (UI-SUP-008), with or without its params.
- **Implements:** API-004
- **Source:** #411, lucoenergia/conluz#574

### UI-SUP-009 — A supply refused for its CUPS or its owner is corrected on that input

- **Status:** Active
- **Rule:**
  - A supply create or edit refused with `SUPPLY_CUPS_INVALID`, `SUPPLY_ALREADY_EXISTS` or
    `SUPPLY_REGISTERED_IN_ANOTHER_COMMUNITY` MUST keep the form's overlay open with the values typed,
    show the catalogue text on the CUPS input, and move focus to the CUPS input.
  - A create refused with `SUPPLY_OWNER_NOT_FOUND` MUST do the same on the owner input
    ("Propietario"). The edit form cannot change the owner and sends none, so the code does not
    reach it: the owner changes only through the transfer overlay (UI-SUP-024), where the code shows
    on the picker (UI-SUP-027).
  - A refusal with `FIELD_TOO_LONG` on the address MUST do the same on the address input
    (UI-ERR-007).
  - Any other refusal MUST keep the generic message, and MUST keep the overlay open with the values
    typed.
- **Rationale:** The admin can fix these, and "try later" hides the cause. Focus goes to the input
  to fix: the inputs were read-only while the save ran (UI-SUP-021), and on a phone the refused
  input may sit outside the sheet's visible part.
- **Implements:** SUP-002, SUP-006, SUP-007
- **Source:** #339, lucoenergia/conluz#532; changed in #372 (the form moved into the overlay; focus
  on the refused input); changed in #411 (a too-long address on the address input); changed in #423
  (the owner changes only through the transfer)

### UI-SUP-010 — A supply is named by its name, else its address, else its CUPS

- **Status:** Active
- **Rule:**
  - Wherever the app names a supply, it MUST show its `name`, or its `address` when it has no name,
    or its CUPS when the payload carries no address. One helper (`supplyDisplayLabel`) applies the
    order.
  - A search over supplies MUST match that label.
  - A supply reference (`SupplyReferenceResponse`, in sharing agreements and plants) carries no
    address, so a nameless one is named by its CUPS.
  - A field that shows the name as such — the deletion confirmation's "Nombre" (UI-SUP-002) and
    the edit form's input — MUST show only the name.
- **Rationale:** `name` is optional, and a nameless supply must still be recognisable. What is
  shown must be findable by search.
- **Implements:** n/a
- **Source:** #339

### UI-SUP-011 — A supply row shows what the supply says, and the owner only to whoever manages the community

- **Status:** Active
- **Rule:**
  - A supply row MUST show its label (UI-SUP-010) and its CUPS unless the label is the CUPS. It
    MUST show its address only when the label is its name, so neither value is shown twice. A
    layout with a CUPS column of its own shows the CUPS there whatever the label is.
  - It MUST show its owner record (UI-SUP-005), or "Sin titular" when there is none, only when the
    active community grants `canManage`, in the community's list and in a member's supplies alike.
  - It MUST NOT show consumption, connection or any other figure.
  - While `canManage` is pending, the list MUST stay in its loading state. If the capability read
    fails, the list MUST render without the owner.
- **Rationale:** Only real supply data is shown. The owner is useful to whoever manages the
  community, and redundant for a member, who only sees their own supplies; a capability decides
  it, not a role. Rows that gained an owner after they were drawn would shift under the reader.
  Hiding the owner discloses nothing, and a failed secondary read must not block the list.
- **Implements:** n/a
- **Source:** #348

### UI-SUP-012 — A plant's own supply is marked with the plant's name

- **Status:** Active
- **Rule:** A supply that a plant of the active community produces onto MUST be marked "Punto de la
  planta <plant name>", without alert colours. The mark MUST come from the supply's own `plant`. On
  the supply detail header, the mark MUST be the tag "Punto de planta". It MUST link to the plant's
  detail when the plant reports `canManage`. Otherwise, or while that is not known, it MUST be plain
  text.
- **Rationale:** A plant's supply is not a consumer, and the reader must not mistake it for one. The
  supply names its plant itself, so the mark needs no read of the plant listing, which needs a
  capability a member does not hold. A plant's detail opens only to whoever may manage that plant
  (UI-PLT-010), and the plant reference carries no capabilities, so the tag reads the plant itself
  for its `canManage`: the same read, and the same answer, as the plant's route guard.
- **Implements:** SUP-004
- **Source:** #348; changed in #252 (the detail header's tag) and #406 (the link follows the plant's `canManage`)

### UI-SUP-013 — A disabled supply says since when it is out, and status is never coloured as a failure

- **Status:** Active
- **Rule:**
  - A disabled supply MUST be shown, on its row and on its detail page's header, as "De baja desde
    el {dd/mm/aaaa}", from its `statusEffectiveDate`; one without a `statusEffectiveDate` MUST be
    shown as "Dado de baja". An enabled supply MUST show no status.
  - The status filter and the header counter MUST say "Dados de baja".
  - The status and the filter chips MUST NOT use success or error colours.
- **Rationale:** "Inactivo" is ambiguous, because a disabled supply has left the community. Since
  the backend dates a supply's status (`statusEffectiveDate`), the day it left is what the admin
  needs to read its figures. A supply disabled before that has no date to show. Colour is reserved
  for failures.
- **Implements:** SUP-013, SUP-016
- **Source:** #348; #472 (the date, and the detail page's header, lucoenergia/conluz#647)

### UI-SUP-014 — The supply detail page shows the latest published month with the historical analysis page's components

- **Status:** Active
- **Rule:**
  - The supply detail page MUST show the supply's latest published month through the same
    components and endpoint as the historical analysis page: the period header, the period card and
    the four totals, fed by the supply's energy metrics asked for `LATEST_PUBLISHED_MONTH`.
  - It MUST NOT show its own period selector or charts.
  - It MUST ask for the month only for a supply that reports `canRead`.
  - With no published month, it MUST say "Todavía no hay datos publicados de este punto." in a
    neutral notice. A failed request MUST be a load error with "Reintentar".
  - For a plant's own supply, it MUST show the period card's not-applicable state and the plant
    notice, as the historical analysis page does.
- **Rationale:** The page computed its own figures from a period the device's clock chose and a
  production source no other screen uses, so they disagreed with "Mi consumo y ahorro" for the same
  supply and month. One request and one set of components leave a single source of figures, and the
  full analysis stays on one page instead of a second, smaller one here. The month is the one the
  server resolves, never the device's previous month.
- **Implements:** SEM-001
- **Source:** #252

### UI-SUP-015 — "Ver análisis completo" is offered to whoever may read the supply's figures, when it has some

- **Status:** Active
- **Rule:** "Ver análisis completo" MUST be offered to the supply's owner and to a community admin of
  its community, and to no one else. It MUST be decided by the supply's `canRead`, and MUST link to
  `/historical-analysis?supplyId={id}`. It MUST NOT be rendered for a supply disabled with no
  `statusEffectiveDate`; it stays for one disabled with a date.
- **Rationale:** It opens the supply's figures, which the backend opens to the owner and to an
  enabled admin of the supply's community and reports as the supply's `canRead`. Reading the
  capability rather than comparing the owner's id or the caller's role keeps the rule where the
  backend decides it. A platform admin holds neither by virtue of the flag. A supply disabled
  before status changes were dated has no figures (SUP-016), so the analysis page does not list it
  (UI-HIS-001) and the link would open a page that drops it. One that left with a date keeps its
  figures until its exit (ADR-0007).
- **Implements:** SUP-016; ADR-0007 in lucoenergia/conluz
- **Source:** #252; changed in #474 (not rendered for a supply disabled with no dated exit)

### UI-SUP-016 — The create form's owners are the active community's memberships

- **Status:** Active
- **Rule:**
  - The create form's owner options MUST be exactly the memberships of the active community, in
    any state, each labelled with the membership's `fullName` and `personalId`.
  - Options MUST be ordered by the member record's full name (Spanish collation, case- and
    accent-insensitive), ties by membership id, using the shared record-list comparator
    (UI-LST-006).
  - Changing the active community MUST replace the options and clear the selection.
  - Without a chosen owner, the form MUST send nothing; it MUST NOT fall back to the caller.
- **Rationale:** The backend accepts as owner only a member of the supply's community, whatever the
  membership's state (SUP-002); offering anyone else is an action guaranteed to fail. The member
  record is how this community names the person, which can differ from the account. Two members
  may share a label, so an option is identified by its membership, not by its text. The roster
  comes in no defined order, so the form orders it the way a Spanish reader looks a name up, as
  every records list does.
- **Implements:** SUP-002
- **Source:** #388; changed in #465 (the shared record-list comparator)

### UI-SUP-017 — No owner to offer is said on the owner input, and blocks the create form

- **Status:** Active
- **Rule:** When the active community has no memberships, or they fail to load, the owner input
  MUST say so in visible text and the create form MUST NOT be submittable.
- **Rationale:** A blocking reason is visible text, not an empty dropdown.
- **Implements:** SUP-002
- **Source:** #388

### UI-SUP-018 — The supply forms do not read the platform-wide user listing

- **Status:** Active
- **Rule:** The supply forms and the transfer overlay MUST NOT read the platform-wide user listing
  (`getAllUsers`). The edit form shows the owner from `ownerRecord` (UI-SUP-005) and reads no owner
  listing at all. The transfer overlay reads the roster only through `getMemberships` (UI-SUP-025).
- **Rationale:** Data minimisation: the create form and the transfer need one community's members
  at most, and the edit form needs none. The user listing spans every community the caller administers, and carries
  the personal ID of everyone in them.
- **Implements:** n/a
- **Source:** #388; changed in #423 (the transfer overlay)

### UI-SUP-019 — Creating and editing a supply open over the supply list

- **Status:** Active
- **Rule:**
  - "Nuevo Punto de Suministro", and "Crear Punto de Suministro" on an empty list, MUST open the
    create form in the shared overlay over the supply list, and MUST leave the address unchanged.
  - "Editar" on a supply's row menu MUST open the edit form in the shared overlay over the supply
    list, filled from that supply's own read, and MUST leave the address unchanged.
  - The create actions MUST be offered only when the active community hands over `createSupply`
    (its `canManage`). "Editar" MUST be offered only when that supply's `capabilities.canEdit` is
    `true`.
  - The edit form MUST take its values from the supply's first successful read. A later read while
    it is open MUST change neither the values nor what counts as a change (UI-OVL-003).
  - While the supply loads, the overlay MUST show progress and nothing to submit. A supply that is
    missing or outside the active community MUST show the supply detail page's not-found state, and
    a failed read MUST show the detail page's load error, with "Reintentar".
  - After a save, the overlay MUST close, the list MUST show the saved supply without a reload, and
    focus MUST return to the control that opened the form: the create action, or the edited row's
    actions button.
- **Rationale:** Creating and editing are flows over the page they belong to (UI-OVL-001,
  UI-OVL-008), so the admin keeps the list, its search and its filter. The old pages are removed
  with no redirect: a redirect route would itself end in `new` or `edit`. A form reseeded by a
  refetch would overwrite what is being typed. The menu item that opened an edit is gone once the
  menu closes, so its row's actions button is where the admin was.
- **Implements:** n/a
- **Source:** #372

### UI-SUP-020 — The edit form's submit reads "Guardar"

- **Status:** Active
- **Rule:** In edit mode, the supply form's submit MUST read "Guardar", whatever the supply's name.
- **Rationale:** Editing is not creating. The page chose its label from the supply's name, so a
  supply without one was saved with "Crear punto de suministro".
- **Implements:** n/a
- **Source:** #372

### UI-SUP-021 — A supply save in flight sends nothing again, and the form is read-only

- **Status:** Active
- **Rule:**
  - While a supply create or edit is in flight, submitting the form again MUST send no second
    request.
  - While a supply create or edit is in flight, every input of the form MUST be read-only, and the
    submit MUST be disabled and say the save is running: "Creando..." in create mode,
    "Guardando..." in edit mode.
- **Rationale:** The page did not wait for its save, so a second tap sent a second request, and a
  create could store the supply twice or answer the second request with a refusal for a CUPS the
  first one had just registered.
- **Implements:** n/a
- **Source:** #372

### UI-SUP-023 — The edit form says where the owner is changed

- **Status:** Active
- **Rule:** The edit form's "Propietario" MUST show the visible helper text "Para cambiarlo, usa
  «Cambiar titular» en el menú del punto de suministro.", with an owner and with none ("-").
- **Rationale:** The update the edit form sends cannot change a supply's owner; the owner changes
  only through the transfer (UI-SUP-024), so the form points to it instead of calling the field
  unchangeable. Blocking reasons are visible text, never tooltips, which a phone cannot show.
- **Implements:** n/a
- **Source:** #416; changed in #423 (the owner can now change, through the transfer)

### UI-SUP-024 — "Cambiar titular" is offered from the supply's own `canTransferOwnership`, in its own overlay

- **Status:** Active
- **Rule:**
  - "Cambiar titular" MUST be offered on a supply's row menu, after "Editar", and in the supply
    detail header's menu, before the deletion, only when that supply's
    `capabilities.canTransferOwnership` is `true`. Otherwise it MUST NOT be rendered, not even
    disabled.
  - A row or a header whose only action is the transfer MUST still offer its menu.
  - It MUST open its own overlay, titled "Cambiar titular", over the page it was chosen on, and never
    the edit form. The overlay MUST show the current holder (`ownerRecord`'s full name, "-" when
    there is none) in the read-only presentation (UI-FRM-003).
  - Closing it with a new holder chosen or the date changed MUST ask first (UI-OVL-003), and back
    MUST close it. No second dialog asks for confirmation: the consequences (UI-SUP-026) and the
    submit are the confirmation.
  - After it closes, focus MUST return to the menu button that opened it.
- **Rationale:** An action guaranteed to fail is not rendered. Only a community admin of the
  supply's community may transfer it, never its owner, and the backend says so per supply. The
  edit form's update cannot change the owner, so the transfer is a flow of its own.
- **Implements:** SUP-008
- **Source:** #423, lucoenergia/conluz#585

### UI-SUP-025 — The transfer picker offers the community's other members, in any state

- **Status:** Active
- **Rule:**
  - "Nuevo titular" MUST offer the memberships of the active community in any state, except the
    supply's current owner (the membership whose account is the supply's owner), ordered as
    UI-SUP-016 orders the create form's owners.
  - A pending membership MUST be labelled "Pendiente" and a suspended one "Suspendido", their
    top-level state (UI-MBR-030), and an active one MUST carry no label. A pending sub-state MUST
    NOT be shown.
  - The roster MUST be read only through `getMemberships`.
  - When nobody is left to offer, or the roster fails to load, the picker MUST say so in visible text
    and the transfer MUST NOT be submittable (as UI-SUP-017 for the create form).
  - The chosen membership's personal ID is what the transfer sends.
- **Rationale:** The picker mirrors the backend rule: the new owner must be a member of the
  supply's community, whatever the membership's state, and cannot be its current owner. A no-op
  option is never offered. The state tells the admin that the new holder does not have access yet,
  or has lost it, without the invitation detail the members page owns.
- **Implements:** SUP-009
- **Source:** #423, lucoenergia/conluz#585

### UI-SUP-026 — The transfer states its consequences before it is sent

- **Status:** Active
- **Rule:** The transfer overlay MUST show, above its submit, as visible neutral text (no warning or
  error colouring, never a tooltip), these four lines:
  - "El nuevo titular verá todo el histórico de este punto: consumo, ahorro y coeficientes."
  - "El titular anterior dejará de ver este punto y sus cifras dejarán de incluirlo, también las de
    meses pasados."
  - "Para que sigan llegando sus datos, el nuevo titular debe autorizar a la comunidad en Datadis."
  - "La inversión no se traspasa. Si corresponde, regístrala en la ficha del nuevo titular."
- **Rationale:** The transfer changes figures and access irreversibly in effect: the whole history
  moves with the supply, including the months before the change. The admin reads that before
  sending. Nothing has gone wrong, so the text is not an alert.
- **Implements:** SUP-008
- **Source:** #423

### UI-SUP-027 — The transfer date is today or earlier, and a refusal is shown on its field

- **Status:** Active
- **Rule:**
  - "Fecha del cambio en la distribuidora" MUST default to today in the app's time zone (Madrid),
    whatever the device's zone, and MUST NOT offer a later day. A later date, or an empty or
    invalid one, MUST say so in visible text on the field and MUST NOT be submittable.
  - A transfer refused with `SUPPLY_TRANSFER_DATE_IN_FUTURE` or
    `SUPPLY_TRANSFER_DATE_NOT_AFTER_PREVIOUS` MUST show its catalogue text on the date field, and one
    refused with `SUPPLY_ALREADY_OWNED_BY_USER` or `SUPPLY_OWNER_NOT_FOUND` on the picker. The
    refused field MUST take focus, and the overlay MUST stay open with what was chosen.
  - Any other refusal MUST keep the generic message, with the overlay open.
  - While the transfer is in flight, it MUST NOT be sent again, its inputs MUST be read-only and the
    overlay MUST NOT close (UI-OVL-002).
- **Rationale:** Errors are visible and attached to their field, where the admin can fix them. The
  backend checks "not later than today" in the community's time zone, which is the application's
  one (`APP_TIME_ZONE`, Madrid) for every community, so a device behind or ahead of Madrid must not
  move the default to a day it would refuse.
- **Implements:** SUP-009, SUP-010
- **Source:** #423, lucoenergia/conluz#585

### UI-SUP-028 — After a transfer, every read of the supply and of both owners shows the new holder

- **Status:** Active
- **Rule:** After a successful transfer, the overlay MUST close, a success message MUST name the
  supply and its new holder, and without a reload:
  - the supply's own read and the community's supply list MUST show the new holder;
  - for both the previous owner (the supply's owner before the request) and the new one, their
    supplies (`?personId=`, "Todos mis puntos", the home views) and every figure of their membership
    (energy metrics, consumption series, hourly profile, payback) MUST be read again.
- **Rationale:** The transfer moves the supply, with its whole history, from one owner's figures to
  the other's. Invalidation follows the same precedent as UI-SUP-003: every read that showed the
  supply, or counted it, is refreshed.
- **Implements:** n/a
- **Source:** #423

### UI-SUP-029 — "En este punto" leads to each section of the supply detail page

- **Status:** Active
- **Rule:**
  - Directly under its header, the supply detail page MUST show an "En este punto" summary built
    from the same rows as the plant's "En esta planta" summary (UI-PLT-003), with no visible title
    and the region named "En este punto".
  - It MUST have one row per section, in page order: "Histórico de coeficientes", "Último mes
    publicado", "Curva horaria".
  - The "Curva horaria" row MUST read "Descarga o sube los datos horarios del punto" under it when
    the supply reports `canImportHourlyCurve`, and "Descarga en CSV los datos horarios de Datadis
    de un mes" otherwise.
  - Each row MUST render only when the supply reports `canRead` and its section renders.
  - Each row MUST show its section's icon, which the section shows too, MUST carry no status, and
    MUST scroll to its section, clear of the app bar, and move focus to the section's heading.
  - The summary MUST NOT render when it has no rows.
- **Rationale:** About 90% of use is on a phone, where the sections below the first are otherwise
  not seen. One navigation pattern across detail pages. Without `canRead`, "Último mes publicado"
  shows only its title (UI-SUP-014), so a row leading there would lead to nothing. A summary with no
  rows would be an empty card. The summary is the main way to reach a section on a phone, so the
  row says when the section also takes an upload: an admin must find it from there.
- **Implements:** n/a
- **Source:** #457, #463

### UI-SUP-030 — "Curva horaria" is offered to whoever may read the supply, and reads nothing

- **Status:** Active
- **Rule:**
  - The supply detail page MUST show a "Curva horaria" section, last on the page, with a
    "Descargar curva horaria" button that opens the download overlay, to every caller to whom the
    supply reports `canRead`, disabled supplies included, and MUST NOT render it otherwise.
  - It MUST also show "Subir curva horaria" next to "Descargar curva horaria", opening the upload
    overlay, when the supply reports `canImportHourlyCurve`, and MUST NOT render it otherwise.
  - The section MUST NOT read the months listing (`getSupplyDatadisConsumptionHourlyMonths`).
- **Rationale:** The raw curve belongs to whoever can read the supply's figures: its owner and an
  admin of its community. The backend answers the listing and the download with the same
  capability, and still lists and writes every stored record of a disabled supply. The listing's
  cost grows with the supply's history, so it is paid only when the user asks to download.
  Downloading and uploading the curve belong together. Only a community admin of the supply's
  community may upload, never its owner, and an action that can only fail is not rendered.
- **Implements:** DCX-005, DCX-008, HCU-001
- **Source:** #457, #463, lucoenergia/conluz#636, lucoenergia/conluz#640, lucoenergia/conluz#643

### UI-SUP-031 — The download offers exactly the months with data, with how complete each is

- **Status:** Active
- **Rule:**
  - The download overlay MUST read the months listing when it opens, once per opening: choosing a
    month, a failed download and its retry, and coming back to the window MUST NOT read it again.
  - It MUST state how many months have data and their range, as plain text: "Hay datos de N
    meses, de {oldest} a {newest}.", or "Hay datos de 1 mes: {month}." N counts the listed months,
    not the span between the oldest and the newest.
  - It MUST offer exactly the listed months, newest first, each labelled "{Mes de AAAA} ·
    completo" when `hoursWithData` equals `expectedHours`, and "{Mes de AAAA} · X de Y horas"
    otherwise.
  - It MUST preselect the supply's latest published month when it is listed, and the newest listed
    month otherwise, including when nothing is published or its read failed.
  - When no month is listed, it MUST say "Todavía no hay datos de Datadis para este punto." and
    offer no download.
  - It MUST download exactly the month selected, and save the file unchanged under the name the
    server gives it, `{CUPS}-{YYYY-MM}.csv` when the response names none.
- **Rationale:** No empty files and no action that can only fail: every listed month has content,
  and the backend lists every month that does, however old. Per-month completeness replaces a
  generic warning that recent months may be incomplete. The latest published month is the one the
  server resolves, as on the rest of the page (UI-SUP-014).
- **Implements:** DCX-003, DCX-006, DCX-007
- **Source:** #457, lucoenergia/conluz#636, lucoenergia/conluz#640

### UI-SUP-032 — A failed download stays in the overlay; a successful one closes it

- **Status:** Active
- **Rule:**
  - A failed download MUST be shown as visible text inside the overlay, the catalogue's message
    for the refusal or one naming the month that failed, and the overlay MUST stay open with the
    month still selected. Changing the month MUST clear it.
  - A successful download MUST close the overlay and return focus to "Descargar curva horaria".
  - While the request is in flight, the button MUST show progress and send nothing again, and
    nothing MUST close the overlay (UI-OVL-002).
- **Rationale:** A blocking reason is visible text, and the user keeps the selection to retry.
- **Implements:** n/a
- **Source:** #457, lucoenergia/conluz#636, lucoenergia/conluz#640

### UI-SUP-033 — The upload says which files it takes before the picker, and sends only that format

- **Status:** Active
- **Rule:**
  - The upload overlay, titled "Subir curva horaria", MUST show as visible text, before the file
    picker and with no interaction: "Por ahora solo se admiten ficheros descargados de
    e-distribución."; how to download one, in three steps (the area privada de e-distribución,
    the consumption curve with «Datos horarios» and «Todas las magnitudes de energía», downloading
    the CSV and uploading it here); and that hours of the last 24 months will be replaced by
    Datadis's at its next synchronisation when Datadis has them.
  - It MUST name no distributor other than e-distribución.
  - Its file picker MUST accept `.csv` files and show the chosen file's name. "Subir" MUST be
    disabled until a file is chosen.
  - Every upload MUST send `format=EDISTRIBUCION`, and the overlay MUST NOT offer a format
    selector while only one format exists.
  - While the upload is in flight, "Subir" MUST show progress and send nothing again, the picker
    and "Cancelar" MUST be disabled, and nothing MUST close the overlay (UI-OVL-002).
- **Rationale:** The backend validates a file only against the format declared, so a file from
  another distributor can only be refused: saying so first prevents the attempt. Datadis
  overwrites recent hours, so an upload of them could otherwise look silently lost.
- **Implements:** HCU-001
- **Source:** #463, lucoenergia/conluz#643

### UI-SUP-034 — A refused file stays chosen, with the reason for each invalid row or day

- **Status:** Active
- **Rule:**
  - A refusal MUST be shown inside the overlay as visible text, and the overlay MUST stay open
    with the file still chosen. Choosing another file MUST clear it.
  - A refusal listing invalid rows or days MUST read "El fichero tiene filas o días no válidos.",
    followed by "Se muestran como máximo los 20 primeros." when exactly 20 entries are listed,
    and then one line per entry, "Línea {line}: {catalogue message}", in the order received.
  - It MUST NOT show the server's own summary, nor a count derived from the entries.
  - Any other refusal MUST show the catalogue's message for its code: the header refusal says only
    e-distribución files are accepted, the store failure says uploading the same file again is
    safe, and the too-large refusal states the limit (UI-ERR-008). A refusal without a catalogue
    entry MUST read "No se ha podido subir la curva horaria. Inténtalo de nuevo.".
- **Rationale:** A blocking reason is visible text: the user fixes the file and retries. The
  server's summary follows the browser's language, which could put an English sentence above
  Spanish lines, and the total it counts is carried nowhere else; the entries are at most 20, so
  their number is not the total either.
- **Implements:** HCU-002
- **Source:** #463, lucoenergia/conluz#643

### UI-SUP-035 — A stored file shows what was stored and refreshes the curve's reads

- **Status:** Active
- **Rule:**
  - A successful upload MUST replace the overlay's content with "Se han guardado {hours} horas,
    del {first day} al {last day}.", the last day being the day before `endDate`, both days read
    in the app's time zone, and MUST offer "Cerrar" alone, which closes the overlay and returns
    focus to "Subir curva horaria".
  - It MUST NOT state which days of the period the file did not have.
  - It MUST refresh the supply's hourly months listing and its energy metrics, its latest published
    month included, so that the next download overlay reads the listing again.
- **Rationale:** `endDate` is exclusive, so showing it would add a day the file did not have. The
  period can include days the file skipped, which the stored hours already reflect. Stale
  listings would hide the uploaded months.
- **Implements:** HCU-001
- **Source:** #463, lucoenergia/conluz#643

### UI-SUP-036 — The status actions are offered from the supply's `canEdit`, each only where it applies

- **Status:** Active
- **Rule:**
  - "Dar de baja", "Reactivar" and "Corregir fecha de baja" / "Corregir fecha de reactivación" MUST
    be offered on the supply's row menu and on its detail page's menu, only when the supply's
    `capabilities.canEdit` is `true`, each only in the status it applies to:
    - "Dar de baja" for an enabled supply, and never for a plant's own supply (the `plant`
      reference UI-SUP-012 reads);
    - "Reactivar" for a disabled supply;
    - the correction only with a `statusEffectiveDate`: "Corregir fecha de baja" for a disabled
      supply, "Corregir fecha de reactivación" for an enabled one.
  - Without `canEdit`, none MUST be offered, not even disabled.
- **Rationale:** One place per status, both where the admin manages the supply. A plant's own supply
  is always refused (SUP-020), and an action guaranteed to fail is not rendered. There is nothing
  to correct for a supply with no recorded status change (SUP-016).
- **Implements:** SUP-013, SUP-015, SUP-016, SUP-020
- **Source:** #472, lucoenergia/conluz#647; the plant's own supply, plan review of #472

### UI-SUP-037 — Each status action opens the shared overlay with a date that is today or earlier

- **Status:** Active
- **Rule:**
  - Each action MUST open the shared overlay (UI-OVL-001), titled "Dar de baja el punto de
    suministro", "Reactivar el punto de suministro", "Corregir la fecha de baja" or "Corregir la
    fecha de reactivación", naming the supply as UI-SUP-010 does, with its CUPS, and the active
    community on its header line.
  - Its date field, "Fecha de baja (primer día fuera de la comunidad)" or "Fecha de reactivación"
    (for a correction, the one of the supply's current status), MUST default to today in the app's
    time zone (Madrid), whatever the device's zone, or, for a correction, to the current
    `statusEffectiveDate`. It MUST NOT offer a later day than today.
  - An empty or invalid date MUST say "Indica una fecha válida." on the field, and a later one "La
    fecha no puede ser posterior a hoy."; neither MUST be submittable.
  - Above the submit, the overlay MUST state the action's consequences as visible neutral text,
    never an alert or a note:
    - "Dar de baja": "Desde esa fecha, el punto deja de contar en las cifras del miembro y de la
      comunidad. Hasta ese día sigue contando, también en el ahorro y la amortización.", "No se
      borra ningún dato, y puedes reactivarlo cuando quieras." and "Si el punto tiene un
      coeficiente mayor que 0 en un acuerdo de reparto, primero hay que sacarlo del reparto con un
      nuevo acuerdo.";
    - "Reactivar": "Desde esa fecha, el punto vuelve a contar en las cifras. El tiempo que estuvo
      de baja sigue sin contar.";
    - a correction: "Solo se puede corregir el último cambio de estado del punto. Las cifras se
      recalculan con la nueva fecha."
  - Its submit reads "Dar de baja", "Reactivar" or "Corregir fecha"; while in flight, "Dando de
    baja...", "Reactivando..." or "Corrigiendo...". While in flight, nothing MUST be sent again,
    the date MUST be read-only and the overlay MUST NOT close (UI-OVL-002).
- **Rationale:** The same rule as UI-SUP-027, for the same backend check: "not later than today"
  in the community's time zone, Madrid for every community. The consequences say what the date
  changes in the figures before it is sent.
- **Implements:** SUP-014
- **Source:** #472, lucoenergia/conluz#647

### UI-SUP-038 — After a status change, every read that counts the supply is read again

- **Status:** Active
- **Rule:** After a successful status change or correction, the overlay MUST close, and a success
  message MUST name the supply and the date: "Has dado de baja el punto «{nombre}» desde el
  {fecha}.", "Has reactivado el punto «{nombre}» desde el {fecha}." or "Has corregido la fecha del
  punto «{nombre}» al {fecha}.", the date as dd/mm/aaaa. Without a reload, the following MUST be
  read again:
  - the supply's own read and the supply lists (the community's and `?personId=`);
  - its owner's supplies and every figure of their membership (energy metrics, consumption series,
    hourly profile, payback);
  - the community's figures (the community analysis page);
  - the supply's own figures (its energy metrics, consumption series and today's energy).
- **Rationale:** The status changes every figure that counts the supply (ENM-010, CEM-002), the
  months before the change included when a correction moves it.
- **Implements:** n/a
- **Source:** #472

### UI-SUP-039 — A refused status change is said where it can be fixed, and the overlay stays

- **Status:** Active
- **Rule:**
  - `SUPPLY_STATUS_DATE_IN_FUTURE` and `SUPPLY_STATUS_DATE_BEFORE_PREVIOUS` MUST show their
    catalogue text on the date field, which takes focus (UI-ERR-002).
  - `SUPPLY_OUT_PERIOD_OVERLAPS_PARTITION_COEFFICIENT` MUST show its catalogue text, with the
    coefficient's period, as visible text above the submit.
  - `SUPPLY_HAS_PLANTS` MUST say, above the submit: "Es el punto de suministro de una planta, así
    que no se puede dar de baja. Mueve la planta a otro punto o elimínala antes."
  - `SUPPLY_ALREADY_DISABLED`, `SUPPLY_ALREADY_ENABLED` and `SUPPLY_STATUS_CHANGE_NOT_FOUND` mean
    the screen is stale: they MUST show their catalogue text above the submit, and the supply's
    reads and lists MUST be read again.
  - Any other refusal MUST show, above the submit, the catalogue's text or "No se ha podido cambiar
    el estado del punto de suministro. Inténtalo de nuevo.", never the server's message.
  - In every case the overlay MUST stay open with the date entered.
- **Rationale:** UI-ERR-002: a date refusal is fixed on the date. The others are read before trying
  again, so they are visible text in the overlay, never a tooltip or a toast that goes away.
  `SUPPLY_HAS_PLANTS` is not offered (UI-SUP-036), so it answers only a plant attached while the
  overlay was open.
- **Implements:** SUP-014, SUP-015, SUP-019, SUP-020
- **Source:** #472, lucoenergia/conluz#647

### UI-SUP-040 — A deletion that left data behind says which, until it is dismissed

- **Status:** Active
- **Rule:**
  - A deletion answered with `purge.outcome` `PARTIAL` or `FAILED` MUST still refresh every read as
    UI-SUP-003 says.
  - Instead of the success message, it MUST show "Se ha eliminado el punto {CUPS}, pero no se han
    podido borrar sus datos de {fuentes}. Contacta con soporte para que los borren.", `{fuentes}`
    being the `failedSources` in Spanish ("consumo de Datadis", "producción de Datadis", "Shelly"),
    joined with commas and "y"; with no source listed, "…no se han podido borrar todos sus datos.…".
  - The message MUST stay until the admin dismisses it with its "Cerrar".
  - `COMPLETE` MUST behave as UI-SUP-003.
- **Rationale:** The supply is deleted whatever the purge says, but only the platform's operator can
  remove what remains (ADR-0008), so it is an action the admin must take, not a notice that goes
  away on its own.
- **Implements:** SUP-022, SUP-023
- **Source:** #472, lucoenergia/conluz#656

## States

The supply list follows the states of `record-lists.md`. What is particular to it:

| State | Rendered | Actions available |
| --- | --- | --- |
| Loading | Skeleton rows, also while `canManage` is pending (UI-SUP-011) | Search, filter, create and import where offered |
| Empty | "No se encontraron puntos de suministro", with "Crear Punto de Suministro" where `createSupply` is offered | As in Loading |
| No results | "No hay puntos de suministro que coincidan" | "Limpiar filtros", which clears the search and the filter |
| Error | "No se pudieron cargar los puntos de suministro." | "Reintentar" |

The supply detail page's latest published month (UI-SUP-014):

| State | Rendered | Actions available |
| --- | --- | --- |
| Loading | A placeholder where the figures go | "Ver análisis completo" where offered |
| Published | The period header, the period card and the four totals | As in Loading |
| Nothing published | "Todavía no hay datos publicados de este punto." | As in Loading |
| Error | "No se pudieron cargar los datos de energía de este punto." | "Reintentar", and as in Loading |
| Not readable | The section's title only; nothing is asked | None |

The hourly curve download overlay (UI-SUP-031, UI-SUP-032):

| State | Rendered | Actions available |
| --- | --- | --- |
| Loading (the listing, or the latest published month once the listing has months) | The month field disabled, with no month; the file line | Cancelar; "Descargar" is disabled |
| Listing error | "No se pudieron cargar los meses con datos de este punto." | "Reintentar", which reads the listing again; Cerrar |
| No months | "Todavía no hay datos de Datadis para este punto." | Cerrar |
| Ready | The range sentence; the month field on the preselected month; the file line | Descargar, Cancelar |
| In flight | "Descargando…", the month field disabled | None; the overlay cannot be closed |
| Failed | The failure's message, above the range sentence; the month still selected | As in Ready |

The hourly curve upload overlay (UI-SUP-033 to UI-SUP-035):

| State | Rendered | Actions available |
| --- | --- | --- |
| Guide | The accepted format, the three steps, the Datadis note and the file picker; the chosen file's name | Seleccionar fichero CSV, Subir (once a file is chosen), Cancelar |
| In flight | "Subiendo…", the picker disabled | None; the overlay cannot be closed |
| Refused | The refusal, above the guide, with its lines for invalid rows or days; the file still chosen | As in Guide |
| Result | "Se han guardado {hours} horas, del {first day} al {last day}." | Cerrar |

The create form's owner input (UI-SUP-016, UI-SUP-017):

| State | Rendered | Actions available |
| --- | --- | --- |
| Loading | The input with a progress indicator | None: "Crear punto de suministro" is disabled |
| Members | The active community's memberships as options | Choose an owner; "Crear punto de suministro" |
| No members | "Esta comunidad todavía no tiene miembros. Añádelos antes de crear un punto de suministro." | None: "Crear punto de suministro" is disabled |
| Error | "No se pudieron cargar los miembros de esta comunidad. Inténtalo más tarde." | None: "Crear punto de suministro" is disabled |

The edit form in the overlay (UI-SUP-019):

| State | Rendered | Actions available |
| --- | --- | --- |
| Loading | Progress in the overlay's body | Cancelar |
| Form | The supply's values, with the owner in the read-only presentation (UI-FRM-003) and where it is changed (UI-SUP-023); the owner stays read-only, and changes only through the transfer (UI-SUP-024) | Guardar, Cancelar |
| Not found | The supply detail page's not-found state | Cancelar |
| Error | The supply detail page's load error | Reintentar, Cancelar |

The transfer overlay (UI-SUP-024 to UI-SUP-027):

| State | Rendered | Actions available |
| --- | --- | --- |
| Loading | Progress in the overlay's body | Cancelar |
| Ready | The current holder, read-only; "Nuevo titular" with the other members; the date, today by default; the four consequences | Cambiar titular (once a holder is chosen and the date is valid), Cancelar |
| No one to offer | "No hay ningún otro miembro en esta comunidad al que cambiar el titular." on the picker | Cancelar; "Cambiar titular" is disabled |
| Roster error | "No se pudieron cargar los miembros de esta comunidad. Inténtalo más tarde." on the picker | Cancelar; "Cambiar titular" is disabled |
| In flight | "Cambiando titular...", the inputs read-only | None; the overlay cannot be closed |
| Refused | The refusal on its field, or the generic message | As in Ready |
| Not found / Error | The supply detail page's not-found state, or its load error | Reintentar (on error), Cancelar |

The import dialog, as the member import's (`members.md`):

| State | Rendered | Actions available |
| --- | --- | --- |
| Guide | The notes, the column guide, the template download and the file picker | Descargar plantilla, Seleccionar archivo CSV, Importar (once a file is chosen), Cancelar |
| Importing | That the import is running | None; the dialog cannot be closed |
| Refused | The guide, with the refusal and that no supply was created, and the file still chosen | As in Guide |
| Result | The counts, and each failed row with its line and reason | Importar otro archivo, Cerrar |

The status overlay (UI-SUP-036 to UI-SUP-039):

| State | Rendered | Actions available |
| --- | --- | --- |
| Loading | Progress in the overlay's body | Cancelar |
| Ready | The supply with its CUPS; the date, today or the date being corrected; the consequences | Dar de baja, Reactivar or Corregir fecha (while the date is valid), Cancelar |
| Invalid date | The reason on the date field | Cancelar; the submit is disabled |
| In flight | "Dando de baja...", "Reactivando..." or "Corrigiendo...", the date read-only | None; the overlay cannot be closed |
| Refused | A date refusal on the field, which takes focus; any other above the submit | As in Ready |
| Not found / Error | The supply detail page's not-found state, or its load error | Reintentar (on error), Cancelar |
