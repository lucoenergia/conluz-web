import { readFileSync } from "node:fs";
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import { globalIgnores } from "eslint/config";

// ─── Styling guard-rail rules ─────────────────────────────────────────────────
// Prevent anti-patterns the Phases 1-8 refactor removed from creeping back.
// Theme files (src/theme/**) are EXPLICITLY exempt — that's where literals live.
// Test files (*.spec.*) are exempt — fixture data uses literal strings by design.
const STYLING_SELECTORS = [
    // 1. Hardcoded hex colour, ANYWHERE inside a string — not just as the whole
    //    value. The earlier anchored form (/^#[0-9a-f]{6}$/) only saw a literal
    //    that WAS a colour, so every hex embedded in a longer declaration slipped
    //    through untouched: gradient stops, `1px solid #e5e7eb`, and colours
    //    inlined into chart-tooltip HTML. That blind spot covered the loudest
    //    brand surfaces in the app while the contract read as fully enforced.
    {
      selector:
        "Literal[value=/#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b/]",
      message:
        "Use theme.palette.* or a token from src/theme/tokens.ts instead of a hardcoded hex colour — including inside gradients, borders and other composite values. See references/styling-conventions.md",
    },
    // 2. The same blind spot for template literals: a `${...}` string is made of
    //    TemplateElement nodes, never a Literal, so no Literal selector can see
    //    a colour written inside one.
    {
      selector:
        "TemplateElement[value.raw=/#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b/]",
      message:
        "Use theme.palette.* or a token from src/theme/tokens.ts instead of a hardcoded hex colour inside a template string. See references/styling-conventions.md",
    },
    // 3. rgb/rgba anywhere in a string, and inside template literals
    {
      selector: "Literal[value=/rgba?\\(/]",
      message:
        "Use alphas.* tokens from src/theme/tokens.ts or alpha() from @mui/material instead of an inline rgb/rgba string. See references/styling-conventions.md",
    },
    {
      selector: "TemplateElement[value.raw=/rgba?\\(/]",
      message:
        "Use alphas.* tokens from src/theme/tokens.ts or alpha() from @mui/material instead of an inline rgb/rgba string inside a template. See references/styling-conventions.md",
    },
    // 5. Hand-written boxShadow string literals (use shadows.* tokens)
    {
      selector:
        "Property[key.name='boxShadow'] > Literal",
      message:
        "Use a named shadow token from src/theme/tokens.ts instead of a hand-written boxShadow string. See docs/styling-conventions.md",
    },
    // 6. Inline fontSize rem/em strings (use fontSizes.* tokens or Typography variants)
    {
      selector:
        "Property[key.name='fontSize'] > Literal[value=/^[\\d.]+r?em$/]",
      message:
        "Use a fontSizes.* token from src/theme/tokens.ts or a MUI Typography variant instead of an inline rem/em fontSize. See docs/styling-conventions.md",
    },
    // 7. Phantom Tailwind utility-class strings in className props
    {
      selector:
        "JSXAttribute[name.name='className'] > Literal[value=/\\b(p-\\d|px-\\d|py-\\d|m-\\d|gap-\\d|rounded|text-xs|text-sm|text-base|text-lg|text-xl|text-2xl|font-bold|font-semibold|font-medium|items-center|items-start|justify-center|justify-between|justify-start|w-full|h-full|grid-flow-col)\\b/]",
      message:
        "Tailwind utility classes have no effect — use MUI sx prop or Box with theme tokens instead. See docs/styling-conventions.md",
  },
];

// ─── Notice guard rail ────────────────────────────────────────────────────────
// MUI gives every Alert role="alert", which a screen reader announces at once.
// An info or success Alert is a note, never something to act on now, so it is
// a Notice, which renders the same Alert as role="note"
// (#310). An Alert without a severity is a success one. A dynamic severity is
// not seen here; such an Alert sets its role itself.
const NOTICE_SELECTORS = [
  {
    selector:
      "JSXOpeningElement[name.name='Alert'] > JSXAttribute[name.name='severity'] > Literal[value=/^(info|success)$/]",
    message:
      "An info or success Alert is a note, not an alert: use Notice from src/components/Notice, and announce the result of an action through an ActionStatus mounted before it.",
  },
  {
    selector: "JSXOpeningElement[name.name='Alert']:not(:has(JSXAttribute[name.name='severity']))",
    message:
      "An Alert without a severity is a success note: use Notice from src/components/Notice, or give a real alert its severity.",
  },
];

