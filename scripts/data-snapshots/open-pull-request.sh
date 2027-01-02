#!/usr/bin/env bash
# A step of .github/workflows/data-refresh.yml: puts the refreshed
# pages on one branch, and opens a pull request or updates the open one.
# It tells publish.mjs which one: number, head (the commit) and draft.
set -euo pipefail

body=$1
branch=data/weekly-refresh
bot=data-bot@users.noreply.github.com

if [ "$TESTS" != success ] || [ "$PAGES" != success ]; then
  DRAFT=true
  { printf '## A check failed\n\nDo not merge yet. [Read the log](%s).\n\n' "$RUN"; cat "$body"; } > "$body.new"
  mv "$body.new" "$body"
fi
printf '\nChecks: `npm test` %s, `npm run test:pages` %s ([log](%s)).\n' "$TESTS" "$PAGES" "$RUN" >> "$body"
if [ "$DRAFT" = true ]; then TITLE="Read first: $TITLE"; fi

# Anyone can open a pull request from a fork with this branch name. Skip those.
open=$(gh pr list --head "$branch" --base main --state open --json number,isCrossRepository --jq 'map(select(.isCrossRepository | not)) | .[0].number // empty')

# Someone else's commits on the open pull request are never overwritten.
if [ -n "$open" ]; then
  others=$(gh pr view "$open" --json commits --jq "[.commits[].authors[].email | select(. != \"$bot\")] | length")
  if [ "$others" != 0 ]; then
    { printf 'Newer figures are ready, but this branch has changes the weekly job did not make, so it left them alone. Merge or close this pull request, then run "Weekly data refresh" again from the Actions tab.\n\n'; cat "$body"; } > "$body.comment"
    gh pr comment "$open" --body-file "$body.comment"
    exit 0
  fi
fi

if [ "$DRAFT" = true ]; then
  next='Nothing is live until you merge.'
elif [ "${PUBLISH:-}" = on ]; then
  next="This is a clean week, so the job publishes it by itself. You don't need to do anything."
else
  next='Publishing is switched off, so nothing is live until you merge.'
fi
printf '\n%s\n' "$next" >> "$body"

git switch -c "$branch"
git add public/data/wait-times.html public/data/interview-letters.html public/data/interviews.html public/data/dashboard.html public/sitemap.xml
git -c user.name=data-bot -c user.email="$bot" commit -m "$TITLE"
gh auth setup-git
git push --force origin "$branch"

if [ -n "$open" ]; then
  gh api --method PATCH "repos/$GITHUB_REPOSITORY/pulls/$open" -f title="$TITLE" -F body=@"$body" --silent
  if [ "$DRAFT" = true ]; then gh pr ready "$open" --undo; else gh pr ready "$open"; fi
else
  draft=()
  if [ "$DRAFT" = true ]; then draft=(--draft); fi
  url=$(gh pr create --base main --head "$branch" --title "$TITLE" --body-file "$body" ${draft[@]+"${draft[@]}"})
  echo "$url"
  open=${url##*/}
fi

printf 'number=%s\nhead=%s\ndraft=%s\n' "$open" "$(git rev-parse HEAD)" "$DRAFT" >> "$GITHUB_OUTPUT"
