---
name: conluz-web-design-system
description: >-
  How to keep the Claude Design design system (.design-sync/) in sync with src/components when a
  component is added, removed, renamed, or has its props, dependencies or look changed. Use whenever
  a change touches a file under src/components/, src/theme/, the provider stack in src/main.tsx, or
  the set of @mui/icons-material icons the app imports.
---

# conluz-web — Keeping the design system in sync

The app's presentational components are published to Claude Design (claude.ai/design, project
**Conluz Web Design System**) by Claude Code's `/design-sync` skill. The inputs are committed under
`.design-sync/`; the generated output (`ds-bundle/`) and the converter scripts (`.ds-sync/`) are
gitignored. What a user reads about it is the "Design System (Claude Design)" section of `README.md`;
repo-specific gotchas are in `.design-sync/NOTES.md`. Read NOTES.md before editing anything below.

## The files you may have to touch

| File | Holds |
|---|---|
| `.design-sync/pkg/index.ts` | The export list: **a component is synced only if it is exported here** |
| `.design-sync/config.json` | `docsMap` (component → group stub), `overrides` (card layout), `dtsPropsFor` (hand-written props) |
| `src/components/<Dir>/<Name>.stories.tsx` | The component's stories; those tagged `design-sync` are its card's variants |
| `.design-sync/previews/` | One **generated** adapter per component, `<Name>.tsx`, rendering its tagged stories (`npm run generate-previews`); never edit by hand |
| `.design-sync/previews/composeStory.ts` | Renders a story as Storybook composes it; throws on what it does not support |
| `.design-sync/scripts/capture-overrides.json` | Capture-only settings per component and story (a mount delay), each with its reason |
| `src/design-system/icons.ts` | `Icons.*`: the Material icons stories and designs use |
| `src/design-system/primitives.ts` | `Mui.*` for designs; re-exports the icons module for the design system's global |
| `src/design-system/ConluzProvider.tsx` | The wrapper every card renders inside; mirrors `src/main.tsx` |
| `.design-sync/guidelines/data-shapes.md` | Shapes of the API records some components take |
| `.design-sync/conventions.md` | Guide for the Claude Design agent; names real components and tokens |
| `.design-sync/NOTES.md` | Gotchas, re-sync risks |
| `src/contracts/designSystemSync.spec.ts` | `NOT_SYNCED`: every component that is not synced, with the reason; `SHARED_PARTS`; one component per file |
| `src/contracts/designSyncStories.spec.ts` | Adapters as generated; what a tagged story may use and import |

## First: is the component synced, and can it be?

- **Synced** = exported from `.design-sync/pkg/index.ts`. Check with
  `grep -n "\b<Name>\b" .design-sync/pkg/index.ts`.
- **Every component is one or the other.** `src/contracts/designSystemSync.spec.ts` fails on any
  PascalCase export of a `.tsx` under `src/components/` that is neither synced nor listed in its
  `NOT_SYNCED` (file, component, reason). A component moved or extracted from a page is a new
  component: it needs the same decision.
- **One component per file, named after it** (`<Name>.tsx`). The sync resolves a story's import to
  the shipped component only from such a file, and bundles any other file into the preview as a copy
  of the source. Private parts two components share go in one module listed in `SHARED_PARTS` in
  `designSystemSync.spec.ts`, with the reason; the same test fails on a file that breaks the rule.
- **Eligible** = it renders with `ConluzProvider` alone. That means its module tree must not:
  - import `src/hooks/actions/`;
  - call a generated query or mutation hook (`src/api/<tag>/<tag>`);
  - read `AuthContext`, `LoggedUserContext`, `ErrorContext` or `SuccessContext`;
  - call `useLogout`.

  Reading the community name (`useActiveCommunityName`) is fine: the provider supplies an inert
  community context. Types from `src/api/models` are fine. Check the whole import tree, not just
  the component file: a component that embeds a confirmation modal is only eligible because the
  modal is.

## Adding a component

1. Decide eligibility (above). If it is not eligible, do not sync it. Add it to `NOT_SYNCED` in
   `src/contracts/designSystemSync.spec.ts` with the reason, and stop. A component that only works
   inside another one (a footer button that needs an open overlay) or is not a component (a React
   context) is listed the same way.
2. Export it from `.design-sync/pkg/index.ts`, following the existing lines:
   `export { <Name> } from "../../src/components/<Dir>/<File>";`.
3. Put it in a group: add `"<Name>": "../groups/<group>.md"` to `docsMap` in `config.json`. The
   groups are the files in `.design-sync/groups/`. Never create a group for a single component.
