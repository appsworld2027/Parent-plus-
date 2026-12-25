# finish a QA join: both register sides, generated files ours
bad=$(git diff --name-only --diff-filter=U | grep -vE "QA_SESSION_STATE.md|testing/results/(CONSOLIDATED|reports/)|testing/test-pack/|TRACE.csv.none")
[ -n "$bad" ] && { echo "OTHER: $bad"; exit 1; }
python3 $J/both.py testing/QA_SESSION_STATE.md
git diff --name-only --diff-filter=U | grep -v QA_SESSION_STATE | while read f; do git checkout --ours -- "$f"; done
grep -c '^<<<<<<<\|^>>>>>>>' testing/QA_SESSION_STATE.md; git add -A
