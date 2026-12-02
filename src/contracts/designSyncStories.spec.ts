// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { parseStoryModule } from "../../.design-sync/scripts/storyModules.ts";
import { PREVIEWS_DIR, generatePreviews, storyModulePaths } from "../../.design-sync/scripts/previewGenerator.ts";
import { composeStory } from "../../.design-sync/previews/composeStory";
import {
  SUPPORTED_META_KEYS,
  SUPPORTED_STORY_KEYS,
  checkPairing,
  checkStoryImports,
  checkStorybookPreview,
  checkTaggedStories,
  checkTaggingIsVisible,
} from "./designSyncStories";

/**
 * The stories feed the Claude Design adapters (ADR 0007, amended in #446): the
 * adapters are generated from them, and a tagged story uses only what a card
 * renders the same as Storybook. The rules live in ./designSyncStories.ts; each
 * is applied to the repository and proven on in-memory sources.
 */

const ROOT = ".";
const PATH = "src/components/Probe/Probe.stories.tsx";

const shapeOf = (text: string) => parseStoryModule(PATH, text);

/** A story module: the imports, a meta literal, and the stories, as source. */
const storyModule = ({ imports = "", meta = 'title: "Probe/Probe", component: Probe', stories = "" }) => `
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Probe } from "./Probe";
${imports}
const meta = { ${meta} } satisfies Meta<typeof Probe>;
export default meta;
type Story = StoryObj<typeof meta>;
${stories}
`;

const TAGGED = 'export const Default: Story = { tags: ["design-sync"], args: { label: "A" } };';

const repositoryModules = storyModulePaths(ROOT).map((path) => ({ path, shape: parseStoryModule(path, readFileSync(path, "utf8")) }));

function syncedNames(): Set<string> {
  const entry = ts.createSourceFile("index.ts", readFileSync(".design-sync/pkg/index.ts", "utf8"), ts.ScriptTarget.Latest, true);
  const names = new Set<string>();
  for (const statement of entry.statements) {
    if (ts.isExportDeclaration(statement) && statement.exportClause && ts.isNamedExports(statement.exportClause)) {
      for (const element of statement.exportClause.elements) names.add(element.name.text);
    }
  }
  return names;
}

const committedPreviews = () =>
  new Map(readdirSync(PREVIEWS_DIR).map((file) => [file, readFileSync(join(PREVIEWS_DIR, file), "utf8")] as const));

describe("design-sync stories in the repository", () => {
  it("reads the story modules", () => {
    // Guards the scan: no modules would pass every check below.
    expect(repositoryModules.length).toBeGreaterThan(100);
  });

  it("commits every adapter as its story module generates it, and nothing else in the previews", () => {
    expect(checkPairing({ generated: generatePreviews(ROOT), committed: committedPreviews(), synced: syncedNames() })).toEqual([]);
  });

  it("shows every story's and meta's tags in the source", () => {
    expect(repositoryModules.flatMap(({ path, shape }) => checkTaggingIsVisible(path, shape))).toEqual([]);
  });

  it("uses in tagged stories only what composeStory renders", () => {
    expect(repositoryModules.flatMap(({ path, shape }) => checkTaggedStories(path, shape))).toEqual([]);
  });

  it("imports in modules with a tagged story only what resolves the same in a card", () => {
    expect(repositoryModules.flatMap(({ path, shape }) => checkStoryImports(path, shape))).toEqual([]);
  });

  it("keeps .storybook/preview.tsx to the one provider decorator", () => {
    expect(checkStorybookPreview(readFileSync(".storybook/preview.tsx", "utf8"))).toEqual([]);
  });
});

describe("the tagged-story keys match composeStory", () => {
  // The rule refuses at check time what the helper would refuse at capture time.
  const Probe = () => null;
  const ANNOTATIONS = ["play", "loaders", "beforeEach", "beforeAll", "mount", "parameters", "argTypes", "globals", "name", "storyName", "id"];

  it.each(SUPPORTED_STORY_KEYS)("composeStory renders a story with %s", (key) => {
    const story = { [key]: key === "tags" ? [] : key === "args" ? {} : key === "decorators" ? [] : () => null };
    expect(() => composeStory({ default: { component: Probe }, Story: story }, "Story")).not.toThrow();
  });

  it.each(SUPPORTED_META_KEYS)("composeStory renders a meta with %s", (key) => {
    const value = { title: "Probe/Probe", component: Probe, args: {}, render: () => null, decorators: [], tags: [] }[key];
    expect(() => composeStory({ default: { component: Probe, [key]: value }, Story: {} }, "Story")).not.toThrow();
  });

  it.each(ANNOTATIONS)("composeStory and the rule both refuse %s", (key) => {
    expect(() => composeStory({ default: { component: Probe }, Story: { [key]: {} } }, "Story")).toThrow(`story "${key}"`);
    expect(() => composeStory({ default: { component: Probe, [key]: {} }, Story: {} }, "Story")).toThrow(`meta "${key}"`);
    expect(SUPPORTED_STORY_KEYS).not.toContain(key);
    expect(SUPPORTED_META_KEYS).not.toContain(key);
  });
});

