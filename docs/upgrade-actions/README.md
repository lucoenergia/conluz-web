# Upgrade actions

This directory is the registry of the manual steps an operator must take when upgrading `conluz-web`, and of the
`conluz` releases a `conluz-web` release needs. Each one is a file, added in the pull request that introduces the
change (#491).

The format is defined by the
[`conluz` registry README](https://github.com/lucoenergia/conluz/blob/642d72329f10797a498d9f3da65d74bda4c623cc/docs/upgrade-actions/README.md),
which is normative. This link is the rule set CI enforces: it points at the `conluz` commit pinned as
`CONLUZ_SCRIPTS_COMMIT` in `.github/workflows/pr-upgrade-actions.yml`, and moves when the pin is bumped. This
README only states what differs in this repository.

## File name

- `conluzweb-<issue>-<slug>.md` for an issue of this repository, with `issue: lucoenergia/conluz-web#<issue>`.
- `conluz-<issue>-<slug>.md` when the action belongs to a `conluz` issue, with
  `issue: lucoenergia/conluz#<issue>`.

`<issue>` is an issue number, never a pull request number; `<slug>` is lower case with hyphens. `README.md` and
the files starting with `_` (the templates) are not entries.

## Constraints reference `conluz`

A constraint here always says `requires: conluz>=X.Y.Z`, where `X.Y.Z` is a released `lucoenergia/conluz` tag.
Copy [`_template-constraint.md`](_template-constraint.md) for a constraint and
[`_template-action.md`](_template-action.md) for a manual step.

**`mode: after`**: the previous `conluz-web` release still works with that backend, for example a new page that
uses a new endpoint.

```
---
kind: constraint
requires: conluz>=1.0.317
mode: after
title: The plant reports page needs conluz 1.0.317 or later
issue: lucoenergia/conluz-web#900
---
```

**`mode: together`**: the previous `conluz-web` release breaks with that backend, for example a response field
that was renamed or removed.

```
---
kind: constraint
requires: conluz>=1.0.317
mode: together
title: Deploy together with conluz 1.0.317, which renames the supply point's code field
issue: lucoenergia/conluz#901
---
```

## Registry rules

- Append-only: an entry is never removed or renamed. A correction edits the file in place.
- No operator-specific content: no records of anyone's runs, no names of private tools, paths or repositories, and
  no real values. Write a placeholder such as `<your env file>` or `<web host>` instead.
