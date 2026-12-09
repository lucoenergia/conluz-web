# UI spec document — Members

| | |
| --- | --- |
| **Prefix** | `UI-MBR` |
| **Status** | Active |
| **Routes** | `/members` |
| **Roles** | A caller whose active community carries `canManageMemberships`; registration, the import, invitations, the send to selected members and the investment need their own capabilities (UI-MBR-008, UI-MBR-018, UI-MBR-012, UI-MBR-037, UI-MBR-043) |
| **Domain rules** | `lucoenergia/conluz`: MEM-004, MEM-005, MEM-007, MEM-008, MEM-009, MEM-010, MEM-011, MEM-012, MEM-013, MEM-025, MEM-026, MEM-027, MEM-028, MEM-029, MEM-030, MEM-033, MEM-034, MEM-037, MEM-038, MEM-039, MEM-040, MEM-042, MEM-043, MEM-044, ACC-003, ACC-008, ACC-010 |
| **Design reference** | The members page search and filters, screens A–D, mobile and desktop: https://claude.ai/artifact/RwsRYG1EqfMcnBmbysot93 (#331) |
| **Last reviewed against code** | #483 |

## Purpose

Let an admin of a community keep its roster: register members, one by one or from a CSV file, and
invite them to join, one by one or several selected at once, see which members are still pending and where their invitation stands, see which members can no longer log in and invite them back, correct
the record the community keeps on each member, and suspend or reactivate a member's access to the
community, knowing what removing or suspending them does, and keep it from losing its last active admin; find a member, or the members in a
given status or role, by searching and filtering the roster; and record the investment each member
contributed. This document covers only the rules #272, #275, #276, #284, #309, #328, #331, #358,
#411, #423, #480 and #483 introduced or changed; the rest of the members page is not covered yet.

## Rules

### UI-MBR-001 — Each member action is offered from the row's own capability

- **Status:** Active
- **Rule:**
  - "Editar ficha" MUST be offered when the membership's `capabilities.canEditRecord` is true, on
    any role and state, the caller's own row included.
  - The suspend/reactivate item (UI-MBR-005) MUST be offered only from `canDisable` / `canEnable`.
  - A capability absent from the payload MUST count as false, so a backend that does not send it
    shows neither action.
- **Rationale:** A community admin can no longer change another user's account, so the record and
  the membership are where they correct and suspend a member. The backend answers per row; the
  page reads that answer and never a role. Counting an absent capability as false lets this release
  ship before the backend that reports it.
- **Implements:** MEM-027, MEM-028, ACC-008
- **Source:** #272

### UI-MBR-002 — A record edit sends the whole record

- **Status:** Active
- **Rule:**
  - Saving MUST send every record field (name, number, contact email, address, phone), changed or
    not.
  - An empty optional field MUST be sent as no value (`null`), which clears it.
  - The personal ID MUST be shown read-only and never sent.
  - After a save the roster, and every supply read that names the member, MUST be refreshed.
- **Rationale:** The endpoint replaces the record, so a field left out would be cleared rather than
  kept. The personal ID identifies the account, which the record never writes.
- **Implements:** MEM-028
- **Source:** #272

### UI-MBR-003 — Record errors are shown where they apply

- **Status:** Active
- **Rule:**
  - A blank name, a number that is not an integer of 0 or more, and a contact email that is
    present but not an email MUST each be shown on their field, and MUST NOT send a request.
  - A `MEMBERSHIP_WITHOUT_CONTACT_EMAIL` refusal MUST be shown on the contact email field, and a
    `FIELD_TOO_LONG` refusal on the address on the address field (UI-ERR-007).
  - A 403, a 404 and any other refusal MUST each be shown for the whole form, with its own message.
  - After any refusal the dialog MUST stay open, with the values as typed.
- **Rationale:** An admin's membership must keep a contact email; the field it is about is where
  the admin will look. A too-long address names its field, and is fixed there. The backend's other
  validation errors name no field, so only the client's own checks and these two codes can be
  placed on one.
- **Implements:** MEM-028, API-004
- **Source:** #272; changed in #411 (a too-long address on the address field)

### UI-MBR-004 — A pending invitation says where its next resend goes

- **Status:** Active
- **Rule:** When the membership has not been accepted and has an invitation link that can still be
  used (`acceptedAt` null, `invitationExpiresAt` set), the record form MUST say that the next resend
  goes to the new contact email.
- **Rationale:** A link already sent stays valid, but the next one goes to the record's contact
  email. Without the notice, changing it would silently redirect the next invitation.
- **Implements:** MEM-028
- **Source:** #272

### UI-MBR-005 — Suspend and reactivate are one item

- **Status:** Active
- **Rule:** The row menu MUST offer "Suspender" when the membership is enabled and `canDisable` is
  true, and "Reactivar" when it is disabled and `canEnable` is true, never both. Either one MUST
  open a confirmation naming the member and the community before it is sent.
- **Rationale:** A caller who may do either is granted both capabilities; the membership's own
  `enabled` decides which one applies.
- **Implements:** MEM-027
- **Source:** #272

### UI-MBR-006 — A suspended membership is shown as suspended

- **Status:** Active
- **Rule:** A row whose membership is disabled MUST show "Suspendido", in both layouts, whether or
  not the membership has been accepted.
- **Rationale:** It names the state the "Suspender" action produces. A suspended membership grants
  nothing whether or not it was accepted, so "Suspendido" is the state that tells the admin what to
  do about it (UI-MBR-010).
- **Implements:** MEM-005
- **Source:** #272; changed in #275 (suspended wins over pending)

### UI-MBR-007 — A member without email is named alone

- **Status:** Active
- **Rule:**
  - Wherever a member's email is shown next to their name (the roster, the community admins page),
    a member without email MUST be shown without it, with no empty parentheses, separators or blank
    line.
  - On the roster, both layouts MUST show the DNI/NIE/NIF as secondary information: under the name
    in the table, as "email · DNI/NIE/NIF", or the DNI/NIE/NIF alone when there is no contact email;
    in the narrow list, on the line "role · DNI/NIE/NIF", with the email on its own line, left out
    when there is none.
  - Elsewhere, a member without email MUST be shown by name alone.
- **Rationale:** An account, and a member record, may have no email. Admins search the roster by
  DNI/NIE/NIF (UI-MBR-031), so each row shows it, on every viewport, whether or not there is an
  email.
- **Implements:** ACC-003
- **Source:** #272; changed in #275 (the add-member picker it also covered was removed, UI-MBR-016);
  changed in #276 (the community admins dialog became the community admins page, UI-ADM-002);
  changed in #331 (the roster shows the DNI/NIE/NIF as secondary information, maintainer decision)

