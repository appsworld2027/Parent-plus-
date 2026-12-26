#!/usr/bin/env bash
# A disposable PostgreSQL 16 with every SQL file of the repository in the order in which they are live. Fictional data only; nothing hosted is contacted. Run as root (it starts the server as the user postgres).
#   testing/v6/p318/pg.sh up <port> [regex of files to leave out]   ·   testing/v6/p318/pg.sh down <port>
set -uo pipefail
APP=$(cd "$(dirname "$0")/../../.." && pwd); PORT=$2; LEAVE=${3:-^$}; B=/usr/lib/postgresql/16/bin; Q="psql -h /tmp -p $PORT -U postgres"; AT=/var/lib/postgresql/p318-$PORT
if [ "$1" = down ]; then (cd / && su postgres -c "$B/pg_ctl -D $AT/data -m fast stop" | tail -1); rm -rf "/var/lib/postgresql/p318-${PORT:?}"; exit; fi
mkdir "$AT" && chown postgres "$AT" || exit 1
(cd / && su postgres -c "$B/initdb -D $AT/data -A trust -U postgres" >/dev/null && su postgres -c "$B/pg_ctl -D $AT/data -o '-p $PORT -k /tmp -c listen_addresses= -c max_connections=200 -c fsync=off' -l $AT/log -w start") | tail -1
$Q -q -f "$APP/testing/v6/w7/stack/boot.sql" 2>&1 | grep ERROR
$Q -q <<'SQL'
create table auth.users(id uuid primary key default gen_random_uuid(), instance_id uuid, aud text, role text, email text unique, encrypted_password text, email_confirmed_at timestamptz, invited_at timestamptz, last_sign_in_at timestamptz, raw_app_meta_data jsonb default '{}', raw_user_meta_data jsonb default '{}', created_at timestamptz default now(), updated_at timestamptz default now(), phone text, is_anonymous boolean not null default false, deleted_at timestamptz, banned_until timestamptz);
create table auth.identities(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade, provider text, provider_id text, identity_data jsonb, created_at timestamptz default now(), updated_at timestamptz default now(), last_sign_in_at timestamptz);
create table auth.sessions(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade, created_at timestamptz default now(), updated_at timestamptz default now(), aal text, not_after timestamptz);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(coalesce(current_setting('request.jwt.claim.sub', true), current_setting('request.jwt.claims', true)::jsonb->>'sub'),'')::uuid $$;
create or replace function auth.role() returns text language sql stable as $$ select current_setting('request.jwt.claim.role', true) $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),''),'{}')::jsonb $$;
create or replace function auth.email() returns text language sql stable as $$ select auth.jwt()->>'email' $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on all functions in schema auth to public;
SQL
# 202612050041 needs pg_net; 1910, 1400 and 1700 must never be applied; 3700 is not live.
n=0; for f in $(ls "$APP"/supabase/migrations/*.sql "$APP"/supabase/candidates/*.sql | awk -F/ '{k=$NF; if (k ~ /^20261223199[178]_/) k="202612249999" k; print k" "$0}' | sort | cut -d' ' -f2); do
  basename "$f" | grep -qE "202612050041|202612231910|202612251400|202612251700|202612253700|$LEAVE" && continue
  e=$($Q -q -v ON_ERROR_STOP=1 -f "$f" 2>&1 | grep ERROR | head -1); [ -z "$e" ] || echo "NOT APPLIED $(basename "$f"): $e"; n=$((n+1)); done; echo "$n SQL files on port $PORT"
