#!/usr/bin/env bash
# P342, section 12 line 13: every older test that opens a database (found by what it imports, also through helpers), four parts side by side, with the files of V6.6 under every database (testing/v6/p342/pglite-with-v66.ts). testing/v6/p342/with-v66.sh <folder for the logs>
set -uo pipefail
cd "$(dirname "$0")/../../.."; OUT=$1; mkdir -p "$OUT"; rm -f "$OUT"/how.*
FILES=$(python3 - <<'PY'
import os,re
src={}
for d in ('tests','testing','qa/lab','src'):
    for r,_,fs in os.walk(d):
        for f in fs:
            if re.search(r'\.m?tsx?$',f): src[os.path.normpath(os.path.join(r,f))]=open(os.path.join(r,f),encoding='utf8').read()
def goes(f):
    for m in re.findall(r"from '(\.[^']+)'|import\('(\.[^']+)'\)",src[f]):
        b=os.path.normpath(os.path.join(os.path.dirname(f),m[0] or m[1]))
        for e in ('','.ts','.tsx','/index.ts'):
            if b+e in src: yield b+e
db={f for f in src if '@electric-sql/pglite' in src[f]}
while True:
    more={f for f in src if f not in db and any(g in db for g in goes(f))}
    if not more: break
    db|=more
print(' '.join(sorted(f for f in db if re.search(r'\.test\.tsx?$',f) and not f.startswith('tests/v66-'))))
PY
); echo "$(echo "$FILES" | wc -w) test files"
for i in 1 2 3 4; do V66_LOG="$OUT/how.$i" npx vitest run -c testing/v6/p342/vitest.with-v66.mts $FILES --shard=$i/4 > "$OUT/part.$i.log" 2>&1 & done; wait
grep -hE "^ +(Test Files|Tests) " "$OUT"/part.*.log; echo "databases:"; cat "$OUT"/how.* | sort | uniq -c | sort -rn; echo "failed:"; grep -hE "^ FAIL " "$OUT"/part.*.log | sort -u