### UI-MBR-008 — A registration sends the whole record and the personal ID

- **Status:** Active
- **Rule:**
  - "Registrar miembro" MUST be offered when the active community's `capabilities.canRegisterMembers`
    is true. A capability absent from the payload MUST count as false.
  - The form MUST ask for the personal ID and the full name, both required, and for the member
    number, contact email, address and phone, all optional, with the record form's checks
    (UI-MBR-003). A missing personal ID MUST be shown on its field and send no request.
  - Submitting MUST send every field. An empty optional field MUST be sent as `null`. The personal
    ID MUST be sent as typed, without normalising it.
  - A `MEMBERSHIP_ALREADY_EXISTS` refusal MUST say, for the whole form, that the person is already
    in the community, and the form MUST keep what was typed.
- **Rationale:** Registration replaces linking an existing account: the community records the
  member by their personal ID, whether or not they have an account, and never learns which. The
  backend normalises the personal ID, so a typed form with dots or a lower-case letter is not a
  mistake to point out. The record fields are the record form's, so the two cannot drift.
- **Implements:** MEM-007, MEM-008
- **Source:** #275

### UI-MBR-009 — A registered member is pending, and may be invited straight away

- **Status:** Active
- **Rule:**
  - After a registration the roster MUST be refreshed and show the member as pending (UI-MBR-010),
    never invited (UI-MBR-030). Registering MUST send no invitation.
  - When the registered record has a contact email and the response's `capabilities.canInvite` is
    true, the dialog MUST offer "Invitar ahora", which sends the first invitation (UI-MBR-012). A
    refusal MUST be shown in the dialog, which stays open.
  - When the record has no contact email, the dialog MUST NOT offer "Invitar ahora", and MUST say
    to add one from "Editar ficha".
- **Rationale:** Registering only records the member, so the admin decides when they are told.
  Inviting is the next step in most cases, so it is one click away, but only where the backend
  would accept it: without a contact email there is nowhere to send it.
- **Implements:** MEM-007, MEM-009
- **Source:** #275; changed in #331 (the never-invited state is now UI-MBR-030's)

### UI-MBR-010 — The roster tells active, pending and suspended members apart

- **Status:** Active
- **Rule:**
  - A row whose membership is disabled MUST show "Suspendido" (UI-MBR-006).
  - A row whose membership is enabled and not accepted (`acceptedAt` null) MUST show its pending
    sub-status (UI-MBR-030).
  - A row whose membership is enabled and accepted MUST show "Activo", or "Activo · Sin acceso a la
    plataforma" when its member closed their access (UI-MBR-030).
  - The "Activos" count MUST count only the accepted, enabled memberships, those without access to
    the platform included.
  - Each applies in both layouts.
- **Rationale:** A pending membership grants no access until it is accepted, so showing it as
  active, or counting it among the active members, would tell the admin that someone has access who
  does not. Its sub-status names what the admin can do about it. A member who closed their access to
  the platform is still a member, with their record and supplies, so they stay among the active
  ones; their sub-status says they cannot log in.
- **Implements:** MEM-004, MEM-005, MEM-044
- **Source:** #275; changed in #331 (a pending row shows its sub-status, not "Pendiente"); changed
  in #483 (members without access to the platform, ADR-0009 §4 in lucoenergia/conluz)

### UI-MBR-011 — A pending row shows where its invitation stands

- **Status:** Removed (#331: superseded by UI-MBR-030, whose pending sub-status replaces the
  invitation caption and the link's expiry date)
- **Rule:** A row whose membership is not accepted MUST show its invitation state, under the status
  in the table and as an "Invitación" field in the narrow list:
  - "Sin invitar" when `invitedAt` is null;
  - "Enlace activo hasta el" and the date of `invitationExpiresAt`, in the app time zone, when it is
    set;
  - "Enlace caducado o revocado" when `invitedAt` is set and `invitationExpiresAt` is null.
  An accepted row MUST show no invitation state.
- **Rationale:** "Never invited" and "invited, but the link no longer works" call for different
  actions (UI-MBR-012), and only `invitedAt` tells them apart. The backend sends
  `invitationExpiresAt` only while the link can be used, so the screen reads no clock.
- **Implements:** MEM-013
- **Source:** #275; removed in #331

### UI-MBR-012 — Each invitation write is offered from canInvite and the row's state

- **Status:** Active
- **Rule:**
  - Every item below MUST require the membership's `capabilities.canInvite`. A capability absent
    from the payload MUST count as false.
  - "Invitar" MUST be offered only on a row that is pending, enabled and never invited.
  - "Reenviar" MUST be offered only on a row that is pending, enabled and invited before, whether
    its link is active or not.
  - "Revocar enlace" MUST be offered only on a pending row with an active link, enabled or not.
  - A row without access to the platform (UI-MBR-030) MUST offer the items of UI-MBR-050 instead.
    Any other accepted row MUST offer none.
  - Each MUST open a confirmation naming the member and the community before anything is sent.
  - After each one that succeeds, the roster MUST be refreshed. A refusal refreshes it only as
    UI-MBR-014 says.
- **Rationale:** `canInvite` answers whether this caller may ever invite this member; the state
  answers which write applies now. The first invitation and a resend are different endpoints, and
  the backend refuses each in the other's state. A suspended member cannot be sent anything, but a
  link already sent to them can still be stopped. A member without access to the platform takes
  the same writes, but their state is read differently: they accepted once, so only their link says
  which write applies.
- **Implements:** MEM-009, MEM-010, MEM-011, MEM-025
- **Source:** #275; changed in #483 (rows without access to the platform, ADR-0009 §4 in
  lucoenergia/conluz)

### UI-MBR-013 — The bulk send asks once and goes on while invitations remain

- **Status:** Removed (#328: superseded by UI-MBR-037 to UI-MBR-041, which send to the members the
  admin selects instead of to a set the screen cannot show)
- **Rule:**
  - "Enviar invitaciones pendientes" MUST be offered when the active community's
    `capabilities.canInviteMembers` is true. A capability absent from the payload MUST count as
    false.
  - It MUST ask for confirmation before the first request.
  - After each request it MUST show how many invitations were sent and how many remain, and MUST
    offer to send the next batch while some remain, and only then.
  - After each request that succeeds, the roster MUST be refreshed.
  - A refusal MUST be shown in the dialog.
  - The screen MUST NOT count the eligible members itself.
- **Rationale:** The backend chooses who qualifies and sends a limited batch per request, and says
  how many remain. Counting on the client would restate that rule and drift from it.
- **Implements:** MEM-012
- **Source:** #275

