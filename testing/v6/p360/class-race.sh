#!/usr/bin/env bash
# P360, row C6 (and E1, E2 at the same moment): two phones save one class 20 times, on a real disposable PostgreSQL (testing/v6/p342/pg.sh). Usage: class-race.sh <port>. Fictional data; the database is taken down at the end.
set -uo pipefail
cd "$(dirname "$0")/../../.."; P=$1; T=$(mktemp -d); Q="psql -h /tmp -p $P -U postgres -qAt"; bash testing/v6/p342/pg.sh up "$P"
node --input-type=module -e "import('$PWD/tests/v66-database.ts').then(m=>process.stdout.write(m.worldSql()))" 2>/dev/null > "$T/world.sql"; $Q -f "$T/world.sql" 2>&1 | grep -m3 ERROR
u() { printf '00000000-0000-4000-8000-%012d' "$1"; }
row() { [ "$2" = "$3" ] && r=PASS || r=FAIL; echo "$r  $1  ->  $2 (expected $3)"; }
$Q -c "set session_replication_role=replica; insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at) select ('00000000-0000-4000-8000-'||lpad((2000+g)::text,12,'0'))::uuid,'$(u 11)','$(u 21)',now()+g*interval '1 hour',now()+g*interval '1 hour'+interval '30 min' from generate_series(1,80) g"
as() { echo "begin; set local role authenticated; select set_config('request.jwt.claim.sub','$(u "$1")',true) \\g /dev/null
$2; commit;"; }
save() { as 3 "select public.save_class_review('{\"id\":\"$(u "$1")\",\"session\":\"$(u "$2")\",\"mode\":\"voice\"}','[{\"id\":\"$(u "$3")\",\"section\":\"class\",\"body\":\"x\",\"source\":\"said\"}]','[]','[]',0)"; }
moment() { as 3 "select public.save_capture('{\"id\":\"$(u "$1")\",\"academy\":\"$(u 11)\",\"session\":\"$(u "$2")\",\"mode\":\"audio\",\"purpose\":\"class\",\"title\":\"m\"}','[{\"id\":\"$(u "$3")\",\"section\":\"class\",\"body\":\"m\",\"source\":\"said\"}]','[]','[]')"; }
two() { $Q -v VERBOSITY=verbose < "$T/a" > "$T/$1.a" 2>&1 & $Q -v VERBOSITY=verbose < "$T/b" > "$T/$1.b" 2>&1 & wait; }
count() { $Q -c "select count(*) from $1 where session_id between '$(u "$2")' and '$(u "$3")'"; }
for i in $(seq 1 20); do save $((3000+i)) $((2000+i)) $((3100+i)) > "$T/a"; save $((3200+i)) $((2000+i)) $((3300+i)) > "$T/b"; two "C6-$i"; done
good=0; for i in $(seq 1 20); do k=$(cat "$T/C6-$i".[ab] | grep -c saved_at); o=$(cat "$T/C6-$i".[ab] | grep -c 'ERROR:  P0409'); [ "$k $o" = "1 1" ] && good=$((good+1)); done
row "C6  rounds in which one phone is kept and the other is told P0409" $good 20; row "C6  reviews of the 20 classes" "$(count class_reviews 2001 2020)" 20; row "C6  lines of the 20 classes" "$(count class_notes 2001 2020)" 20; row "C6  the review that lost was given the id and revision of the kept one" "$(cat "$T"/C6-*.[ab] | grep -c 'DETAIL:.*revision')" 20
for i in $(seq 21 40); do save $((3000+i)) $((2000+i)) $((3100+i)) > "$T/a"; moment $((3200+i)) $((2000+i)) $((3300+i)) > "$T/b"; two "M-$i"; done
row "C6b a review and a moment of one class at once: neither refused" "$(cat "$T"/M-*.[ab] | grep -c ERROR)" 0; row "C6b lines, all with the review" "$($Q -c "select count(*) from class_notes n join class_reviews r on r.id=n.review_id where n.session_id between '$(u 2021)' and '$(u 2040)'")" 40
for i in $(seq 41 60); do save $((3000+i)) $((2000+i)) $((3100+i)) > "$T/a"; as 1 "select public.cancel_class('$(u $((2000+i)))','Rain all day')" > "$T/b"; two "X-$i"; done
row "E1  saved and cancelled at the same moment: refusals" "$(cat "$T"/X-*.[ab] | grep -c ERROR)" 0; row "E1  reviews kept, class cancelled" "$($Q -c "select count(*) from class_reviews r join class_sessions s on s.id=r.session_id where s.status='cancelled' and s.id between '$(u 2041)' and '$(u 2060)'")" 20
for i in $(seq 61 80); do save $((3000+i)) $((2000+i)) $((3100+i)) > "$T/a"; as 1 "select public.move_class('$(u $((2000+i)))',now()+interval '20 days',now()+interval '20 days 1 hour')" > "$T/b"; two "Y-$i"; done
row "E2  saved and moved at the same moment: refusals" "$(cat "$T"/Y-*.[ab] | grep -c ERROR)" 0; row "E2  reviews kept, class moved" "$($Q -c "select count(*) from class_reviews r join class_sessions s on s.id=r.session_id where s.starts_at>now()+interval '19 days' and s.id between '$(u 2061)' and '$(u 2080)'")" 20
grep -h ERROR "$T"/*.[ab] | sort | uniq -c | head -5; bash testing/v6/p342/pg.sh down "$P"; rm -r "$T"