// ─── Capability guard rail ────────────────────────────────────────────────────
// Visibility is the backend's answer, carried on the resource it concerns. A
// role or the platform-admin flag is the old way of guessing at that answer,
// and guessing is how the menu came to offer pages the router refuses and how
// a platform admin came to reach a community's integrations page that 403s
// every call it makes.
//
// So the hook that produces the caller's role, and every read of the caller's
// role or platform-admin flag, stay inside src/hooks/permissions:
//
// - any comparison against the CommunityRole enum;
// - any read of an `isPlatformAdmin` field -- displaying the flag goes through
//   useActiveCommunityRoleLabel, which lives in that module;
// - any read of a role out of the `memberships` map, by key or by value.
//
// Object.keys(memberships) and `id in memberships` stay allowed: they ask which
// communities the caller belongs to, which is how the active one is chosen, not
// what the caller may do in it. A target row's role (MembershipResponseRole on a
// roster row) is the resource's own state, and stays allowed too.
const ROLE_GATE_MESSAGE =
  "Do not decide anything from a role or the platform-admin flag. Ask the backend through src/hooks/permissions -- useActiveCommunityCapabilities, usePlatformCapabilities or usePlantCapabilities -- and use useActiveCommunityRoleLabel if you only need to render the role's name.";

const ROLE_SELECTORS = [
  { selector: "MemberExpression[object.name='CommunityRole']", message: ROLE_GATE_MESSAGE },
  { selector: "MemberExpression[property.name='isPlatformAdmin']", message: ROLE_GATE_MESSAGE },
  { selector: "MemberExpression[computed=true][object.property.name='memberships']", message: ROLE_GATE_MESSAGE },
  { selector: "MemberExpression[computed=true][object.name='memberships']", message: ROLE_GATE_MESSAGE },
  {
    selector: "CallExpression[callee.object.name='Object'][callee.property.name=/^(values|entries)$/] MemberExpression[property.name='memberships']",
    message: ROLE_GATE_MESSAGE,
  },
  {
    selector: "CallExpression[callee.object.name='Object'][callee.property.name=/^(values|entries)$/] Identifier[name='memberships']:not(MemberExpression > .property)",
    message: ROLE_GATE_MESSAGE,
  },
];

const PERMISSION_HOOKS = [
  {
    group: ["**/hooks/permissions/useActiveCommunityRole"],
    importNames: ["useActiveCommunityRole"],
    message:
      "Only src/hooks/permissions may read a role or the platform-admin flag. Gate on a capability instead (useActiveCommunityCapabilities / usePlatformCapabilities / usePlantCapabilities), or use useActiveCommunityRoleLabel to render the role's name.",
  },
];

// ─── Page layout guard rails ──────────────────────────────────────────────────
// Every page under the authenticated layout is one full-width column (UI-LAY-001)
// built on the shared root, sxStyles.pageRoot (UI-LAY-002). A page that caps its
// own width or hand-builds its root drifts from the others, which is how seven
// pages came to stop short of the right edge of the main area (#415).
//
// A cap is a `maxWidth` beside a layout token, in the same sx object (spread) or
// in the same sx array. A `maxWidth` on a control -- a selector, a skeleton, the
// home view tabs -- sits beside no token and stays allowed.
const LAYOUT_TOKEN_NAMES = "/^(pageRoot|pageContainer|pageContainerFull|softPanel)$/";
const LAYOUT_TOKEN = `MemberExpression[object.name='sxStyles'][property.name=${LAYOUT_TOKEN_NAMES}]`;
// esquery's relative :has does not follow a second child step, so the spread's
// token is matched through attribute paths on the SpreadElement itself.
const LAYOUT_TOKEN_SPREAD = `SpreadElement[argument.object.name='sxStyles'][argument.property.name=${LAYOUT_TOKEN_NAMES}]`;
const MAX_WIDTH = "Property:matches([key.name='maxWidth'], [key.value='maxWidth'])";
const PAGE_WIDTH_MESSAGE =
  "A page and its page-level panels fill the main content area: remove this maxWidth. Width limits belong on controls inside a panel. See docs/specs/layout.md (UI-LAY-001).";

const PAGE_WIDTH_SELECTORS = [
  { selector: `ObjectExpression:has(> ${LAYOUT_TOKEN_SPREAD}) > ${MAX_WIDTH}`, message: PAGE_WIDTH_MESSAGE },
  { selector: `ArrayExpression:has(> ${LAYOUT_TOKEN}) > ObjectExpression > ${MAX_WIDTH}`, message: PAGE_WIDTH_MESSAGE },
];

// The viewport-high root is what makes a box a page root, so a page that sets it
// is building its own root instead of using the shared one. Any height derived
// from the viewport counts: `calc(100vh - 64px)` is a hand-built root too.
const PAGE_ROOT_SELECTORS = [
  {
    selector: "Property:matches([key.name='minHeight'], [key.value='minHeight']) > Literal[value=/100vh/]",
    message:
      "Do not build a page root by hand: use sxStyles.pageRoot (src/theme/sx.ts), adding a local override in an sx array if the page needs one. See docs/specs/layout.md (UI-LAY-002).",
  },
];

