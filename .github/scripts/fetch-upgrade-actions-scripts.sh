#!/usr/bin/env bash
# Fetches the upgrade-action scripts of lucoenergia/conluz at the commit pinned in CONLUZ_SCRIPTS_COMMIT (#491).
# The format rules have a single implementation, in conluz; this repository runs it and never keeps a copy.
#
# Usage: CONLUZ_SCRIPTS_COMMIT=<sha> fetch-upgrade-actions-scripts.sh <dest>
#
# Writes the layout that the header of check-upgrade-actions.sh documents:
#   <dest>/check-upgrade-actions.sh
#   <dest>/upgrade-actions/validate.sh
#   <dest>/upgrade-actions/entries.sh
# Fails if the commit is not a full SHA or if any download fails.

set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "usage: CONLUZ_SCRIPTS_COMMIT=<sha> fetch-upgrade-actions-scripts.sh <dest>" >&2
  exit 2
fi
commit="${CONLUZ_SCRIPTS_COMMIT:-}"
if [[ ! $commit =~ ^[0-9a-f]{40}$ ]]; then
  echo "CONLUZ_SCRIPTS_COMMIT must be a full 40-character commit SHA, not '$commit'." >&2
  exit 2
fi

dest="$1"
base="https://raw.githubusercontent.com/lucoenergia/conluz/${commit}/.github/scripts"
mkdir -p "$dest/upgrade-actions"
for path in check-upgrade-actions.sh upgrade-actions/validate.sh upgrade-actions/entries.sh; do
  curl -fsSL --retry 3 -o "$dest/$path" "$base/$path"
done