4. Tag its variants in `<Name>.stories.tsx` with `tags: ["design-sync"]`, on each story (never on
   the meta), following "What the stories do for the capture" in `NOTES.md` and the `design-sync`
   tag rules in `README.md`:
   - 2–6 tagged stories: the canonical use, the main variant axis, and the static states (loading,
     empty, error, disabled).
   - Spanish content, with API-shaped props from `src/design-system/fixtures/`.
   - A tagged story uses only `tags`, `args`, `render` and `decorators`; its meta only `title`,
     `component`, `args`, `render`, `decorators`. No `play`, `parameters`, value imports from
     Storybook, `@mui/icons-material` or `@mui/material/<Path>`: take icons from
     `src/design-system/icons`.
   - Open state on mount (`OpenedOnMount`, a callback ref), never a timer. A capture that needs a
     delay gets an entry in `.design-sync/scripts/capture-overrides.json`, with its reason.
   - Don't name a story `Error`.
   Then run `npm run generate-previews`, which writes the adapter `<Name>.tsx` in `.design-sync/previews/`.
5. Card layout, when needed, goes in `config.json` → `overrides`:
   - Dialogs and open menus (portals): `{"cardMode":"single","viewport":"WxH"}`.
   - Page-width sections: `{"cardMode":"column"}`.
6. If its props take an API model or a local item type that `guidelines/data-shapes.md` does not
   describe yet, add it. Print the shape with
   `node .design-sync/scripts/data-shapes.mjs <TypeName>`; this needs the `.ds-sync/` deps installed.
   If you can't run it, say so in the PR.
7. If the story needs an icon that `Icons.*` lacks, add it to `src/design-system/icons.ts`, both the
   import and the object entry.

## Changing an existing synced component

- **Props renamed, removed or retyped.** Update its stories and any other story that composes it
  (`grep -ln "<Name>" src --include="*.stories.tsx"`), then run `npm run generate-previews`. Then:
  - If it has a `dtsPropsFor` entry in `config.json`, rewrite that entry. Today only `ListTable` has
    one.
  - If one of its types is in `data-shapes.md`, refresh that block.
- **New variant or state worth showing.** Add a story tagged `design-sync`, then run
  `npm run generate-previews`.
- **Now depends on something ineligible** (an action hook, a query hook, auth context): it can no
  longer render in Claude Design. Remove it from the sync (below), add it to `NOT_SYNCED` with the
  reason, and say so in the PR.
- **Only the look changed** (styling, spacing, colours through tokens): no `.design-sync/` edit is
  needed, and the adapter does not change: its hash covers the story module, `composeStory.ts` and
  its capture overrides, not the component. Say in the PR which cards need a fresh look at the next
  `/design-sync`. Do check that `conventions.md` doesn't name a token, class or component you
  removed.

## Removing or renaming a component

- **Remove** it from:
  - `index.ts`;
  - `docsMap`, `overrides` and `dtsPropsFor` in `config.json`;
  - its stories (or their `design-sync` tags), and any entry in `capture-overrides.json`; then
    `npm run generate-previews` deletes its adapter;
  - every other story that composes it;
  - any mention in `conventions.md` or `NOTES.md`.

  If the component itself is deleted, delete its `NOT_SYNCED` entry too; if it stays in the app
  but leaves the sync, add one.

  The next `/design-sync` deletes its card from the Claude Design project. Do not try to delete it
  there yourself.
- **Rename** = remove the old name + add the new one. Rename the component file and its story
  module with it, regenerate, and rename every key in `config.json` and `capture-overrides.json`,
  and the `NOT_SYNCED` entry if it has one.

## Changes outside src/components that affect the sync

- **`src/theme/` tokens renamed or removed.** `conventions.md` names real tokens
  (`colors.brand.main`, `radii.default`, `sxStyles.pageContainer` and others); keep every name in
  it true.
- **Provider stack or global styles in `src/main.tsx` changed.** Mirror the change in
  `src/design-system/ConluzProvider.tsx` if components rely on it (a new context, global CSS).
- **The app starts importing a new `@mui/icons-material` icon.** Add it to `src/design-system/icons.ts` so
  stories and designs can use it too.
- **A new MUI component becomes part of the app's vocabulary.** Add it to `Mui` in `src/design-system/primitives.ts`.

## Verify

Run these and report the output:

```bash
npx tsc -p .design-sync/pkg/tsconfig.json        # the entry package: every export resolves
npx tsc -p .design-sync/previews/tsconfig.json   # the adapters and composeStory.ts type-check
npm run generate-previews && git diff --exit-code -- .design-sync/previews/   # the adapters are current
npx vitest run src/contracts/designSystemSync.spec.ts src/contracts/designSyncStories.spec.ts
```

`npm run lint` does not cover `.design-sync/`; ESLint ignores it on purpose.

## What you must not do

- **Do not run `/design-sync` or upload to Claude Design unless the user asks.** The upload is
  outward-facing. In the PR description, say that a re-sync is needed and which components changed.
- **Do not edit `ds-bundle/`, `.ds-sync/` or an adapter in `.design-sync/previews/`.** They are
  generated.
- **Do not edit anything under `.design-sync/.cache/`.**
- **Do not change `projectId` in `config.json`.** Only a `/design-sync` run changes it, when the user
  picks another project.
- **Do not export an ineligible component "to see if it works".** A card that throws ships broken
  into every design the agent builds.