// The only pages that may cap a panel: each is a single short form that becomes
// unreadable when stretched. They are exempt from the width-cap rule only.
const PAGE_WIDTH_CAP_EXEMPTIONS = [
  "src/pages/Profile.tsx", // permanent: a single centred form panel (UI-LAY-001)
  "src/pages/auth/ChangePassword.tsx", // permanent: a single centred form panel (UI-LAY-001)
];

// ─── Community-scope guard rail ───────────────────────────────────────────────
// A family of generated hooks is keyed by an entity id -- a plant or a supply --
// with the community left implicit. The backend authorises them on membership,
// so they answer for ANY of the user's communities regardless of which one is
// selected, and because the id usually comes from the URL their React Query key
// cannot change when the selection does. Calling one directly from a page is how
// a screen ends up rendering one community's data under another's name.
//
// Each must therefore be reached through a wrapper that applies the guard. Only
// reads are restricted: mutations take an explicit id from a screen the keyed
// Outlet already resets.
const COMMUNITY_IMPLICIT_HOOKS = [
  {
    group: ["**/api/plants/plants"],
    importNames: ["useGetPlantById", "useGetPlantSurplusClaim", "useGetPlantSurplusClaimFile"],
    message:
      "Use usePlantInActiveCommunity (src/pages/production/usePlantInActiveCommunity.ts), and read the surplus claim through usePlantSurplusClaimData, instead: these hooks are keyed by a plant id from the URL and answer for any community the user belongs to.",
  },
  {
    group: ["**/api/sharing-agreements/sharing-agreements"],
    importNames: [
      "useGetSharingAgreements",
      "useGetSharingAgreementById",
      "useGetSharingAgreementPartitionCoefficients",
      "useGetSharingAgreementFile",
      "useGetPlantSharingObservation",
      "useGetSharingAgreementObservation",
    ],
    message:
      "Read sharing agreements through useSharingAgreementsData / useSharingAgreementDetailData / usePlantSharingAgreements, and their observed sharing through usePlantSharingObservationData / useSharingAgreementObservationData: those apply the active-community guard, these hooks are keyed by a plant id alone.",
  },
  {
    group: ["**/api/supplies/supplies"],
    importNames: [
      "useGetSupply",
      "useGetSupplyEnergyMetrics",
      "useGetSupplyHourlyConsumption",
      "useGetSupplyDailyConsumption",
      "useGetSupplyMonthlyConsumption",
      "useGetSupplyYearlyConsumption",
      "useGetSupplyHourlyProduction",
      "useGetSupplyDailyProduction",
      "useGetSupplyMonthlyProduction",
      "useGetPartitionCoefficientHistory",
      "useGetActivePartitionCoefficient",
      "useGetPartitionCoefficientAtTimestamp",
      "useGetSuppliesByUserId",
      "useGetSupplyEnergyToday",
      "useGetSupplyDatadisConsumptionHourlyMonths",
    ],
    message:
      "Use useSupplyInActiveCommunity (src/pages/supply-points/useSupplyInActiveCommunity.ts) instead: these hooks are keyed by a supply id alone and answer for any community the user belongs to.",
  },
];

// Modules allowed to import them: the wrappers that apply the guard, plus the
// call sites that scope their own data and say so in a comment.
const COMMUNITY_SCOPE_WRAPPERS = [
  "src/pages/production/usePlantInActiveCommunity.ts",
  "src/pages/production/useSharingAgreementsData.ts",
  "src/pages/production/useSharingAgreementDetailData.ts",
  "src/pages/production/observedSharing/usePlantSharingObservationData.ts",
  "src/pages/production/observedSharing/useSharingAgreementObservationData.ts",
  "src/pages/production/surplusClaim/usePlantSurplusClaimData.ts",
  "src/pages/supply-points/useSupplyInActiveCommunity.ts",
  // Filters its own response through selectPeriodsInCommunity -- the original
  // and still correct way to scope an entity-keyed response.
  "src/components/SupplyCoefficientHistorySection/SupplyCoefficientHistorySection.tsx",
  "src/components/CoefficientHistoryDrawer/CoefficientHistoryDrawer.tsx",
  // Asks only for a supply useSupplyInActiveCommunity has admitted, under the
  // same keyed Outlet (#252).
  "src/pages/supply-points/useSupplyLatestMonth.ts",
  // Asks only for a supply useSupplyInActiveCommunity has admitted, from the
  // download overlay of its detail page, under the same keyed Outlet (#457).
  "src/pages/supply-points/useSupplyHourlyCurveMonths.ts",
  // Driven by a plant from the active community's plant listing.
  "src/pages/home/management/usePlantSharingAgreements.ts",
  // Driven by a supply from useOwnSupplies, narrowed to the active community,
  // and remounted by the keyed Outlet when the community changes.
  "src/pages/historical-analysis/useMemberAnchorQuery.ts",
  // Driven by the same selected supply, under the same keyed Outlet.
  "src/pages/historical-analysis/usePeriodEnergyMetrics.ts",
  // Driven by the same selected supply, under the same keyed Outlet (#250).
  "src/pages/historical-analysis/usePeriodConsumptionSeries.ts",
  // Driven by a supply from useOwnSupplies, narrowed to the active community, or
  // by useSelectedSupply's viewed supply, which useSupplyInActiveCommunity has
  // admitted; remounted by the keyed Outlet when the community changes (#432).
  "src/pages/today/useSupplyEnergyToday.ts",
];

