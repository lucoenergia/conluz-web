# UI spec document — Sharing agreements

| | |
| --- | --- |
| **Prefix** | `UI-AGR` |
| **Status** | Active |
| **Routes** | `/plants/:plantId/sharing-agreements`, `/plants/:plantId/sharing-agreements/:sharingAgreementId`, `/plants/:plantId/sharing-agreements/observed`, `/plants/:plantId/sharing-agreements/observed/:sharingAgreementId`, `/plants/:plantId/sharing-agreements/:sharingAgreementId/application-dates` |
| **Roles** | A caller with the plant's `canListSharingAgreements`. Authoring and lifecycle actions: the capabilities each agreement and coefficient carries |
| **Domain rules** | n/a |
| **Design reference** | Design system: `ResponsiveRecordList`, `ListTable`, `RecordList`, `ListPagination` (the list; its shared rules are `record-lists.md`) |
| **Last reviewed against code** | #486 |

Scope: the rules introduced in #277 for sharing-agreement states migrated from visual tests to
Vitest, the rules #350 introduced for the list's rows and for how a status is shown, and the
coefficient history's layout (#369), the create dialog's starting power (#407), and how a
coefficient's end date is shown and worded (#420), the distributor file sent date (#417), and the
observed sharing view: a plant's agreements and one agreement compared with what Datadis shows
(#418), and setting an agreement's application dates after a dry run of every effect, with the
activation confirmation that lists the supplies a first activation closes (#419), and the terms,
counts and help that make the observed sharing readable, the unattributed production and its
breakdown, and each row's measurable days (#419), and coefficients not applied to their supply,
and supplies swapped with each other (#451), and the claim to the distributor prepared from a
plant's or one agreement's anomalies (#436), and each agreement's legal activation date with the
early and late applications measured against it, and their claim (#470), and the unattributed
production broken down per supply and the evidence of early and late applications (#477), and the
plant's page reduced to the agreements' summaries and the anomalies attributed to none, "Qué
revisar" in the page's order, the breakdown as a sum, the inline help of its figures and the data
gaps no longer listed (#486). Not exhaustive: other sharing-agreement behaviour is not yet specified here. The rules every records
list shares, the agreement list among them, are in [`record-lists.md`](record-lists.md).

## Purpose

Let a community admin author a plant's sharing agreement (who receives which share of its
production), put it in force, and record when the distributor starts applying each coefficient.
They must always be able to tell how far a draft is from complete and what it changes against what
is in force today.

## Rules

### UI-AGR-001 — The editor's sum follows every unsaved change

- **Status:** Active
- **Rule:** While a draft's coefficients are being edited, "Suma de los coeficientes" MUST reflect the
  unsaved set: every value typed, every supply added and every supply removed, before anything is
  saved.
- **Rationale:** The admin edits towards 100 %, the only sum that can be put in force. Removing a
  supply changes no input field, so a sum that recomputed only on typing would misstate how far the
  draft is from complete right after a removal.
- **Implements:** n/a
- **Source:** #277

### UI-AGR-002 — Each compared row states what is in force and how the draft moves it

- **Status:** Active
- **Rule:**
  - While a draft is compared (UI-AGR-004), a row whose supply has a coefficient in force MUST show
    that coefficient and, when it differs at the displayed precision from the row's valid value, the
    difference in percentage points.
  - The difference MUST be computed from the coefficients, whichever unit (kW or %) the admin is
    typing in.
  - While a draft is compared, a row whose supply has no coefficient in force MUST say "Sin
    coeficiente vigente" and carry the "Nuevo" marker.
- **Rationale:** What the admin decides is how each member's share moves. Points, not a percentage:
  a move from 4,1667 % to 3,1746 % is a change of 0,9921 points, and a "%" suffix reads as a relative
  change. The kW value is only a view of the coefficient, and the coefficient in force may come from
  an agreement with another installed power, so a difference in kW would mix two causes.
- **Implements:** n/a
- **Source:** #277

### UI-AGR-003 — In kW, a rounded total that hides a gap says so

- **Status:** Active
- **Rule:**
  - While editing in kW, when the kW total rounded to cents equals the agreement's nominal power but
    the coefficients sum to less than 100 %, the sum caption MUST say the total is rounded and state, as
    "faltan …", the percentage still missing, to be adjusted in percent mode.
  - In the same situation with the coefficients summing to more than 100 %, the caption MUST state the
    excess as "sobran …", to be adjusted in percent mode.
- **Rationale:** kW inputs have two decimals, so a set can round to the nominal power while its
  coefficients miss 100 % by less than a kW input can express. Only an exact 100 % can be put in
  force, so a caption implying the set is complete would lead to a dead end. Percent mode is named
  because only there can the gap be closed. The kW view is defined against the agreement's nominal
  power, its own snapshot, since lucoenergia/conluz#567.
- **Implements:** n/a
- **Source:** #277; changed in #407 (nominal power replaces installed power)

### UI-AGR-004 — A draft is compared only when something is in force or leaving

- **Status:** Active
- **Rule:**
  - A draft with at least one coefficient MUST be compared when one of its supplies has a coefficient
    in force, or when a supply with a coefficient in force has no row in the draft.
  - Otherwise it MUST show no comparison: no "Comparado con…" line, no in-force lines and no "Nuevo"
    marker.
- **Rationale:** A plant's first agreement has nothing to compare against. Marking every row "Nuevo"
  and heading the list with a comparison that names nothing would be noise around the only fact that
  matters, the coefficients themselves.
- **Implements:** n/a
- **Source:** #277

### UI-AGR-005 — A draft holding applied or closed rows says so and hides nothing

- **Status:** Active
- **Rule:**
  - A draft with a coefficient whose application state is not pending, or whose end state is known and
    not open, MUST show a warning stating that the draft holds coefficients marked as applied or closed.
  - Such a draft MUST show the application and end-state columns and the application-state filter, as
    a published agreement does.
  - A draft whose coefficients are all pending and open MUST show neither the columns nor the filter.
- **Rationale:** The backend guarantees a draft is all pending and open: a coefficient can only be
  applied after the agreement is put in force, and an agreement cannot go back to draft once anything
  is applied. If that guarantee is ever broken, hiding the columns would silently drop data the admin
  needs to see, and showing them without a word would make a broken draft look ordinary. Without the
  anomaly the columns would always read "pending", so they are left out.
- **Implements:** n/a
- **Source:** #277

### UI-AGR-006 — Selecting coefficients offers the actions that apply to the selection

- **Status:** Active
- **Rule:**
  - Once at least one coefficient is selected, a bar MUST show how many are selected
    ("1 seleccionado", "N seleccionados") and an "Acciones" button.
  - When every selected coefficient is awaiting its application date, "Acciones" MUST open a menu
    whose "Registrar fecha" entry is enabled.
  - With nothing selected, the bar MUST NOT render.
- **Rationale:** An agreement put in force usually needs the same application date registered for
  many supplies at once. The count confirms what the action will touch before it opens.
- **Implements:** n/a
- **Source:** #277

### UI-AGR-007 — The coefficient history marks the agreement being viewed

- **Status:** Active
- **Rule:**
  - In the coefficient history opened from an agreement, the period authored by that agreement MUST
    be marked "Este acuerdo" and MUST NOT link to it.
  - A period authored by another agreement MUST link to that agreement when its
    `capabilities.canReadSharingAgreement` is `true`.
- **Rationale:** A link to the page the admin is already on is a dead end, and without the marker
  they cannot tell which period belongs to the agreement they are on. Linking only where the
  capability allows avoids a link that can only end in a denial.
- **Implements:** n/a
- **Source:** #277

### UI-AGR-008 — Closing a coefficient states that production attribution ends

- **Status:** Active
- **Rule:**
  - The close dialog for one supply MUST state that, from the chosen date, the supply stops receiving
    production attribution in this agreement.
  - The close dialog for several supplies MUST state the same for all of them.
- **Rationale:** Closing ends what a member receives from that date onwards. A state-changing action
  is confirmed in a dialog, and the dialog is where its consequence has to be read.
- **Implements:** n/a
- **Source:** #277

### UI-AGR-009 — Editing an agreement starts from its stored values

- **Status:** Active
- **Rule:** The edit dialog MUST open with its name, notes and nominal-power fields filled with the
  agreement's current values.
- **Rationale:** Saving sends every field, so a field that opened empty would be sent as a change the
  admin never made. The field is renamed; the reasoning is unchanged, and the value is the
  agreement's own, never the plant's.
- **Implements:** n/a
- **Source:** #277; changed in #407 (nominal power replaces installed power)

### UI-AGR-010 — Going back to draft states what it undoes

- **Status:** Active
- **Rule:** The revert-to-draft confirmation MUST state that the agreement stops being in force and that
  its coefficients become editable again.
- **Rationale:** Going back to draft takes the agreement out of force. The admin has to know that
  before confirming, not discover it on the page afterwards.
- **Implements:** n/a
- **Source:** #277

### UI-AGR-011 — The distributor file can be generated in every status

- **Status:** Active
- **Rule:** The file panel MUST offer "Generar y descargar TXT" to a caller who may manage the
  agreement, on a DRAFT, a PUBLISHED and a SUPERSEDED agreement alike, whether or not a file is stored.
- **Rationale:** The file is built from the complete coefficient set and nothing is persisted, so the
  contract allows generating it in any status. It is an optional action, never a step that blocks the
  agreement.
- **Implements:** n/a
- **Source:** #149

### UI-AGR-012 — A sealed agreement without a stored file says one can still be generated

- **Status:** Active
- **Rule:** On a PUBLISHED or SUPERSEDED agreement with no stored file, the file panel MUST say that the
  file may have been sent to the distributor outside Conluz and that one can be generated from the
  coefficients. On a DRAFT with no stored file, it MUST say that none has been imported.
- **Rationale:** The draft wording reads as a missing step on an agreement that is already complete.
- **Implements:** n/a
- **Source:** #149

### UI-AGR-013 — A plant without a CAU is decided and worded once

- **Status:** Active
- **Rule:** The file panel's reason for not generating, the next-step banner, the lifecycle rail and a
  refused generation (`PLANT_MISSING_REGULATORY_CODE`) MUST show the same sentence. A CAU that is only
  whitespace MUST count as missing on every one of them.
- **Rationale:** The backend refuses to generate the file with a whitespace-only CAU. While the panel
  and the next step decided this separately, the panel offered a request guaranteed to fail next to a
  banner saying the CAU was missing.
- **Implements:** n/a
- **Source:** #149

### UI-AGR-014 — The generate dialog says the year only names the file

- **Status:** Active
- **Rule:** The generate dialog MUST state that the year is used only to name the file and that the
  content does not change with it.
- **Rationale:** Without it, the year field reads as changing the data, but the file content encodes no
  year or period.
- **Implements:** n/a
- **Source:** #149

### UI-AGR-015 — A row shows what the list response carries about the agreement, in the API's order

- **Status:** Active
- **Rule:** A sharing agreement row MUST show its name, its status, its nominal power, its evidence
  file (filename and upload date) or "Sin fichero", its last edit date ("Editado el …") or, if never
  edited, its creation date ("Creado el …"), and its notes on one line when it has any. The list MUST
  keep the API's order (newest first). It MUST NOT show the number of supplies or the coefficient sum.
- **Rationale:** A row shows only data the list response carries; the coefficient sum and the number
  of supplies are not in it. The backend owns the order, so the page does not sort. The power is the
  agreement's nominal power, renamed from installed power.
- **Implements:** n/a
- **Source:** #350; changed in #407 (nominal power replaces installed power)

### UI-AGR-016 — A status is never shown as a failure

- **Status:** Active
- **Rule:** The agreement status MUST be shown with neutral or informational styling for every status
  (Borrador, Vigente, Histórico), wherever it appears (for example the list, the detail header, the
  coefficient history and the plant detail's agreements). It MUST NOT use warning or error colours. A selected
  status filter MUST use the brand colour, whatever the status.
- **Rationale:** Draft, published and superseded are lifecycle states, not failures, and colour is
  reserved for failures.
- **Implements:** n/a
- **Source:** #350

### UI-AGR-017 — The coefficient history is a side drawer from md up, a bottom sheet below

- **Status:** Active
- **Rule:** The coefficient history MUST open as a side drawer from the `md` breakpoint up, and as a
  bottom sheet below it.
- **Rationale:** One threshold for the whole app, the shared overlay's (UI-OVL-001). The history
  switched at a narrower width of its own, so between that width and `md` it was a side drawer over
  a page whose dialogs were already bottom sheets. On a phone the sheet puts the timeline under the
  thumb; from `md` up the side panel keeps the agreement's table in view beside it.
- **Implements:** n/a
- **Source:** #369

### UI-AGR-018 — The create dialog starts from the plant's nominal power

- **Status:** Active
- **Rule:** The agreement create dialog MUST seed its nominal power with the plant's
  `nominalPowerKW`, editable before saving.
- **Rationale:** The agreement keeps its own snapshot, but its natural starting value is the
  plant's exportable power. Seeding avoids retyping, and retyping the peak power is the error this
  rule prevents. The edit dialog starts from the agreement's own value instead (UI-AGR-009).
- **Implements:** n/a
- **Source:** #407, lucoenergia/conluz#567

### UI-AGR-019 — A coefficient's end date is exclusive and reads that way

- **Status:** Active
- **Rule:** Coefficient end dates MUST be displayed exclusive (the first day the coefficient no
  longer applies), formatted in the application time zone, and their wording MUST NOT imply that
  the shown day is included.
- **Rationale:** The backend stores half-open periods (lucoenergia/conluz#581); wording that implies
  an inclusive end leads admins to close a day early.
- **Implements:** n/a
- **Source:** #420

### UI-AGR-020 — The distributor file sent date is shown and edited with the metadata

- **Status:** Active
- **Rule:** The agreement detail MUST show the distributor file sent date or "Sin registrar",
  editable with the agreement metadata in any state.
- **Rationale:** Admins need to know from when the distributor is expected to apply the
  coefficients.
- **Implements:** n/a
- **Source:** #417

### UI-AGR-021 — Every agreement update sends the current sent date

- **Status:** Active
- **Rule:** Every update of an agreement MUST send its current distributor file sent date; only an
  explicit clear sends null in place of a stored date.
- **Rationale:** updateSharingAgreement is a full replacement; omitting the field clears it
  (conluz#580).
- **Implements:** n/a
- **Source:** #417

### UI-AGR-022 — The observed sharing is requested only from its own pages

- **Status:** Active
- **Rule:** The plant's observed sharing and an agreement's MUST be requested only by the plant's
  observed sharing page and the agreement's. The plant detail MUST link to the plant's page without
  requesting either.
- **Rationale:** The analysis is expensive: it reads every day of Datadis data of every supply of
  the plant.
- **Implements:** n/a
- **Source:** #418, lucoenergia/conluz#579

### UI-AGR-023 — Each agreement shows its observed application, its sent date and its findings; the plant's page shows the agreements' summaries

- **Status:** Active
- **Rule:** The plant's observed sharing MUST show one card per agreement, in the order the analysis
  returns them. Each card MUST show "Fichero enviado el <fecha>", or "Fichero enviado: sin registrar", the
  application the analysis observed, its supplies' status counts, "Salen del reparto: N · M con
  fecha distinta" when some supply leaves, and its anomaly counts by type; it MUST NOT show the
  unattributed production, which is a finding (UI-AGR-039). Each status and anomaly count MUST come before its label, in tabular figures so the counts align, and a zero
  count MUST read in the secondary text colour. Each card
  and the agreement's page MUST show every recommendation returned as a finding under
  "Qué revisar", in the order UI-AGR-039 sets: a title stating what was found, a detail from the backend's counts, and a link
  worded apart from the title. "Fechas distintas de las registradas" MUST link to "Fijar fechas",
  which opens the set application dates flow from this agreement's observation (UI-AGR-032), and
  still counts as an agreement to review. A "none" recommendation MUST show nothing. The unattributed
  production adds a finding of its own (UI-AGR-039). On
  the agreement's page, "Con avisos" MUST keep the coefficient rows applied on another
  date, not distinguishable, or of a supply with an anomaly of the agreement, and the leaving rows
  that left on another date; its count MUST equal the rows it shows. In "Salen del reparto", N MUST
  be the total of `leavingStatusCounts` and `leavesDistributionStatusCounts`, and M the sum of
  their `appliedDifferentDate`; the line MUST leave out "· M con fecha distinta" when M is 0, and
  MUST NOT show when N is 0. Both counts MUST be read from the summary, never inferred from a
  coefficient's value.

  The plant's page MUST NOT list an anomaly attributed to an agreement, nor any data gap
  (UI-AGR-052): each agreement's are on the agreement's page. When the analysis returns anomalies
  attributed to no agreement, and only then, the plant's page MUST show them after the agreement
  cards in a section headed "Anomalías sin acuerdo", with an inline help next to its heading
  (UI-AGR-038) and, under it, "Estas anomalías empiezan antes de que Datadis muestre aplicado ningún
  acuerdo de reparto para su punto de suministro, así que no se pueden asignar a ninguno. Por eso
  aparecen aquí y no en la página de un acuerdo. Las anomalías de cada acuerdo están en la página
  de ese acuerdo.". Its header MUST count those anomalies alone, as "Anomalías sin acuerdo", with
  an inline help reading "Las anomalías de cada acuerdo se cuentan en su tarjeta y se listan en la
  página del acuerdo; aquí solo se cuentan las que no se asignan a ninguno.", and MUST show no
  anomaly count when there is none.
- **Rationale:** This is what an admin comes to see. The backend owns the order and the
  recommendations; restating either here would let the two disagree. A finding says what the
  analysis saw, which the admin can check, rather than an instruction. A count read down a column
  is compared faster than one at the end of a label of its own length, and the statuses that hold
  rows stand out from those that hold none. A supply leaves whether it is absent from the agreement
  or its coefficient drops to 0 %; the card counts both, as the agreement's page lists both
  (UI-AGR-030). The plant's page repeated each agreement's anomalies and grew long;
  an anomaly is listed, and claimed, on the one page that owns it. An anomaly attributed to no
  agreement belongs to no agreement's page, so the plant's is its only place, and an admin must
  know why it is there rather than on an agreement's page. A header count of anomalies the page no
  longer lists would send the admin looking for them.
- **Implements:** n/a
- **Source:** #418; findings layout: maintainer decision in the #418 review; the "Fijar fechas"
  link, the count before its label, the impossible share's finding and the sent date's wording:
  #419; the supplies that drop to 0 % in "Salen del reparto": lucoenergia/conluz#623; the
  unattributed production out of the card: #477; the summaries alone, "Anomalías sin acuerdo" and
  the header's count: #486; the attribution rule: lucoenergia/conluz OBS-004

### UI-AGR-024 — Anomalies are grouped by supply, with their evidence

- **Status:** Active
- **Rule:** An agreement's page MUST list its anomalies, and the plant's page its anomalies
  attributed to no agreement under "Anomalías sin acuerdo" (UI-AGR-023). On either page they
  MUST be grouped by supply, in the order each supply first appears, keeping the
  analysis order within a supply, under no agreement heading; an anomaly about the whole agreement sits under the supply it
  names. Each anomaly MUST show its type, its start (or range), its end (or "en curso") and its
  evidence as "β esperada X % · β observada Y % · N días medibles" ("1 día medible" for one): X
  the backend's `expectedBeta`, 0 included, Y the β it observed, both in % with 4 decimals, and N
  the days it rests on. An anomaly attributed to no agreement has no expected β, and its evidence
  MUST read "Sin acuerdo aplicado · β observada Y % · N días medibles" instead. The view MUST NOT derive an expected β. When the agreement
  the anomaly is attributed to has a legal activation date L, an `APPLIED_LATE` anomaly's evidence
  MUST read instead "Debía aplicarse desde el L (Orden TED/1247/2021). Hasta el E recibió
  aproximadamente un Y % en lugar del X % comunicado · N días medibles.", E its end, or, without an
  end, "Debía aplicarse desde el L y sigue sin aplicarse: recibe aproximadamente un Y % en lugar
  del X % comunicado · N días medibles.", Y with 2 decimals and X with 4. When X is 0, a supply
  that had to leave the sharing, it MUST read instead "Debía salir del reparto desde el L (Orden
  TED/1247/2021). Hasta el E siguió recibiendo aproximadamente un Y % · N días medibles.", or,
  without an end, "Debía salir del reparto desde el L y sigue recibiendo aproximadamente un Y % · N
  días medibles.". An `APPLIED_EARLY` anomaly's evidence MUST read "Se aplicó antes del L, fecha
  desde la que debía aplicarse. Revisa que la fecha de envío registrada sea correcta · N días
  medibles.". Every date is dd/mm/aaaa. The evidence MUST NOT
  state an application date taken from the anomaly's end; without a legal activation date, it
  MUST stay the generic one. Wherever the view
  counts those days, it MUST call them "días medibles", never "días válidos". UNKNOWN_COEFFICIENT
  MUST read "Coeficiente no registrado".
- **Rationale:** An admin reviews them without a flood, and can check each against the evidence.
  "Recibe X %" read as the share the supply should get, and a "valid" day suggested the other days
  were wrong, when they only lack complete data. "Desconocido" said what the application does not
  know; "no registrado" says what was seen. An observed β alone does not say how far off it is;
  the expected one beside it does. It depends on the agreement the backend attributes the anomaly
  to, which only the backend knows, so it comes from the API and is absent when nothing is
  attributed; saying so where it would be tells the admin the gap is not missing data. Each page
  lists one set of anomalies, so a heading per agreement would only repeat the page's. A late application read like any other β mismatch: it said neither when the
  coefficient was due nor whether the supply still receives a wrong β. The end of an anomaly can
  come from a coefficient not applied or from the next agreement, so it is no application date; the
  legal activation date is the one the distributor answers for. A supply leaving the sharing had
  no coefficient communicated for it, so "en lugar del 0,0000 % comunicado" misstated what was
  sent: the distributor had to stop sharing with it. An observed β is a median, so it
  is approximate, as in the claim (UI-AGR-048). Without a legal date, a contract break, the view
  invents none.
- **Implements:** n/a
- **Source:** #418, lucoenergia/conluz#597; the evidence's wording, "días medibles" and
  "Coeficiente no registrado": #419; the expected β: lucoenergia/conluz#611; the early and late
  evidence: #477; one set per page and "Sin acuerdo aplicado": #486

### UI-AGR-025 — Each kind of date reads one way

- **Status:** Active
- **Rule:** A range of data MUST be written in words ("Del 1 abr 2023 al 31 oct 2026"). A registered
  period MUST read "dd/mm/aaaa – dd/mm/aaaa" with its exclusive end (UI-AGR-019), or
  "dd/mm/aaaa – en curso" while open. An observed range MUST read "Entre el … y el …", and a date the
  data starts on "dd/mm/aaaa o antes". Every date is a local date of the application time zone.
- **Rationale:** One dash, one meaning; the analysis knows a date only as precisely as the data, and
  the view must not claim more.
- **Implements:** n/a
- **Source:** #418

### UI-AGR-026 — A β is a percentage with 4 decimals, and ±0.1 points reads as equal

- **Status:** Active
- **Rule:** Every β on the observed sharing pages MUST be shown as a percentage with 4 decimals. The
  claim text writes an observed β with 2 decimals instead (UI-AGR-048). An observed β within ±0.1
  percentage points of the registered one MUST read as equal; beyond that, it MUST take the warning
  style. β is feminine wherever it is labelled: "β registrada", "β observada".
- **Rationale:** It is the analysis's own tolerance; a difference inside it is not a finding. β
  reads "la beta".
- **Implements:** n/a
- **Source:** #418; the feminine labels: #419; the claim text's observed β: #436

### UI-AGR-027 — A proposed date never reads as an observed one

- **Status:** Active
- **Rule:** A row that cannot be distinguished MUST show "No distinguible" and the proposed date
  marked as proposed. A proposed date MUST NOT be marked or styled as observed.
- **Rationale:** A proposed date is not evidence.
- **Implements:** n/a
- **Source:** #418

### UI-AGR-028 — No reason is given for missing data; "No calculables" says once why its supplies are left out

- **Status:** Active
- **Rule:** A supply without Datadis data MUST show "Sin datos de Datadis", with no reason. A supply
  that cannot be computed MUST show "No calculable", with no reason of its own; the "No
  calculables" section MUST say, in one line under its title, that its supplies hold a coefficient
  in this plant and in another, that their energy cannot be split between the plants, and that they
  are left out of the analysis. It MUST NOT name Σβ (UI-AGR-040).
- **Rationale:** The application cannot know why data is missing. It does know what makes a supply
  not computable: the analysis defines it, the same for every supply listed.
- **Implements:** n/a
- **Source:** #418; the "No calculables" explanation: #419

### UI-AGR-029 — The view sets no order of work, proposes no coefficient and claims no real time

- **Status:** Active
- **Rule:** The view's text MUST NOT imply an order in which to work, propose a coefficient, or
  mention real time.
- **Rationale:** The view places each agreement in time; the registered agreement stays the source
  of truth, and Datadis publishes with days of delay.
- **Implements:** n/a
- **Source:** #418

### UI-AGR-030 — Supplies leaving the distribution are shown with the agreement they leave

- **Status:** Active
- **Rule:** The agreement's page MUST list under "Salen del reparto" every supply that leaves the
  distribution with it, with a "Motivo": each leaving row as "No está en este acuerdo", with the
  agreement it leaves, its β there, its observed leaving date and its status; and each coefficient
  row the backend flags with `leavesDistribution` as "Pasa a 0 %", with its β registrada, β
  observada, observed date and status. The heading's count MUST include both. A flagged row MUST
  also stay under "Por punto de suministro", marked "Sale del reparto". The view MUST NOT infer
  from a coefficient's value that its supply leaves. A leaving row applied on its date MUST read
  "Salida · misma fecha", and on another date "Salida · otra fecha"; any other status reads as a
  coefficient row's.
- **Rationale:** A leaving supply keeps receiving attributed production until its coefficient ends.
  A supply whose coefficient drops to 0 % leaves as surely as one left out of the agreement, but
  only the backend knows the previous agreement's value, so only its flag says so.
- **Implements:** n/a
- **Source:** #418; the rows that drop to 0 %: #419, lucoenergia/conluz#621

### UI-AGR-031 — An observed β comes only from the backend, wherever a conclusion is stated

- **Status:** Active
- **Rule:** Every coefficient row, leaving row and anomaly MUST show the observed β the backend
  returns, and "—" when it returns none. The view MUST NOT compute an observed β.
- **Rationale:** Admins must be able to verify the analysis, against the figure it rests on.
- **Implements:** n/a
- **Source:** #418, lucoenergia/conluz#597

### UI-AGR-032 — Prefilled dates are marked; uncertain dates are left for the admin; every unselected row says why

- **Status:** Active
- **Rule:** Opened from the agreement, every date of the set application dates flow MUST start
  empty, and the undated coefficients MUST start selected. Opened from observed sharing, an exact
  observed date MUST be prefilled and marked "Observada". An exact proposed date, for a coefficient
  whose change cannot be observed, MUST be prefilled and marked "Propuesta", with the explanation
  the observed sharing page gives (UI-AGR-027). An observed range or open date MUST be left empty,
  with the observed value as its hint and "Elige una fecha". Any other row MUST show its stored
  date, or none, unmarked. A row with a prefilled date MUST start selected; a row with a range or
  open date MUST start unselected, and so MUST a row already dated, whatever the observation says.
  An already dated row MUST NOT hold its exact observed or proposed date while unselected; marking
  it MUST prefill that date, and unmarking it MUST empty the field. Below its field, an unselected
  row MUST say why it is unselected: an open date, "Observada el D o antes: Datadis no tiene datos
  anteriores. Elige la fecha real y márcalo."; a range, "Observada entre el D1 y el D2. Elige una
  fecha y márcalo." ("Propuesta" in place of "Observada" for a proposed open date or range); a dated
  row observed on its stored local day, "Fecha registrada correcta."; a dated row observed on
  another day, "Registrada D · Observada D'. Márcalo para corregirla."; a dated row with a proposed
  date, on any day, "Registrada D · Propuesta D'. Márcalo para usarla."; the plant's own supply
  (NOT_OBSERVABLE), "Punto de la planta: Datadis no permite observar su fecha. Normalmente es la
  misma que la del resto del acuerdo; márcalo y ponla a mano."; a NOT_OBSERVED row, in the warning
  tone and still while marked, "Datadis nunca muestra este coeficiente aplicado (recibe un X %).
  Compruébalo en el reparto observado antes de fijar una fecha.", X its `observedBeta` in % with 4
  decimals and the parenthesis left out when the analysis gave none, with "Ver en el reparto
  observado" linking to the agreement's observation; a NO_DATA row, "Sin datos de Datadis: no se
  puede comprobar. Pon la fecha a mano si la conoces."; any other row, "Sin cambios".
  A date edited away from the one it was prefilled with MUST show that one beside it. A leaving
  supply observed leaving on an exact day MUST start with that day as its closing date, marked
  "Observada"; one observed on a range or open date MUST start without one, with its hint.
- **Rationale:** The admin decides the dates. An observed date is evidence and a proposed one is
  not, so neither may pass for the other, and the client infers no day the backend did not give.
  Changing a stored date rewrites a period production was attributed by, so it is never preselected.
  "Sin cambios" on every unselected row left the admin unable to tell a row waiting for a date from
  a correct one. A proposed date is no evidence, so it never confirms a stored date. A greyed
  observed date in a disabled field read as a value already set. A NOT_OBSERVED coefficient may
  never have been applied by the distributor, and a date set over it would hide that.
- **Implements:** n/a
- **Source:** #419; the unselected rows' reasons: #419 review

### UI-AGR-033 — The preview is not reachable with a missing or future date

- **Status:** Active
- **Rule:** "Ver vista previa" MUST stay disabled while a selected row has no date, or a date that
  is invalid or after today, whether typed or picked, and while nothing is selected and no closing
  date is listed. The reason MUST be visible body text; with three missing dates or fewer and no
  invalid one, it MUST name their rows.
- **Rationale:** A dry run of an incomplete or future request can only be refused; the admin
  should see what to fix where they are fixing it.
- **Implements:** n/a
- **Source:** #419

### UI-AGR-034 — Confirming follows an error-free dry run that shows every effect

- **Status:** Active
- **Rule:** The preview MUST render what the dry run (`previewPartitionCoefficientDates`) returns:
  how many coefficients get a date, how many previous coefficients change their end and how many
  supplies leave the distribution, the leaving closures and the coefficients flagged
  `leavesDistribution`; each coefficient's new period, a flagged one marked "Sale del reparto (0
  %)", and each move of the end of a previous coefficient of its supply; each leaving closure;
  each agreement whose status changes; and the community's start date when it moves, explained as
  moving the payback. A closure the backend applies by default on a first activation MUST be
  marked "Cierre por defecto: fecha más temprana del acuerdo". A date before the day the
  agreement's file was sent MUST carry a note that does not block confirming. Each leaving supply
  MUST have an editable closing date, and editing one MUST run the dry run again with it listed. A
  refused dry run MUST show each row's error in the catalogue's words. "Confirmar y aplicar" MUST
  be enabled only while the dry run on screen answered, without error, for exactly what is
  entered.
- **Rationale:** Nothing may be written that the admin has not seen in full. A default closure is
  written without having been asked for, so it is the one most in need of saying so.
- **Implements:** n/a
- **Source:** #419, lucoenergia/conluz#583, lucoenergia/conluz#593; the coefficients that drop to
  0 %: lucoenergia/conluz#621

### UI-AGR-035 — The result shows the effects as written, and every affected read is refreshed

- **Status:** Active
- **Rule:** After a write applies, the result MUST list the effects from the write's own response,
  never the preview's, each coefficient flagged `leavesDistribution` among the supplies that
  leave, with the day it drops to 0 %. Every write that dates coefficients, setting the dates or
  activating, MUST invalidate every agreement and coefficient set of the plant, the plant's active
  coefficients, its observed sharing and each agreement's, every member's payback and the
  community's energy metrics.
- **Rationale:** There is no version token: the write validates again and may differ from the
  preview. A moved community start date moves every member's payback.
- **Implements:** n/a
- **Source:** #419; the coefficients that drop to 0 %: lucoenergia/conluz#621

### UI-AGR-036 — A refused write applies nothing and keeps the dates

- **Status:** Active
- **Rule:** A write answered with a refusal (409, or 400) MUST say that no data was changed, show
  each row's error in the catalogue's words and keep every date entered; "Volver a la vista previa"
  MUST run the dry run again on the data as it stands. A write whose answer never arrived MUST NOT
  be reported as applied or as refused.
- **Rationale:** A concurrent edit can make a previewed request invalid; the admin should not have
  to type the dates again to see why.
- **Implements:** n/a
- **Source:** #419

### UI-AGR-037 — The activation confirmation lists the supplies its first activation closes

- **Status:** Active
- **Rule:** Once a valid date is chosen, "Registrar fecha" MUST list the supplies a dry run of the
  activation at that date reports as closed by default, each with the agreement it leaves and its
  closing day, and nothing when it reports none. "Registrar fecha" MUST wait for that answer, saying
  so. A refused dry run MUST keep it disabled and show the catalogue's errors; a network or server
  failure MUST offer "Reintentar". The activation itself is unchanged.
- **Rationale:** A first activation also closes the coefficients of the supplies absent from the
  agreement, in the same write; the admin should see them before confirming.
- **Implements:** n/a
- **Source:** #419, lucoenergia/conluz#593

### UI-AGR-038 — Both observed sharing pages explain every term, status and anomaly they show

- **Status:** Active
- **Rule:** The plant's observed sharing page and the agreement's MUST offer one way into the
  help: a link in their header, labelled "Cómo leer el reparto observado" as the dialog it opens,
  shown on a phone too. Nothing else on either page, such as a column header, MUST open it. The
  dialog MUST define β registrada, β esperada, β observada, día medible (with why a period has
  fewer measurable days than calendar days), the agreement's application period, each supply's
  period, anomalía sin acuerdo, producción no atribuida (1 − Σβ) with its breakdown (UI-AGR-051):
  "Sin datos", "Le faltó (+) / le sobró (−)" with what each sign means, "Aporte", "Resto de puntos",
  "Sin registrar o no observable" and the total, sale del reparto and activación legal, and MUST list
  every coefficient status, leaving status and anomaly type of the client, each under the label the
  view shows it with. "Activación legal" MUST say how the date follows from the sent date under the
  Orden TED/1247/2021 (a file sent from the 1st to the 10th of a month applies from the 1st of the
  next month, one sent from the 11th on from the 1st of the month after next), and that the sent
  date recorded must be that of the last file the distributor accepted. "Aplicado antes de plazo"
  (APPLIED_EARLY) and "Aplicado tarde" (APPLIED_LATE) MUST be explained against that date, and the
  early one MUST say that it can mean the recorded sent date is wrong, to be checked before
  claiming.

  Besides the dialog, these figures MUST each have an inline help next to them, an info button
  named "Qué es <campo>" that opens its text in place on click, tap or keyboard activation, closes
  with Escape or a click outside, and announces the text once; it MUST NOT open the dialog. On the
  agreement's page, next to the breakdown's column headers and two of its rows: "β registrada": "El
  coeficiente del punto en este acuerdo."; "Sin datos": "La energía que le correspondía por su β
  registrada en los días en que Datadis no tiene sus datos, en puntos de la producción de la
  planta del periodo. Debajo: cuántos días son y qué parte de la producción cayó en ellos."; "Le
  faltó (+) / le sobró (−)": "En los días con datos, la energía que le correspondía por su β
  registrada menos la que recibió, en puntos de la producción de la planta del periodo. Positivo:
  recibió de menos. Negativo: recibió de más."; "Aporte": "Lo que el punto suma a la producción no
  atribuida: Sin datos + Le faltó. El total de esta columna es la producción no atribuida. Cada
  cifra se redondea por separado, así que una suma puede diferir en 0,1."; "Sin registrar o no
  observable": "La parte del acuerdo que no está registrada para ningún punto, o que es de puntos
  que el análisis no puede observar."; the total: "La suma de cada columna. El total de Aporte es
  la producción no atribuida. Cada cifra se redondea por separado, así que una suma puede diferir
  en 0,1.". Below the list table's width, the four column
  helps MUST show once, above the stacked rows. On the plant's page, next to the "Anomalías sin
  acuerdo" heading: "Conluz asigna cada anomalía al acuerdo que Datadis muestra aplicado para ese
  punto cuando la anomalía empieza. Si empieza antes de que se observe ningún acuerdo aplicado para
  el punto (por ejemplo, con datos anteriores al primer acuerdo, o con datos erróneos), no hay
  acuerdo al que asignarla y no tiene β esperada.", which the dialog MUST give for "Anomalía sin
  acuerdo"; next to the header's count, the text of UI-AGR-023. The dialog's breakdown entries MUST
  read as these helps, and its total MUST add "Si la cifra total es negativa, algún dato de
  Datadis es erróneo.". Its "Resto de puntos" entry MUST read "Los puntos cuyo Sin datos y Le
  faltó no llegan a ±0,05 pp, sumados en una fila."
- **Rationale:** The view is read by admins who are not analysts; a status or a figure is only
  useful when its meaning is one tap away from where it is shown. Listing from the client's values
  means a status the backend adds cannot reach the view unexplained. One entry point, named as the
  dialog: the help explains every term of the page, so a second way in to one of its entries adds a
  control without adding an answer. The measurable days of a figure only make sense with the period
  they come from; both periods say their dates are shown beside the measurable days. Early and late
  applications are judged against the legal activation date, not the sent date, so the admin needs
  to know how one follows from the other. A file the distributor rejected and that was sent again
  takes effect from the accepted one, so recording the first sent date makes every later
  application look late. An early application is the case where the sent date recorded is most
  likely wrong, so the help asks the admin to check it before the claim blames the distributor.
  Admins could not tell what a breakdown figure measured (a β? energy? of which total?) without
  opening the dialog, so each figure says it where it is read; the dialog stays the full
  reference, and a help that opened it would be the second way in the dialog rules out. The
  column helps are given once on a phone: four buttons on every stacked row would bury the figures.
  The text is announced once, so a screen reader does not read it twice. Each figure is rounded
  on its own while the sums are exact, so a row can read 3,0 + 1,1 = 4,2; the helps of the two
  sums say so rather than let the admin take it for an error. The rest is summed over the two
  parts the ±0.05 points threshold applies to, so its entry names them rather than "columns",
  which the breakdown now has three of.
- **Implements:** n/a
- **Source:** #419; the legal activation date and the early and late applications: #470,
  lucoenergia/conluz#658; the breakdown: #477; the inline help and "Anomalía sin acuerdo", and
  días incompletos and horas sin datos no longer defined: #486

### UI-AGR-039 — The unattributed production is listed under "Qué revisar" when it matters, in the page's order

- **Status:** Active
- **Rule:** Neither the agreement page's header nor the plant page's agreement cards MUST show the
  unattributed production. An agreement's "Qué revisar", on its card and on its page, MUST list it
  as a finding when |`unallocated`| or `registeredShareWithoutData` reach 1 percentage point, and
  always when it is impossible: below −0.1 percentage points. "Qué revisar" MUST list its findings
  in the order their target sections appear on the agreement's page: "Fechas distintas de las
  registradas" and "Sin aplicación observada" (the supply rows), then the anomalies, then the
  unattributed production, the impossible one included; findings of the same section MUST keep the
  analysis's order. The finding MUST be titled "Producción no atribuida", with the detail "X de la
  producción no llegó a ningún punto con datos: Y por puntos sin datos y Z de lo que faltó o sobró
  a los puntos con datos.", X being `unallocated` in % with one decimal, and Y and Z the totals of
  the breakdown's "Sin datos" and "Le faltó (+) / le sobró (−)" columns (UI-AGR-051), Y in
  percentage points and Z in signed percentage points; when `unregisteredShare` is not 0, " y U
  sin registrar o no observable" MUST come before the period, U in signed percentage points. An
  impossible value MUST instead be titled "Reparto mayor que la producción", with the warning icon
  and the detail "Los puntos reciben un X % más de lo que produce la planta.", X being the share
  without its sign, and MUST be the only finding for it. Either MUST link "Ver desglose" to the
  agreement page's "Producción no atribuida" section (UI-AGR-051), which brings the section into
  view and moves focus to its heading, from the same page and from the plant's cards. The section
  MUST show an impossible total in the warning tone, with "Imposible: los puntos reciben más
  energía de la que produce la planta. Algún dato de Datadis es erróneo; revisa las anomalías con β
  observada muy alta." under its explanation. A value between −0.1 points and 0 MUST read as any
  other. The finding MUST NOT count as an agreement to review, and MUST NOT change the "Todo
  aplicado" notice. The help MUST say that a negative total means wrong Datadis data.
- **Rationale:** A global figure in the header said nothing about where it came from, and was there
  even when it did not matter. Under "Qué revisar" it shows only from 1 point, with a sentence made
  of the same totals as the breakdown it links to, so the admin reads one set of figures in both
  places. Since lucoenergia/conluz#665, `unallocated − registeredShareWithoutData` also holds the
  share not registered or not observable, so the parts are summed from the supplies rather than
  taken from that difference. Supplies cannot receive more than the plant produces, so an
  impossible value always means wrong Datadis data: one supply whose records were a copy of the
  plant's for five months gave −47.5 %. Down to −0.1 points it is rounding, within the tolerance
  the view already uses for β (UI-AGR-026). One figure gets one finding. Counting the agreement as
  one to review would be a conclusion the backend does not draw. The findings follow the page,
  so the admin reads "Qué revisar" top to bottom and each link leads further down; the impossible
  value keeps its warning tone, which keeps it visible where it falls. "Sin aplicación observada"
  has no section of its own: it is about the agreement's application, which the supply rows show.
- **Implements:** n/a
- **Source:** #419; the finding, its threshold, its sentence and "Ver desglose": #477,
  lucoenergia/conluz#664, lucoenergia/conluz#665; the page's order and the breakdown's totals: #486

### UI-AGR-040 — The unattributed production is named in words and says what it is

- **Status:** Active
- **Rule:** The production no supply with data received MUST be labelled "Producción no atribuida".
  Its section on the agreement's page (UI-AGR-051) MUST lead with "Parte de la producción de la
  planta que, según Datadis, no llegó a ningún punto con datos durante la aplicación de este
  acuerdo (N días medibles del D1 al D2).", N being the share's `days` and D1 and D2 its `from` and
  `to` as DD/MM/AAAA ("1 día medible del D1 al D2" for one); the view MUST NOT compute either date.
  The formula, 1 − Σβ or Σβ alone, MUST appear only in the help dialog.
- **Rationale:** Admins understood neither the figure nor where it came from: the label was a
  formula. A name in words and a sentence ahead of the breakdown say what it is where it is read;
  the formula stays in the help, for those who want it. The days are only checkable against the
  period they were counted over.
- **Implements:** n/a
- **Source:** #419; the dates: lucoenergia/conluz#618; leading the section: #477

### UI-AGR-041 — The unattributed production is broken down per supply

- **Status:** Active
- **Rule:** The unattributed production's parts MUST be shown per supply, in the breakdown of
  UI-AGR-051: each supply's share without data, with its days without data, what it lacked (+) or
  had in excess (−) against its registered β, and its Aporte, in percentage points. The view MUST NOT show
  `unallocated − registeredShareWithoutData` as a part of its own.
- **Rationale:** Two global parts hid which supply they came from, so the admin could not tell
  where to look. Since lucoenergia/conluz#665 that difference also holds the share not registered
  or not observable, so shown as a "rest" it mixed deviations with what the agreement does not
  register.
- **Implements:** n/a
- **Source:** #419; per supply: #477, lucoenergia/conluz#664; what it lacked and its Aporte: #486

### UI-AGR-042 — Each row of an agreement shows its measurable days against its own window

- **Status:** Active
- **Rule:** The agreement's coefficient rows and leaving rows MUST show "Días medibles", a column
  in each table and a field in each stacked row on a phone, not sortable. It MUST read "N de M", N
  being the row's `observedValidDays` and M its `windowDays`, followed, on a line of its own, by
  "del D1 al D2", the row's `windowFrom` and `windowTo`, in the table and in the stacked row. A row
  whose window dates are null (windowDays 0) MUST show "N de M" with no interval. The view MUST NOT
  use the agreement's measurable days (the unattributed production's) as M. A NOT_OBSERVABLE row
  MUST show no measurable days, interval included: an empty cell, and no field in its stacked row.
  On a phone the field MUST be labelled "Días medibles de su periodo". The view MUST NOT compute a
  window's dates.
- **Rationale:** A row's measurable days run from its own observed date to the end of the
  agreement's applied window, so a row observed before that window counts more days than the
  window has: rows observed "on or before 01/09/2025" had 426 against 335. Only the row's own
  window, which the backend returns, is a denominator for it. A row of the plant's own supply
  cannot be observed, so it has no days to show.
- **Implements:** n/a
- **Source:** #419; `windowDays`: lucoenergia/conluz#611; the stacked label: #419;
  `windowFrom`/`windowTo`: lucoenergia/conluz#618

### UI-AGR-043 — A coefficient not applied to its supply is named, shown with its evidence and counted

- **Status:** Active
- **Rule:** A `NOT_APPLIED` anomaly MUST be labelled "Coeficiente no aplicado", show its expected
  and observed β and measurable days from the response, and be counted wherever anomalies are
  counted: the agreement card on the plant's page, "Qué revisar" on both pages ("1 coeficiente no
  aplicado", "N coeficientes no aplicados", after the unknown coefficients) and the help
  (UI-AGR-038), where it means "el acuerdo ya se aplica al resto de puntos, pero este punto no
  recibe su nuevo coeficiente.".
- **Rationale:** The admin must see an agreement not applied to a supply: the distributor applies
  it to the plant but leaves one supply on something else, which is a direct claim to the
  distributor. The expected β is the supply's value in that agreement, known only to the backend,
  so the evidence reads it from the response like any other anomaly's (UI-AGR-024).
- **Implements:** n/a
- **Source:** #451, lucoenergia/conluz#625

### UI-AGR-044 — A swapped supply is named and linked

- **Status:** Active
- **Rule:** When `swappedWith` is present, the anomaly MUST name the other supply and link to its
  row. It MUST NOT be derived on the client. The anomaly's detail adds, on a line of its own,
  "Intercambiado con <name> (<CUPS>)", the CUPS left out when it already is the name. The row is
  that supply's anomalies under the same agreement: when they are listed, the name links to them,
  expands them when collapsed, brings them into view and moves focus to their summary; otherwise it
  is plain text. An anomaly with `swappedWith` null names no supply.
- **Rationale:** A swap is a direct claim and must be explicit: two supplies receiving each
  other's coefficient read as two unrelated anomalies unless the view says they are one exchange.
  Whether a swap is reciprocal is decided by the backend over the measured days; the view only
  shows what it returns. A swap is within one agreement, so it is listed on the agreement's page
  (UI-AGR-023), and the other supply's anomalies are the row the link can reach there.
- **Implements:** n/a
- **Source:** #451, lucoenergia/conluz#625; the agreement's page only: #486

### UI-AGR-045 — The supply rows of an agreement's observed sharing filter by status

- **Status:** Active
- **Rule:** The coefficient rows of an agreement's observed sharing MUST be filterable by each
  status, with its count, alongside "Todos" and "Con avisos", following the members page's filter
  pattern: an "Estado" select from the list table's width up, the "Filtros" panel below it. After
  "Todos" and "Con avisos", which keep the rows of UI-AGR-023, the filter MUST offer one option per
  status, labelled as the status chips are, with its count from `coefficientStatusCounts`, in the
  order the agreement card lists them; a status counted at 0 MUST NOT be offered. A status MUST
  list only the coefficient rows in it, and MUST leave "Salen del reparto" as under "Todos".
  Picking a status, or leaving one, MUST return to the first ten rows; switching between "Todos"
  and "Con avisos" keeps the rows shown. When the selected status's count becomes 0 or is missing,
  as after a refetch, the filter MUST read "Todos".
- **Rationale:** Admins review an agreement status by status, for example the supplies not yet
  observed, or the ones not distinguishable before setting dates. The members page is the app's
  pattern for filtering a list by status, so the two lists work alike on both viewports. The counts
  are the card's own, which the backend counts over the rows it returns, so an option and the rows
  it lists never disagree. Hiding an empty status keeps the options to those that list something.
  The options count supply rows, while the leaving rows are counted apart (`leavingStatusCounts`),
  so a status leaves them as they are. A status the data no longer holds would otherwise leave an
  empty table under a value the select cannot show.
- **Implements:** n/a
- **Source:** #449

### UI-AGR-046 — The claim text is offered wherever anomalies are listed, only when there is something to claim, and asks for nothing

- **Status:** Active
- **Rule:** Wherever a page lists anomalies, it MUST offer their claim: the plant's observed
  sharing page "Preparar texto de reclamación" in "Anomalías sin acuerdo", for those anomalies
  alone, and an agreement's observed sharing page in "Anomalías de este acuerdo", for that
  agreement's. Each MUST show it when the analysis is computable and at least one anomaly the
  section lists is of a type the claim covers (UI-AGR-047). It MUST NOT render the button when the analysis is not computable. It MUST NOT
  render it when no anomaly the section lists is of a type the claim covers, nor on the plant's
  page when no anomaly is attributed to none. The claim MUST be built from the observed sharing response already on the
  page, and opening the dialog or copying MUST NOT make any request.
- **Rationale:** A button that opens an empty claim is a dead action. The analysis is expensive
  (UI-AGR-022) and already holds everything the claim says, so it stays the page's only request.
  An admin reviewing one agreement can claim its anomalies from where they read them. A plant whose
  only anomalies are early or late applications has something to claim since #470. An anomaly is
  listed and claimed on the one page that owns it, so a claim never names an anomaly the page it
  was prepared from does not show.
- **Implements:** n/a
- **Source:** #436; the early and late applications: #470; the plant's claim of the anomalies
  attributed to none: #486

### UI-AGR-047 — The claim covers what the distributor answers for, one item per anomaly part, each supply's in date order

- **Status:** Active
- **Rule:** On the plant's page, the claim MUST list the anomalies attributed to no agreement, and
  no other; on an agreement's page, that agreement's anomalies alone. It MUST list those of type
  NOT_APPLIED, UNKNOWN_COEFFICIENT, REVERTED, ENERGY_OUTSIDE_AGREEMENT, NO_ENERGY_IN_AGREEMENT,
  APPLIED_EARLY or APPLIED_LATE, as one numbered item per anomaly part; each part of a split NOT_APPLIED is an item of its own.
  The supplies MUST follow the order the page lists them in (UI-AGR-024): in the order each first
  appears. Each supply's parts MUST be ordered by start date:
  the end of a range start, or the day of a start the data begins on. The page's own order MUST NOT
  change.
- **Rationale:** What the distributor is responsible for is claimed. A late application breaches
  the date the Orden TED/1247/2021 sets. An early application can mean the sent date recorded in
  Conluz is wrong; the maintainer chose to claim it too, and the help asks the admin to check the
  sent date before claiming (UI-AGR-038). With
  supplies in page order, the admin finds each
  item on the page it came from. Within a supply, the analysis's order is not chronological, and a
  letter reads a supply's periods in time order. The latest day a start may fall on is the one date
  every start has.
- **Implements:** n/a
- **Source:** #436; the early and late applications: #470, lucoenergia/conluz#658; the plant's
  claim of the anomalies attributed to none: #486

### UI-AGR-048 — The claim is plain text from a fixed template, with supplies named by their CUPS

- **Status:** Active
- **Rule:** The claim MUST be the template of #436 in plain text: line breaks and a numbered list,
  no markup. What the response gives MUST be filled in, and what it does not MUST be a placeholder
  in brackets and capitals. The plant MUST be named by its CAU alone, "[CAU]" when it has none or
  only whitespace; its name MUST NOT appear. A supply MUST be named by its CUPS alone; its name
  MUST NOT appear. The registered coefficient MUST be the anomaly's `expectedBeta` in % with 4
  decimals, or "[COEFICIENTE COMUNICADO]" when it is null. An observed β MUST be in % with 2
  decimals, preceded by "aproximadamente". A NOT_APPLIED anomaly with `swappedWith` MUST name the
  other supply by its CUPS, on the item of each of the two supplies. An APPLIED_EARLY item MUST read
  "se le aplicó el coeficiente comunicado de [expected β] % antes del [legal activation date], fecha
  desde la que debía aplicarse según la Orden TED/1247/2021.", and an APPLIED_LATE item "se le
  aplicó aproximadamente un [observed β] % en lugar del coeficiente comunicado de [expected β] %,
  que según la Orden TED/1247/2021 debía aplicarse desde el [legal activation date].". The legal
  activation date MUST be that of the agreement the anomaly is attributed to, never the anomaly's
  end, and "[FECHA DE ACTIVACIÓN LEGAL]" when the agreement has none or the anomaly is attributed to
  none. The claim MAY name an agreement's legal activation date; it MUST NOT name the agreement an
  anomaly is attributed to, nor its sent date. Each item MUST be its CUPS line and
  one line that opens with the period, followed by a comma and the sentence of its type. A period
  with a start known to the day and an end MUST read "Del D1 al D2". A start in a range MUST read
  "Desde una fecha entre el D1 y el D2", and a start the data begins on "Desde el D o antes", each
  followed by "hasta el D2". An anomaly that lasts until the end of the data MUST end its period
  with "hasta la fecha de los últimos datos publicados (D)", D being the last analysed day. Every
  date MUST read dd/mm/aaaa.
- **Rationale:** The people sending the claim are not technical and write to any distributor, so
  the text is a finished letter they only complete. The distributor knows the installation and the
  supplies by their formal identifiers; their names in Conluz are internal, which is also why the
  plant's name was taken out of the template. The agreement and its sent date were taken out of the
  template with the maintainer as well; each item leads with its period, so it reads as one
  sentence. A registered coefficient is exact; an observed β is a median of daily data, so it is
  marked approximate and the claim does not overclaim. Naming the other supply of a swap lets the
  distributor correct both at once. A placeholder keeps what Conluz does not know visible, so the
  sender cannot miss it. An early or late item cites the date the law sets, which the distributor
  can check against its own records; the sent date stays out, as it is the community's record. An
  early application may end before the legal date, so its end cannot stand in for it. The backend
  sends an early or late anomaly only for an agreement with a legal activation date
  (lucoenergia/conluz#658); the placeholder keeps a contract break visible rather than inventing a
  date.
- **Implements:** n/a
- **Source:** #436, lucoenergia/conluz#611, lucoenergia/conluz#625; the early and late sentences
  (decisions D1 and D2): #470

### UI-AGR-049 — Conluz only offers the claim to copy, and never sends it

- **Status:** Active
- **Rule:** The dialog MUST show "Revisa el texto, completa los datos entre corchetes y quita lo
  que no quieras reclamar. Conluz no envía nada.", the claim in a read-only, selectable,
  multi-line field labelled "Texto de reclamación", and "Copiar texto". "Copiar texto" MUST put
  exactly the field's text on the clipboard and confirm it with "Texto copiado.", for a moment.
  When the clipboard is missing or refuses the write, it MUST say "No se ha podido copiar.
  Selecciona el texto y cópialo a mano.", and the text MUST stay selectable. The dialog MUST NOT
  offer to send the text. On a phone it is the overlay's sheet (UI-OVL-001).
- **Rationale:** The community decides what to claim and whether to; the text is a draft its
  sender edits and sends. A browser has no clipboard in an insecure context and may deny it, so
  copying by hand must stay possible.
- **Implements:** n/a
- **Source:** #436

### UI-AGR-050 — Each agreement's legal activation date is shown next to its sent date

- **Status:** Active
- **Rule:** Both observed sharing pages MUST show each agreement's legal activation date next to its
  sent date: on the plant's page, each card MUST read "Fichero enviado el <fecha> · Activación legal
  el <fecha>"; on the agreement's page, the "Fichero enviado" fact MUST show "Activación legal
  <fecha>" under the sent date. When the agreement has no legal activation date, nothing more MUST
  be shown. The date MUST read dd/mm/aaaa, formatted as the local date it is (UI-FMT-005).
- **Rationale:** Early and late applications are measured against the legal activation date, not
  the sent date (UI-AGR-038); the admin judges them, and checks the sent date behind them, only
  when both dates are in view. It is the backend's date, so the view never derives it from the sent
  date. On the agreement's page the header holds three facts at most, so the date shares the sent
  date's fact rather than adding one.
- **Implements:** n/a
- **Source:** #470, lucoenergia/conluz#658

### UI-AGR-051 — The agreement page breaks the unattributed production down per supply, as a sum

- **Status:** Active
- **Rule:** When the analysis gives the unattributed production, the agreement's page MUST end with
  a "Producción no atribuida" section. Its table (stacked rows below the list table's width) MUST
  have the columns "Punto", "β registrada", "Sin datos", "Le faltó (+) / le sobró (−)" and "Aporte
  = Sin datos + Le faltó". It MUST list, in the backend's order, the supplies whose
  `shareWithoutData` or `deviation` reach ±0.05 percentage points, each with its name and CUPS, its
  β registrada, "Sin datos" in percentage points, "Le faltó (+) / le sobró (−)" as its `deviation`
  with the sign reversed, in signed percentage points, and "Aporte" as the sum of the two. Under
  "Sin datos", a supply with N days without data, N above 0, MUST read "N días sin datos · X % de
  la producción" ("1 día sin datos" for one), X its `shareWithoutData` over its `registeredBeta`
  in % with one decimal, when its β is above 0, and "N días sin datos" alone when its β is 0. Then
  MUST come, only when some supply is left out, "Resto de puntos" with the sums of the others'
  three figures; only when `unregisteredShare` is not 0, "Sin registrar o no observable" with that
  share in "Aporte" alone; and always a total row, "Total (producción no atribuida)", with the sum of
  each of the three columns, the share not registered or not observable included in Aporte, so
  that its Aporte is `unallocated` when the backend's parts add up to it. The rows that are no
  supply's MUST show "—" for β registrada, and the unregistered row for "Sin datos" and "Le
  faltó". Percentage points have one decimal, a negative value a minus sign "−", and a value that
  rounds to 0 none. Each supply with a row on the page MUST link to it: its coefficient row, or
  else its row under "Salen del reparto". Following the link MUST first reveal the row, returning
  the status filter to "Todos" when it hides the row and showing every row when the row lies past
  the first ten, and then bring it into view and move focus to it. A supply with no row on the page
  MUST be plain text. The view MUST NOT compute any part: every figure is the backend's value or a
  sum of them, and the production share is the backend's two values divided.
- **Rationale:** The admin must find where the figure comes from without recomputing it. The
  backend breaks it down per supply and orders it by size, so the largest parts come first; parts
  under ±0.05 points would read as "0,0" and add only noise, so they are summed. A supply showing
  "3,0 pp" without data and "−1,1 pp" received did not read as adding 4,1 points, and the old total
  was the sum of no column: with what each supply lacked in place of what it received, its Aporte
  is a visible sum, and the total row adds up to the figure the section is about. The share not
  registered or not observable belongs to no supply, so it is a row of its own with a value only
  where it adds. Its days without data say how long a supply was missing, and the share of the
  production they held says how much those days weighed; a supply with β 0 was registered nothing,
  so it has no share to give. A link to a row that the filter or the first ten rows hide would lead
  nowhere, so the page reveals it first.
- **Implements:** n/a
- **Source:** #477, lucoenergia/conluz#664; "Sin registrar o no observable": lucoenergia/conluz#665;
  the columns that add up, the production share and the total row: #486

### UI-AGR-052 — The agreement page lists each supply's incomplete days and missing hours

- **Status:** Removed in #486 (neither observed sharing page lists the data gaps any more)
- **Rule:** The agreement's observed sharing page MUST show "Días incompletos" in its "Producción no
  atribuida" section, after the breakdown, and so only when it has that section (UI-AGR-051); the
  plant's page MUST NOT show them. It MUST say "<analysed range> (todo el periodo analizado)", the range written as
  UI-AGR-025 writes a range of data, and list each supply of `dataGaps` in the backend's order, with
  its name, its CUPS and "N días incompletos · H h sin datos" ("1 día incompleto" for one), then
  "Planta (su propio punto de suministro)" with its figures when `plantDataGaps` misses at least one
  hour. With nothing to list it MUST say "Ningún punto tiene días incompletos en el periodo
  analizado.". The view MUST NOT call these days "excluidos".
- **Rationale:** The share without data is explained by these gaps, and they say which data to ask
  Datadis for. They are counted over the whole analysed range, not over one agreement's window, so
  the range is stated with them. They exclude nothing from the analysis: the backend reports them
  only. They explain an agreement's breakdown, so they sit under it; the plant's page shows the
  agreements' summaries, and listing them there too made it long.
- **Implements:** n/a
- **Source:** #477, lucoenergia/conluz#657; the agreement's page only: #486

## States

| State | Rendered | Actions available |
| --- | --- | --- |
| Draft, first agreement of the plant | Coefficients with no comparison (UI-AGR-004) | Authoring actions |
| Draft, something in force or leaving | Comparison context line, in-force lines per row, "Salen del reparto" when supplies leave (UI-AGR-002, UI-AGR-004) | Authoring actions |
| Draft holding applied or closed rows | Anomaly warning, application columns and filter (UI-AGR-005) | Authoring actions |
| Editing | Live sum (UI-AGR-001) and, in kW, the rounding caption (UI-AGR-003) | Save, cancel, add, remove and revert rows |
| Published, rows selected | Selection bar with count and "Acciones" (UI-AGR-006) | The actions that apply to the selection |
| List loading | Skeleton rows in the layout on screen | Creating, once the plant has arrived |
| List empty, the plant has no agreements | "No se encontraron acuerdos de reparto" | Creating |
| List with no results, a search or a status filter hiding every agreement | "No hay acuerdos de reparto que coincidan" (UI-AGR-015) | "Limpiar filtros", which clears both |
| List read failed | "No se pudieron cargar los acuerdos de reparto." in place of the rows (UI-LST-004) | "Reintentar" |
| List of more than 25 agreements | 25 rows and the pagination (UI-LST-005) | Changing page; a new search or filter returns to the first |
| Observed sharing loading | "Calculando el reparto observado…" and its progress, with no figure | None |
| Observed sharing not computable, the plant supply without data | "No se puede calcular el reparto observado"; no agreement and no recommendation (UI-AGR-028) | "Ver el punto de la planta", with the plant's `canReadSupply` |
| Observed sharing read failed | "No se pudo cargar el reparto observado." | "Reintentar" |
| Agreement observation filtered by a status | Only that status's supply rows, the first ten until "Mostrar todos"; "Salen del reparto" as under "Todos" (UI-AGR-045) | Another option of "Estado", or of "Filtros" on a phone |
| Claim text open | The notice, the claim in a read-only field (UI-AGR-049) | "Copiar texto", closing |
| Observed sharing help open | "Cómo leer el reparto observado": the terms, every status and anomaly type (UI-AGR-038) | "Cerrar" |
| Agreement observation of a draft | The catalogue's text for `SHARING_AGREEMENT_NOT_OBSERVABLE`, as a note | None |
| Set application dates, dates step | The rows, prefilled when opened from observed sharing (UI-AGR-032); the reason "Ver vista previa" is disabled (UI-AGR-033) | "Misma fecha para todos", "Ver vista previa", "Cancelar" |
| Set application dates, preview | The dry run's effects, default closures marked (UI-AGR-034) | Editing a closing date, "Volver a las fechas", "Confirmar y aplicar" once error-free |
| Set application dates, preview refused or failed | Each row's error, or "No se pudo calcular la vista previa." | "Volver a las fechas"; "Reintentar" on a failure |
| Set application dates, applied | "Fechas aplicadas en …" and the effects as written (UI-AGR-035) | "Ver el acuerdo"; "Volver al reparto observado" when opened from it |
| Set application dates, write refused | "No se han aplicado las fechas", each row's error, the dates kept (UI-AGR-036) | "Volver a la vista previa", "Cancelar" |
| Set application dates of a draft | "Este acuerdo es un borrador. Publícalo antes de fijar sus fechas de aplicación." | None |

## Accepted exceptions

None.