describe("tagging is visible in the source", () => {
  it("passes literal stories and a literal meta", () => {
    expect(checkTaggingIsVisible(PATH, shapeOf(storyModule({ stories: TAGGED })))).toEqual([]);
  });

  it("passes a spread followed by the story's own tags", () => {
    const stories = `${TAGGED}\nexport const Other: Story = { ...Default, tags: [] };`;
    expect(checkTaggingIsVisible(PATH, shapeOf(storyModule({ stories })))).toEqual([]);
  });

  it("refuses a story that spreads a tagged one without tags of its own", () => {
    const stories = `${TAGGED}\nexport const Other: Story = { ...Default, args: { label: "B" } };`;
    expect(checkTaggingIsVisible(PATH, shapeOf(storyModule({ stories })))).toEqual([
      expect.stringContaining('story Other spreads an object with no own "tags" after it'),
    ]);
  });

  it("refuses a story that is not an object literal", () => {
    const stories = `const make = (label: string): Story => ({ args: { label } });\nexport const Built = make("B");`;
    expect(checkTaggingIsVisible(PATH, shapeOf(storyModule({ stories })))).toEqual([expect.stringContaining("story Built is not an object literal")]);
  });

  it("refuses a meta tagged design-sync, and a module with no meta", () => {
    expect(checkTaggingIsVisible(PATH, shapeOf(storyModule({ meta: 'title: "Probe/Probe", component: Probe, tags: ["design-sync"]', stories: TAGGED })))).toEqual([
      expect.stringContaining("its meta is tagged design-sync"),
    ]);
    expect(checkTaggingIsVisible(PATH, shapeOf(TAGGED))).toEqual([`${PATH}: has no default export (meta).`]);
  });
});

describe("tagged stories use only what composeStory renders", () => {
  it("passes a tagged story with args, render and decorators", () => {
    const stories = 'export const Default: Story = { tags: ["design-sync"], args: { label: "A" }, render: (args) => <Probe {...args} />, decorators: [(Story) => <Story />] };';
    expect(checkTaggedStories(PATH, shapeOf(storyModule({ stories })))).toEqual([]);
  });

  it("passes an untagged story with play, and a module with no tagged story whatever its meta", () => {
    const stories = `${TAGGED}\nexport const Interaction: Story = { args: { label: "B" }, play: async () => {}, parameters: { layout: "centered" } };`;
    expect(checkTaggedStories(PATH, shapeOf(storyModule({ stories })))).toEqual([]);

    const untaggedOnly = storyModule({ meta: 'title: "Probe/Probe", component: Probe, parameters: {}', stories: "export const Interaction: Story = { play: async () => {} };" });
    expect(checkTaggedStories(PATH, shapeOf(untaggedOnly))).toEqual([]);
  });

  it("refuses play on a tagged story, naming the story and the reason", () => {
    const stories = 'export const Open: Story = { tags: ["design-sync"], play: async () => {} };';
    expect(checkTaggedStories(PATH, shapeOf(storyModule({ stories })))).toEqual([
      expect.stringMatching(/story Open: "play" is not supported in a design-sync story \(ADR 0007, Decision 5\): .*OpenedOnMount/),
    ]);
  });

  it("refuses parameters on the meta of a module with a tagged story", () => {
    const shape = shapeOf(storyModule({ meta: 'title: "Probe/Probe", component: Probe, parameters: { layout: "centered" }', stories: TAGGED }));
    expect(checkTaggedStories(PATH, shape)).toEqual([expect.stringContaining('meta: "parameters" is not supported')]);
  });

  it("refuses a tagged story or a meta that spreads", () => {
    const shape = shapeOf(
      storyModule({
        meta: '...base, title: "Probe/Probe"',
        stories: 'const shared = { args: { label: "A" } };\nexport const Default: Story = { ...shared, tags: ["design-sync"] };',
      }),
    );
    expect(checkTaggedStories(PATH, shape)).toEqual([
      expect.stringContaining("its meta spreads another object"),
      expect.stringContaining("tagged story Default spreads another object"),
    ]);
  });
});