// ─── Mutation guard rail ──────────────────────────────────────────────────────
// A generated mutation hook is a button that writes to the backend, and until
// now any component could import one and render it. Nothing in the import asked
// who may press it, so the answer was whatever the author happened to remember
// -- which is how production/new and supply-points/new came to serve forms that
// 403 on submit, and how a member came to be offered Editar and Eliminar on
// cards the backend refuses to change.
//
// So every non-GET operation's hook is reachable only from src/hooks/actions,
// where it is paired with the capability the backend answers on and withheld
// entirely when the answer is no. Queries and getGet...QueryKey getters are
// untouched: this restricts writes.
//
// The names are generated from api-docs.json by
// scripts/generate-mutation-hook-list.mjs, run from orval's afterAllFilesWrite,
// so a new endpoint is restricted the moment the client is regenerated rather
// than the day somebody notices. src/contracts/mutationHooks.spec.ts fails if
// that file goes stale.
// A path relative to the working directory, not to import.meta.url: eslint and
// vitest both run from the repository root, and src/contracts/mutationHooks.spec.ts
// imports this file, where the bundler rewrites import.meta.url to a non-file URL.
// endpointScope.spec.ts reads api-docs.json the same way.
const GENERATED_MUTATION_HOOKS = JSON.parse(
  readFileSync("src/contracts/generatedMutationHooks.json", "utf8"),
);

// One entry per tag module rather than one glob over all of them: an entry pairs
// a group with importNames, so a single `**/api/*/*` would also fire on a
// same-named export in an unrelated module -- and a per-module message can name
// the hook that actually replaces it. The names are generated; these are the
// hand-written half.
const ACTION_LAYER_REPLACEMENTS = {
  "src/api/authentication/authentication": "useSessionActions",
  "src/api/communities/communities": "usePlatformActions / useCommunityActions",
  "src/api/configuration/configuration": "the actions layer (no hook yet -- first-run bootstrap)",
  "src/api/consumption/consumption": "useCommunityActions",
  "src/api/memberships/memberships": "useMembershipActions / useCommunityActions",
  "src/api/plants/plants": "usePlantActions / useSupplyActions / useCommunityActions",
  "src/api/production/production": "usePlantActions",
  "src/api/sharing-agreements/sharing-agreements":
    "usePlantActions / useSharingAgreementActions / useSharingAgreementCoefficientActions",
  "src/api/supplies/supplies": "useSupplyActions / useCommunityActions",
  "src/api/users/users": "usePlatformAdminActions / useProfileActions",
};

const MUTATION_HOOKS = GENERATED_MUTATION_HOOKS.modules.map(({ module, hooks }) => ({
  // Every import of an api module in this repo is relative, never aliased, so
  // this has to be a pattern group rather than an exact `paths` entry.
  group: [`**/${module.replace(/^src\//, "")}`],
  importNames: hooks,
  message:
    `Mutations are reached through the actions layer, never imported directly: use ` +
    `${ACTION_LAYER_REPLACEMENTS[module]} from src/hooks/actions. An action the caller may not ` +
    `perform is undefined, and its pending flag lives inside it, so a control cannot be rendered ` +
    `for one they did not receive. If the action you need is not there yet, add it -- the ` +
    `capability it gates on is already decided in src/contracts/mutationHooks.spec.ts.`,
}));

// The generated barrel re-exports every tag module, so an import through it
// slips past every per-module pattern above (#337). src/api/models is not it:
// that one only re-exports types. The ban is re-stated in
// every block that sets no-restricted-imports, because a later block's options
// replace an earlier one's for the files they share.
// A regex rather than a group: the gitignore-style `**/api` also matches every
// path under api/, src/api/models included.
const API_BARREL = {
  regex: "(^|/)api(/index)?$",
  message: "Import generated code from its tag module (src/api/<tag>/<tag>), never from the API barrel.",
};

