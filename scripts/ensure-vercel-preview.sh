#!/usr/bin/env bash
# Ensures a READY Vercel preview exists for one exact commit, and that GitHub shows the "Vercel" success status for it.
# Why: push-triggered Vercel builds stopped firing on 5 Dec 2026 (blocker PQB-04). The Vercel API build uses the same
# Git source and posts the same commit status, so QA gates that wait for that status keep working.
# Never touches production: no target is sent, so the deployment is a preview.
# Env: ENSURE_SHA, GITHUB_REPOSITORY, GH_TOKEN, VERCEL_TOKEN (not needed with DRY_RUN=1).
set -euo pipefail

: "${ENSURE_SHA:?ENSURE_SHA is required}"
: "${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is required}"
[[ "$ENSURE_SHA" =~ ^[0-9a-f]{40}$ ]] || { echo "BLOCKED: ENSURE_SHA must be a full 40-character commit id" >&2; exit 1; }

REF="${ENSURE_REF:-MM/development}"
VERCEL_PROJECT_ID="${VERCEL_PROJECT_ID:-prj_tsZh07nxIY6ndn6Enes99YS21dGw}"
VERCEL_TEAM_ID="${VERCEL_TEAM_ID:-team_yXoRSptkqdzudrEdDaeROE8F}"
GRACE_ATTEMPTS="${ENSURE_GRACE_ATTEMPTS:-8}"      # x 10 s: give the normal Git integration a chance first
BUILD_ATTEMPTS="${ENSURE_BUILD_ATTEMPTS:-36}"     # x 10 s: wait for the build
STATUS_ATTEMPTS="${ENSURE_STATUS_ATTEMPTS:-12}"   # x 10 s: wait for the GitHub status
SLEEP="${ENSURE_SLEEP_SECONDS:-10}"

vercel_status() {
  gh api "repos/${GITHUB_REPOSITORY}/commits/${ENSURE_SHA}/status" \
    --jq '([.statuses[] | select(.context == "Vercel")] | sort_by(.created_at) | last // {}) | .state // ""'
}
api() { curl -sS --fail-with-body -H "Authorization: Bearer ${VERCEL_TOKEN}" -H 'Content-Type: application/json' "$@"; }

if [[ "${DRY_RUN:-0}" == "1" ]]; then
  repo_id="${ENSURE_REPO_ID:-0}"
  jq -n --arg ref "$REF" --arg sha "$ENSURE_SHA" --argjson repoId "$repo_id" --arg project "$VERCEL_PROJECT_ID" \
    '{name:"parent-plus-varcel", project:$project, gitSource:{type:"github", ref:$ref, repoId:$repoId, sha:$sha}}'
  exit 0
fi
: "${GH_TOKEN:?GH_TOKEN is required}"
: "${VERCEL_TOKEN:?VERCEL_TOKEN is required}"

echo "Checking for the normal Vercel Git build of ${ENSURE_SHA}"
for i in $(seq 1 "$GRACE_ATTEMPTS"); do
  state="$(vercel_status)"
  if [[ "$state" == "success" ]]; then echo "Vercel status is already success. Nothing to do."; exit 0; fi
  if [[ "$state" == "failure" || "$state" == "error" ]]; then echo "BLOCKED: Vercel reported $state for ${ENSURE_SHA}; not retrying automatically." >&2; exit 1; fi
  sleep "$SLEEP"
done

existing="$(api "https://api.vercel.com/v6/deployments?projectId=${VERCEL_PROJECT_ID}&teamId=${VERCEL_TEAM_ID}&sha=${ENSURE_SHA}&limit=1" | jq -r '.deployments[0].uid // empty')"
if [[ -n "$existing" ]]; then
  dep="$existing"; echo "A Vercel deployment already exists for this commit: $dep"
else
  repo_id="$(gh api "repos/${GITHUB_REPOSITORY}" --jq .id)"
  body="$(jq -n --arg ref "$REF" --arg sha "$ENSURE_SHA" --argjson repoId "$repo_id" --arg project "$VERCEL_PROJECT_ID" \
    '{name:"parent-plus-varcel", project:$project, gitSource:{type:"github", ref:$ref, repoId:$repoId, sha:$sha}}')"
  dep="$(api -X POST "https://api.vercel.com/v13/deployments?teamId=${VERCEL_TEAM_ID}&forceNew=1" -d "$body" | jq -r '.id // empty')"
  [[ -n "$dep" ]] || { echo "BLOCKED: Vercel did not return a deployment id" >&2; exit 1; }
  echo "Created preview deployment $dep for ${ENSURE_SHA}"
fi

for i in $(seq 1 "$BUILD_ATTEMPTS"); do
  info="$(api "https://api.vercel.com/v13/deployments/${dep}?teamId=${VERCEL_TEAM_ID}")"
  ready="$(jq -r '.readyState // .state' <<<"$info")"; target="$(jq -r '.target // "preview"' <<<"$info")"
  [[ "$target" == "production" ]] && { echo "BLOCKED: deployment $dep is production; QA never uses it" >&2; exit 1; }
  echo "Build state: $ready ($i/$BUILD_ATTEMPTS)"
  [[ "$ready" == "READY" ]] && break
  [[ "$ready" == "ERROR" || "$ready" == "CANCELED" ]] && { echo "BLOCKED: build ended as $ready (https://vercel.com/${VERCEL_TEAM_ID}/${dep})" >&2; exit 1; }
  sleep "$SLEEP"
done
[[ "${ready:-}" == "READY" ]] || { echo "BLOCKED: build did not finish in time" >&2; exit 1; }

for i in $(seq 1 "$STATUS_ATTEMPTS"); do
  [[ "$(vercel_status)" == "success" ]] && { echo "GitHub shows Vercel success for ${ENSURE_SHA}."; exit 0; }
  sleep "$SLEEP"
done
echo "BLOCKED: build is READY but GitHub never showed the Vercel success status for ${ENSURE_SHA}" >&2; exit 1
