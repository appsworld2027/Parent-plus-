#!/usr/bin/env bash
set -euo pipefail

: "\${QA_TARGET_SHA:?QA_TARGET_SHA is required}"
: "\${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is required}"
: "\${GH_TOKEN:?GH_TOKEN is required}"
: "\${GITHUB_ENV:?GITHUB_ENV is required}"

MAX_ATTEMPTS="\${QA_DEPLOY_WAIT_ATTEMPTS:-60}"
SLEEP_SECONDS="\${QA_DEPLOY_WAIT_SLEEP_SECONDS:-15}"
API="repos/\${GITHUB_REPOSITORY}"

is_preview_url() {
  node --input-type=module - "$1" <<'JS'
const value = process.argv[2];
const url = new URL(value);
if (url.protocol !== 'https:' || url.username || url.password || url.port) process.exit(1);
if (url.hostname === 'parent-plus-varcel.vercel.app') process.exit(1);
if (!/^parent-plus-varcel-[a-z0-9-]+-appsworld2027\.vercel\.app$/.test(url.hostname)) process.exit(1);
JS
}

for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
  deployments="$(gh api -H 'Accept: application/vnd.github+json' "\${API}/deployments?sha=\${QA_TARGET_SHA}&per_page=100")"
  ids="$(jq -r --arg sha "$QA_TARGET_SHA" '.[] | select(.sha == $sha) | select((.environment | ascii_downcase | contains("production")) | not) | .id' <<<"$deployments")"

  while IFS= read -r deployment_id; do
    [[ -z "$deployment_id" ]] && continue
    statuses="$(gh api -H 'Accept: application/vnd.github+json' "\${API}/deployments/\${deployment_id}/statuses?per_page=10")"
    latest_state="$(jq -r '.[0].state // empty' <<<"$statuses")"
    [[ "$latest_state" == "success" ]] || continue
    url="$(jq -r '.[0].environment_url // empty' <<<"$statuses")"
    [[ -n "$url" ]] || continue

    if is_preview_url "$url"; then
      {
        echo "QA_DEPLOYMENT_URL=$url"
        echo "PLAYWRIGHT_BASE_URL=$url"
        echo "QA_DEPLOYMENT_ID=$deployment_id"
        echo "QA_DEPLOYED_COMMIT=$QA_TARGET_SHA"
      } >> "$GITHUB_ENV"
      echo "Found successful Vercel preview for exact commit $QA_TARGET_SHA"
      echo "Preview host: $(node -p "new URL(process.argv[1]).hostname" "$url")"
      exit 0
    fi
  done <<<"$ids"

  echo "Waiting for successful Vercel preview for $QA_TARGET_SHA ($attempt/$MAX_ATTEMPTS)"
  sleep "$SLEEP_SECONDS"
done

echo "BLOCKED: no successful, approved Parent Plus Vercel preview was found for exact commit $QA_TARGET_SHA." >&2
echo "The workflow will not fall back to the production alias or an older deployment." >&2
exit 1
