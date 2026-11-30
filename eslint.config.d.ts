/**
 * Types for the list eslint.config.js exports for
 * src/contracts/mutationHooks.spec.ts, which holds it honest.
 *
 * Only the exports the spec reads are declared. The default export is the flat
 * config, which ESLint consumes directly and nothing in src/ should touch.
 */

/** Modules allowed to import the community-implicit read hooks. */
export declare const COMMUNITY_SCOPE_WRAPPERS: string[];

/** Files still allowed to import MUI's overlay primitives, each with a reason or the issue that migrates it. */
export declare const OVERLAY_PRIMITIVE_ALLOWLIST: string[];

/** The options of the overlay import restriction (`@typescript-eslint/no-restricted-imports`). */
export declare const OVERLAY_IMPORT_RESTRICTION: Record<string, unknown>;

/** The pages allowed to cap their single form panel (UI-LAY-001), read by src/contracts/pageLayout.spec.ts. */
export declare const PAGE_WIDTH_CAP_EXEMPTIONS: string[];

/** Modules allowed to import ApexCharts, each with why it complies with UI-CHT-001, read by src/contracts/chartImports.spec.ts. */
export declare const CHART_MODULE_ALLOWLIST: string[];

/** The options of the bar-chart import restriction (`@typescript-eslint/no-restricted-imports`). */
export declare const CHART_IMPORT_RESTRICTION: Record<string, unknown>;

/** Modules allowed to import @mui/x-date-pickers, each with why (UI-FMT-006), read by src/contracts/dateRules.spec.ts. */
export declare const DATE_PICKER_ALLOWLIST: string[];

/** The options of the date picker import restriction (`@typescript-eslint/no-restricted-imports`). */
export declare const DATE_PICKER_IMPORT_RESTRICTION: Record<string, unknown>;

/** The id of the rule that forbids reading the device clock outside src/utils/zonedTime.ts (UI-FMT-004). */
export declare const CLOCK_RULE: string;

/** The files the device clock rule exempts: zonedTime.ts and the test files. */
export declare const CLOCK_EXEMPT_FILES: string[];