// ─── Overlay guard rail ───────────────────────────────────────────────────────
// Every create, edit, action and confirmation flow renders in ResponsiveOverlay
// (#368): a dialog from md up, a bottom sheet below, one close path, back and
// the leave-page prompt handled once. Importing MUI's overlay primitives
// directly is how each flow came to re-implement the switch at its own width,
// or to stay a centred dialog on a phone.
//
// The typescript-eslint rule rather than the core one, for two reasons: it
// allows a type-only import of a props type, and its options do not collide
// with the core no-restricted-imports blocks below, where a later block's
// options replace an earlier one's for the files they share.
const OVERLAY_MESSAGE =
  "Use ResponsiveOverlay (src/components/ResponsiveOverlay) for create, edit, action and confirmation flows. See docs/specs/overlays.md.";

const OVERLAY_IMPORT_RESTRICTION = {
  paths: [
    {
      name: "@mui/material",
      importNames: ["Dialog", "Modal", "Drawer", "SwipeableDrawer"],
      message: OVERLAY_MESSAGE,
      allowTypeImports: true,
    },
  ],
  patterns: [
    {
      regex: "^@mui/material/(Dialog|Modal|Drawer|SwipeableDrawer)(/.*)?$",
      message: OVERLAY_MESSAGE,
      allowTypeImports: true,
    },
  ],
};

// Files still allowed to import them. A permanent entry says why it is not an
// overlay flow; a temporary one names the issue that migrates it, and that
// issue removes it from here. src/contracts/overlayImports.spec.ts fails on an
// entry that no longer imports a primitive.
const OVERLAY_PRIMITIVE_ALLOWLIST = [
  "src/components/Menu/SideMenu.tsx", // permanent: the navigation drawer, not an overlay flow
  "src/components/CoefficientHistoryDrawer/CoefficientHistoryDrawer.tsx", // permanent: a read-only side panel, a documented exception
  "src/components/SupplySelector/SupplySelector.tsx", // permanent: a picker, not a flow
  "src/components/period/PeriodSelector.tsx", // permanent: a picker, not a flow
  "src/components/period/CustomRangePicker.tsx", // permanent: a picker, not a flow
  "src/design-system/primitives.ts", // permanent: re-exports MUI for Claude Design designs only, never rendered by the app; expires when the Claude Design sync is removed
];

// ─── Bar-chart guard rail ─────────────────────────────────────────────────────
// Below sm every bar chart renders as rows from src/components/evolution/,
// and nothing scrolls sideways (UI-CHT-001). A module that imports ApexCharts
// draws a chart at every width unless it decides otherwise, which is how the
// member home's charts came to scroll on phones (#425). So it may only be
// imported by a module on CHART_MODULE_ALLOWLIST, each entry saying why it
// complies (UI-CHT-002).
//
// The typescript-eslint rule, for the overlay guard rail's reasons: a
// type-only import (`ApexOptions`) stays legal, and the core
// no-restricted-imports blocks above keep their options. The two guard rails
// share the rule, so a block that sets it for some files replaces the other's
// options for them: each allowlist block re-states the other restriction, and
// a file on both allowlists would be the only one to get "off".
const CHART_MESSAGE =
  "Below sm, a bar chart renders as rows from src/components/evolution/ (UI-CHT-001). Import ApexCharts only from a module on CHART_MODULE_ALLOWLIST, with its reason. See docs/specs/charts.md (UI-CHT-002).";

const CHART_IMPORT_RESTRICTION = {
  paths: [
    { name: "react-apexcharts", message: CHART_MESSAGE },
    { name: "apexcharts", message: CHART_MESSAGE, allowTypeImports: true },
  ],
};

// Modules allowed to import ApexCharts. src/contracts/chartImports.spec.ts
// fails on an entry that no longer imports it.
const CHART_MODULE_ALLOWLIST = [
  "src/components/evolution/EnergyEvolutionChart.tsx", // mounted only from sm up: Evolution renders rows below it
  "src/components/evolution/SavingsEvolutionChart.tsx", // mounted only from sm up: Evolution renders rows below it
  "src/pages/home/member/TwelveMonthChart.tsx", // mounted only from sm up: TwelveMonthSeries renders rows below it
  "src/pages/home/member/BestHoursChart.tsx", // mounted only from sm up: BestHours renders rows below it
  "src/pages/production/plantDetail/InverterTodayChart.tsx", // not a bar chart: an area chart
];

// ─── Date picker guard rail ───────────────────────────────────────────────────
// A day the app sends to the backend is picked with AppDatePicker
// (src/components/AppDatePicker), which works in "YYYY-MM-DD" and caps the
// future at today in Madrid (UI-FMT-006). A picker imported directly is how
// each dialog came to compute "today" from the device (#461). The third guard
// rail on the shared typescript-eslint rule: a type-only import stays legal.
const DATE_PICKER_MESSAGE =
  "Pick a day with AppDatePicker (src/components/AppDatePicker): it works in \"YYYY-MM-DD\" and limits the future to today in Madrid. Import @mui/x-date-pickers only from a module on DATE_PICKER_ALLOWLIST, with its reason. See docs/specs/formatting.md (UI-FMT-006).";