### UI-MBR-014 — Each invitation refusal has its own message

- **Status:** Active
- **Rule:**
  - `MEMBERSHIP_WITHOUT_CONTACT_EMAIL` MUST say the member has no contact email and point to "Editar
    ficha".
  - `MEMBERSHIP_DISABLED` MUST say the member is suspended.
  - `MEMBERSHIP_INVITATION_UNAVAILABLE` MUST say invitations cannot be sent right now.
  - `MEMBERSHIP_INVITATION_RESEND_LIMIT_REACHED` MUST say when another resend will be possible,
    from `params.retryAfterSeconds`, or from the `Retry-After` header when the body has none.
  - After `MEMBERSHIP_ALREADY_INVITED`, `MEMBERSHIP_NOT_INVITED`, `MEMBERSHIP_DISABLED` or a
    `MEMBERSHIP_ALREADY_EXISTS` that answers an invitation write, the roster MUST be refreshed and
    the message MUST say so.
- **Rationale:** Each refusal calls for something different from the admin. The last four mean the
  row changed since it was read (invited, accepted or suspended elsewhere), so the refreshed row
  shows the actual state and the actions it allows.
- **Implements:** MEM-009, MEM-010, MEM-025
- **Source:** #275

### UI-MBR-015 — A member who owns supplies is not removed, and the admin is told why

- **Status:** Active
- **Rule:** When removing a member is refused with `MEMBERSHIP_OWNS_SUPPLIES`, the page MUST say
  that the member owns supplies in this community, recommend suspending them to stop their access,
  and say, in one sentence, that to remove them the holder of their supplies must be changed first
  (UI-SUP-024). It MUST NOT link to the transfer. The member MUST stay in the roster.
  This applies to a row whose role is `COMMUNITY_MEMBER`; an admin's refusal is UI-MBR-029.
  Since a row whose `ownsSupplies` is true offers no removal (UI-MBR-048), this is the fallback for
  a refusal that arrives although the row's `ownsSupplies` was false: the member came to own a
  supply after the roster was read.
- **Rationale:** The generic error gave the admin no way forward. Suspending stops the member's
  access in this community without deleting anything, and needs nothing done first, so it is the
  step the message recommends. Since the transfer exists, changing the holder of their supplies is
  the way to remove them that keeps the supplies and their history; neither step is done from this
  page.
- **Implements:** MEM-029
- **Source:** #275 (maintainer decision; lucoenergia/conluz#412); #309 (scoped to a member's row);
  changed in #423 (the way out is the transfer); changed in #480 (the fallback of UI-MBR-048,
  lucoenergia/conluz#663, ADR-0009 in lucoenergia/conluz)

### UI-MBR-016 — The page reads no user list and links no existing account

- **Status:** Active
- **Rule:** The members page MUST NOT read `GET /api/v1/users` and MUST NOT send
  `POST /api/v1/communities/{communityId}/memberships`. Members join the roster by registration
  (UI-MBR-008) only.
- **Rationale:** These served the "Añadir miembro" picker, which linked an existing account to the
  community. Registration replaces it: the community records the member by their personal ID and
  invites them, so the page has no use for the list of accounts.
- **Implements:** MEM-007, MEM-008
- **Source:** #275

### UI-MBR-017 — An invalid DNI/NIE/NIF is shown on its field

- **Status:** Active
- **Rule:** When a registration is refused with `USER_PERSONAL_ID_INVALID`, the refusal MUST be
  shown on the personal ID field, not for the whole form, and the form MUST keep every value as
  typed.
- **Rationale:** The refusal is about that one field: the personal ID's format or its control
  letter is wrong, and the admin corrects it there. The page still sends the ID as typed
  (UI-MBR-008); the backend decides whether it is valid.
- **Implements:** ACC-010
- **Source:** #276 (maintainer decision; lucoenergia/conluz#398)

### UI-MBR-018 — The import is offered from canRegisterMembers

- **Status:** Active
- **Rule:** "Importar miembros" MUST be offered when the active community's
  `capabilities.canRegisterMembers` is true, and only then; a capability absent from the payload MUST
  count as false.
- **Rationale:** The import registers each row as a registration does, for the same callers, and no
  capability names the import itself.
- **Implements:** MEM-030
- **Source:** #284; #300 (the legacy user import's capability was retired in lucoenergia/conluz#447)

### UI-MBR-019 — The dialog explains each column and offers a header-only template

- **Status:** Active
- **Rule:**
  - The import dialog MUST list each accepted column with its header exactly as the file names it
    (in English, with its case), what it means, whether it is required, and an example.
  - It MUST offer a template to download, `plantilla-miembros.csv`: a UTF-8 byte order mark followed by
    the header line alone, with the columns separated by `;`.
- **Rationale:** The header is the parser's name for the column, so translating it would make the
  admin write a header the backend refuses. A template with an example row would register that
  example whenever an admin forgot to delete it. The byte order mark makes Excel open the template
  as UTF-8, so accented names typed into it survive.
- **Implements:** MEM-030
- **Source:** #284 (maintainer decision on the template)

### UI-MBR-020 — The dialog states what the import does and accepts

- **Status:** Active
- **Rule:** Before the import, the dialog MUST say that importing registers members and sends
  nothing, and that invitations are sent afterwards one by one or by selecting several in the list
  (UI-MBR-037); that spaces, dots and hyphens in the DNI/NIE/NIF are ignored; that both Excel exports,
  "CSV UTF-8" and "CSV (delimitado por punto y coma)", are accepted and "Texto Unicode" is not; that a
  file holds at most 1000 members; and that importing the same file again is safe.
- **Rationale:** Each answers a question an admin preparing a file would otherwise answer by trial:
  whether the members are emailed, whether the DNI must be retyped, which "Guardar como" choice to
  make, how large a file may be, and whether retrying after a partial failure duplicates anyone.
- **Implements:** MEM-030
- **Source:** #284 (maintainer decision on the encoding note); #328 (how invitations are sent)

### UI-MBR-021 — The import sends the file and cannot be interrupted

- **Status:** Active
- **Rule:**
  - The import MUST send the chosen file as the `file` part of a multipart request to `importMembers`,
    and MUST NOT send `POST /api/v1/users/import`.
  - While the request runs, the dialog MUST show that it is importing and MUST NOT be closable.
- **Rationale:** The legacy user import created accounts with passwords from the file; its endpoint
  was retired in lucoenergia/conluz#447, and the import must never fall back to it. An import of
  many rows takes several seconds, and closing the dialog meanwhile would hide a result that cannot
  be asked for again.
- **Implements:** MEM-030
- **Source:** #284; #300 (endpoint retired in lucoenergia/conluz#447)

