#!/usr/bin/env bash
set -euo pipefail

: "${QA_TARGET_SHA:?QA_TARGET_SHA is required}"
: "${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is required}"
: "${GH_TOKEN:?GH_TOKEN is required}"
: "${GITHUB_ENV:?GITHUB_ENV is required}"

MAX_ATTEMPTS="${QA_DEPLOY_WAIT_ATTEMPTS:-30}"
SLEEP_SECONDS="${QA_DEPLOY_WAIT_SLEEP_SECONDS:-10}"
API="repos/${GITHUB_REPOSITORY}"
PREVIEW_URL="${QA_VERCEL_PREVIEW_URL:-https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app}"

is_preview_url() {
  node --input-type=module - "$1" <<'JS'
const url = new URL(process.argv[2]);
if (url.protocol !== 'https:' || url.username || url.password || url.port) process.exit(1);
if (url.hostname !== 'parent-plus-varcel-git-mm-development-appsworld2027.vercel.app') process.exit(1);
JS
}

for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
  branch_ref="$(gh api -H 'Accept: application/vnd.github+json' "${API}/git/ref/heads/MM/development")"
  branch_sha="$(jq -r '.object.sha // empty' <<<"$branch_ref")"
  if [[ "$branch_sha" != "$QA_TARGET_SHA" ]]; then
    echo "BLOCKED: MM/development advanced to $branch_sha while this run targets $QA_TARGET_SHA." >&2
    echo "The stable branch preview may no longer represent this commit; refusing to test it." >&2
    exit 1
  fi

  combined_status="$(gh api -H 'Accept: application/vnd.github+json' "${API}/commits/${QA_TARGET_SHA}/status")"
  vercel_state="$(jq -r '([.statuses[] | select(.context == "Vercel")] | sort_by(.created_at) | last // {}) | .state // empty' <<<"$combined_status")"
  vercel_target="$(jq -r '([.statuses[] | select(.context == "Vercel")] | sort_by(.created_at) | last // {}) | .target_url // empty' <<<"$combined_status")"

  if [[ "$vercel_state" == "failure" || "$vercel_state" == "error" ]]; then
    echo "BLOCKED: Vercel reported $vercel_state for exact commit $QA_TARGET_SHA ($vercel_target)." >&2
    exit 1
  fi

  if [[ "$vercel_state" == "success" && "$vercel_target" == https://vercel.com/* ]] && is_preview_url "$PREVIEW_URL"; then
    {
      echo "QA_DEPLOYMENT_URL=$PREVIEW_URL"
      echo "PLAYWRIGHT_BASE_URL=$PREVIEW_URL"
      echo "QA_DEPLOYED_COMMIT=$QA_TARGET_SHA"
      echo "QA_VERCEL_STATUS_URL=$vercel_target"
    } >> "$GITHUB_ENV"
    echo "Found Vercel success status for exact commit $QA_TARGET_SHA."
    echo "Vercel deployment evidence: $vercel_target"
    echo "Preview host: $(node -p "new URL(process.argv[1]).hostname" "$PREVIEW_URL")"
    exit 0
  fi

  echo "Waiting for Vercel commit status success for $QA_TARGET_SHA ($attempt/$MAX_ATTEMPTS; current state: ${vercel_state:-missing})"
  sleep "$SLEEP_SECONDS"
done

echo "BLOCKED: no successful Vercel commit status was found for exact commit $QA_TARGET_SHA." >&2
echo "The workflow will not fall back to an older deployment or production alias." >&2
exit 1
