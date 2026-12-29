#!/usr/bin/env bash
# P351, row 12-5 and 09-8: calls at the same moment on a real PostgreSQL (testing/v6/p342/pg.sh of the checkout). Usage: race.sh <checkout> <port>. Fictional data; the database is taken down at the end.
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); TREE=$(cd "$1" && pwd); P=$2; T=$(mktemp -d); Q="psql -h /tmp -p $P -U postgres -qAt"
cd "$TREE" && bash testing/v6/p342/pg.sh up "$P"
node --input-type=module -e "import('$TREE/tests/v66-database.ts').then(m=>process.stdout.write(m.worldSql()))" 2>/dev/null > "$T/world.sql"; $Q -f "$T/world.sql" 2>&1 | grep -m3 ERROR
u() { printf '00000000-0000-4000-8000-%012d' "$1"; }
call() { echo "begin; set local role authenticated; select set_config('request.jwt.claim.sub','$(u 3)',true) \\g /dev/null
$1; commit;"; }
save() { call "select public.save_class_review('{\"id\":\"$(u "$1")\",\"session\":\"$(u "$2")\",\"mode\":\"voice\"}','[{\"id\":\"$(u "$3")\",\"section\":\"class\",\"body\":\"x\",\"source\":\"said\"}]','[]','[]',0)"; }
many() { for i in $(seq 1 25); do $Q -v VERBOSITY=verbose < "$T/$1-$i" > "$T/$1-$i.out" 2>&1 & done; wait; }
for i in $(seq 1 25); do save $((700+i)) 41 $((800+i)) > "$T/phones-$i"; save 750 42 850 > "$T/taps-$i"; done
many phones; many taps
ok=$(cat "$T"/phones-*.out | grep -c saved_at); told=$(cat "$T"/phones-*.out | grep -c 'P0409'); n=$($Q -c "select count(*) from class_reviews where session_id='$(u 41)'"); l=$($Q -c "select count(*) from class_notes where session_id='$(u 41)'")
[ "$ok $told $n $l" = "1 24 1 1" ] && r=PASS || r=FAIL; echo "$r  12-5  25 phones, each its own review of one class at one moment  ->  kept $ok, told $told, reviews $n, lines $l"
ok=$(cat "$T"/taps-*.out | grep -c saved_at); n=$($Q -c "select count(*) from class_reviews where session_id='$(u 42)'"); l=$($Q -c "select count(*) from class_notes where session_id='$(u 42)'")
[ "$ok $n $l" = "25 1 1" ] && r=PASS || r=FAIL; echo "$r  12-3  the same save 25 times at one moment  ->  same answer $ok, reviews $n, lines $l"
grep -hm2 ERROR "$T"/*.out | sort | uniq -c | head -3
bash testing/v6/p342/pg.sh down "$P"; rm -r "$T"
