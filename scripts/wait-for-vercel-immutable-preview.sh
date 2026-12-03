#!/usr/bin/env bash
set -euo pipefail

: "${QA_TARGET_SHA:?QA_TARGET_SHA is required}"
: "${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is required}"
: "${GH_TOKEN:?GH_TOKEN is required}"
: "${GITHUB_ENV:?GITHUB_ENV is required}"

MAX_ATTEMPTS="${QA_DEPLOY_WAIT_ATTEMPTS:-30}"
SLEEP_SECONDS="${QA_DEPLOY_WAIT_SLEEP_SECONDS:-10}"
API="repos/${GITHUB_REPOSITORY}"

is_immutable_preview_url() {
  node --input-type=module - "$1" <<'JS'
const url = new URL(process.argv[2]);
if (url.protocol !== 'https:' || url.username || url.password || url.port) process.exit(1);
const host = url.hostname.toLowerCase();
// Vercel's immutable deployment URL contains a unique deployment slug.
// Branch aliases (git-*) and the production domain are deliberately rejected.
if (!/^parent-plus-varcel-(?!git-)[a-z0-9]{6,20}-appsworld2027\.vercel\.app$/.test(host)) process.exit(1);
JS
}

for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
  branch_ref="$(gh api -H 'Accept: application/vnd.github+json' "${API}/git/ref/heads/MM/development")"
  branch_sha="$(jq -r '.object.sha // empty' <<<"$branch_ref")"
  if [[ "$branch_sha" != "$QA_TARGET_SHA" ]]; then
    echo "BLOCKED: MM/development advanced to $branch_sha while this run targets $QA_TARGET_SHA." >&2
    exit 1
  fi

  combined_status="$(gh api -H 'Accept: application/vnd.github+json' "${API}/commits/${QA_TARGET_SHA}/status")"
  vercel_state="$(jq -r '([.statuses[] | select(.context == "Vercel")] | sort_by(.created_at) | last // {}) | .state // empty' <<<"$combined_status")"
  vercel_target="$(jq -r '([.statuses[] | select(.context == "Vercel")] | sort_by(.created_at) | last // {}) | .target_url // empty' <<<"$combined_status")"

  if [[ "$vercel_state" == "failure" || "$vercel_state" == "error" ]]; then
    echo "BLOCKED: Vercel reported $vercel_state for exact commit $QA_TARGET_SHA ($vercel_target)." >&2
    exit 1
  fi

  deployments="$(gh api -H 'Accept: application/vnd.github+json' "${API}/deployments?sha=${QA_TARGET_SHA}&per_page=100")"
  deployment_id="$(jq -r --arg sha "$QA_TARGET_SHA" '[.[] | select(.sha == $sha and ((.environment // "") | ascii_downcase | contains("preview")))] | sort_by(.created_at) | last | .id // empty' <<<"$deployments")"

  if [[ "$vercel_state" == "success" && -n "$deployment_id" ]]; then
    statuses="$(gh api -H 'Accept: application/vnd.github+json' "${API}/deployments/${deployment_id}/statuses?per_page=100")"
    preview_url="$(jq -r '[.[] | select(.state == "success" and (.environment_url | type == "string"))] | sort_by(.created_at) | last // {} | .environment_url // empty' <<<"$statuses")"
    if [[ -n "$preview_url" ]] && is_immutable_preview_url "$preview_url"; then
      {
        echo "QA_DEPLOYMENT_URL=$preview_url"
        echo "PLAYWRIGHT_BASE_URL=$preview_url"
        echo "QA_DEPLOYED_COMMIT=$QA_TARGET_SHA"
        echo "QA_VERCEL_STATUS_URL=$vercel_target"
        echo "QA_VERCEL_DEPLOYMENT_ID=$deployment_id"
      } >> "$GITHUB_ENV"
      echo "Found immutable Vercel Preview deployment $deployment_id for exact commit $QA_TARGET_SHA."
      echo "Preview host: $(node -p "new URL(process.argv[1]).hostname" "$preview_url")"
      exit 0
    fi
  fi

  echo "Waiting for immutable Vercel Preview deployment for $QA_TARGET_SHA ($attempt/$MAX_ATTEMPTS; Vercel state: ${vercel_state:-missing}; deployment: ${deployment_id:-missing})"
  sleep "$SLEEP_SECONDS"
done

echo "BLOCKED: no successful immutable Vercel Preview deployment was found for exact commit $QA_TARGET_SHA." >&2
echo "The workflow will not fall back to a branch alias, older deployment or production domain." >&2
exit 1
JS
