#!/usr/bin/env bash
# P469, independent probe of 202612301000_voice_lab.sql on a throwaway PostgreSQL 16 with the real earlier migrations. Fictional data only. Run as root.
set -uo pipefail
APP=$(cd "$(dirname "$0")/../../.." && pwd); B=/usr/lib/postgresql/16/bin; PORT=54869; AT=$(mktemp -d); Q="psql -h $AT -p $PORT -U postgres -qtA"; bad=0
chown postgres "$AT"; cd /
su postgres -c "$B/initdb -D $AT/data -A trust -U postgres" >/dev/null; su postgres -c "$B/pg_ctl -D $AT/data -o '-p $PORT -k $AT -c listen_addresses= -c fsync=off -c max_connections=200' -l $AT/log -w start" >/dev/null
trap 'su postgres -c "$B/pg_ctl -D $AT/data -m immediate stop" >/dev/null; rm -rf "$AT"' EXIT
check() { if [ "$2" = "$3" ]; then echo "PASS  $1: $2"; else echo "FAIL  $1: got [$2], expected [$3]"; bad=1; fi; }
code() { $Q -v VERBOSITY=sqlstate -c "$1" 2>&1 >/dev/null | grep -o '[0-9A-Z]\{5\}$' | head -1; }
F=00000000-0000-4000-8000-000000000001; C=00000000-0000-4000-8000-000000000002; S=$APP/supabase
for f in "$APP/tests/fixtures/supabase-base.sql" $(ls $S/migrations/*.sql | sort | awk -F/ '$NF<="202611160014_verified_parent_connections.sql"') $S/candidates/202611270022*.sql $S/candidates/202611270023*.sql; do $Q -v ON_ERROR_STOP=1 -f "$f" >/dev/null 2>$AT/err || { echo "SETUP $f"; tail -3 $AT/err; exit 1; }; done
sed -n '33,39p;59,60p' $S/candidates/202612231100_copy_admin.sql | $Q -v ON_ERROR_STOP=1 >/dev/null || exit 1
$Q -v ON_ERROR_STOP=1 >/dev/null <<SQL
revoke all on function public.library_admin_check() from public, anon; grant execute on function public.library_admin_check() to authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on sequences to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
insert into auth.users(id,email,email_confirmed_at) values ('$F','f@example.test',now()),('$C','c@example.test',now()); insert into coach_private.provider_admins(user_id) values ('$F');
SQL
dump() { su postgres -c "$B/pg_dump -h $AT -p $PORT -s postgres" | grep -v '^\\\(un\)\?restrict' | md5sum; }
before=$(dump); for i in 1 2; do $Q -v ON_ERROR_STOP=1 -f $S/candidates/202612301000_voice_lab.sql >/dev/null 2>$AT/err; check "applied, time $i" $? 0; [ $i = 1 ] && one=$(dump); done; check 'second time changes nothing' "$(dump)" "$one"
echo '-- rights'
check 'any right on a table, any role but the owner' "$($Q -c "select count(*) from pg_roles r, unnest(array['uses','prompts','choices']) t, unnest(array['select','insert','update','delete','truncate','references','trigger']) p where not r.rolsuper and r.rolname not like 'pg\_%' and has_table_privilege(r.oid, 'public.voice_lab_'||t, p)")" 0
check 'any right on a column' "$($Q -c "select count(*) from pg_roles r, unnest(array['uses','prompts','choices']) t, unnest(array['select','insert','update','references']) p where not r.rolsuper and r.rolname not like 'pg\_%' and has_any_column_privilege(r.oid, 'public.voice_lab_'||t, p)")" 0
check 'any right on the sequence' "$($Q -c "select count(*) from pg_roles r, unnest(array['usage','select','update']) p where not r.rolsuper and r.rolname not like 'pg\_%' and has_sequence_privilege(r.oid,'public.voice_lab_choices_id_seq',p)")" 0
check 'who may run a function' "$($Q -c "select string_agg(distinct r.rolname||':'||n.nspname, ',') from pg_proc p join pg_namespace n on n.oid=pronamespace, pg_roles r where proname like 'voice_lab%' and not r.rolsuper and r.rolname not like 'pg\_%' and has_function_privilege(r.oid,p.oid,'execute')")" service_role:public
check 'definer, empty path, 9 functions' "$($Q -c "select count(*) from pg_proc where proname like 'voice_lab%' and prosecdef and proconfig=array['search_path=\"\"']")" 9
check 'row security on, no policy' "$($Q -c "select count(*) from pg_class c where relname in ('voice_lab_uses','voice_lab_prompts','voice_lab_choices') and relrowsecurity and not exists(select 1 from pg_policy where polrelid=c.oid)")" 3
calls=("voice_lab_use('$F','groq')" "voice_lab_state()" "voice_lab_prompt_list()" "voice_lab_prompt_save('$F','A','x')" "voice_lab_prompt_delete('$F')" "voice_lab_choice_read()" "voice_lab_choice_save('$F','raw','a1',null,'a1',null)")
for r in anon authenticated; do for u in '' $C $F; do n=0; for c in "${calls[@]}"; do [ "$(code "select set_config('request.jwt.claim.sub','$u',false); set role $r; select public.$c")" = 42501 ] && n=$((n+1)); done; check "$r as '${u: -1}': functions refused" $n 7; n=0; for t in uses prompts choices; do for q in "select * from" "delete from" "truncate"; do [ "$(code "set role $r; $q public.voice_lab_$t")" = 42501 ] && n=$((n+1)); done; done; check "$r tables refused" $n 9; done; done
n=0; for t in uses prompts choices; do for q in "select * from" "delete from" "truncate"; do [ "$(code "set role service_role; $q public.voice_lab_$t")" = 42501 ] && n=$((n+1)); done; done; check 'service_role tables refused' $n 9
n=0; for u in "'$C'" null "gen_random_uuid()"; do for c in "voice_lab_use($u,'groq')" "voice_lab_prompt_save($u,'A','x')" "voice_lab_choice_save($u,'raw','a1',null,'a1',null)"; do [ "$(code "set role service_role; select public.$c")" = 42501 ] && n=$((n+1)); done; done; check 'server call for somebody who is no admin' $n 9
for u in '' $C $F; do check "library_admin_check for '${u: -1}'" "$($Q -c "select set_config('request.jwt.claim.sub','$u',false)" -c 'set role authenticated' -c 'select public.library_admin_check()' | tail -1)" "$([ "$u" = $F ] && echo t || echo f)"; done
check 'nothing was written by all that' "$($Q -c 'select (select count(*) from public.voice_lab_uses)+(select count(*) from public.voice_lab_prompts)+(select count(*) from public.voice_lab_choices)')" 0
echo '-- count'
use="set role service_role; select public.voice_lab_use('$F','groq')"
for i in $(seq 19); do $Q -c "$use" >/dev/null; done
many() { for i in $(seq 50); do $Q -v ON_ERROR_STOP=1 -c "begin; $1; select pg_sleep(0.01); commit" >/dev/null 2>&1 && echo ok & done | grep -c ok; }
check 'one left, 50 at once' "$(many "$use")" 1; check 'the 21st' "$(code "$use")" P0409; check 'the count stays' "$($Q -c 'select n from public.voice_lab_uses')" 20
$Q -c "update public.voice_lab_uses set day=day-1"; check 'new day: 50 at once' "$(many "$use")" 20; check 'yesterday untouched' "$($Q -c 'select count(*)||$$/$$||sum(n) from public.voice_lab_uses')" 2/40
check 'a count that is rolled back is not counted' "$($Q -c "begin; select public.voice_lab_use('$F','sarvam'); rollback; select (public.voice_lab_state()->'left'->>'sarvam')" | tail -1)" 20
check 'day of UTC in a far zone' "$(PGOPTIONS='-c timezone=Pacific/Kiritimati' $Q -c "select public.voice_lab_state()->>'day'")" "$(date -u +%F)"
echo '-- versions'
save() { echo "set role service_role; select public.voice_lab_prompt_save('$F',$1,$2)"; }
check 'one name, 50 at once' "$(many "$(save "'Same'" "'x'")")" 1
for i in $(seq 48); do $Q -c "$(save "'P$i'" "'x'")" >/dev/null; done; check 'one place left, 50 at once' "$(many "$(save "'N'||pg_backend_pid()" "'x'")")" 1
check 'version 51' "$(code "$(save "'Z'" "'x'")")" P0409
P=$($Q -c "select id from public.voice_lab_prompts where name='Same'"); choose="select public.voice_lab_choice_save('$F','raw','a1',null,'a1','$P')"
($Q -c "begin; $choose; select pg_sleep(1); commit" >/dev/null) & sleep 0.3; check 'deleted while being chosen' "$(code "select public.voice_lab_prompt_delete('$P')")" P0409; wait
$Q -c "select public.voice_lab_choice_save('$F','raw','a1',null,'a1',null)" >/dev/null
($Q -c "begin; select public.voice_lab_prompt_delete('$P'); select pg_sleep(1); commit" >/dev/null) & sleep 0.3; check 'chosen while being deleted' "$(code "$choose")" P0002; wait
echo '-- log'
cat > $AT/log.pgbench <<SQL
select public.voice_lab_prompt_save('$F', :name, :text);
SQL
$B/pgbench -h $AT -p $PORT -U postgres -n -t 1 -M extended -D name=SECRETNAMESECRETNAMESECRETNAMESECRETNAMESECRETNAMESECRETNAMEXX -D text=SECRETTEXT -f $AT/log.pgbench postgres >/dev/null 2>&1
check 'a refused save, sent as PostgREST sends it, leaves its text out of the log' "$(grep -c SECRET $AT/log)" 0; check '  (and it was refused)' "$(grep -c 'The name needs' $AT/log)" 1
echo '-- way back'
$Q -v ON_ERROR_STOP=1 -f $S/candidates/202612301000_voice_lab.down.txt >/dev/null 2>&1; check 'way back runs' $? 0; check 'the database is as before' "$(dump)" "$before"
$Q -v ON_ERROR_STOP=1 -f $S/candidates/202612301000_voice_lab.sql >/dev/null 2>&1; check 'in again' $? 0
exit $bad