const DATE_PICKER_IMPORT_RESTRICTION = {
  patterns: [{ regex: "^@mui/x-date-pickers(/.*)?$", message: DATE_PICKER_MESSAGE, allowTypeImports: true }],
};

// Modules allowed to import @mui/x-date-pickers, each with why.
// src/contracts/dateRules.spec.ts fails on an entry that no longer imports it.
const DATE_PICKER_ALLOWLIST = [
  "src/components/AppDatePicker/AppDatePicker.tsx", // permanent: the shared picker itself
  "src/components/period/CustomRangePicker.tsx", // permanent: a calendar for a period to read, not a day the app sends
  "src/theme/index.ts", // permanent: the pickers' theme overrides and Spanish locale bundle
  "src/design-system/ConluzProvider.tsx", // permanent: the date locale for the catalogue and the sync harness; expires when src/main.tsx and the preview harness share one providers module
];

// ─── Design-system guard rail ─────────────────────────────────────────────────
// src/design-system/ holds what the Storybook catalogue and the Claude Design
// sync render with: ConluzProvider (an in-memory router and an inert query
// client), the Mui primitives, the icons module, and the story fixtures and
// helpers (#446). The app never imports it. Inside the app, ConluzProvider
// would replace the real providers silently, and `Mui.Drawer` would bypass the
// overlay guard rail, which the primitives are allowlisted from. The fourth
// guard rail on the shared typescript-eslint rule;
// src/contracts/designSystemImports.spec.ts lints probes against it.
const DESIGN_SYSTEM_MESSAGE =
  "src/design-system/ serves only Storybook stories (*.stories.tsx), .storybook/ and the Claude Design sync (.design-sync/). The app never imports it (#446).";

const DESIGN_SYSTEM_IMPORT_RESTRICTION = {
  patterns: [{ regex: "(^|/)design-system(/|$)", message: DESIGN_SYSTEM_MESSAGE }],
};

// The files that may import it: the module itself and the stories. .storybook/
// is exempt through the ignore of the non-src block, and .design-sync/ through
// the global ignores.
const DESIGN_SYSTEM_CONSUMERS = ["src/design-system/**/*.{ts,tsx}", "src/**/*.stories.tsx"];

/**
 * The options of the shared import rule for a file, from the guard rails that
 * apply to it. A block that sets the rule replaces an earlier block's options
 * for the files they share, so every block states all the restrictions its
 * files keep.
 */
function importRestriction({ overlay, chart, datePicker, designSystem }) {
  const parts = [
    overlay && OVERLAY_IMPORT_RESTRICTION,
    chart && CHART_IMPORT_RESTRICTION,
    datePicker && DATE_PICKER_IMPORT_RESTRICTION,
    designSystem && DESIGN_SYSTEM_IMPORT_RESTRICTION,
  ].filter(Boolean);
  return {
    paths: parts.flatMap((part) => part.paths ?? []),
    patterns: parts.flatMap((part) => part.patterns ?? []),
  };
}

const onOverlayAllowlist = (file) => OVERLAY_PRIMITIVE_ALLOWLIST.includes(file);
const onDatePickerAllowlist = (file) => DATE_PICKER_ALLOWLIST.includes(file);

// ─── Device clock guard rail ──────────────────────────────────────────────────
// The backend decides "today" in Europe/Madrid, so a day read from the device
// clock can be another one (#461). Only src/utils/zonedTime.ts reads it, and
// the rest of src/ asks it for today, the current year or the current instant
// (UI-FMT-004). Tests are exempt: they set the clock they read.
//
// A rule of its own rather than no-restricted-syntax: that rule's options are
// restated across the styling, notice, role and layout blocks above, and the
// files this one exempts cut across all of them.
const CLOCK_MESSAGE =
  "Read the clock through src/utils/zonedTime.ts (todayInAppTimeZone, currentYearInAppTimeZone, nowInstant): the backend decides a day in Europe/Madrid, never the device. See docs/specs/formatting.md (UI-FMT-004).";

const CLOCK_RULE = "conluz/no-device-clock";

const noDeviceClock = {
  meta: {
    type: "problem",
    docs: { description: "Forbid reading the device clock outside src/utils/zonedTime.ts (UI-FMT-004)." },
    messages: { deviceClock: CLOCK_MESSAGE },
    schema: [],
  },
  create(context) {
    const report = (node) => context.report({ node, messageId: "deviceClock" });
    return {
      "CallExpression[callee.name='dayjs'][arguments.length=0]": report,
      "NewExpression[callee.name='Date'][arguments.length=0]": report,
      "MemberExpression[object.name='Date'][property.name='now']": report,
    };
  },
};

