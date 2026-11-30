// @vitest-environment node
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { ESLint } from "eslint";
import { CLOCK_RULE, DATE_PICKER_ALLOWLIST, DATE_PICKER_IMPORT_RESTRICTION } from "../../eslint.config.js";

/**
 * The two date guard rails in eslint.config.js (#461), run through ESLint's
 * Node API with the project's own config: the device clock rule (UI-FMT-004)
 * and the date picker import rule (UI-FMT-006). Linting probes proves each
 * fires where it should and stays quiet where it should, and that the picker
 * rule shares `@typescript-eslint/no-restricted-imports` with the overlay and
 * chart guard rails without switching either off.
 */

const IMPORT_RULE = "@typescript-eslint/no-restricted-imports";
const CLOCK_MESSAGE = "See docs/specs/formatting.md (UI-FMT-004).";
const PICKER_MESSAGE = "See docs/specs/formatting.md (UI-FMT-006).";
const OVERLAY_MESSAGE = "Use ResponsiveOverlay (src/components/ResponsiveOverlay)";
const CHART_MESSAGE = "See docs/specs/charts.md (UI-CHT-002).";

/** Files no exemption covers. They need not exist: lintText only uses them to pick the config. */
const PAGE_PROBE = "src/pages/date-probe/DateProbe.tsx";
const COMPONENT_PROBE = "src/components/DateProbe/DateProbe.tsx";
const UTIL_PROBE = "src/utils/dateProbe.ts";
const SPEC_PROBE = "src/pages/date-probe/DateProbe.spec.tsx";

const eslint = new ESLint();

async function messagesOf(ruleId: string, code: string, filePath: string) {
  const [result] = await eslint.lintText(`${code}\nexport const probe = 1;\n`, { filePath });
  return result.messages.filter((message) => message.ruleId === ruleId);
}

describe("UI-FMT-004 only src/utils/zonedTime.ts reads the device clock", () => {
  it.each([
    ["dayjs()", 'import dayjs from "dayjs";\nexport const today = dayjs();'],
    ["new Date()", "export const today = new Date();"],
    ["Date.now()", "export const now = Date.now();"],
  ])("UI-FMT-004 refuses %s in a page, a component and a utility", async (_, code) => {
    for (const filePath of [PAGE_PROBE, COMPONENT_PROBE, UTIL_PROBE]) {
      const messages = await messagesOf(CLOCK_RULE, code, filePath);

      expect(messages, filePath).toHaveLength(1);
      expect(messages[0].severity).toBe(2);
      expect(messages[0].message).toContain(CLOCK_MESSAGE);
    }
  }, 30_000);

  it("UI-FMT-004 allows reading a given day or instant", async () => {
    const code = 'import dayjs from "dayjs";\nexport const a = dayjs("2026-03-01");\nexport const b = new Date("2026-03-01T00:00:00Z");\nexport const c = Date.UTC(2026, 2, 1);';

    expect(await messagesOf(CLOCK_RULE, code, PAGE_PROBE)).toEqual([]);
  }, 30_000);

  it.each([
    ["src/utils/zonedTime.ts", "src/utils/zonedTime.ts"],
    ["a spec", SPEC_PROBE],
    ["the test harness", "src/test/probe.ts"],
    ["a spec helper", "src/pages/date-probe/DateProbe.testUtils.tsx"],
    ["test data", "src/pages/date-probe/dateProbe.testData.ts"],
  ])("UI-FMT-004 allows the device clock in %s", async (_, filePath) => {
    expect(await messagesOf(CLOCK_RULE, "export const now = Date.now();\nexport const today = new Date();", filePath)).toEqual([]);
  }, 30_000);
});

