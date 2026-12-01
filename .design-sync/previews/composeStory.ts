// The one module the generated adapters in this folder share: it renders a
// story the way Storybook composes it, for the Claude Design sync. The sync
// replaces every @storybook/* and storybook/* import with an inert stub, so
// composeStories cannot run in a preview (ADR 0007, Decision 5).
//
// It supports exactly what ADR 0007 lists, and throws on anything else rather
// than render a card that differs from Storybook in silence:
// - args: the meta's under the story's, merged shallowly;
// - render: the story's, else the meta's, else the meta's component with the args;
// - decorators: the story's inside the meta's, the first entry of each innermost,
//   each called as decorator(Story, context);
// - context: args, and parameters holding the adapter's capture overrides only.
// ConluzProvider comes from the sync's card harness, never from a decorator.
import { createElement, useEffect, useState, type ComponentType, type FC, type ReactNode } from "react";

/** What a generated adapter may ask of the capture, per story (.design-sync/scripts/capture-overrides.json). */
export interface CaptureOverrides {
  /** Mounts the story this long after the card, once its layout has settled. */
  mountDelayMs?: number;
}

type Args = Record<string, unknown>;

interface StoryContext {
  args: Args;
  parameters: CaptureOverrides;
}

type Render = (args: Args, context: StoryContext) => ReactNode;
type Decorator = (Story: ComponentType, context: StoryContext) => ReactNode;

interface Annotations {
  args?: Args;
  render?: Render;
  decorators?: Decorator[];
}

interface MetaAnnotations extends Annotations {
  title?: string;
  component?: ComponentType<Args>;
}

const META_KEYS = ["title", "component", "args", "render", "decorators", "tags"];
const STORY_KEYS = ["tags", "args", "render", "decorators"];
const OVERRIDE_KEYS = ["mountDelayMs"];

function unsupported(keys: string[], supported: string[]): string[] {
  return keys.filter((key) => !supported.includes(key));
}

/** Renders its children only after `ms`, so an overlay opens against a settled layout. */
function MountAfter({ ms, children }: { ms: number; children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return mounted ? children : null;
}

/**
 * The component a preview exports for one story of a story module: the story
 * rendered with its args, render and decorators. Throws, naming the story, on
 * any annotation or override it does not support.
 */
export function composeStory(storyModule: object, exportName: string, overrides: CaptureOverrides = {}): FC {
  const exports = storyModule as Record<string, unknown>;
  const meta = (exports.default ?? {}) as MetaAnnotations;
  const name = `${meta.title ?? "(untitled)"}/${exportName}`;
  const story = exports[exportName] as Annotations | undefined;
  if (story === undefined || story === null || typeof story !== "object") {
    throw new Error(`${name}: the story module exports no story object named ${exportName}.`);
  }

  const problems = [
    ...unsupported(Object.keys(meta), META_KEYS).map((key) => `meta "${key}"`),
    ...unsupported(Object.keys(story), STORY_KEYS).map((key) => `story "${key}"`),
    ...unsupported(Object.keys(overrides), OVERRIDE_KEYS).map((key) => `override "${key}"`),
  ];
  if (problems.length > 0) {
    throw new Error(`${name}: not supported in a design-sync adapter (ADR 0007, Decision 5): ${problems.join(", ")}.`);
  }

  const args: Args = { ...meta.args, ...story.args };
  const context: StoryContext = { args, parameters: overrides };
  const render: Render | undefined = story.render ?? meta.render;
  const component = meta.component;
  if (!render && !component) {
    throw new Error(`${name}: the story has no render and its meta no component.`);
  }

  // Each layer is built once, so React keeps its state across renders.
  const Base: FC = () => (render ? render(args, context) : createElement(component!, args));
  const decorators = [...(story.decorators ?? []), ...(meta.decorators ?? [])];
  const Story = decorators.reduce<FC>((Inner, decorator) => () => decorator(Inner, context), Base);

  const delay = overrides.mountDelayMs;
  const Preview: FC = delay === undefined ? Story : () => createElement(MountAfter, { ms: delay, children: createElement(Story) });
  Preview.displayName = exportName;
  return Preview;
}