// The one module that reads the clock, and the test files, which set it.
const CLOCK_EXEMPT_FILES = [
  "src/utils/zonedTime.ts",
  "src/**/*.spec.{ts,tsx}",
  "src/test/**",
  "src/**/*.testData.{ts,tsx}",
  "src/**/*.testUtils.{ts,tsx}",
  "src/**/*.mocks.{ts,tsx}",
  "src/**/*.typecheck.ts",
  "src/**/__fixtures__/**",
];

export default tseslint.config([
  // .design-sync/ holds the claude.ai/design sync inputs (previews import from a
  // virtual "conluz-web" package); .ds-sync/ and ds-bundle/ are its tooling and output.
  globalIgnores(["dist", "storybook-static", ".design-sync", ".ds-sync", "ds-bundle"]),
  {
    // Base rules for all TS/TSX source (includes tests, excludes api/ via ignore below)
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs["recommended-latest"],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },
  {
    // Styling guard rails: all src/ EXCEPT theme files (where literals are defined)
    // and test/spec files (fixture data legitimately uses string literals).
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/api/**",         // auto-generated — never edit
      "src/theme/**",       // token definitions live here — literals are allowed
      "src/**/*.spec.{ts,tsx}", // test fixtures use literal colours intentionally
    ],
    rules: { "no-restricted-syntax": ["error", ...STYLING_SELECTORS, ...NOTICE_SELECTORS, ...ROLE_SELECTORS] },
  },
  {
    // Notice is the one Alert that takes its severity and role from its props.
    files: ["src/components/Notice/**/*.{ts,tsx}"],
    ignores: ["src/**/*.spec.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", ...STYLING_SELECTORS, ...ROLE_SELECTORS] },
  },
  {
    // The permissions module is where roles are legitimately read, so it keeps
    // the styling rules and drops the capability one.
    files: ["src/hooks/permissions/**/*.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", ...STYLING_SELECTORS, ...NOTICE_SELECTORS] },
  },
  {
    // Page layout guard rails. A later block replaces the rule's options for the
    // files it shares with an earlier one, so every set the main block carries
    // is re-stated here.
    files: ["src/pages/**/*.{ts,tsx}"],
    ignores: ["src/**/*.spec.{ts,tsx}", ...PAGE_WIDTH_CAP_EXEMPTIONS],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...STYLING_SELECTORS,
        ...NOTICE_SELECTORS,
        ...ROLE_SELECTORS,
        ...PAGE_WIDTH_SELECTORS,
        ...PAGE_ROOT_SELECTORS,
      ],
    },
  },
  {
    // The width-cap exemptions keep every other set, the page-root rule included.
    files: PAGE_WIDTH_CAP_EXEMPTIONS,
    rules: {
      "no-restricted-syntax": ["error", ...STYLING_SELECTORS, ...NOTICE_SELECTORS, ...ROLE_SELECTORS, ...PAGE_ROOT_SELECTORS],
    },
  },
  {
    // The API barrel, for every file outside the generated client, specs included.
    files: ["**/*.{ts,tsx}"],
    ignores: ["src/api/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [API_BARREL] }] },
  },
  {
    // Community-scope guard rail. Specs are exempt: they mock these modules by
    // path, which is how the wrappers themselves get tested.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/api/**", "src/**/*.spec.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [...COMMUNITY_IMPLICIT_HOOKS, ...PERMISSION_HOOKS, ...MUTATION_HOOKS, API_BARREL] },
      ],
    },
  },
  {
    // The wrappers, and the call sites that scope their own data. They are
    // exempt from the community-implicit restriction only -- re-stated rather
    // than turned off, because this list includes components that render, such
    // as src/components/SupplyCoefficientHistorySection/SupplyCoefficientHistorySection.tsx,
    // and so files the capability rule exists to catch.
    //
    // MUTATION_HOOKS has to be re-stated here too. No file in this list imports
    // a mutation today, which is exactly why leaving it out would go unnoticed:
    // the hole would open the first time one of these files grew a write.
    files: COMMUNITY_SCOPE_WRAPPERS,
    rules: {
      "no-restricted-imports": ["error", { patterns: [...PERMISSION_HOOKS, ...MUTATION_HOOKS, API_BARREL] }],
    },
  },
  {
    // The permissions module may import the hooks it owns. It decides; it must
    // never write, so it keeps the mutation restriction.
    files: ["src/hooks/permissions/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [...COMMUNITY_IMPLICIT_HOOKS, ...MUTATION_HOOKS, API_BARREL] }],
    },
  },
  {
    // The actions layer is the one place a generated mutation hook may be
    // imported -- that is what it is for. Everything else still applies.
    //
    // Specs stay out, as they are everywhere else: re-stating a rule for this
    // folder without repeating that exemption would restrict the layer's own
    // specs, which have to name the modules they mock.
    files: ["src/hooks/actions/**/*.{ts,tsx}"],
    ignores: ["src/hooks/actions/**/*.spec.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [...COMMUNITY_IMPLICIT_HOOKS, ...PERMISSION_HOOKS, API_BARREL] }],
    },
  },
  {
    // Overlay, bar-chart and date picker guard rails, specs included: a spec
    // has no reason to build an overlay of its own, nor to draw a chart.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/api/**"],
    rules: { "@typescript-eslint/no-restricted-imports": ["error", importRestriction({ overlay: true, chart: true, datePicker: true, designSystem: true })] },
  },
  {
    // A spec may drive a date picker directly: it tests a picker's styling or
    // behaviour. It keeps the other two.
    files: ["src/**/*.spec.{ts,tsx}"],
    rules: { "@typescript-eslint/no-restricted-imports": ["error", importRestriction({ overlay: true, chart: true, designSystem: true })] },
  },
  {
    // ResponsiveOverlay is the one place that wraps the overlay primitives.
    files: ["src/components/ResponsiveOverlay/**/*.{ts,tsx}"],
    rules: { "@typescript-eslint/no-restricted-imports": ["error", importRestriction({ chart: true, datePicker: true, designSystem: true })] },
  },
  {
    // The design-system module and the stories may import src/design-system/.
    // The allowlist blocks below re-apply the guard to primitives.ts and
    // ConluzProvider.tsx, which is harmless: neither imports from it.
    files: DESIGN_SYSTEM_CONSUMERS,
    rules: { "@typescript-eslint/no-restricted-imports": ["error", importRestriction({ overlay: true, chart: true, datePicker: true })] },
  },
  {
    // The overlay allowlist: the one override block for it.
    files: OVERLAY_PRIMITIVE_ALLOWLIST.filter((file) => !onDatePickerAllowlist(file)),
    rules: { "@typescript-eslint/no-restricted-imports": ["error", importRestriction({ chart: true, datePicker: true, designSystem: true })] },
  },
  {
    // The chart allowlist: the one override block for it.
    files: CHART_MODULE_ALLOWLIST,
    rules: { "@typescript-eslint/no-restricted-imports": ["error", importRestriction({ overlay: true, datePicker: true, designSystem: true })] },
  },
  {
    // The date picker allowlist: the one override block for it.
    files: DATE_PICKER_ALLOWLIST.filter((file) => !onOverlayAllowlist(file)),
    rules: { "@typescript-eslint/no-restricted-imports": ["error", importRestriction({ overlay: true, chart: true, designSystem: true })] },
  },
  {
    // On both the overlay and the date picker allowlists (a picker, not a
    // flow): only the chart restriction is left.
    files: DATE_PICKER_ALLOWLIST.filter(onOverlayAllowlist),
    rules: { "@typescript-eslint/no-restricted-imports": ["error", importRestriction({ chart: true, designSystem: true })] },
  },
  {
    // Outside src/ (tests/, the root configs), only the design-system guard
    // rail applies; .storybook/ renders the catalogue and may import it.
    files: ["**/*.{ts,tsx}"],
    ignores: ["src/**", ".storybook/**"],
    rules: { "@typescript-eslint/no-restricted-imports": ["error", importRestriction({ designSystem: true })] },
  },
  {
    // Device clock guard rail (UI-FMT-004).
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/api/**", ...CLOCK_EXEMPT_FILES],
    plugins: { conluz: { rules: { "no-device-clock": noDeviceClock } } },
    rules: { [CLOCK_RULE]: "error" },
  },
]);

// Read by src/contracts/mutationHooks.spec.ts, which is what keeps the list
// above honest. Exported rather than duplicated so the two cannot disagree.
//
// There is no companion list of screens exempt from the mutation rule any
// more: every screen goes through src/hooks/actions, and
// mutationHooks.spec.ts asserts that over the whole tree rather than over a
// list of names.
export { COMMUNITY_SCOPE_WRAPPERS };

// Read by src/contracts/overlayImports.spec.ts, which fails on a stale entry
// and lints probes against the restriction.
export { OVERLAY_PRIMITIVE_ALLOWLIST, OVERLAY_IMPORT_RESTRICTION };

// Read by src/contracts/chartImports.spec.ts, which fails on a stale entry and
// lints probes against the restriction.
export { CHART_MODULE_ALLOWLIST, CHART_IMPORT_RESTRICTION };

// Read by src/contracts/dateRules.spec.ts, which fails on a stale entry and
// lints probes against both date guard rails.
export { DATE_PICKER_ALLOWLIST, DATE_PICKER_IMPORT_RESTRICTION, CLOCK_RULE, CLOCK_EXEMPT_FILES };

// Read by src/contracts/pageLayout.spec.ts, which lints probes against the page
// layout rules and holds the exemption list to the one the spec document names.
export { PAGE_WIDTH_CAP_EXEMPTIONS };
