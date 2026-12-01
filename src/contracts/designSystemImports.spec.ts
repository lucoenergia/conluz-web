// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ESLint } from "eslint";

/**
 * The design-system import rule in eslint.config.js, run through ESLint's Node
 * API with the project's own config (#446). src/design-system/ holds the
 * catalogue's provider, the Claude Design primitives and the story fixtures;
 * the app never imports it. Probes need not exist: lintText only uses the path
 * to pick the config.
 */

const RULE = "@typescript-eslint/no-restricted-imports";
const MESSAGE = "src/design-system/ serves only Storybook stories";

const eslint = new ESLint();

async function designSystemMessages(code: string, filePath: string) {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter((message) => message.ruleId === RULE && message.message.includes(MESSAGE));
}

describe("#446 src/design-system/ only for stories, Storybook and the sync", () => {
  it.each([
    ["src/pages/design-system-probe/Probe.tsx", 'import { Mui } from "../../design-system/primitives";'],
    ["src/pages/design-system-probe/Probe.tsx", 'import type { ConluzProviderProps } from "../../design-system/ConluzProvider";'],
    ["src/components/design-system-probe/Probe.tsx", 'import { ConluzProvider } from "../../design-system/ConluzProvider";'],
    ["src/components/Menu/SideMenu.tsx", 'import { Mui } from "../../design-system/primitives";'],
    ["src/main.spec.tsx", 'import { ConluzProvider } from "./design-system/ConluzProvider";'],
    ["tests/visual/design-system-probe.spec.ts", 'import { Mui } from "../../src/design-system/primitives";'],
  ])("#446 refuses an import of src/design-system/ from %s", async (filePath, code) => {
    const messages = await designSystemMessages(`${code}\nexport const probe = 1;\n`, filePath);

    expect(messages).toHaveLength(1);
    expect(messages[0].severity).toBe(2);
  }, 30_000);

  it.each([
    ["src/design-system/fixtures/probe.ts", 'import { Mui } from "../primitives";'],
    ["src/components/RecordList/Probe.stories.tsx", 'import { Mui } from "../../design-system/primitives";'],
    [".storybook/preview.tsx", 'import { ConluzProvider } from "../src/design-system/ConluzProvider";'],
  ])("#446 allows an import of src/design-system/ from %s", async (filePath, code) => {
    expect(await designSystemMessages(`${code}\nexport const probe = 1;\n`, filePath)).toEqual([]);
  }, 30_000);
});
