/**
 * The rules that keep the Claude Design adapters a faithful copy of the
 * stories (ADR 0007, amended in #446). A story tagged `design-sync` feeds a
 * generated adapter in .design-sync/previews/, which renders it through
 * composeStory.ts after the sync has replaced every Storybook import with an
 * inert stub; these rules refuse what would make the card differ from the
 * story in silence. src/contracts/designSyncStories.spec.ts applies them to the
 * repository and proves each on in-memory sources.
 *
 * Pure: every function takes source text or parsed shapes and returns the
 * problems as messages, empty when there are none.
 */
import ts from "typescript";
import { DESIGN_SYNC_TAG, isTagged, type StoryModuleShape } from "../../.design-sync/scripts/storyModules.ts";

/** What composeStory.ts renders from a tagged story; it throws on any other key. */
export const SUPPORTED_STORY_KEYS = ["tags", "args", "render", "decorators"];

/** What composeStory.ts reads from the meta of a module with a tagged story. */
export const SUPPORTED_META_KEYS = ["title", "component", "args", "render", "decorators", "tags"];

/** The files in .design-sync/previews/ that are not adapters. */
export const PREVIEW_SUPPORT_FILES = ["composeStory.ts", "tsconfig.json"];

const ADR = "ADR 0007, Decision 5";

/** Why each Storybook annotation outside the supported set cannot feed an adapter. */
const UNSUPPORTED_WHY: Record<string, string> = {
  play: "the sync stubs storybook/test, so an interaction never runs in a card; open the state on mount in render (OpenedOnMount)",
  loaders: "a card renders synchronously and never awaits a loader",
  beforeEach: "a card runs no story hooks",
  beforeAll: "a card runs no story hooks",
  mount: "a card mounts the story itself",
  parameters: "a card reads no parameters; a capture override goes in .design-sync/scripts/capture-overrides.json",
  argTypes: "a card shows no controls, so argTypes would only describe what it does not render",
  globals: "a card has no toolbar globals",
};

const unsupportedKeyMessage = (where: string, key: string) =>
  `${where}: "${key}" is not supported in a design-sync story (${ADR})${UNSUPPORTED_WHY[key] ? `: ${UNSUPPORTED_WHY[key]}` : ""}.`;

/**
 * Tagging is decided from the source alone, so it must be visible there: a
 * story and a meta are object literals, and a spread is followed by the
 * object's own `tags`. Storybook would otherwise tag a story the generator
 * cannot see, and the card would be missing.
 */
export function checkTaggingIsVisible(path: string, shape: StoryModuleShape): string[] {
  const problems: string[] = [];
  if (shape.meta === null) problems.push(`${path}: has no default export (meta).`);
  else if (!shape.meta.isLiteral) problems.push(`${path}:${shape.meta.line}: its meta is not an object literal, so its tags cannot be read.`);
  else if (shape.meta.hasSpread && !shape.meta.hasOwnTags) problems.push(`${path}:${shape.meta.line}: its meta spreads an object with no own "tags" after it, so its tags cannot be read.`);
  for (const story of shape.stories) {
    if (!story.isLiteral) problems.push(`${path}:${story.line}: story ${story.name} is not an object literal, so its tags cannot be read.`);
    else if (story.hasSpread && !story.hasOwnTags) problems.push(`${path}:${story.line}: story ${story.name} spreads an object with no own "tags" after it, so its tags cannot be read.`);
  }
  if (shape.meta?.tags.includes(DESIGN_SYNC_TAG)) {
    problems.push(`${path}:${shape.meta.line}: its meta is tagged ${DESIGN_SYNC_TAG}; tag the stories one by one, so each choice is visible next to the story.`);
  }
  return problems;
}

/** A module with a tagged story uses only what composeStory.ts renders, in its meta and in every tagged story. */
export function checkTaggedStories(path: string, shape: StoryModuleShape): string[] {
  const tagged = shape.stories.filter(isTagged);
  if (tagged.length === 0) return [];
  const problems: string[] = [];
  if (shape.meta?.isLiteral) {
    if (shape.meta.hasSpread) problems.push(`${path}:${shape.meta.line}: its meta spreads another object; write it out, so every key it sets is checked.`);
    for (const key of shape.meta.keys.filter((key) => !SUPPORTED_META_KEYS.includes(key))) {
      problems.push(unsupportedKeyMessage(`${path}:${shape.meta.line}: meta`, key));
    }
  }
  for (const story of tagged) {
    if (story.hasSpread) problems.push(`${path}:${story.line}: tagged story ${story.name} spreads another object; write it out, so every key it sets is checked.`);
    for (const key of story.keys.filter((key) => !SUPPORTED_STORY_KEYS.includes(key))) {
      problems.push(unsupportedKeyMessage(`${path}:${story.line}: story ${story.name}`, key));
    }
  }
  return problems;
}

