# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex, Cursor, Copilot, Gemini CLI and
any other tool that reads `AGENTS.md`) when working with code in this repository. It is the single
source of truth for agent rules; tool-specific entry points such as `CLAUDE.md` only point here.

## Terminology

**Spec document**: a file under `docs/specs/` describing UI rules. **Test spec** or **test**: a
Vitest or Playwright file. Never write "spec" alone; if an instruction says "spec" without
qualification, ask which one is meant.

**Community members are "miembros"** in all user-facing copy, and in the code, comments, tests and
fixtures that carry it.

- Never write "socio", "socia", "socios" or "socias".
- Never use "persona" or "personas" for a member. "Persona" is allowed only when it refers to user
  accounts ("personas distintas", counting distinct users) or to admins and admin invitees ("esta
  persona", #310), and in the idiom "en persona".
- "Persona física", "persona jurídica" and their plurals are legal terms and are allowed.
- Why: a member may be a natural person, a company or a local entity. "Socio" is a legal term for a
  partner of an association or cooperative, and does not fit a collective self-consumption scheme
  with no legal entity behind it (#400).

`src/contracts/memberTerminology.spec.ts` enforces the rule over `src/` (except `src/api/`) and
`.design-sync/`. Its `ALLOW_LIST` holds the justified exceptions, each with the file, the exact line
and a reason. Agents MUST NOT add an entry without explicit maintainer approval, and every new entry
MUST be declared in the PR description.

## Where the detail lives

This file holds the rules that apply to every task. Task-specific depth lives in skills — plain
Markdown under `.claude/skills/<name>/SKILL.md`; an agent with no skill mechanism reads the file
directly. **Read the matching one before starting:**

- **`conluz-web-community-scope`** — before any data-fetching, role-gating, route, action, or
  user-scoped-read work. Holds the full authorization model, the recipes for adding a screen, route,
  action or user-scoped read, and the data-fetching pattern.
- **`conluz-web-testing`** — before writing, changing or running any test spec or visual test: the
  rendering harness, the two API-mocking tiers, fixtures, the selector hierarchy, and the Playwright
  suite (captures, masking, thresholds, coverage).
- **`conluz-web-list-tables`** — before building a list table, a row menu, a row selection or a row-action dialog.
- **`conluz-web-design-system`** — before adding, removing, renaming or changing a component under
  `src/components/`, or changing `src/theme/`, the provider stack in `src/main.tsx`, or the icons the
  app imports. Holds the recipes for keeping the Claude Design design system in `.design-sync/` in
  sync with the code.
- Styling: `references/styling-conventions.md`, `references/theme-tokens.md`, `references/fonts.md`.
- Decisions and their revisit conditions: `docs/decisions/adrs/`.
- UI rules and their rationale: the spec documents under `docs/specs/`; conventions in
  `docs/specs/README.md`.

## Commands

Scripts are in `package.json`; the root `Makefile` wraps them and the test commands below, and
`make help` lists its targets. Agents never run `make visual-update`, `make visual-delete-orphans`,
`make generate-client` or `make sync-api` (nor `npm run generate-client` or `npm run sync-api`). What
the scripts do not tell you:

- `npm test` runs Vitest in watch mode in an interactive terminal and once in CI or non-interactive
  shells; `npx vitest run` (`make test`) runs once anywhere.
- `npm run generate-mutation-hook-list` (`make mutation-hook-list`) re-derives the mutation-hook
  list from the `api-docs.json` already present. It does NOT regenerate the client, so the "agents
  never run `generate-client`" rule does not cover it — agents may run this.
- Never run the dev server (`npm run dev` or `make dev`) after completing changes.

## Architecture rules

### Providers and the signed-in user
- **Provider order** (`src/main.tsx`, mirrored by the test harness): `AuthProvider → QueryClientProvider → LoggedUserProvider → CommunityProvider → Theme → BrowserRouter`. The query client is above the user because the user *is* a query, and `CommunityProvider` reads it.
- **The signed-in user is live, not a session snapshot.** `LoggedUserProvider` serves `GET /users/current` (`staleTime` 30 s, gated on a token, the one query that refetches on window focus). Invalidating `getGetCurrentUserQueryKey()` is how a screen makes its own change to the caller's record visible. `pending` is reachable mid-session: never fold "not yet known" into "no" (`src/hooks/permissions/capabilityOutcome.ts`). Decided in ADR 0004; details in the community-scope skill.
- **401 handling:** a 401 triggers logout via React Query's global error handler — except the current-user query, which sits above every error boundary and ends the session itself (`useEndSession`), recording why so the login page can say "Sesión expirada" (`src/utils/session.ts`).

### Multi-community authorization
The app is **multi-community**. This supersedes any older single-community assumption.

- **No global user `role`.** Two independent axes: `isPlatformAdmin`, and the role within the active community (`COMMUNITY_ADMIN` / `COMMUNITY_MEMBER`, from `memberships`).
- **Golden rule (mirror of the backend):** `isPlatformAdmin` **never** grants access to a community's operational data.
- **Data endpoints are path-scoped** (`/communities/{communityId}/…`). Data hooks pass `communityId` and are **gated on its presence**; controls that submit community-scoped data disable when none is selected. The legacy `X-Community-Id` header is gone — the path is the sole scoping mechanism.
- **Capabilities decide visibility, not roles.** Every response carries `capabilities`; `GET /users/current` carries `platformCapabilities`. Never re-derive a rule locally. `src/hooks/permissions/` is the only module allowed to read a role or the platform-admin flag, even to display it (`useActiveCommunityRoleLabel` names the caller's role); the lint rule and the selectors it refuses are in the community-scope skill.
- **No exemptions.** No file under `src/` reads a role or the platform-admin flag to decide what to render, and none carries an `eslint-disable` for the permission rules. If you want one, the capability either exists on the payload or is missing from the backend — ask for it; do not approximate it with a role.
- **A capability says "may this caller ever", not "is this legal now".** Pair it with the resource's state (`isDraft && canDelete`). Opposite pairs (`canEnable`/`canDisable`) are **both** true for a caller who may do either; the row's own state picks one — resolve the pair once. Fixtures grant both halves.
- **Mutations go through `src/hooks/actions/` only.** No component imports a generated mutation hook (lint- and test-enforced over the whole tree). Action hooks return `undefined` for an action the caller may not perform; record each decision in `ACTION_COVERAGE` (`src/contracts/mutationHooks.spec.ts`).
- **Routes are a contract.** Wrap every route in `CapabilityRoute` and classify it in `ROUTE_ACCESS` (`src/contracts/routeAccess.spec.ts`); a menu entry names the same requirement as its page. `/` stays unguarded on purpose — every denial redirects there. Only `denied` redirects; a failed check renders a retry.
- **A capability gates the call; it does not scope the rows.** A user-scoped listing still gets filtered to the active community, and the filter is declared in `USER_SCOPED_LISTINGS` (`src/contracts/userScopedReads.spec.ts`). Conflating the two produced `lucoenergia/conluz#326` and `#336`.

### API client
- `src/api/` is **generated** by Orval from `api-docs.json`. **Never edit it.** It is fully generated and emptied on every regeneration (`clean: true` in `orval.config.js`), so nothing hand-written may live there; the Orval mutator, the single axios entry point every generated hook calls, lives in `src/http/custom-instance.ts`.
- **For AI-agent tasks:** the updated `api-docs.json` and regenerated client are **always provided before implementation** — treat `src/api/` as current. Do **not** fetch `api-docs.json` or run `npm run generate-client` / `npm run sync-api` (or `make generate-client` / `make sync-api`), and do not list any of them as a task step. If `src/api/` looks out of sync, stop and report it.
- `.api-ref` is the lucoenergia/conluz commit SHA the committed `api-docs.json` was taken from, written by `sync-api` (README, "Updating API Definitions").
- Reads use the generated hooks (or their community-scope wrappers); `getGet…QueryKey()` getters are importable everywhere. Invalidation is explicit after every mutation (`removeQueries` after a delete) — see `src/hooks/actions/useSharingAgreementActions.ts`.

### Routing
`LoginLayout` (unauthenticated), `AuthenticatedLayout` (protected, sidebar), `PublicLayout` (`/contact`, the sign-in help page). There is deliberately no auth-adaptive layout: a page that serves both kinds of caller is two routes, and `AnonRoute` sends a signed-in caller from the public one to the in-app one (`/contact` → `/community/contact`).

### Email logo (backend contract)
`public/email/logo.png` is not used by the web app: the backend's HTML emails load it from
`{public web URL}/email/logo.png` (`lucoenergia/conluz`, `docs/specs/email.md`, EML-002).

- Never move, rename or delete it, and never reference it from the web app. A missing file does not fail the
  build or any screen; nginx answers the path with `index.html` and every email shows a broken image.
- Replacing the image keeps the path, the PNG format and at least 96×96 px (emails show it at 48×48).
- `src/contracts/emailLogo.spec.ts` enforces this.

## Testing — rules that always apply
Full guide: the `conluz-web-testing` skill.

- Test specs use `.spec.tsx` (not `.test.tsx`), colocated, rendered through `renderWithProviders` / `renderHookWithProviders` (`src/test/renderWithProviders.tsx`), never a hand-built wrapper.
- **Never set `process.env.TZ` from test code.** A spec about the device time zone is a `*.tz.spec.tsx`, run by the `app-time-zone` Vitest project (a device in New York, behind Madrid), or a `*.tz-east.spec.tsx`, run by `app-time-zone-east` (a device in Kiritimati, ahead of Madrid); details in the testing skill.
- **No real network**: a test spec must never reach the backend. A setup-file guard (`src/test/networkGuard.ts`) refuses every `XMLHttpRequest` and `fetch` and fails the test, naming the method and URL; fix it by mocking, never by taking the request.
- While iterating, run `npx tsc -b` (`make typecheck`) plus `npx vitest related --run <changed files>` (`make test-related FILES="…"`). `related` prints "No test files found" and still exits 0 when it resolves nothing — then run the test spec by path. Run `npm run lint && npm test` (`make lint test`) once at the end. If the UI changed, run only the affected visual test spec files and project at the end (`npx playwright test <spec> --project=<mobile|desktop>`, or `make visual SPEC=<spec> PROJECT=<mobile|desktop>`); CI runs the full suite. If the change touches the theme, a layout or a component shared across screens, run the visual test spec files of every screen that uses it. The final report lists the visual test spec files run and why. A local visual timeout can be contention under machine load: re-run the timed-out test alone with `--workers=4`, and in the final report classify it as contention (passes alone) or real (fails alone), with both outputs; any other failure, including every screenshot difference, is real.
- **Visual tests are admitted only where a pixel change is the risk** ([`docs/testing/testing-strategy.md`](docs/testing/testing-strategy.md)). Before adding a visual test for a state, assert that state's behaviour in Vitest. Justify each new visual test against the admission rule. The final report lists every visual test added, with its justification. Do not delete, merge or migrate existing visual tests outside an issue dedicated to classifying them. If a visual test you touch appears to violate the admission rule, leave it unchanged and list it in the final report.
- **Never put a `data-testid` on a button, link, form field, menu item or anything else a user interacts with.** If it can only be found by test id, it is missing an accessible name or role: report the defect, don't route around it.
- **Baselines are never updated by an agent (hard rule).** Never run `--update-snapshots` or `make visual-update`, and never rewrite the PNGs under `tests/visual/__screenshots__/`. When a visual test fails or a baseline is missing, report which screens differ and stop.
- Screenshot names are globally unique across all visual test specs. The warmup test `screenshot names are unique across the visual specs` (`tests/visual/warmup.setup.ts`) enforces it; to check locally, this (or `make visual-names`) must print nothing (it reads test spec files only, skips comments, and sees calls split over several lines):

  ```bash
  perl -0777 -ne 's{/\*.*?\*/}{}gs; s{^\s*//.*}{}gm; print "$1\n" while /\.toHaveScreenshot\(\s*"([^"]+)"/g' $(find tests/visual -name '*.spec.ts') | sort | uniq -d
  ```
- A green visual suite proves the UI is consistent with the capabilities it is *served*, not that the backend enforces them. Never cite it as an authorization guarantee.

## Spec documents

`docs/specs/` holds the living specification of UI rules: one document per screen or flow, written
as normative rules with stable IDs (`UI-EXM-001`). Domain rules live in `lucoenergia/conluz` and
are referenced by ID, never restated. Conventions: `docs/specs/README.md`.

- Before changing UI behaviour, read the spec document of the affected screen or flow.
- Update it in the same PR, in a separate commit: add, change or tombstone rules, each with
  Rationale and Source.
- If the spec document and the code disagree, stop and report. Never fix either side silently.
- Tests covering a rule start their title with the rule ID.
- Never reuse or renumber an ID.
- Spec documents are created lazily, covering only the rules the task touches. No backfill.

## Upgrade actions

Every PR description has an `## Upgrade actions` section, checked by CI against the entries the PR adds under
`docs/upgrade-actions/` (#491). Format, file names and examples: [`docs/upgrade-actions/README.md`](docs/upgrade-actions/README.md).

- Write `None`, or add one entry per action in the same PR and name each file in the section. Adding an entry
  adds the `breaking` label automatically.
- An upgrade action is a manual data step; an environment variable that is new, renamed, removed or newly
  mandatory; or a deployment-order constraint. A new optional environment variable with a default is not one.
- A change that needs a `conluz` release already published adds a `kind: constraint` entry with
  `requires: conluz>=<that release>`: `mode: after` when the previous `conluz-web` release still works with that
  backend (a new endpoint), `mode: together` when it does not (a renamed or removed response field).
- A change that breaks the current `conluz` releases (rare) adds the required `pre` guard action that the `conluz`
  registry README describes.
- Never write operator-specific content: no records of runs, no private tools, paths or repositories, no real
  values. Entries are append-only.

## UI conventions

- **Page layout:** every page under `AuthenticatedLayout` uses `sxStyles.pageRoot` as its root and never caps its own width or a page-level panel's (UI-LAY-001, UI-LAY-002, [`docs/specs/layout.md`](docs/specs/layout.md)). `no-restricted-syntax` in `eslint.config.js` enforces both; Profile and Change password are exempt from the width cap only.
- **Tables:** build with `ListTable` + `RowActionsMenu` (`src/components/ListTable`). Row actions live **only** in the kebab menu; never place a button, `<Select>` or toggle inline in a row. The one inline control a row may carry is a selection checkbox in the leading slot (`ListTable`'s `selection`, `RecordListItem.selection`), named "Seleccionar <nombre>", with a tri-state "select all"; the actions on the selection sit outside the rows. An action that changes server state opens a confirmation dialog. Details: the `conluz-web-list-tables` skill.
- **Forms:** controlled MUI inputs; `SupplyFormDialog` (`src/pages/supply-points/`) is the reference for a complex form in an overlay.
- **Notes are not alerts.** An info or success message, a guide or an explanation is a `Notice` (`src/components/Notice`, `role="note"`). When it reports the result of an action, or a page arrives with it, it is also announced through an `ActionStatus` mounted before the text appears: a live region inserted together with its text is announced unreliably, and `ActionStatus` holds back a message it mounts with. A plain `Alert` (`role="alert"`, announced at once) is only for an error or a warning the user must act on now. ESLint refuses an info, success or severity-less `Alert`.
- **Dialogs are named, and stay open while their write is in flight.** A modal renders `role="dialog"` named by its title, or by a label when it shows none (`ResponsiveOverlay` and `AppModal` do not compile without a name). While a dialog's write is pending, Escape and a backdrop click do nothing and "Cancelar" (or any close button) is shown disabled; once it settles, the dialog closes or shows its result. Every request has a timeout (`REQUEST_TIMEOUT_MS`, `UPLOAD_TIMEOUT_MS` in `src/http/custom-instance.ts`), so a write the network never answers still settles. Use `inFlight` on `ResponsiveOverlay` and `ConfirmationModal`, and `dismissible` on `AppModal`. A dialog that replaces its content with progress shows no buttons instead. A dialog that closes before it awaits holds no request and is exempt.
- **Bar charts are rows below `sm`** (UI-CHT-001, UI-CHT-002, [`docs/specs/charts.md`](docs/specs/charts.md)). Below `sm`, render a bar chart with the shared rows in `src/components/evolution/` (`EnergyEvolutionRows`, `SavingsEvolutionRows`) and do not mount the chart at all: switch on `useMediaQuery(theme.breakpoints.up("sm"), { noSsr: true })`, as `Evolution` does, since a chart hidden with CSS still draws its bars. Nothing scrolls sideways on a phone. A module may import `react-apexcharts`, or import `apexcharts` as a value, only from `CHART_MODULE_ALLOWLIST` (`eslint.config.js`); a type-only import of `apexcharts` (`ApexOptions`) is allowed anywhere. Each allowlist entry says why it complies ("mounted only from sm up" or "not a bar chart"); `src/contracts/chartImports.spec.ts` fails on a stale entry. The `noMobileBarCharts` Playwright fixture fails any `mobile` test that ends on a page drawing a bar series; `ALLOWED_MOBILE_BAR_CHARTS` in `tests/visual/fixtures/test.ts` is empty, and an entry needs maintainer approval and a reason.
- **Environment variables** use the `CONLUZ_` prefix (`CONLUZ_API_URL`); `docker/env.sh` swaps them at container startup.

### Overlays

Every create, edit, action and confirmation flow uses `ResponsiveOverlay`
(`src/components/ResponsiveOverlay`): a dialog from `md` up (`size="form"` or `"compact"`), a bottom
sheet below, one close path, back and the leave-page prompt handled once. Rules:
[`docs/specs/overlays.md`](docs/specs/overlays.md) (UI-OVL). `AppModal` (`size`, default `form`;
`dirty`) and `ConfirmationModal` (always `compact`) are built on it: a dialog with inputs reports
`dirty`, and its "Cancelar" closes through `useResponsiveOverlay().requestClose` (`ModalCancelButton`,
`ConfirmationActions`), so it asks before discarding changes.

- **Forbidden imports.** Outside `src/components/ResponsiveOverlay/`, never import `Dialog`, `Modal`,
  `Drawer` or `SwipeableDrawer` from `@mui/material`, nor from `@mui/material/Dialog`, `/Modal`,
  `/Drawer` or `/SwipeableDrawer`. A type-only import of their props is allowed. ESLint enforces it
  (`@typescript-eslint/no-restricted-imports` in `eslint.config.js`).
- **No route for a create or edit flow.** Never add a route whose path ends in `new` or `edit`; the
  flow opens in the overlay over the page it belongs to. `src/contracts/overlayRoutes.spec.ts`
  enforces it.
- **Allowlist entries need a reason or an issue.** The exceptions live in `OVERLAY_PRIMITIVE_ALLOWLIST`
  (`eslint.config.js`) and `CREATE_EDIT_ROUTE_ALLOWLIST` (`overlayRoutes.spec.ts`), one per line:
  `// permanent: <reason>` or `// temporary: #<issue>`, naming the issue that removes it. Never add
  an entry without one; a migration removes its own entries.
- **Leaving the page as an overlay closes** (a create that opens the new record, a delete from a
  detail page) navigates with `useOverlayNavigate`, never a plain `navigate`: it cannot be undone
  by the back that gives up the overlay's history entry. Pass `replace: true` when the page the
  overlay was opened on has nothing left to show (a record deleted from its detail page): it
  replaces that page's own entry, so one back does not land on it.
- **No confirmation stacked over an overlay.** A question asked from inside an open overlay ("delete
  this channel?") goes in its footer through `ResponsiveOverlay`'s `question`, as the unsaved-changes
  question does; every close attempt withdraws it. Back handling is internal to the overlay: there is
  no hook for a layer of your own.
- **Read-only while in flight is the consumer's job.** While `inFlight` is true, consumers MUST set
  their inputs `readOnly` (or disable their controls); the overlay locks closing, not its content.
- **Open an overlay only from a user interaction** (a click, a tap, a key press). Chrome's history
  intervention lets back skip entries added without user activation, so an overlay opened on load or
  after a redirect would not be closed by back.
- **Inside an overlay, date pickers open in place** (`DesktopDatePicker`); never use a picker variant
  that opens its own modal (UI-OVL-011).
- **One control named "Cerrar".** When an overlay offers its own "Cerrar", wherever it sits (footer or
  body), set `hideCloseIcon` (on `ResponsiveOverlay`, or `AppModal`) in that state only, so the close
  icon of the same name is not shown (UI-OVL-010). Escape, the backdrop, a swipe and back still close
  it under the overlay rules.
- **Focus goes back to the opener.** A list page that opens a form or contact overlay over itself uses
  `useOverlayOpener` (`src/hooks/useOverlayOpener.ts`): `record(element)` for a given opener, such as
  the row's kebab when the menu item is gone; `record()` for the control holding focus, such as
  `EmptyState`'s action. It returns focus once the overlay has unmounted. No page reads
  `document.activeElement` itself; a screen that picks its own focus target uses `useOpenerRecord`.

### Dates and time zones

The backend decides every day in Europe/Madrid (`APP_TIME_ZONE`). The device's time zone never
decides one (UI-FMT-004 to UI-FMT-006, [`docs/specs/formatting.md`](docs/specs/formatting.md)).

- **One module reads the clock.** Ask `src/utils/zonedTime.ts` for `todayInAppTimeZone()` (a local
  date), `currentYearInAppTimeZone()` or `nowInstant()`, and use `localDateAt(instant)` for the Madrid
  day of an instant. `dayjs()`, `new Date()` with no argument and `Date.now()` fail lint
  (`conluz/no-device-clock`) everywhere else in `src/`, test files excepted.
- **Two kinds of date, two formatters.** A `format: date` value ("2026-03-01") goes through
  `formatLocalDate`, and an instant (`format: date-time`) through `formatCalendarDate`. Each throws on
  the other kind in development and tests, so a misuse fails the screen's test; never catch it.
- **One date picker.** Pick a day with `AppDatePicker` (`src/components/AppDatePicker`). It takes
  and returns "YYYY-MM-DD", and `disableFuture` stops at Madrid's today. Send that string as is,
  never through `toISOString()`. `@mui/x-date-pickers` is importable only from `DATE_PICKER_ALLOWLIST`
  (`eslint.config.js`, enforced by `src/contracts/dateRules.spec.ts`); a new entry needs a reason.
- **Test a date in another device zone** with a `*.tz.spec.tsx` / `*.tz-east.spec.tsx` file (see
  Testing above), pinning the instant with `vi.useFakeTimers({ toFake: ["Date"] })` and
  `vi.setSystemTime`.

### Styling Contract

**Never** write raw hex colors, rgba strings, hand-written shadow strings, rem/em font-size literals, or Tailwind `className` in component code. ESLint enforces this with `no-restricted-syntax` rules, which match a colour **anywhere inside a string** — composite values like `1px solid #e5e7eb`, gradient stops, and template literals all count.

Use the tokens: `src/theme/tokens.ts` (`colors`, `alphas`, `shadows`, `radii`, `fontSizes`), the MUI theme in `src/theme/index.ts` (`"primary.main"` shorthands in `sx`), and `src/theme/sx.ts` (`sxStyles`). For a genuine one-off: `// eslint-disable-next-line no-restricted-syntax -- <reason>`.

**Colour roles.** A hue's `main` is the safe role (≥ 4.5:1 as type and behind white text). `vivid` is decorative only, never type. Two traps: `colors.brand.light` (`#667eea`) is decorative only, and `colors.text.disabled` is for disabled controls only. Never express a tint as an alpha overlay when type sits on it. Full table: `references/theme-tokens.md`. Fonts are self-hosted Inter — do not move them back to a CDN (`references/fonts.md`).

## Design system (Claude Design)

The presentational components are published to Claude Design from the inputs in `.design-sync/`
(README section "Design System (Claude Design)"; recipes in the `conluz-web-design-system` skill).

- **A component change carries its design-system change in the same PR.** This covers any new
  component under `src/components/`, including one moved or extracted from a page, as well as
  removing or renaming a synced component or changing its props. Update, as well:
  - its export in `.design-sync/pkg/index.ts`;
  - its `docsMap` group, plus any `overrides` / `dtsPropsFor` entries, in `.design-sync/config.json`;
  - its stories tagged `design-sync` in `<Name>.stories.tsx`, and the adapters they generate.
- **A component change updates its story, then `npm run generate-previews`.** The stories are the
  only source of preview markup and data: each `<Name>.tsx` in `.design-sync/previews/` is an adapter
  generated from the `design-sync`-tagged stories of `<Name>.stories.tsx` (ADR 0007), never edited
  by hand. A capture-only setting goes in
  `.design-sync/scripts/capture-overrides.json`, with its reason, never in a story.
  `src/contracts/designSyncStories.spec.ts` fails on a stale, missing or hand-written adapter, and on
  a tagged story that uses what a card cannot render (`play`, `parameters`, a value import from
  Storybook, an `@mui/icons-material` import…).
- **One component per file, named after it.** Each component under `src/components/` lives alone in
  `<Name>.tsx`. Private parts two components share go in one module listed in `SHARED_PARTS` in
  `src/contracts/designSystemSync.spec.ts`, with the reason. Why: the sync resolves a story's import
  to the shipped component only from a file named after it, and bundles any other file into the
  preview as a second copy of the source.
- **`src/design-system/` serves only stories, `.storybook/` and `.design-sync/`.** It holds
  `ConluzProvider`, `primitives.ts` (`Mui.*`, for designs), `icons.ts` (`Icons.*`, which stories
  import), the story fixtures and the story helpers; ESLint refuses an import of it from the app
  (#446). Storybook runs with `npm run storybook`, and CI runs `npm run build-storybook` on every
  pull request.
- **Only components that render with `ConluzProvider` alone are synced.** A component that uses
  `src/hooks/actions/`, a generated query hook, auth/logged-user context or `useLogout` is never
  exported to the design system. One that starts depending on them is removed from it.
- **Every component is classified.** `src/contracts/designSystemSync.spec.ts` fails on a component
  under `src/components/` that is neither exported from `.design-sync/pkg/index.ts` nor listed in
  its `NOT_SYNCED` with a reason. Sync an eligible component rather than listing it.
- **Verify** with `npm run generate-previews && git diff --exit-code -- .design-sync/previews/`,
  `npx tsc -p .design-sync/pkg/tsconfig.json` and `npx tsc -p .design-sync/previews/tsconfig.json`.
  ESLint ignores `.design-sync/` on purpose.
- **Never run `/design-sync` or upload to Claude Design unless the user asks.** Say in the PR
  description that a re-sync is needed. Never edit `ds-bundle/`, `.ds-sync/` or `.design-sync/.cache/`.

## Skills & documentation maintenance

- Which skill to read for which task is listed under **Where the detail lives** at the top of this file. When a section moves out of this file into a skill, leave the rules that must hold even when the skill is not loaded behind in this file.
- **Author skills, this file, and the reference docs against the real, merged code — never against a plan.** A convention describing code that has since changed misleads with authority and is worse than none.
- **Epic-closeout rule:** closing any epic includes updating `AGENTS.md`, the affected skills, the affected spec documents, and the reference docs to match the code that actually landed. This is part of "done," not a follow-up. This file drifted before — it described a single-community model long after multi-community shipped — precisely because that step was skipped.

# Language
All code and documentation must be in english.

## PR description
Once every work finishes on a branch, generate a PR description in english and markdown format ready to be pasted in GitHub. Generate it in a file on /tmp folder and give me the full path to the file.

## Referring to work in the code

Comments, `eslint-disable` justifications, `TODO`s and test names may reference **issues**, never
the way work was organised while it was being done.

Use a durable identifier: an issue number (`#412`) or its URL. Those resolve to something a reader
can open, years later, from a repo they have just cloned.

Never use:

- an epic's internal ordering — "epic PR 5", "PR 3 of 10", "the second PR of the capabilities epic";
- a branch name (`feature/conluz-294`) — branches could be deleted after merge;
- a commit hash for future work — it does not exist yet;
- a person, a sprint, a milestone, or a date as the only pointer.

The test: someone reading this line in two years, with no access to the plan that produced it, must
be able to find what it refers to. "Migrates in epic PR 6" fails. "Migrates in #418" passes.

`gh issue list` and `gh issue view` are there precisely so the number can be checked rather than
invented. If the issue does not exist yet, ask for it: a temporary exemption with no issue behind it
is a permanent one.

## GitHub CLI

`gh` is authenticated with a **read-only** credential and is available for reading. Use it whenever
it saves a guess: checking an issue number before referencing it, reading a pull request's review
comments, looking at why a workflow run failed, listing releases, labels or tags.

**Never perform a write.** That covers creating, editing, closing, commenting on, reviewing or
merging issues and pull requests; labels, releases and milestones; running, re-running or cancelling
workflows; changing repository or organisation settings; and any `gh api` call with a method other
than GET, GraphQL mutations included. `gh auth login`, `gh auth refresh`, `gh alias set` and
`gh extension install` are equally off limits — they are ways to change what the tool can do.

Writes fail twice over for Claude Code: the credential has no write permission, and
`permissions.deny` in `.claude/settings.json` blocks the commands. Other agents are stopped by the
credential alone. Do not work around either. If a command is refused, report it; do not look for a spelling
that gets through, and never propose changing the deny rules or the credential.

When a task appears to need a write — "open an issue for this", "comment on that PR", "merge it" —
produce the content and say exactly where it goes (repository, issue or PR number, and the label or
milestone if relevant), so a human can post it in one paste. Do not treat the restriction as a
blocker to report and stop at: the deliverable is the text, not the API call.

`git push` is likewise not yours to run. Commit locally, and leave pushing and opening pull requests
to a human.

## Git workflow

### Never create a branch

**Do not run `git checkout -b`, `git branch`, `git switch -c` or `git worktree add`.** Branches are
created by a human, usually from the right remote base and often before the work is handed over.

Work on the branch that is already checked out. If the task needs a branch that is not there:
**stop and ask for it by name**, saying which base it should come from. Do not create it "to
unblock yourself" — that is the slowest option available, not the fastest.

The same staleness rule applies to reading git facts at all: establish them from `git fetch` plus
`git ls-remote` or `origin/<branch>`, never from a local branch ref that may not have moved in
weeks.

### Never rewrite a commit that has been pushed

Before `git reset`, `git commit --amend`, `git rebase`, or anything else that replaces an existing
commit, establish which commits are actually yours to replace:

```bash
git fetch origin
git log --oneline @{u}..HEAD    # only these are unpublished
```

A commit reachable from `origin/<branch>` is published, and published commits are **append only**.
Correct them with a **new commit** that states what changed and why — never by rebuilding the branch.
This holds even when the rewrite would be tidier: a rewritten branch diverges from its remote, breaks
`git pull` for anyone who has it, orphans review comments anchored to the old SHA, and can only be
repaired by a force-push, which is not yours to run. "The history reads better" is not a reason; if
the result reads oddly — one commit adding what the next removes — say so in the new commit's
message. That is what the message is for.

New instructions arriving mid-task are the trap: the work already committed may have been pushed
while you were working. Re-check `@{u}` at that moment, not from memory of how the branch looked when
you started.

**If a branch has already diverged, do not `git pull`.** That merges the superseded commits back in
and resurrects whatever they contained. Stop, report the divergence with the exact content difference
(`git diff @{u} HEAD --stat`), say whether anything on the remote would be lost, and let a human
choose between re-sequencing onto the remote tip and force-pushing.

The same fetch-first rule applies to the **base**: read it from `git fetch` plus `origin/<branch>`,
never from a local ref that may not have moved in weeks, and re-read it before quoting any "before"
figure — test counts, baselines, timings. A long task can have its base changed underneath it, and a
number measured against the wrong base is worse than no number.

