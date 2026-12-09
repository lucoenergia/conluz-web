# UI spec document — Profile

| | |
| --- | --- |
| **Prefix** | `UI-PRF` |
| **Status** | Active |
| **Routes** | `/profile` |
| **Roles** | Any signed-in caller |
| **Domain rules** | `lucoenergia/conluz`: ACC-003, ACC-006, ACC-025, API-003 |
| **Design reference** | n/a |
| **Last reviewed against code** | #483 |

## Purpose

Let a signed-in user change their own contact details, and leave the platform. This document
covers only the rules #272 introduced on the email field and the member-number chip, #411's on how
a refused save is worded, and #483's on deregistering from the platform; the address input is
[`forms.md`](forms.md)'s (UI-FRM-001, UI-FRM-002), and the rest of the profile is not covered yet.

## Rules

### UI-PRF-001 — The email is optional

- **Status:** Active
- **Rule:**
  - The email field MUST NOT be required, and an empty one MUST NOT show an error.
  - Saving with an empty field MUST send no email, which leaves the account without one.
- **Rationale:** An account may have no email. A member without one could not otherwise save any
  other change to their profile.
- **Implements:** ACC-003
- **Source:** #272

### UI-PRF-002 — An email that is there is validated

- **Status:** Active
- **Rule:** A non-empty email that does not look like an email MUST show an error on the field and
  MUST NOT send a request.
- **Rationale:** It catches a typo before it is stored as the address the account is reached at.
- **Implements:** n/a
- **Source:** #272

### UI-PRF-003 — No member-number chip without a number

- **Status:** Active
- **Rule:** When the account's `number` is null or absent, the profile MUST NOT render the
  member-number chip. A number that is there, 0 included, MUST render as "Nº <number>" (with
  U+00BA, the ordinal indicator), named "Número de miembro <number>" for assistive technology.
- **Rationale:** Accounts created by member registration have no global number: the member number
  lives on each community's member record (lucoenergia/conluz#392). Rendering "Nº 0" would
  state a number the member does not have.
- **Implements:** ACC-006
- **Source:** #272

### UI-PRF-004 — A refused save is worded by its code

- **Status:** Active
- **Rule:** A refused profile save MUST show the catalogue's text for its error detail's code
  (UI-ERR-001), else the server's message (UI-ERR-003), and "Error al actualizar el perfil. Por
  favor, inténtalo de nuevo." only when the refusal carries neither. The form MUST keep every value
  as typed.
- **Rationale:** One fixed text hid why a save was refused, such as an address over the limit
  (UI-ERR-007), and left the user to retry what would be refused again. The profile does not place
  a refusal on an input; it says why where it shows errors.
- **Implements:** API-003
- **Source:** #411 (maintainer decision)

### UI-PRF-005 — Deregistering from the platform asks for the password and says what is kept

- **Status:** Active
- **Rule:**
  - The profile MUST offer every signed-in caller "Darme de baja de la plataforma", last in the
    panel, below a divider, in the error colour.
  - It MUST open a confirmation titled "Darme de baja de la plataforma" that asks for the
    "Contraseña actual" and says, to every caller alike and nothing more: "Dejarás de poder entrar
    en Conluz y se borrarán tu contraseña y tu email de acceso. Si eres miembro de alguna comunidad,
    lo seguirás siendo y se conservarán tus datos. Para volver a entrar, necesitarás una nueva
    invitación."
  - "Darme de baja" MUST be disabled while the password is empty and while the request is in
    flight. While it is in flight, the confirmation MUST NOT be dismissible and the field MUST be
    read-only (UI-OVL-002).
  - On 204, the session MUST end locally, with no further request, and the login page MUST say "Te
    has dado de baja de Conluz." once.
  - Each refusal MUST be shown inside the confirmation, which stays open, with the password kept
    except on a wrong one:
    - `USER_CURRENT_PASSWORD_INCORRECT`: "La contraseña no es correcta." on the field, which is
      cleared;
    - 429: the change-password page's text, with its wait;
    - `USER_LAST_PLATFORM_ADMIN`: "Eres el único administrador de la plataforma. Pide a otro que lo
      sea antes de darte de baja.";
    - `MEMBERSHIP_LAST_ACTIVE_ADMIN`: "Eres el único administrador activo de {comunidad}. Nombra a
      otro antes de darte de baja.", the community named from `params.communityId` and the
      caller's memberships, or "una de tus comunidades" when it is not among them;
    - any other: the catalogue's text for its code (UI-ERR-001), else the server's message
      (UI-ERR-003), else "No se ha podido completar la baja. Por favor, inténtalo más tarde."
  - A 401 MUST end the session as expired, as on any other screen.
- **Rationale:** Deregistering cannot be undone from the person's side: only a new invitation lets
  them back in. The password confirms it is them, and the text says what is lost and what is kept:
  a member stays a member of their communities, with their data. One text holds for every caller,
  a person with no community and a platform admin included, so the screen reads no role to pick
  it; whatever the person held, a new invitation is the way back. The backend has already ended the
  session on 204, so nothing is left to revoke. A refusal leaves the person signed in, so the
  confirmation stays where they can act on it; only a wrong password is worth typing again.
- **Implements:** ACC-025
- **Source:** #483; ADR-0009 §4 in lucoenergia/conluz, lucoenergia/conluz#674 (maintainer
  decision on the confirmation's text, replacing the issue's AC1 and AC2 wording; changed in the
  review of #485 so that it says the person stays a member, ADR-0009 §4)

## States

The deregistration confirmation (UI-PRF-005):

| State | Rendered | Actions available |
| --- | --- | --- |
| Empty | What happens, and the empty password field | Cancelar; "Darme de baja" disabled |
| Password typed | The same, with the password | Darme de baja, Cancelar |
| Sending | The same, the field read-only and the button showing progress | None; the confirmation cannot be closed |
| Wrong password | The same, the field empty with its error | Cancelar; "Darme de baja" disabled until a password is typed |
| Refused | The same, with the refusal above the field and the password kept | Darme de baja, Cancelar |

The rest of the profile is not covered yet.

## Accepted exceptions

None.