describe("UI-FMT-006 a day is picked with AppDatePicker", () => {
  it.each([
    ["a page", PAGE_PROBE],
    ["a component", COMPONENT_PROBE],
  ])("UI-FMT-006 refuses an MUI date picker in %s", async (_, filePath) => {
    const messages = await messagesOf(IMPORT_RULE, 'import { DesktopDatePicker } from "@mui/x-date-pickers/DesktopDatePicker";', filePath);

    expect(messages).toHaveLength(1);
    expect(messages[0].severity).toBe(2);
    expect(messages[0].message).toContain(PICKER_MESSAGE);
  }, 30_000);

  it("UI-FMT-006 refuses the pickers' root entry point too", async () => {
    const messages = await messagesOf(IMPORT_RULE, 'import { LocalizationProvider } from "@mui/x-date-pickers";', PAGE_PROBE);

    expect(messages).toHaveLength(1);
    expect(messages[0].message).toContain(PICKER_MESSAGE);
  }, 30_000);

  it("UI-FMT-006 allows a type-only import", async () => {
    expect(await messagesOf(IMPORT_RULE, 'import type { PickersDayProps } from "@mui/x-date-pickers/PickersDay";', PAGE_PROBE)).toEqual([]);
  }, 30_000);

  it.each([
    ["the shared picker", "src/components/AppDatePicker/AppDatePicker.tsx"],
    ["a spec", SPEC_PROBE],
  ])("UI-FMT-006 allows an MUI date picker in %s", async (_, filePath) => {
    expect(await messagesOf(IMPORT_RULE, 'import { DesktopDatePicker } from "@mui/x-date-pickers/DesktopDatePicker";', filePath)).toEqual([]);
  }, 30_000);

  it.each(DATE_PICKER_ALLOWLIST)("UI-FMT-006 the allowlisted %s still refuses ApexCharts", async (filePath) => {
    const messages = await messagesOf(IMPORT_RULE, 'import Chart from "react-apexcharts";', filePath);

    expect(messages).toHaveLength(1);
    expect(messages[0].message).toContain(CHART_MESSAGE);
  }, 30_000);

  it("UI-FMT-006 the shared picker still refuses an MUI overlay primitive", async () => {
    const messages = await messagesOf(IMPORT_RULE, 'import { Dialog } from "@mui/material";', "src/components/AppDatePicker/AppDatePicker.tsx");

    expect(messages).toHaveLength(1);
    expect(messages[0].message).toContain(OVERLAY_MESSAGE);
  }, 30_000);

  it.each([
    ["the overlay allowlist", "src/components/Menu/SideMenu.tsx"],
    ["the chart allowlist", "src/pages/home/member/BestHoursChart.tsx"],
    ["ResponsiveOverlay", "src/components/ResponsiveOverlay/Probe.tsx"],
  ])("UI-FMT-006 a file on %s still refuses an MUI date picker", async (_, filePath) => {
    const messages = await messagesOf(IMPORT_RULE, 'import { DesktopDatePicker } from "@mui/x-date-pickers/DesktopDatePicker";', filePath);

    expect(messages).toHaveLength(1);
    expect(messages[0].message).toContain(PICKER_MESSAGE);
  }, 30_000);

  it("UI-FMT-006 keeps no allowlist entry for a file that is gone or no longer imports a date picker", async () => {
    const missing = DATE_PICKER_ALLOWLIST.filter((file) => !existsSync(file));
    expect(missing, "These allowlisted files do not exist: remove them from the allowlist").toEqual([]);

    // The same files, with the restriction switched back on for them.
    const strict = new ESLint({
      overrideConfig: { files: DATE_PICKER_ALLOWLIST, rules: { [IMPORT_RULE]: ["error", DATE_PICKER_IMPORT_RESTRICTION] } },
    });
    const results = await strict.lintFiles(DATE_PICKER_ALLOWLIST);
    const stale = results
      .filter((result) => !result.messages.some((message) => message.ruleId === IMPORT_RULE))
      .map((result) => result.filePath.replace(`${process.cwd()}/`, ""));

    expect(stale, "These allowlisted files no longer import a date picker: remove them from the allowlist").toEqual([]);
    expect(results).toHaveLength(DATE_PICKER_ALLOWLIST.length);
  }, 120_000);
});