### UI-MBR-022 — A file refused as a whole says why, and that nothing was registered

- **Status:** Active
- **Rule:**
  - Each whole-file refusal code MUST have its own message. The header codes MUST list the headers in
    `params.headers`, and `MEMBERSHIP_IMPORT_TOO_MANY_ROWS` MUST state `params.maxRows`.
  - Each MUST say that no member was registered, and the dialog MUST keep the chosen file.
  - Any other failure MUST say only that the import failed.
- **Rationale:** Each refusal calls for a different correction to the file, and the admin needs to
  know it is safe to send it again. A failure that is not the file's, such as a dropped connection,
  does not tell whether anything was registered, so the dialog does not claim it.
- **Implements:** MEM-030
- **Source:** #284

### UI-MBR-023 — Each failed row gives its line and a reason in Spanish

- **Status:** Active
- **Rule:**
  - The result MUST say how many members were registered and how many rows failed, and MUST list each
    failed row with its line number and its reason.
  - The reason of a row refused for its values MUST be built from its `errors`: a Spanish label for
    each column and a text for each constraint, with its `params`, every broken rule listed. A
    constraint the page does not know MUST still name its column.
  - The other row codes MUST have their own text.
  - The server's `message` MUST NOT be shown.
- **Rationale:** The server's message is in the request's language and words the rules its own way,
  so it can read as a foreign error in a Spanish screen. The structured errors let the
  page word every rule the way the rest of the screen does, and list all of them at once, so a row is
  corrected in one pass.
- **Implements:** MEM-030
- **Source:** #284

### UI-MBR-046 — A row refused for a too-long value states the limit and the length

- **Status:** Active
- **Rule:**
  - A failed member import row with constraint `FIELD_TOO_LONG` MUST name its column and state the
    `maxLength` and `n` it carries: "<Columna>: puede tener como máximo {maxLength} caracteres;
    tiene {n}.".
  - Without readable params, it MUST read "<Columna>: el texto es demasiado largo.".
- **Rationale:** The backend uses one generic code for every length limit, so the admin needs the
  limit and the length to fix the file; without them, the row still says what is wrong, not only
  that the value is invalid. The supply import words it the same way (UI-SUP-022).
- **Implements:** MEM-030, API-004
- **Source:** #411, lucoenergia/conluz#574

### UI-MBR-024 — After an import, the roster is refreshed and the result says how to invite

- **Status:** Active
- **Rule:**
  - After an import that succeeds, the roster MUST be refreshed.
  - When at least one member was registered, the result MUST say that no invitation has been sent,
    and, when the active community's `capabilities.canInviteMembers` is true, that the new members
    can be invited by selecting them in the list (UI-MBR-037); otherwise, that they show as pending.
  - The import dialog MUST NOT send anything, nor open any send.
- **Rationale:** Registered members are pending until invited, and inviting is the step that
  follows an import. The send to selected members names everyone before sending, which a hand-over
  from the import could not do for members it has just registered and the admin has not seen.
- **Implements:** MEM-030
- **Source:** #284, #328

### UI-MBR-025 — The roster shows the community's record, never the account

- **Status:** Active
- **Rule:**
  - Every place the page shows a member's data — the name and contact email in the roster, the
    row's menu labels, the record dialog's seeding and its read-only personal ID, and the names in
    the invitation, suspension, role-change and removal dialogs — MUST read it from the roster row's
    own fields (`fullName`, `memberNumber`, `contactEmail`, `address`, `phoneNumber`, `personalId`),
    never from its `user`, which carries the account's id only.
  - "Puntos de suministro" MUST be offered from the row's `capabilities.canListSupplies`.
  - A person in several communities MUST be shown, on each community's roster, with that
    community's record.
- **Rationale:** Each community keeps its own record of a member, and the account may hold what
  another community or the person entered. The membership now names its record as the member
  responses do, and reports the supplies capability itself, since its user is a reference.
- **Implements:** MEM-026
- **Source:** #302, lucoenergia/conluz#448

### UI-MBR-026 — The last active admin's removal is shown disabled, with the reason

- **Status:** Active
- **Rule:**
  - On a row whose `lastActiveAdmin` is true, "Eliminar" MUST be shown disabled, with "Es el último
    administrador activo de la comunidad. Primero haz administrador a otro miembro activo." under
    it, and its confirmation MUST NOT open. This reason wins over the supply owner's (UI-MBR-048).
  - "Eliminar" MUST still be shown only where the row's `capabilities.canDelete` offers it, so never
    on the caller's own row, where the backend reports it false.
  - A `lastActiveAdmin` absent from the payload MUST count as false.
- **Rationale:** The backend refuses this removal and reports it in advance, apart from `canDelete`,
  which only says the caller may ask. A disabled item with its reason tells the admin why and what
  to do first, where an enabled one led to a request bound to fail; it follows "Revocar rol" on the
  platform admins page (UI-PAD-004). Counting the absent field as false keeps the page as it was
  against a backend that does not send it.
- **Implements:** MEM-033, MEM-034
- **Source:** #309, lucoenergia/conluz#449; changed in #480 (the caller's own row offers no
  "Eliminar": a community admin may not remove their own membership, lucoenergia/conluz#669,
  ADR-0009 §5 in lucoenergia/conluz)

### UI-MBR-027 — The last active admin cannot be changed to Miembro

- **Status:** Active
- **Rule:**
  - In the "Cambiar rol" dialog of a row whose `lastActiveAdmin` is true, the caller's own included,
    the Miembro option MUST be disabled, with the reason of UI-MBR-026 under the role field, and
    Confirmar MUST stay disabled while Miembro is selected.
  - "Cambiar rol" itself MUST still be offered from the row's `capabilities.canUpdateRole` alone.
  - A `lastActiveAdmin` absent from the payload MUST count as false.
- **Rationale:** On that row demoting is the only role change, and the backend refuses it. The page
  offers no "Hacer miembro" item: the role is chosen in the "Cambiar rol" dialog, so the choice the
  backend would refuse is disabled there. Confirmar stays disabled because a refetch can make the row
  the last active admin while Miembro is already selected.
- **Implements:** MEM-033
- **Source:** #309 (maintainer decision on where the role change is disabled), lucoenergia/conluz#449

### UI-MBR-028 — A last-admin refusal says why, and the roster is refreshed

- **Status:** Active
- **Rule:** When the role change or the removal is refused with 409 `MEMBERSHIP_LAST_ACTIVE_ADMIN`,
  the page MUST show the reason of UI-MBR-026 followed by "Hemos actualizado la lista.", MUST
  refresh the roster, and the row MUST stay with its role unchanged.
