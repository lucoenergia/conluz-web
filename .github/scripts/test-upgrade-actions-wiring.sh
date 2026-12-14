#!/usr/bin/env bash
# Tests how this repository wires lucoenergia/conluz's upgrade-action scripts (#491): that the workflows pin one
# commit, that the docs link the rules at that commit, and that the scripts fetched at it, run as the workflows run
# them (COMPONENT=conluz-web), accept and refuse the pull requests they should.
#
# The rules themselves are tested in conluz; this checks the wiring, not the format.
#
# The only network access is the fetch of the scripts at the pinned commit. The validator's conluz tag lookup reads
# fixtures/upgrade-actions/conluz-tags.txt instead (UPGRADE_ACTIONS_OTHER_TAGS_FILE).
#
# Usage: bash .github/scripts/test-upgrade-actions-wiring.sh

set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
readonly repo_root
readonly fixtures="$repo_root/.github/scripts/fixtures/upgrade-actions"
readonly check_workflow="$repo_root/.github/workflows/pr-upgrade-actions.yml"
readonly label_workflow="$repo_root/.github/workflows/pr-upgrade-actions-label.yml"
readonly fetch_helper="$repo_root/.github/scripts/fetch-upgrade-actions-scripts.sh"
# The docs that link the conluz rules; each must link them at the pinned commit.
readonly linked_docs=(
  "$repo_root/docs/upgrade-actions/README.md"
  "$repo_root/.github/pull_request_template.md"
)

failures=0
pass() { echo "ok   - $1"; }
fail() {
  echo "FAIL - $1"
  shift
  local detail
  for detail in "$@"; do
    echo "       $detail"
  done
  failures=$((failures + 1))
}

# pins_in <file>: prints every CONLUZ_SCRIPTS_COMMIT value the file declares, one per line.
pins_in() {
  sed -n 's/^[[:space:]]*CONLUZ_SCRIPTS_COMMIT:[[:space:]]*\([^[:space:]#]*\).*$/\1/p' "$1"
}

# --- AC6: one pin, used everywhere, never a branch -------------------------------------------------------------

