#!/bin/bash
# usage: save.sh "subject"
cd /tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q61 || exit 1
D=testing/2026-12-07/Q61-r3-retest4
git add $D
if git diff --cached | grep -nEf /tmp/claude-0/s/934626150196/scratchpad/r3/q61scan.txt; then echo SECRET-SCAN-HIT; exit 2; fi
printf 'QA R3 Q61 retest4: %s\n\nCo-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01GSzEdfYXzuXZm4S3rik9DP\n' "$1" > /tmp/claude-0/s/934626150196/scratchpad/r3/q61msg.txt
git commit -q -F /tmp/claude-0/s/934626150196/scratchpad/r3/q61msg.txt || { echo nothing; }
for i in 1 2 3 4 5 6; do git push -q origin HEAD:qa/round-3 2>&1 && { echo pushed; break; }; sleep $((5*i)); git fetch -q origin qa/round-3 && git rebase -q origin/qa/round-3; done
