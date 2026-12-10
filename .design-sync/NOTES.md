# design-sync notes (conluz-web)

## How this repo is synced

- conluz-web is an app, not a library: `dist/` is a Vite app build. The sync entry is the
  hand-written package under `.design-sync/pkg/` (`package.json` named `conluz-web`, `index.ts`
  re-exporting the curated components). `cfg.buildCmd` (`npx tsc -p .design-sync/pkg/tsconfig.json`)
  emits its `.d.ts` tree into `.design-sync/pkg/types/` (gitignored) — re-run it before every build.
- Build: `node .ds-sync/package-build.mjs --config .design-sync/config.json --node-modules ./node_modules --out ./ds-bundle`
  (the entry comes from `cfg.entry`; no `--entry` flag needed).
- Included = components that render with only `ConluzProvider`. Excluded on purpose: anything calling
  `src/hooks/actions/`, a generated query hook, auth/logged-user context or `useLogout`. The list of
  components that are not synced, each with its reason, is `NOT_SYNCED` in
  `src/contracts/designSystemSync.spec.ts`; that test fails on a component in neither place.
- `ConluzProvider` (`src/design-system/ConluzProvider.tsx`, re-exported by `pkg/index.ts`) mirrors `src/main.tsx`: ThemeProvider +
  StyledEngineProvider(enableCssLayer) + the shell's GlobalStyles + LocalizationProvider(dayjs, es) +
  MemoryRouter, plus an inert QueryClient and `CommunityProvider`. Without the last two, every
  confirmation modal (`DeleteSupplyConfirmationModal`, …) throws: those modals call
  `useActiveCommunityName` → `useActiveCommunityDispatch` (throws outside CommunityProvider) and
  `useQueryClient`. No user is provided, so no query is ever enabled — community names fall back to
  "la comunidad activa".
- MUI and icons reach designs through the bundle: `Icons.*` (the ~140 Material icons the app
  imports, in `src/design-system/icons.ts`) and `Mui.*` (curated MUI components, in
  `src/design-system/primitives.ts`, which re-exports the icons too). Both are excluded from cards
  via `componentSrcMap: null`.
- Stories import MUI from `@mui/material` and icons from `src/design-system/icons`; two config
  entries make the adapters resolve both to the bundle instead of bundling copies:
  `extraEntries: ["@mui/material"]` puts the package on `window.ConluzWeb` (a second, bundled MUI
  would have an empty ThemeContext → unthemed output), and `storyImports.shim:
  ["src/design-system/icons"]` routes the icons module to `ConluzWeb.Icons` (bundled, it would pull
  `@mui/icons-material`). They go together: removing either brings a copy back. A deep
  `@mui/material/<Path>` import is not covered, so stories may not use one
  (`src/contracts/designSyncStories.spec.ts`). The sync's other story rules: `@storybook/*` and
  `storybook/*` become inert stubs, any other `node_modules` import is bundled into the preview, and
  a `src/` file named after a synced component resolves to the global, any other `src/` file is
  bundled from source (hence one component per file, named after it).
- Grouping: `cfg.srcDir` is deliberately `"."` (the pkg dir). Pointing it at `src/` makes the
  converter derive groups from the component folder names (stat, cardgrid, …), which win over doc
  categories. Groups come from the stub files in `.design-sync/groups/*.md` via `docsMap`. Prompts were
  identical either way (JSDoc comes through the `.d.ts`).
- Fonts: Inter is self-hosted (`public/fonts/`); `.design-sync/pkg/fonts.css` is the `@font-face`
  copy of `index.html`'s inline declarations, wired through `cfg.extraFonts`.
- Validate needs playwright importable from `.ds-sync/`: `npm i playwright@<repo's playwright-core version>`
  there (it matches the cached `chromium-1223`).

## Re-sync quickstart

1. Stage the scripts (`.ds-sync/`, see the skill) and `cd .ds-sync && npm i esbuild ts-morph @types/react playwright@<node_modules/playwright-core version>`.
2. `npx tsc -p .design-sync/pkg/tsconfig.json` (cfg.buildCmd — emits the .d.ts the converter reads).
3. Fetch `_ds_sync.json` from the project into `.design-sync/.cache/remote-sync.json`, then
   `node .ds-sync/resync.mjs --config .design-sync/config.json --node-modules ./node_modules --out ./ds-bundle --remote .design-sync/.cache/remote-sync.json`.
4. Check the adapters are current, `npm run generate-previews && git diff --exit-code -- .design-sync/previews/`,
   and type-check them without building: `npx tsc -p .design-sync/previews/tsconfig.json`.
5. If a type named in `guidelines/data-shapes.md` changed, regenerate its block with
   `node .design-sync/scripts/data-shapes.mjs <TypeNames…>`.
- A sync refused with HTTP 403 "Claude product access is off" (2026-12-02) is fixed by turning that
  access on at claude.ai/design/settings, then running `/design-sync` again. The project and the
  repo state are unaffected; do not create a new project for it.
