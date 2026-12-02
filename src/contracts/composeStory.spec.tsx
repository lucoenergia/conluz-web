import { describe, expect, it, vi } from "vitest";
import { act, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { createElement, type ComponentType, type ReactNode } from "react";
import { renderWithProviders } from "../test/renderWithProviders";
import { composeStory } from "../../.design-sync/previews/composeStory";

/**
 * The compose helper the Claude Design adapters render stories with
 * (.design-sync/previews/composeStory.ts). It re-implements the part of
 * Storybook's composition ADR 0007 (Decision 5) lists, so these pin it to
 * Storybook's behaviour, and pin its refusal of everything else.
 */

const Label = ({ text, tone }: { text: string; tone?: string }) => <span>{tone ? `${text} (${tone})` : text}</span>;

const wrap =
  (name: string) =>
  (Story: ComponentType): ReactNode => (
    <div data-layer={name}>
      <Story />
    </div>
  );

/** The data-layer names from the outermost wrapper in. */
const layers = (container: HTMLElement) => [...container.querySelectorAll("[data-layer]")].map((node) => node.getAttribute("data-layer"));

describe("composeStory", () => {
  it("renders the meta's component with the meta's args under the story's", () => {
    const Preview = composeStory(
      { default: { title: "Probe/Label", component: Label, args: { text: "Meta", tone: "neutral" } }, Story: { args: { text: "Story" } } },
      "Story",
    );

    renderWithProviders(<Preview />);

    expect(screen.getByText("Story (neutral)")).toBeInTheDocument();
  });

  it("prefers the story's render, then the meta's, and passes args and the overrides as context", () => {
    const metaRender = vi.fn(() => <span>meta render</span>);
    const storyRender = vi.fn((args: Record<string, unknown>) => <span>story render {String(args.text)}</span>);
    const meta = { title: "Probe/Label", component: Label, args: { text: "A" }, render: metaRender };

    const FromStory = composeStory({ default: meta, Story: { render: storyRender } }, "Story");
    const FromMeta = composeStory({ default: meta, Story: {} }, "Story");
    renderWithProviders(
      <>
        <FromStory />
        <FromMeta />
      </>,
    );

    expect(screen.getByText("story render A")).toBeInTheDocument();
    expect(screen.getByText("meta render")).toBeInTheDocument();
    // The context holds the args and the adapter's overrides, nothing else.
    expect(storyRender).toHaveBeenCalledWith({ text: "A" }, { args: { text: "A" }, parameters: {} });
  });

  it("wraps the story's decorators inside the meta's, the first entry of each innermost", () => {
    const Preview = composeStory(
      {
        default: { title: "Probe/Label", component: Label, args: { text: "core" }, decorators: [wrap("meta-1"), wrap("meta-2")] },
        Story: { decorators: [wrap("story-1"), wrap("story-2")] },
      },
      "Story",
    );

    const { container } = renderWithProviders(<Preview />);

    expect(layers(container)).toEqual(["meta-2", "meta-1", "story-2", "story-1"]);
    expect(screen.getByText("core")).toBeInTheDocument();
  });

  it("mounts the story only after the override's delay", () => {
    vi.useFakeTimers();
    try {
      const Preview = composeStory({ default: { title: "Probe/Label", component: Label }, Story: { args: { text: "late" } } }, "Story", {
        mountDelayMs: 300,
      });
      renderWithProviders(createElement(Preview));
      expect(screen.queryByText("late")).not.toBeInTheDocument();

      act(() => vi.advanceTimersByTime(300));

      expect(screen.getByText("late")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    ["a story-level play", { default: { title: "Probe/Label", component: Label }, Story: { play: () => {} } }, 'story "play"'],
    ["a story-level parameters", { default: { title: "Probe/Label", component: Label }, Story: { parameters: {} } }, 'story "parameters"'],
    ["a meta-level loaders", { default: { title: "Probe/Label", component: Label, loaders: [] }, Story: {} }, 'meta "loaders"'],
    ["a meta-level argTypes", { default: { title: "Probe/Label", component: Label, argTypes: {} }, Story: {} }, 'meta "argTypes"'],
  ])("throws, naming the story, on %s", (_case, storyModule, item) => {
    expect(() => composeStory(storyModule, "Story")).toThrow(`Probe/Label/Story: not supported in a design-sync adapter (ADR 0007, Decision 5): ${item}.`);
  });

  it("throws on an override it does not know, a missing story, and a story with nothing to render", () => {
    const meta = { title: "Probe/Label", component: Label };
    expect(() => composeStory({ default: meta, Story: {} }, "Story", { openDelayMs: 300 } as never)).toThrow('override "openDelayMs"');
    expect(() => composeStory({ default: meta }, "Missing")).toThrow("Probe/Label/Missing: the story module exports no story object named Missing.");
    expect(() => composeStory({ default: { title: "Probe/Bare" }, Story: {} }, "Story")).toThrow("Probe/Bare/Story: the story has no render and its meta no component.");
  });
});
