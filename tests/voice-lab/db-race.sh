#!/usr/bin/env bash
# Two (here forty) calls at one moment, on a real PostgreSQL of its own: the last request of a day is given once, a name once, the fiftieth version once (VL-G-01). Fictional data only, nothing hosted. Run as root.
#   tests/voice-lab/db-race.sh [bin folder of PostgreSQL, default 16]
set -uo pipefail
APP=$(cd "$(dirname "$0")/../.." && pwd); B=${1:-/usr/lib/postgresql/16/bin}; PORT=54762; AT=$(mktemp -d); Q="psql -h $AT -p $PORT -U postgres -qtA"; bad=0
chown postgres "$AT"; cd /; su postgres -c "$B/initdb -D $AT/data -A trust -U postgres" >/dev/null; su postgres -c "$B/pg_ctl -D $AT/data -o '-p $PORT -k $AT -c listen_addresses= -c fsync=off' -l $AT/log -w start" >/dev/null
trap 'su postgres -c "$B/pg_ctl -D $AT/data -m immediate stop" >/dev/null; rm -rf "$AT"' EXIT
F=00000000-0000-4000-8000-000000000001
$Q -v ON_ERROR_STOP=1 -c "create role anon; create role authenticated; create role service_role; create schema auth; create schema coach_private; create table auth.users(id uuid primary key); create table coach_private.provider_admins(user_id uuid primary key); insert into auth.users values ('$F'); insert into coach_private.provider_admins values ('$F')" -f "$APP/supabase/candidates/202612301000_voice_lab.sql" || exit 1
check() { if [ "$2" = "$3" ]; then echo "PASS  $1: $2"; else echo "FAIL  $1: $2, expected $3"; bad=1; fi; }
# Each call holds its transaction open for a moment, so that the others really wait on it.
many() { local i; for i in $(seq 40); do $Q -v ON_ERROR_STOP=1 -c "begin; select 'yes ' || ($1)::text; select pg_sleep(0.02); commit" 2>/dev/null | grep -c '^yes ' & done | awk '{n+=$1} END {print n+0}'; }
use="public.voice_lab_use('$F','groq')"
for i in $(seq 19); do $Q -c "select $use" >/dev/null; done
check 'one request left, 40 ask' "$(many "$use")" 1; check 'the count' "$($Q -c 'select n from public.voice_lab_uses')" 20
$Q -c 'truncate public.voice_lab_uses'; check 'a whole day left, 40 ask' "$(many "$use")" 20
check 'one name, 40 save' "$(many "public.voice_lab_prompt_save('$F','Same','x')")" 1
for i in $(seq 48); do $Q -c "select public.voice_lab_prompt_save('$F','P$i','x')" >/dev/null; done
check 'one place left, 40 save' "$(many "public.voice_lab_prompt_save('$F', 'N' || pg_backend_pid(), 'x')")" 1
P=$($Q -c "select id from public.voice_lab_prompts where name='Same'")
($Q -c "begin; select public.voice_lab_choice_save('$F','raw','a1',null,'a1','$P'); select pg_sleep(1); commit" >/dev/null) & sleep 0.4
check 'deleted while it is being chosen' "$($Q -c "select public.voice_lab_prompt_delete('$P')" 2>&1 | grep -c 'in the saved choice')" 1; wait
exit $bad