- **Rationale:** The page disables both actions on the last active admin's row, so this refusal
  means the roster was stale: another admin was demoted, suspended or removed since it was read, or
  two admins acted at once. The refreshed row shows the actions disabled with their reason
  (UI-MBR-026, UI-MBR-027), and the message says the list changed, as the invitation refusals that
  mean a stale row do (UI-MBR-014).
- **Implements:** MEM-033
- **Source:** #309, lucoenergia/conluz#449

### UI-MBR-029 — An admin who owns supplies is not removed, and the caller is told to demote them first

- **Status:** Active
- **Rule:** When removing a row whose role is `COMMUNITY_ADMIN` is refused with
  `MEMBERSHIP_OWNS_SUPPLIES`, the page MUST say that the admin owns supplies in this community,
  recommend changing their role to member and then suspending them to stop their access, and say,
  in one sentence, that to remove them the holder of their supplies must be changed first
  (UI-SUP-024). It MUST NOT link to the transfer. The admin MUST stay in the roster.
  Since a row whose `ownsSupplies` is true offers no removal (UI-MBR-048), this is the fallback for
  a refusal that arrives although the row's `ownsSupplies` was false.
- **Rationale:** A community admin cannot suspend another admin, so the member's wording
  (UI-MBR-015) recommended a step the caller cannot take; once demoted, the person can be suspended.
  The removed row's role picks the wording: it is the target's data, not the caller's authorization.
- **Implements:** MEM-029, MEM-034
- **Source:** #309, lucoenergia/conluz#449; changed in #423 (the way out is the transfer); changed
  in #480 (the fallback of UI-MBR-048, lucoenergia/conluz#663, ADR-0009 in lucoenergia/conluz)

### UI-MBR-030 — Each membership shows one derived status

- **Status:** Active
- **Rule:** The members page MUST derive one status per membership, evaluated in this order:
  (1) Suspendido if `enabled` is false; (2) Activo · Sin acceso a la plataforma if `acceptedAt` is
  set and `accessClosed` is true; (3) Activo if `acceptedAt` is set; (4) otherwise Pendiente, with
  the first matching sub-status: Invitación enviada (`invitationExpiresAt` set), Sin email
  (`contactEmail` null), Sin invitar (`invitedAt` null), Invitación caducada o revocada (`invitedAt`
  set, `invitationExpiresAt` null). An absent `accessClosed` MUST count as false.
- **Rationale:** The contract has no status field. Suspendido goes first because invitations to a
  disabled membership always fail (`409 MEMBERSHIP_DISABLED`). A member who closed their access is
  still a member, so their status is a kind of Activo, but they cannot log in until invited back,
  which is what the admin needs to see. A usable link outranks a missing email because the member
  can still accept. Sin email outranks the rest because no send can succeed
  (`400 MEMBERSHIP_WITHOUT_CONTACT_EMAIL`). Expired and revoked share a label because the contract
  cannot tell them apart and both lead to the same action.
- **Implements:** MEM-004, MEM-005, MEM-013, MEM-044
- **Source:** #331; changed in #483 (the access-closed sub-status, ADR-0009 §4 in
  lucoenergia/conluz)

### UI-MBR-031 — The search matches name, DNI/NIE/NIF and email as typed

- **Status:** Active
- **Rule:** Member search MUST match a substring of `fullName`, `personalId` or `contactEmail`,
  ignoring case and accents; the query MUST be normalised like `personalId` when matched against it.
- **Rationale:** Admins search with whatever they have at hand, typed in any form.
- **Implements:** n/a
- **Source:** #331

### UI-MBR-032 — Search and filters combine and apply at once

- **Status:** Active
- **Rule:**
  - Search, status filter and role filter MUST combine with AND and MUST apply immediately on every
    viewport.
  - The status filter MUST offer "Sin acceso a la plataforma" under "Activo", matching only the rows
    of that sub-status (UI-MBR-030). "Activo" MUST match them too.
- **Rationale:** Predictable narrowing; one behaviour across mobile and desktop. The sub-status
  sits under the status it belongs to, as the pending ones do, so the admin can find the members to
  invite back.
- **Implements:** MEM-044
- **Source:** #331; changed in #483 (the access-closed sub-status)

### UI-MBR-033 — The list is paged only above 25 rows

- **Status:** Active
- **Rule:** Pagination MUST be rendered only when the filtered result exceeds 25 rows, with pages of
  25, and MUST reset to page 1 when search or filters change.
- **Rationale:** Avoids friction on mobile for typical sizes; avoids empty pages after narrowing.
- **Implements:** n/a
- **Source:** #331

### UI-MBR-034 — The header counters ignore search and filters

- **Status:** Active
- **Rule:** Header counters MUST be computed over the full membership list, independent of search
  and filters.
- **Rationale:** They describe the community, not the current view.
- **Implements:** n/a
- **Source:** #331

### UI-MBR-035 — No matching row shows a no-results state

- **Status:** Active
- **Rule:** When no row matches, the page MUST show a no-results state with an action that clears
  search and filters.
- **Rationale:** An empty table reads as "no members".
- **Implements:** n/a
- **Source:** #331

### UI-MBR-036 — The result count is shown above the list

- **Status:** Active
- **Rule:** The page MUST show, above the list, the number of memberships matching the current
  search and filters.
- **Rationale:** On mobile the list is long; the admin must know the result size without scrolling
  to the pagination.
- **Implements:** n/a
- **Source:** #331

### UI-MBR-037 — Pending members and members without access, with a contact email, can be selected to invite or resend

- **Status:** Active
- **Rule:**
  - While the active community's `capabilities.canInviteMembers` is true, a row MUST offer a
    selection checkbox, in the table and in the narrow list, when its membership is pending
    (`acceptedAt` null) or without access to the platform (UI-MBR-030), enabled, has a contact email
    and its own `capabilities.canInvite` is true. A capability absent from the payload MUST count as
    false.
  - Every other row MUST offer none: accepted with access, suspended, without `canInvite`, or
    without a contact email.
  - A row that would be selectable but for its contact email MUST say "Sin email de contacto".
  - Each checkbox MUST be named "Seleccionar" and the member's full name.
  - The selection MUST hold user ids, and MUST drop any member who is no longer selectable once the
    roster is refreshed.
- **Rationale:** The selection keeps out the members the backend would refuse for a reason the
  roster already shows, so the admin is not offered a send that cannot succeed. A pending member
  without an email is visible data, so the reason is shown rather than leaving an unexplained gap.
  The selected send invites back a member without access as it invites a pending one, so they are
  selected alike. The backend still decides each person (UI-MBR-040).