- The driver's `[SPOT_CHECK]` picks change between runs, and a pick whose local grade file is stale
  prints "grade cleared — contract changed" even though the anchor counts it verified-by-upload.
  Re-grade those from their fresh sheets (`package-capture.mjs --components …`) before upload, so
  every card the project holds has a grade on this machine (2026-12-10: six such components).
- Save the whole `_ds_sync.json` in step 3, `sourceHashes` included: without them the driver reports
  "remote sidecar malformed", treats the run as unanchored, and cannot derive the deletes.
- ESLint ignores `.design-sync/`, `.ds-sync/`, `ds-bundle/` (eslint.config.js globalIgnores): previews
  import a virtual `conluz-web` package and would otherwise fail lint.

## Previews are generated from the stories (#448)

- Each `<Name>.tsx` in `previews/` is an adapter written by `npm run generate-previews`
  (`scripts/generate-previews.ts`, run by Node's type stripping, Node >= 22.18): one per story
  module holding a story tagged `design-sync`, named after the module, with one export per tagged
  story, in source order, rendering it through `previews/composeStory.ts`. Never edit one by hand;
  change the story and regenerate. The generator removes adapters no module generates any more;
  `composeStory.ts` and `tsconfig.json` are the folder's only other files.
- `composeStory.ts` supports what ADR 0007 (Decision 5) lists and throws, naming the story, on
  anything else: args (meta under story), render (story, else meta, else the meta's component),
  decorators (the story's inside the meta's), and a context of `{ args, parameters }` whose
  parameters are the adapter's capture overrides only. It never applies `.storybook/preview.tsx`:
  the card harness wraps every cell in `ConluzProvider`, which is that file's one decorator.
- Capture-only settings live in `scripts/capture-overrides.json`, per component and story, each with
  its reason. Today only `MenuTemplate/ProfileMenuOpen` mounts 300 ms after the card: opened at once,
  the capture anchored the menu about 120 px below its trigger.
- Card layout (`cardMode`, `viewport`, `primaryStory`) stays in `config.json` `overrides`, keyed by
  component and export name, which the adapters keep.
- **Grade keys.** The sync keys a card's grade on the bytes of its adapter. Each adapter's
  header carries a sha of the story module, `composeStory.ts` and its capture-overrides entry, so
  a change to any of those re-keys the card. A change to the component alone (or to a fixture or
  helper the story imports) does not change the adapter, so it does not re-key the card's grade:
  the same as before #448. Re-grade such a card by hand when its look changes.
- The first sync after #448 regrades every card: every adapter's bytes are new.
- Adapter size: a story that takes fixtures from `src/design-system/fixtures/` bundles
  `src/test/fixtures.ts`, which reads enum values from the whole `src/api/models` barrel, so those
  adapters weigh 45–95 KB, against 5–10 KB before #448. Source only; no
  `node_modules` package reaches an adapter.

## What the stories do for the capture

- Overlays and disclosures open on mount: a menu or popover anchors with a **callback ref**, not
  `useRef` + `useEffect` (the effect version misses the first captured cell, because the screenshot
  lands before Grow finishes). Components with no open prop (AppAccordion, DetailHeader's details)
  are opened by `OpenedOnMount` (`src/design-system/storyHelpers.tsx`), which clicks their trigger.
  In a flex wrapper add `alignItems: "flex-start"` or the trigger button stretches.
- Dialogs (portals) are one or two stories each, with `cardMode: "single"` + a measured viewport.
  Community-scoped dialogs read "Comunidad · cargando…" / "en la comunidad activa" — no user in the
  provider; expected.
- Capture width is 900px; the default grid cell is ~650–670px wide and clips at ~490px tall. Page-width
  sections (detail headers, SideMenu, sharing-agreement panels) use `cardMode: "column"`; stories use
  `width: "100%"`, never a fixed 900.
- SideMenu: its paper is `position: fixed`; its story's meta decorator wraps it in a
  `transform: translateZ(0)` frame so it stays in-cell at full height. Below 768px viewport it becomes
  a modal drawer. Selection comes from `useLocation()`; the harness router sits at `/`, so the
  story's Inicio item points at `/`.
- Charts: `react-apexcharts` is CJS-only and the repo is `"type": "module"`, so esbuild's default import
  is the exports object ("Element type is invalid … got: object"). `cfg.tsconfig` →
  `.design-sync/pkg/tsconfig.bundle.json` aliases it to `.design-sync/pkg/shims/react-apexcharts.ts`.
  Chart adapters import the charts from the global; they bundle no copy of the chart source.
- Overlay first cells occasionally capture with the menu closed — spot-check overlay sheets.
- `alphas` has no `primary` entry — use `alphas.info.light` for a primary-tinted circle.
- Don't name a story export `Error` (shadows the global in the adapter).
- Sharing-agreement banner/spine stories derive their state with
  `selectSharingAgreementNextStep` / `selectSharingAgreementLifecycleView`; the spine's tones assume
  the banner's brand fill, so its stories sit in a `brand.main` box.
- Not previewable statically: the banner/spine "Ver todos los pasos" expanded list.
- ResponsiveRecordList and ListPagination pick their layout from the window width (1024px), so a
  card narrower than that still shows the table unless the viewport is narrow.
- App facts noticed: SupportCard has no usages in `src/`; PaginationOutlined passes
  Tailwind classes via `className` (no effect, no Tailwind loaded); LoadingStat requires `label`.
- App fact noticed (2026-11-19): LoadingAppAccordion's title is a bare `<Skeleton/>` in a shrink-to-fit
  AccordionSummary, so it renders only a few px wide (in the app too). Not a preview defect.
- Dialog cards capture as bottom sheets: the 900px capture width is below `md`. Expected.
- InfoHint is `cardMode: "single"` (primary story `Open`, 480x240): in the grid, its open popover
  flips left over the neighbouring cell (`[GRID_OVERFLOW]` escape). A `cardMode`/`primaryStory`
  change is refused by `preview-rebuild.mjs` (`[CONFIG_STALE]`); re-run the driver instead.
- ListTable and ResponsiveRecordList are `cardMode: "column"`: in the 3-column grid their member
  column collapsed to one character per line, though the per-story review sheets looked fine. When
  grading a list or table, look at the grid card `ds-bundle/_screenshots/<group>__<Name>.png` too.
  SupplyStatsCard is column for the same reason: its stat bar clipped the last two percentages.
- The per-story review sheets render narrower than a column card, so a column-mode component can look
  squeezed there (SharingAgreementCoefficientTableRow, SharingAgreementCoefficientCard, SupplyStatsCard,
  PlantDetailHeader, ListTable): judge it on the grid card. They also cut tall cells at about 520 px
  (PlantFormFields, Evolution); the card itself is whole.
- Menus that open on mount (MenuTemplate, RowActionsMenu, CoefficientActionsMenuItems) can show closed
  on the grid card's thumbnail; the per-story capture shows them open. Grade from the review sheet.
- PeriodHeader is `cardMode: "column"`: in the 3-column grid its long titles wrapped under the
  calendar icon, which then stood alone on a line. PeriodUsageCard, PeriodTotals and DetailSection are
  column cards too (PeriodTotals shows its four tiles in one row only from `md`, which the 900px
  capture reaches).
- Evolution, both charts, ChartScrollArea and the two form field sets are column cards; the rows
  stories sit in a 390px frame because the app draws rows only below `sm`.
- The validator fails a card with no text (`rootEmpty`): ChartScrollArea's story labels its bars.
- Coefficients show four decimals of a percentage (`formatPercentage`, `12,3456 %`), which is six
  decimals of the 0–1 coefficient. Stories follow the app.
- Identifiers are fictional: a CUPS in the fixtures uses the distributor code `0000`, which no
  distributor holds.

## Known render warns

- ActionStatus / ResultStatus are visually-hidden live regions (paint nothing). Their stories add a
  visible "Lector de pantalla: «…»" transcript beside the real component (`ScreenReaderTranscript`)
  — story-only scaffolding.

- `[RENDER_THIN]` RouteFallback: the component is only a centred spinner (no text) — legitimate.

## Re-sync risks

- `.design-sync/pkg/index.ts` is a hand-kept export list: a new presentational component in
  `src/components/` is NOT synced until it is added there (and to a `docsMap` group).
  `src/contracts/designSystemSync.spec.ts` catches a component that is in neither the list nor
  `NOT_SYNCED`, but only once the app's tests run.
- `src/design-system/icons.ts` icon list was taken from the app's imports (last brought up to date on
  2026-11-20); new icons the app starts using are missing until added.
- `ConluzProvider`'s GLOBAL_STYLES is a trimmed copy of `src/main.tsx`'s; drift there is not picked up.
- `.d.ts` for props typed with API models carries the bare model name (e.g. `SharingAgreementResponse`)
  without its shape.
- The original project "Conluz Web" (`0f2a485c-…`) stopped accepting /design-sync writes (2026-11-13:
  HTTP 403, "This design system moved to Claude"); on 2026-11-19 it was readable but missing from the
  writable list. That run created "Conluz Web Design System" (`c57d92b8-…`) and pinned it in
  `config.json`. The old project keeps its last sync and receives no updates. If `list_projects`
  ever stops listing the pinned project, the same thing has happened again: ask before creating
  another.
- `conventions.md` names components and UI rules by hand, so it drifts when a component is removed
  or a rule changes. On 2026-12-04 it still sent the design agent to `*SuccessModal` (removed in
  #473) and said only a title may link to a detail page (#479 also allows a same-page row anchor).
  On every sync, check its component names against `ds-bundle/components/*/*/` and re-read its
  rules against AGENTS.md.
- `guidelines/data-shapes.md` is hand-tidied (field order, `ReactNode` instead of the expanded union),
  so diff it against `scripts/data-shapes.mjs` output per type and ignoring order, not line by line.