describe("modules with a tagged story import only what resolves the same in a card", () => {
  const check = (imports: string, stories = TAGGED) => checkStoryImports(PATH, shapeOf(storyModule({ imports, stories })));

  it("passes MUI from the package entry, Icons from icons, and Storybook types", () => {
    expect(check('import { Box } from "@mui/material";\nimport { Icons } from "../../design-system/icons";\nimport type { Decorator } from "@storybook/react-vite";')).toEqual([]);
  });

  it("passes any import in a module with no tagged story", () => {
    expect(check('import { fn } from "storybook/test";\nimport AddIcon from "@mui/icons-material/Add";', "export const Interaction: Story = { play: async () => {} };")).toEqual([]);
  });

  it.each([
    ['import AddIcon from "@mui/icons-material/Add";', "design-system/icons"],
    ['import { Add } from "@mui/icons-material";', "design-system/icons"],
    ['import { Icons } from "../../design-system/primitives";', "primitives imports every icon package"],
    ['import Box from "@mui/material/Box";', 'import from "@mui/material"'],
    ['import { fn } from "storybook/test";', "inert stubs"],
    ['import { action } from "@storybook/addon-actions";', "inert stubs"],
  ])("refuses %s", (imports, reason) => {
    expect(check(imports)).toEqual([expect.stringContaining(reason)]);
  });
});

describe(".storybook/preview.tsx keeps to the one provider decorator", () => {
  const preview = (body: string) => `import type { Preview } from "@storybook/react-vite";\nconst preview: Preview = { ${body} };\nexport default preview;\n`;
  const DECORATOR = "(Story) => <ConluzProvider><Story /></ConluzProvider>";

  it("passes the ConluzProvider decorator alone", () => {
    expect(checkStorybookPreview(preview(`decorators: [${DECORATOR}]`))).toEqual([]);
  });

  it("refuses parameters, a second decorator, and a decorator that is not the provider", () => {
    expect(checkStorybookPreview(preview(`decorators: [${DECORATOR}], parameters: { layout: "centered" }`))).toEqual([expect.stringContaining('declares "parameters"')]);
    expect(checkStorybookPreview(preview(`decorators: [${DECORATOR}, (Story) => <Story />]`))).toEqual([expect.stringContaining("the one ConluzProvider wrapper")]);
    expect(checkStorybookPreview(preview("decorators: [(Story) => <Story />]"))).toEqual([expect.stringContaining("the one ConluzProvider wrapper")]);
  });
});

describe("adapters pair with their story modules", () => {
  const ADAPTER = "// generated\nexport const Default = composeStory(stories, \"Default\");\n";
  const base = () => ({
    generated: new Map([["Probe.tsx", ADAPTER]]),
    committed: new Map([
      ["Probe.tsx", ADAPTER],
      ["composeStory.ts", "…"],
      ["tsconfig.json", "{}"],
    ]),
    synced: new Set(["Probe"]),
  });

  it("passes adapters as generated, beside the helper and the tsconfig", () => {
    expect(checkPairing(base())).toEqual([]);
  });

  it("refuses a missing adapter", () => {
    const input = base();
    input.committed.delete("Probe.tsx");
    expect(checkPairing(input)).toEqual([".design-sync/previews/Probe.tsx: missing; run `npm run generate-previews`."]);
  });

  it("refuses a stale or hand-edited adapter", () => {
    const input = base();
    input.committed.set("Probe.tsx", `${ADAPTER}export const Extra = () => null;\n`);
    expect(checkPairing(input)).toEqual([expect.stringContaining("Probe.tsx: differs from what its story module generates")]);
  });

  it("refuses a preview no story module generates", () => {
    const input = base();
    input.committed.set("HandWritten.tsx", "export const Default = () => null;\n");
    expect(checkPairing(input)).toEqual([expect.stringContaining("HandWritten.tsx: no story module generates it")]);
  });

  it("refuses an adapter for a component the design system does not export", () => {
    const input = base();
    input.synced.delete("Probe");
    expect(checkPairing(input)).toEqual([expect.stringContaining("Probe is not exported from .design-sync/pkg/index.ts")]);
  });
});