mapfile -t check_pins < <(pins_in "$check_workflow")
if ((${#check_pins[@]} != 1)) || [[ ! ${check_pins[0]} =~ ^[0-9a-f]{40}$ ]]; then
  fail "AC6: pr-upgrade-actions.yml declares CONLUZ_SCRIPTS_COMMIT once, as a full SHA" "found: ${check_pins[*]:-nothing}"
  echo "Cannot go on without the pin."
  exit 1
fi
readonly pin="${check_pins[0]}"
pass "AC6: pr-upgrade-actions.yml pins $pin"

mapfile -t label_pins < <(pins_in "$label_workflow")
if ((${#label_pins[@]} == 1)) && [[ ${label_pins[0]} == "$pin" ]]; then
  pass "AC6: pr-upgrade-actions-label.yml pins the same commit"
else
  fail "AC6: pr-upgrade-actions-label.yml pins the same commit" "found: ${label_pins[*]:-nothing}"
fi

for workflow in "$repo_root"/.github/workflows/*.yml; do
  name="${workflow##*/}"
  if grep -q -e 'raw.githubusercontent.com/lucoenergia/conluz/' -e 'fetch-upgrade-actions-scripts.sh' "$workflow"; then
    mapfile -t pins < <(pins_in "$workflow")
    if ((${#pins[@]} == 1)) && [[ ${pins[0]} == "$pin" ]]; then
      pass "AC6: $name, which fetches the scripts, declares the pin"
    else
      fail "AC6: $name, which fetches the scripts, declares the pin" "found: ${pins[*]:-nothing}"
    fi
    # shellcheck disable=SC2016 # the workflow's literal text, not an expansion
    unpinned="$(grep -n 'raw.githubusercontent.com/lucoenergia/conluz/' "$workflow" | grep -v '/conluz/${CONLUZ_SCRIPTS_COMMIT}/' || true)"
    if [[ -z $unpinned ]]; then
      pass "AC6: $name fetches only through CONLUZ_SCRIPTS_COMMIT"
    else
      fail "AC6: $name fetches only through CONLUZ_SCRIPTS_COMMIT" "$unpinned"
    fi
  fi
done

# shellcheck disable=SC2016 # the helper's literal text, not an expansion
if grep -q 'raw.githubusercontent.com/lucoenergia/conluz/${commit}/' "$fetch_helper"; then
  pass "AC6: the fetch helper builds its URLs from CONLUZ_SCRIPTS_COMMIT"
else
  fail "AC6: the fetch helper builds its URLs from CONLUZ_SCRIPTS_COMMIT"
fi

branch_refs="$(grep -n -E 'lucoenergia/conluz/(blob/|tree/)?(main|refs/heads)\b' \
  "$repo_root"/.github/workflows/*.yml "$fetch_helper" "${linked_docs[@]}" || true)"
if [[ -z $branch_refs ]]; then
  pass "AC6: no workflow, helper or linked doc refers to conluz on a branch"
else
  fail "AC6: no workflow, helper or linked doc refers to conluz on a branch" "$branch_refs"
fi

for doc in "${linked_docs[@]}"; do
  name="${doc#"$repo_root/"}"
  mapfile -t linked < <(grep -o -E 'github\.com/lucoenergia/conluz/blob/[^/]+/' "$doc" | sed -E 's#.*/blob/([^/]+)/#\1#')
  wrong=()
  for sha in "${linked[@]}"; do
    [[ $sha == "$pin" ]] || wrong+=("$sha")
  done
  if ((${#linked[@]} > 0 && ${#wrong[@]} == 0)); then
    pass "AC6: $name links the conluz rules at the pinned commit"
  else
    fail "AC6: $name links the conluz rules at the pinned commit" "links: ${#linked[@]}, at another commit: ${wrong[*]:-none}"
  fi
done

# --- AC7: Dependabot is exempt ---------------------------------------------------------------------------------

if grep -q -E "^[[:space:]]+if: github.event_name == 'pull_request' && github.event.pull_request.user.login != 'dependabot\[bot\]'$" \
  "$check_workflow"; then
  pass "AC7: the check job is skipped for dependabot[bot]"
else
  fail "AC7: the check job is skipped for dependabot[bot]"
fi

# --- The scripts, fetched at the pin, as the workflows run them ------------------------------------------------

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
readonly scripts="$work/scripts"
if ! CONLUZ_SCRIPTS_COMMIT="$pin" bash "$fetch_helper" "$scripts"; then
  echo "FAIL - could not fetch the conluz scripts at $pin"
  exit 1
fi
readonly validator="$scripts/upgrade-actions/validate.sh"
export UPGRADE_ACTIONS_OTHER_TAGS_FILE="$fixtures/conluz-tags.txt"

# workspace <name> <entry>...: a checkout root whose registry holds this repository's README and templates, plus
# the given fixture entries. Prints its path.
workspace() {
  local dir="$work/ws-$1" entry
  shift
  mkdir -p "$dir/docs/upgrade-actions"
  cp "$repo_root"/docs/upgrade-actions/README.md "$repo_root"/docs/upgrade-actions/_*.md "$dir/docs/upgrade-actions/"
  for entry in "$@"; do
    cp "$fixtures/entries/$entry" "$dir/docs/upgrade-actions/"
  done
  echo "$dir"
}

# expect <description> <status> <fragment> <command>...: runs the command and checks its exit status, and that its
# output contains the fragment (unless empty).
expect() {
  local description="$1" expected="$2" fragment="$3" output status=0
  shift 3
  output="$("$@" 2>&1)" || status=$?
  if ((status != expected)); then
    fail "$description" "exit $status, expected $expected" "$output"
  elif [[ -n $fragment && $output != *"$fragment"* ]]; then
    fail "$description" "the output does not say: $fragment" "$output"
  else
    pass "$description"
  fi
}

# run_check <body> <file list> <workspace>: runs check-upgrade-actions.sh the way pr-upgrade-actions.yml does.
run_check() {
  local body
  body="$(cat "$fixtures/bodies/$1")"
  (
    cd "$3"
    PR_BODY="$body" PR_FILES="$fixtures/files/$2" COMPONENT=conluz-web VALIDATOR="$validator" \
      bash "$scripts/check-upgrade-actions.sh"
  )
}

ws_empty="$(workspace empty)"
ws_valid="$(workspace valid conluzweb-900-needs-backend-release.md)"
ws_untagged="$(workspace untagged conluzweb-901-untagged-backend-release.md)"
ws_wrong_issue="$(workspace wrong-issue conluz-902-wrong-issue.md)"

expect "AC1: a description with no Upgrade actions section fails" 1 "has no '## Upgrade actions' section" \
  run_check no-section.md empty.tsv "$ws_empty"
expect "AC1: an empty Upgrade actions section fails" 1 "is empty" \
  run_check empty-section.md empty.tsv "$ws_empty"

expect "AC2: None with no entry added passes" 0 "they agree with the registry" \
  run_check none.md no-entry.tsv "$ws_empty"

expect "AC3: a valid conluz constraint named in the section passes" 0 "they agree with the registry" \
  run_check names-valid.md add-valid.tsv "$ws_valid"
expect "AC3: entries.sh finds the added entry, so the label workflow adds breaking" 0 \
  "docs/upgrade-actions/conluzweb-900-needs-backend-release.md" \
  bash "$scripts/upgrade-actions/entries.sh" added "$fixtures/files/add-valid.tsv"
labelled="$(bash "$scripts/upgrade-actions/entries.sh" added "$fixtures/files/no-entry.tsv")"
if [[ -z $labelled ]]; then
  pass "AC3: entries.sh finds no entry in a pull request that adds none, so no label is added"
else
  fail "AC3: entries.sh finds no entry in a pull request that adds none, so no label is added" "$labelled"
fi

expect "AC4: a constraint on a conluz version with no tag fails" 1 \
  "requires conluz 99.0.0, which is not a tag of lucoenergia/conluz" \
  run_check names-untagged.md add-untagged.tsv "$ws_untagged"

expect "AC5: removing an entry fails" 1 "removes or renames docs/upgrade-actions/conluzweb-800-old-entry.md" \
  run_check none.md remove.tsv "$ws_empty"
expect "AC5: renaming an entry fails" 1 "removes or renames docs/upgrade-actions/conluzweb-800-old-entry.md" \
  run_check names-valid.md rename.tsv "$ws_valid"
expect "AC5: an added entry the section does not name fails" 1 \
  "does not name conluzweb-900-needs-backend-release.md" \
  run_check names-other.md add-valid.tsv "$ws_valid"

expect "a conluz-N file whose issue is a conluz-web issue fails" 1 \
  "issue is 'lucoenergia/conluz-web#902', but the file name needs 'lucoenergia/conluz#902'" \
  run_check names-wrong-issue.md add-wrong-issue.tsv "$ws_wrong_issue"

# shellcheck disable=SC2016 # expanded by the inner shell, from its arguments
expect "the registry check on main skips the README and the templates" 0 "" \
  bash -c 'cd "$1" && bash "$2" --component conluz-web --all docs/upgrade-actions' _ "$ws_empty" "$validator"

# The templates, filled in, are valid entries of this registry.
filled="$work/filled"
mkdir -p "$filled"
for kind in action constraint; do
  sed -e 's/<N>/491/' -e 's/<X\.Y\.Z>/1.0.317/' "$repo_root/docs/upgrade-actions/_template-$kind.md" \
    > "$filled/conluzweb-491-template-$kind.md"
done
expect "the templates, filled in, pass the validator" 0 "" \
  bash "$validator" --component conluz-web -- "$filled"/conluzweb-491-template-action.md \
  "$filled"/conluzweb-491-template-constraint.md

if ((failures > 0)); then
  echo "$failures failed."
  exit 1
fi
echo "All passed."
