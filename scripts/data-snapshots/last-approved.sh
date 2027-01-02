#!/usr/bin/env bash
# Saves the member pages from the last weekly refresh that Erin merged, so
# weekly.mjs can tell when small changes have added up. A refresh the job
# merged by itself does not count. Finding none leaves the folder empty, and
# weekly.mjs then holds the week. Pull requests from forks do not count.
#   bash scripts/data-snapshots/last-approved.sh <folder>
set -euo pipefail

dir=$1
mkdir -p "$dir"

sha=$(gh pr list --repo "$GITHUB_REPOSITORY" --state merged --base main --head data/weekly-refresh --limit 100 \
  --json mergedAt,mergedBy,mergeCommit,isCrossRepository \
  --jq "[.[] | select((.isCrossRepository | not) and .mergedBy.login == \"$GITHUB_REPOSITORY_OWNER\")] | sort_by(.mergedAt) | last | .mergeCommit.oid // empty")
if [ -z "$sha" ]; then
  echo 'No weekly refresh merged by the repository owner was found.'
  exit 0
fi

# GitHub's copy holds one commit, so fetch this one too. A full copy on a
# computer already has it, and a shallow fetch there would hide its history.
git cat-file -e "$sha^{commit}" 2>/dev/null || git fetch --quiet --depth=1 origin "$sha"
for page in wait-times interview-letters interviews; do
  file=public/data/$page.html
  mkdir -p "$dir/public/data"
  git show "$sha:$file" > "$dir/$file"
done
echo "Last approved figures: $sha"