const isStorybook = (specifier: string) => /^(@storybook\/|storybook(\/|$))/.test(specifier);

/**
 * A module with a tagged story imports only what resolves the same in a card
 * as in Storybook. The sync bundles every node_modules import into the
 * preview, except the package's own entry and the extra entries on its global.
 */
export function checkStoryImports(path: string, shape: StoryModuleShape): string[] {
  if (!shape.stories.some(isTagged)) return [];
  return shape.imports.flatMap(({ specifier, typeOnly, line }) => {
    const where = `${path}:${line}: imports "${specifier}"`;
    if (specifier === "@mui/icons-material" || specifier.startsWith("@mui/icons-material/")) {
      return [`${where}; take the icon from Icons in src/design-system/icons, which the sync resolves to the shipped icons instead of bundling a copy.`];
    }
    if (/(^|\/)design-system\/primitives$/.test(specifier)) {
      return [`${where}; take Icons from src/design-system/icons: primitives imports every icon package, which the sync would bundle into the preview.`];
    }
    if (specifier.startsWith("@mui/material/")) {
      return [`${where}; import from "@mui/material": only the package entry resolves to the themed copy on the design system's global, and a deep path bundles a second, unthemed MUI.`];
    }
    if (isStorybook(specifier) && !typeOnly) {
      return [`${where} as a value; the sync replaces Storybook modules with inert stubs, so only "import type" behaves the same in a card.`];
    }
    return [];
  });
}

/**
 * .storybook/preview.tsx declares one decorator and nothing else: the card
 * harness wraps every cell in ConluzProvider in its place, and composeStory.ts
 * applies none of the project annotations, so anything more would render in
 * Storybook only.
 */
export function checkStorybookPreview(text: string): string[] {
  const source = ts.createSourceFile("preview.tsx", text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const constants = new Map<string, ts.Expression | undefined>();
  let exported: ts.Expression | undefined;
  for (const statement of source.statements) {
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) constants.set(declaration.name.text, declaration.initializer);
      }
    }
    if (ts.isExportAssignment(statement)) {
      exported = ts.isIdentifier(statement.expression) ? constants.get(statement.expression.text) : statement.expression;
    }
  }
  while (exported && (ts.isSatisfiesExpression(exported) || ts.isAsExpression(exported) || ts.isParenthesizedExpression(exported))) {
    exported = exported.expression;
  }
  if (!exported || !ts.isObjectLiteralExpression(exported)) return [".storybook/preview.tsx: its default export must be an object literal."];

  const problems: string[] = [];
  for (const property of exported.properties) {
    const name = property.name && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) ? property.name.text : "(spread)";
    if (name !== "decorators") {
      problems.push(`.storybook/preview.tsx: declares "${name}", which no design-sync card applies; keep it in the story, or out of the stories.`);
      continue;
    }
    const value = ts.isPropertyAssignment(property) ? property.initializer : undefined;
    if (!value || !ts.isArrayLiteralExpression(value) || value.elements.length !== 1 || !value.elements[0].getText(source).includes("ConluzProvider")) {
      problems.push(".storybook/preview.tsx: its decorators must be the one ConluzProvider wrapper, the provider the card harness renders every cell in.");
    }
  }
  return problems;
}

export interface PairingInput {
  /** What the generator produces now, by file name. */
  generated: Map<string, string>;
  /** What .design-sync/previews/ holds, by file name. */
  committed: Map<string, string>;
  /** The component names the design-system entry exports. */
  synced: Set<string>;
}

const REGENERATE = "run `npm run generate-previews`";

/** Every story module with a tagged story has its adapter, as generated, for a synced component, and nothing else is in the folder. */
export function checkPairing({ generated, committed, synced }: PairingInput): string[] {
  const problems: string[] = [];
  for (const [file, content] of generated) {
    const current = committed.get(file);
    if (current === undefined) problems.push(`.design-sync/previews/${file}: missing; ${REGENERATE}.`);
    else if (current !== content) problems.push(`.design-sync/previews/${file}: differs from what its story module generates; ${REGENERATE}, never edit an adapter by hand.`);
    const name = file.replace(/\.tsx$/, "");
    if (!synced.has(name)) {
      problems.push(`.design-sync/previews/${file}: ${name} is not exported from .design-sync/pkg/index.ts; sync the component, or remove the ${DESIGN_SYNC_TAG} tag from its stories.`);
    }
  }
  for (const file of committed.keys()) {
    if (generated.has(file) || PREVIEW_SUPPORT_FILES.includes(file)) continue;
    problems.push(`.design-sync/previews/${file}: no story module generates it; tag its component's stories ${DESIGN_SYNC_TAG} and ${REGENERATE}, or delete it.`);
  }
  return problems;
}