- **Implements:** MEM-037, MEM-044
- **Source:** #328; changed in #483 (members without access to the platform)

### UI-MBR-038 — "Seleccionar todo" selects up to 50 of the rows the filters let through

- **Status:** Active
- **Rule:**
  - "Seleccionar todo" MUST select the selectable rows the search and filters let through, on every
    page, in the order the list shows them, and at most 50 in all.
  - When it stops at 50, the page MUST say that the first 50 were selected and that 50 is the most
    one send takes.
  - While 50 are selected, selecting another row MUST NOT be possible, and the page MUST say the
    limit is reached.
  - Once nothing more can be added, "Seleccionar todo" MUST read as checked, and MUST then deselect
    the rows the filters let through.
- **Rationale:** The backend takes at most 50 ids per send and refuses a larger selection as a
  whole. Stopping at the limit, and saying so, keeps every send acceptable. Acting across pages lets
  an admin select, for example, every pending member at once.
- **Implements:** MEM-037
- **Source:** #328

### UI-MBR-039 — "Enviar invitación" names everyone who will receive an email before sending

- **Status:** Active
- **Rule:**
  - "Enviar invitación (N)" MUST be offered when the active community's
    `capabilities.canInviteMembers` is true and at least one member is selected, N being how many.
  - It MUST open a confirmation that names the selected members in two groups: first invitations
    and resends. A pending member MUST be a resend when `invitedAt` is set. A member without access
    to the platform MUST be a resend when `invitationExpiresAt` is set, and a first invitation
    otherwise. Each group MUST list its first five names and count the rest.
  - When a resend is among them, it MUST say that the previous link stops working.
  - The dialog MUST NOT send anything until confirmed. The ids MUST be sent in the order shown: the
    first invitations, then the resends.
  - While the send is in flight, the dialog MUST NOT be dismissible and "Cancelar" MUST be disabled
    (#310).
- **Rationale:** The admin sees beforehand who will receive an email, and for whom a new link
  replaces the old one; the bulk send this replaces (UI-MBR-013) could show neither. A member
  without access was always invited once, before they accepted, so `invitedAt` cannot tell whether
  a link is replaced: only a link they can still use is, and the backend resends exactly then.
- **Implements:** MEM-037
- **Source:** #328; changed in #483 (members without access are grouped by their link)

### UI-MBR-040 — The result says, per person, who was not sent the invitation and why

- **Status:** Active
- **Rule:**
  - Once the send succeeds, the dialog MUST show how many first invitations were sent and how many
    were resent, counted from the per-person results.
  - It MUST show one line per refused person, naming them, with the reason built from the result's
    `code` and `params`:
    - `MEMBERSHIP_NOT_FOUND`: no longer a member of the community;
    - `MEMBERSHIP_ALREADY_EXISTS`: has already accepted;
    - `MEMBERSHIP_DISABLED`: is suspended;
    - `MEMBERSHIP_WITHOUT_CONTACT_EMAIL`: has no contact email, pointing to "Editar ficha";
    - `MEMBERSHIP_INVITATION_RESEND_LIMIT_REACHED`: when another resend becomes possible, from
      `params.retryAfterSeconds`.
  - The roster MUST be refreshed, and the selection cleared.
  - The result MUST be announced through a live region mounted with the dialog.
- **Rationale:** The backend decides each person on its own, and a refusal of one never stops the
  others, so only a per-person answer says what happened. Reusing the single send's and resend's
  wording keeps one sentence per reason.
- **Implements:** MEM-037, MEM-010
- **Source:** #328

### UI-MBR-041 — A send refused as a whole says why and keeps the selection

- **Status:** Active
- **Rule:**
  - `MEMBERSHIP_INVITATION_SELECTION_EMPTY`, `MEMBERSHIP_INVITATION_SELECTION_TOO_LARGE` (with the
    limit from `params.maxUserIds`), `MEMBERSHIP_INVITATION_SELECTION_DUPLICATED` and
    `MEMBERSHIP_INVITATION_UNAVAILABLE` (503) MUST each show their own message in the dialog.
  - The dialog MUST NOT report anything as sent. The confirmation and the selection MUST stay, so
    the send can be tried again.
- **Rationale:** The backend refuses these before sending anything, so the admin's choice still
  stands and is worth keeping.
- **Implements:** MEM-037
- **Source:** #328

### UI-MBR-042 — When nobody can be selected, the page says why

- **Status:** Active
- **Rule:** While the active community's `capabilities.canInviteMembers` is true and the roster is
  not empty, a roster where no row can be selected (UI-MBR-037) MUST offer no checkbox, no
  "Seleccionar todo" and no "Enviar invitación", and MUST say why:
  - every member has accepted, and none is without access to the platform;
  - otherwise, when a pending member or one without access lacks only a contact email, that none of
    them has one, pointing to "Editar ficha";
  - otherwise, that no pending member or member without access can be sent the invitation.
- **Rationale:** An absent action alone does not tell the admin whether there is nobody to invite
  or something to fix first. A member without access has accepted, but can be invited back, so
  "everyone has accepted" would hide them.
- **Implements:** MEM-037
- **Source:** #328; changed in #483 (members without access to the platform)

### UI-MBR-043 — The investment is offered from canManageInvestment alone

- **Status:** Active
- **Rule:** The members page MUST offer the "Inversión" item in a row's menu if and only if that
  membership's `capabilities.canManageInvestment` is true, whatever the membership's state: a
  pending membership that grants it MUST offer it too.
- **Rationale:** The backend decides who may record an investment, per membership; an item it would
  refuse must not be offered. A community records the contribution while onboarding the member,
  before they accept, so the row's state is no reason to withhold it.
- **Implements:** MEM-039
- **Source:** #358

### UI-MBR-044 — The editor reads the amount before it saves one, and offers removal only of an amount

- **Status:** Active
- **Rule:**
  - The investment editor MUST read the current amount from `getMembershipPayback`, set it with
    `setMembershipInvestment` and remove it with `clearMembershipInvestment`.
  - It MUST read the amount afresh each time it opens, and MUST NOT offer to save until that read
    has answered: while it loads the field MUST be disabled, and when it fails the editor MUST show
    the failure with a retry and offer no save.
  - The field MUST be filled once, from that answer: a later answer MUST NOT replace what is being
    typed.
  - Removal MUST be offered only while an amount is recorded, and MUST be confirmed before it is
    sent. The confirmation MUST be asked in the editor's footer, as the overlay's own question
    (UI-OVL), naming the amount and the member, not in a second dialog; withdrawing it MUST keep the
    editor and give focus back to "Quitar inversión".
  - When the backend refuses a save or a removal, the editor MUST stay open with the amount as typed
    and say what was refused, and nothing MUST be announced as saved. A write the backend accepts
    closes the editor and is announced.
  - A refusal MUST be worded by the error catalogue (UI-ERR-001). A refusal whose code has no
    catalogue entry, or that has no code, MUST be worded by the editor's generic retry message, and
    the server's message MUST NOT be shown.
  - When the row does not grant reading the payback, the editor MUST say why, MUST NOT request the
    amount, and MUST offer no save.
- **Rationale:** The roster does not carry the amount, so the payback is the only place to read it.
  A save made over an amount nobody has seen would replace it blindly. "No investment" and zero are
  different states, so there is nothing to remove when none is recorded. The amount's own limits
  are checked before sending (UI-MBR-045), so a refusal the catalogue does not word is not one the
  admin can fix from the field, and the server's English text would only add noise.
- **Implements:** n/a
- **Source:** #358

### UI-MBR-045 — An investment amount is checked before it is sent

- **Status:** Active
- **Rule:**
  - The editor MUST refuse, before sending anything and with the reason as visible text under the
    field, an empty amount, one that is not a number, one that is not greater than zero, one with
    more than two decimals, and one above the maximum the API contract declares for the amount.
  - It MUST accept a decimal comma and a decimal dot (`1500,50` and `1500.5` are both sent as
    1500.5).
  - It MUST refuse, with its own reason, an amount that carries a thousands separator: one with both
    a dot and a comma (`1.500,50`), and one whose dot is followed by exactly three final digits
    (`1.500`).
- **Rationale:** The amount is entered in Spanish format, where the comma is the decimal separator.
  "1.500" is 1500 to a Spanish reader and 1.5 to a parser, so an amount that reads two ways is
  refused rather than guessed. A reason given only by colour or a disabled button tells the admin
  nothing. An amount above the maximum would only come back as a refusal the editor words
  generically (UI-MBR-044), so it is refused where the admin can fix it.
- **Implements:** MEM-038
- **Source:** #358

### UI-MBR-047 — "Eliminar" says what is lost, that it cannot be undone and how to suspend instead

- **Status:** Active
- **Rule:** The confirmation of "Eliminar" MUST name the member and the community, and say:
  - "Se borrará su ficha de miembro en {comunidad}: datos de contacto, número de miembro e inversión
    registrada."
  - "Si no pertenece a ninguna otra comunidad, también se eliminará su cuenta de Conluz."
  - "No se puede deshacer. Para volver a darle de alta tendrás que registrarle e invitarle de nuevo."
  - "Si solo quieres quitarle el acceso, suspéndele: se conservan todos sus datos y puedes
    reactivarle cuando quieras."

  The confirm button MUST read "Eliminar", in the error colour, and MUST be disabled while the
  request is pending. The dialog MUST be the same whether or not the account will be deleted.
- **Rationale:** Removal cannot be undone, deletes the community's record of the person and, with
  their last membership, their account, and suspension is the reversible alternative, so the admin
  is told all of it before confirming. The page cannot know, and must not suggest, whether the
  person belongs to another community, so the account sentence is conditional and the same for
  everyone.
- **Implements:** MEM-029, MEM-040
- **Source:** #480; ADR-0009 §5 in lucoenergia/conluz, lucoenergia/conluz#663

### UI-MBR-048 — A supply owner's removal is shown disabled, with the reason

- **Status:** Active
- **Rule:** On a row whose `ownsSupplies` is true, "Eliminar" MUST be shown disabled, with "Es
  titular de puntos de suministro en esta comunidad. Cambia el titular o da de baja esos puntos y
  suspéndele para quitarle el acceso." under it, and its confirmation MUST NOT open. When
  `lastActiveAdmin` is also true, UI-MBR-026's reason MUST be shown instead. An `ownsSupplies`
  absent from the payload MUST count as false; the error mapping of `MEMBERSHIP_OWNS_SUPPLIES`
  (UI-MBR-015, UI-MBR-029) stays as the fallback.
- **Rationale:** The backend reports in advance, apart from `canDelete`, that it would refuse the
  removal, so the admin is told why and what to do before the request instead of after it, as
  UI-MBR-026 does for the last active admin.
- **Implements:** MEM-029, MEM-042
- **Source:** #480; ADR-0009 §3 and §5 in lucoenergia/conluz, lucoenergia/conluz#663

### UI-MBR-049 — "Suspender" says what stops, what continues and that it is reversible

- **Status:** Active
- **Rule:** The confirmation of "Suspender" MUST name the member and the community, and say:
  - "Dejará de poder entrar en {comunidad}: no verá sus puntos, sus consumos ni los datos de la
    comunidad."
  - "Sus puntos de suministro siguen en la comunidad y en los repartos, y sus datos se siguen
    recogiendo."
  - "No se borra nada y puedes reactivarle cuando quieras. Sus otras comunidades no se ven
    afectadas."
  - Only when `ownsSupplies` is true: "Si deja la comunidad, da de baja también sus puntos con la
    fecha de salida o cámbialos de titular."
  - Only when the membership is pending with an active link: "Se anulará su enlace de invitación.
    Si le reactivas, tendrás que reenviársela."
  - Only when the membership is without access to the platform (UI-MBR-030) with an active link
    (`invitationExpiresAt` set): "Se anulará su enlace para volver a entrar. Si le reactivas,
    tendrás que invitarle a volver."

  "Reactivar" MUST say "Volverá a tener acceso a {comunidad} con todos sus datos." and, when the
  membership is pending, "Después, reenvíale la invitación.", or, when it is without access to the
  platform, with a link or without, "Después, invítale a volver para que pueda entrar en Conluz."
  Any other accepted membership gets neither invitation sentence.
- **Rationale:** Suspension withdraws all access to the community and keeps everything, the
  person's supplies above all, so reactivating loses nothing; the admin is told so, and that an
  owner who leaves needs their supplies dealt with. Suspending a pending membership revokes its
  link and reactivating issues none, so the admin is told to send it again. The same holds for a
  member without access to the platform, whose link invites them back: it is read by the link
  alone, as UI-MBR-050 reads it, since the invitation they accepted earlier says nothing now.
  Which row offers "Suspender" or "Reactivar" is the capabilities' answer (UI-MBR-005), which never
  offers them on the caller's own row.
- **Implements:** MEM-027, MEM-043, MEM-044
- **Source:** #480; ADR-0009 §1 and §3 in lucoenergia/conluz, lucoenergia/conluz#667; changed in
  #483 (members without access to the platform, ADR-0009 §4)

### UI-MBR-050 — A member without access is invited back, and their link resent or revoked

- **Status:** Active
- **Rule:** On a row without access to the platform (UI-MBR-030), each item below MUST require the
  membership's `capabilities.canInvite`, a capability absent from the payload counting as false:
  - "Invitar a volver", only when the row is enabled and has no active link
    (`invitationExpiresAt` null). It sends the first invitation. Its confirmation, titled "Invitar a
    volver en {comunidad}", MUST ask "¿Invitar a volver a <nombre>?", say "Se enviará a {email} una
    invitación para volver a entrar en Conluz. Sigue siendo miembro de {comunidad} y conserva sus
    datos.", and confirm with "Invitar a volver". Without a contact email, "su email de contacto"
    stands for the address.
  - "Reenviar", only when the row is enabled and has an active link. Its confirmation MUST say "Le
    llegará un enlace nuevo a su email de contacto para volver a entrar en Conluz, y el anterior
    dejará de funcionar. Sigue siendo miembro de {comunidad} y conserva sus datos."
  - "Revocar enlace", only when the row has an active link, enabled or not. Its confirmation MUST
    say "El enlace que le enviaste dejará de funcionar. Sigue siendo miembro de {comunidad}, y
    podrás invitarle a volver cuando quieras."

  The rest is UI-MBR-012's: the confirmation names the member and the community, the roster is
  refreshed after a success, and each refusal is worded as UI-MBR-014 says.
- **Rationale:** The backend invites a member without access back with the same writes as a
  pending one, and the row's link picks which applies. The person is still a member and keeps their
  data, and the email asks them back rather than to join, so the confirmations say so instead of
  describing a first invitation.
- **Implements:** MEM-009, MEM-010, MEM-011, MEM-044
- **Source:** #483; ADR-0009 §4 in lucoenergia/conluz, lucoenergia/conluz#674 (maintainer decision
  on the confirmations' wording)

### UI-MBR-051 — A member without access shows a link sent to them

- **Status:** Active
- **Rule:** A row without access to the platform (UI-MBR-030) whose link is active
  (`invitationExpiresAt` set) MUST show "Invitación enviada" under its status, in the table's
  secondary line and among the narrow list's lines. Without an active link it MUST show nothing
  more.
- **Rationale:** The status already says the member cannot log in; what the admin also needs is
  whether a link is on its way, which decides between "Invitar a volver" and "Reenviar"
  (UI-MBR-050). The invitation the member accepted earlier says nothing about now, so no other state
  is shown. UI-MBR-011, which showed a pending row's invitation, is removed, and its ID is not
  reused.
- **Implements:** MEM-013, MEM-044
- **Source:** #483 (maintainer decision: a new rule rather than reviving UI-MBR-011)

## States

The members list:

| State | Rendered | Actions available |
| --- | --- | --- |
| Loading | The search and filters, and "Cargando…" in place of the count | Search, filters |
| Results | The count, one page of rows, each with its derived status (UI-MBR-030) and, without access to the platform, a link sent to them (UI-MBR-051), and, with `canInviteMembers`, a checkbox on each selectable row (UI-MBR-037) | Search, filters, "Limpiar filtros" while one is active, each row's menu, the row checkboxes and "Seleccionar todo" |
| Selected | The same, with how many are selected, and the limit when it is reached (UI-MBR-038) | The same, and "Enviar invitación (N)" |
| Nobody to invite | The same, with why nobody can be selected and no checkbox (UI-MBR-042) | Search, filters, each row's menu |
| Paged | The same, with the range and the page controls (UI-MBR-033) | The same, and the page controls |
| No results | The count at 0 and the no-results state (UI-MBR-035), neutral | "Limpiar filtros" in the no-results state only |
| Empty roster | The count at 0 and that the community has no members | Search, filters |

The record dialog:

| State | Rendered | Actions available |
| --- | --- | --- |
| Editing | The record, seeded from the row, with the personal ID read-only | Guardar, Cancelar |
| Pending invitation | The same, with a notice about the next resend | Guardar, Cancelar |
| Field errors | The errors on their fields | Guardar, Cancelar |
| Refused | An error for the whole form, or on the email field | Guardar, Cancelar |
| Saving | The save button disabled, the fields read-only | None; the dialog cannot be closed (UI-OVL-002) |

The registration dialog:

| State | Rendered | Actions available |
| --- | --- | --- |
| Form | The empty form, with a notice that registering sends nothing | Registrar, Cancelar |
| Field errors | The errors on their fields | Registrar, Cancelar |
| Refused | An error for the whole form, or on the personal ID, with the values as typed | Registrar, Cancelar |
| Registered, with a contact email and `canInvite` | What happened, and where the invitation would go | Invitar ahora, Cerrar |
| Registered, without a contact email | What happened, and a pointer to "Editar ficha" | Cerrar |
| Invitation refused | The registered state, with the refusal | Invitar ahora, Cerrar |

The send to selected members dialog:

| State | Rendered | Actions available |
| --- | --- | --- |
| Confirming | Who receives an email, as first invitations and resends, and, with a resend, that the previous link stops working | Enviar invitación (N), Cancelar |
| Sending | The same, the send button showing progress | None; the dialog cannot be closed |
| Result | How many were sent and resent, and each refused person with the reason | Cerrar |
| Refused | The confirmation, with the refusal | Enviar invitación (N), Cancelar |

The investment editor (UI-MBR-044):

| State | Rendered | Actions available |
| --- | --- | --- |
| Payback not readable | Why the amount cannot be changed here | Cancelar |
| Loading | The field, disabled, saying the amount is loading | Cancelar |
| Read failed | The failure, with a retry | Reintentar, Cancelar |
| No amount recorded | The empty field | Guardar, Cancelar |
| Amount recorded | The field filled with the amount | Quitar inversión, Guardar, Cancelar |
| Invalid amount | The reason under the field (UI-MBR-045) | As before |
| Asking to remove | The footer replaced by the question, naming the amount and the member | Quitar inversión, Cancelar; any close attempt, back included, withdraws the question |
| Saving or removing | The same, nothing editable | None; the editor cannot be closed |
| Refused | The refusal in the catalogue's words or the generic retry message, with the amount as typed | As before |

The import dialog:

| State | Rendered | Actions available |
| --- | --- | --- |
| Guide | The notes, the column guide, the template download and the file picker | Descargar plantilla, Seleccionar archivo CSV, Importar (once a file is chosen), Cancelar |
| Importing | That the import is running | None; the dialog cannot be closed |
| Refused | The guide, with the refusal and that nothing was registered, and the file still chosen | As in Guide |
| Result | The counts, each failed row with its line and reason, and, with registered members, that nothing was sent and how to invite them | Importar otro archivo, Cerrar |

## Accepted exceptions

None.
