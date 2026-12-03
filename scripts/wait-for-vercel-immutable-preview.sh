#!/usr/bin/env bash
set -euo pipefail

: "${QA_TARGET_SHA:?QA_TARGET_SHA is required from the approved one-time QA request}"
: "${QA_DEPLOYMENT_URL:?QA_DEPLOYMENT_URL is required from the approved one-time QA request}"
: "${QA_VERCEL_DEPLOYMENT_ID:?QA_VERCEL_DEPLOYMENT_ID is required from the approved one-time QA request}"
: "${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is required}"
: "${GH_TOKEN:?GH_TOKEN is required}"
: "${GITHUB_ENV:?GITHUB_ENV is required}"

checked_out="$(git rev-parse HEAD)"
if [[ "$checked_out" != "$QA_TARGET_SHA" ]]; then
  echo "BLOCKED: application checkout $checked_out does not match requested deployment commit $QA_TARGET_SHA." >&2
  exit 1
fi

node --input-type=module - "$QA_DEPLOYMENT_URL" "$QA_VERCEL_DEPLOYMENT_ID" <<'JS'
const url = new URL(process.argv[2]);
const deploymentId = process.argv[3];
if (url.protocol !== 'https:' || url.username || url.password || url.port) throw new Error('QA preview must be HTTPS without credentials or a custom port.');
if (!/^parent-plus-varcel-(?!git-)[a-z0-9]{6,20}-appsworld2027\.vercel\.app$/.test(url.hostname)) throw new Error('QA write journeys require an immutable Vercel deployment URL; branch aliases and production are rejected.');
if (!/^dpl_[A-Za-z0-9]+$/.test(deploymentId)) throw new Error('Invalid Vercel deployment ID in the approved run request.');
JS

status="$(gh api -H 'Accept: application/vnd.github+json' "repos/${GITHUB_REPOSITORY}/commits/${QA_TARGET_SHA}/status")"
vercel_state="$(jq -r '([.statuses[] | select(.context == "Vercel")] | sort_by(.created_at) | last // {}) | .state // empty' <<<"$status")"
vercel_target="$(jq -r '([.statuses[] | select(.context == "Vercel")] | sort_by(.created_at) | last // {}) | .target_url // empty' <<<"$status")"
if [[ "$vercel_state" != "success" ]]; then
  echo "BLOCKED: Vercel status for exact commit $QA_TARGET_SHA is ${vercel_state:-missing}." >&2
  exit 1
fi
expected_id="${QA_VERCEL_DEPLOYMENT_ID#dpl_}"
vercel_target="${vercel_target%/}"
actual_id="${vercel_target##*/}"
if [[ "$actual_id" != "$expected_id" ]]; then
  echo "BLOCKED: Vercel status deployment ID $actual_id does not match approved deployment $expected_id." >&2
  exit 1
fi

http_code="$(curl --silent --show-error --location --max-time 20 -o /dev/null -w '%{http_code}' "$QA_DEPLOYMENT_URL")"
if [[ "$http_code" != "200" ]]; then
  echo "BLOCKED: immutable Vercel deployment returned HTTP $http_code." >&2
  exit 1
fi

{
  echo "QA_DEPLOYED_COMMIT=$QA_TARGET_SHA"
  echo "PLAYWRIGHT_BASE_URL=$QA_DEPLOYMENT_URL"
} >> "$GITHUB_ENV"
echo "PASS: immutable Vercel deployment $QA_VERCEL_DEPLOYMENT_ID is successful for $QA_TARGET_SHA and responds HTTP 200."
