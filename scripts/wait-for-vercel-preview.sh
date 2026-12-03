#!/usr/bin/env bash
set -euo pipefail

: "${QA_TARGET_SHA:?QA_TARGET_SHA is required}"
: "${GITHUB_ENV:?GITHUB_ENV is required}"
: "${VERCEL_TOKEN:?VERCEL_TOKEN secret is required}"
: "${VERCEL_TEAM_ID:?VERCEL_TEAM_ID is required}"

PROJECT_ID="${VERCEL_PROJECT_ID:-prj_tsZh07nxIY6ndn6Enes99YS21dGw}"
MAX_ATTEMPTS="${QA_DEPLOY_WAIT_ATTEMPTS:-12}"
SLEEP_SECONDS="${QA_DEPLOY_WAIT_SLEEP_SECONDS:-15}"

is_preview_url() {
  node --input-type=module - "$1" <<'JS'
const url = new URL(process.argv[2]);
if (url.protocol !== 'https:' || url.username || url.password || url.port) process.exit(1);
if (url.hostname === 'parent-plus-varcel.vercel.app') process.exit(1);
if (!/^parent-plus-varcel-[a-z0-9-]+-appsworld2027\\.vercel\\.app$/.test(url.hostname)) process.exit(1);
JS
}

for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
  response="$(curl --fail --silent --show-error \
    -H "Authorization: Bearer $VERCEL_TOKEN" \
    "https://api.vercel.com/v6/deployments?projectId=$PROJECT_ID&teamId=$VERCEL_TEAM_ID&target=preview&limit=100")"
  match="$(jq -c --arg sha "$QA_TARGET_SHA" '
    [.deployments[]? | select(.meta.githubCommitSha == $sha)
      | select(.readyState == "READY")
      | select(.target == "preview" or .target == null)
      | select(.url != null)][0] // empty
  ' <<<"$response")"

  if [[ -n "$match" ]]; then
    url="https://$(jq -r '.url' <<<"$match")"
    deployed_sha="$(jq -r '.meta.githubCommitSha' <<<"$match")"
    if [[ "$deployed_sha" == "$QA_TARGET_SHA" ]] && is_preview_url "$url"; then
      {
        echo "QA_DEPLOYMENT_URL=$url"
        echo "PLAYWRIGHT_BASE_URL=$url"
        echo "QA_DEPLOYMENT_ID=$(jq -r '.uid' <<<"$match")"
        echo "QA_DEPLOYED_COMMIT=$deployed_sha"
      } >> "$GITHUB_ENV"
      echo "Found READY Vercel preview for exact commit $QA_TARGET_SHA"
      echo "Preview host: $(node -p "new URL(process.argv[1]).hostname" "$url")"
      exit 0
    fi
  fi
  echo "Waiting for READY Vercel preview for $QA_TARGET_SHA ($attempt/$MAX_ATTEMPTS)"
  sleep "$SLEEP_SECONDS"
done

echo "BLOCKED: no READY, approved Parent Plus preview found for exact commit $QA_TARGET_SHA." >&2
echo "Production alias and older deployments are prohibited." >&2
exit 1
