#!/bin/bash
# Creates the labels and the board for this repository. Run once per project, from inside it.
set -euo pipefail
command -v gh >/dev/null || { echo "Install the GitHub CLI first: https://cli.github.com"; exit 1; }
gh auth status >/dev/null || { echo "Sign in first: gh auth login"; exit 1; }
repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
owner=${repo%%/*}
title="${repo##*/} board"

gh label create epic    --color 5319e7 --description "Large body of work" --force
gh label create feature --color 1d76db --description "Part of an epic" --force
gh label create pbi     --color 0e8a16 --description "One deliverable" --force
gh label create request --color fbca04 --description "New request, not yet shaped" --force

if ! existing=$(gh project list --owner "$owner" --format json --limit 100); then
  echo "Allow access to projects, then run this again: gh auth refresh -s project"; exit 1
fi
number=$(TITLE="$title" node -e 'const p=JSON.parse(require("fs").readFileSync(0,"utf8")).projects.find(p=>p.title===process.env.TITLE);console.log(p?p.number:"")' <<<"$existing")
if [ -n "$number" ]; then
  echo "The board already exists (number $number)."
else
  number=$(gh project create --owner "$owner" --title "$title" --format json --jq .number)
fi
if ! gh project field-list "$number" --owner "$owner" --format json --limit 100 | node -e 'process.exit(JSON.parse(require("fs").readFileSync(0,"utf8")).fields.some(f=>f.name==="Stage")?0:1)'; then
  gh project field-create "$number" --owner "$owner" --name Stage --data-type SINGLE_SELECT \
    --single-select-options "Inbox,Shaping,Ready,Building,Review,Done"
fi
gh project link "$number" --owner "$owner" --repo "$repo"

echo "Done. Open the board with: gh project view $number --owner $owner --web"
echo "Then choose View > Board, and set Column by to Stage."
