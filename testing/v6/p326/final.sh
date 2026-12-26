#!/usr/bin/env bash
# P326, task 2: every machine probe of section 10 once, against a stack that is already up (testing/v6/w7/stack/up.sh . <folder>): final.sh <new output folder> [step ...]
# Steps: head address pub share setup keep keys rest acts look bars. Each writes <folder>/<step>/said.log (or checks.log) and one line here. The suites are apart: p324/check.sh and p326/v6.sh.
cd "$(dirname "$0")/../../.."; D=$1; shift; mkdir -p "$D"; R=testing/v6/p326/run.sh; ALL=${*:-head address pub share setup keep keys rest acts look bars}; want() { [[ " $ALL " == *" $1 "* ]]; }
go() { local n=$1; shift; mkdir -p "$D/$n"; "$@" > "$D/$n/run.txt" 2>&1; echo "$n | $(grep -E '[0-9]+ (passed|failed|skipped)|^ +[0-9]+\)|FAIL|failed$' "$D/$n/run.txt" | cut -c1-140 | tr '\n' ';')"; }
want head && go head node testing/v6/p326/head.mts "$D/head" &
want address && go address python3 testing/v6/p324/address.py & wait
want pub && LANE=p324 go pub $R 18092 pub.probe "$D/pub" "journey|off and on|publish|L4-03|refused|L5-01" 2 &
want share && LANE=p324 go share $R 18092 pub.probe "$D/share" "share|preview" 1 & wait
want setup && go setup $R 18092 setup.probe "$D/setup" . 2 &
want keep && LANE=p324 go keep $R 18090 keep.probe "$D/keep" . 1 & wait
want rest && go rest $R 18090 rest.probe "$D/rest" . 2 &
want acts && go acts $R 18092 acts.probe "$D/acts" "broadcast|move|group and child" 1 &
want look && go look $R 18090 look.probe "$D/look" . 1 & wait
if want keys; then go keys-d $R 18090 keys.probe "$D/keys-d" drawing 2 & go keys-f $R 18090 keys.probe "$D/keys-f" football 2 & wait; fi
if want bars; then for s in drawing phonetics gymnastics football; do LANE=p324 go "bars-$s" $R 18090 bars.probe "$D/bars-$s" "$s (?!11 verify)" 4; done; fi
echo "all steps done"
