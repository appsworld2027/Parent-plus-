#!/usr/bin/env bash
# P336: database `qa` (every SQL file, order of testing/v6/w7/stack/up.sh) and `qa_old` (everything before 202612254400), on the running local Postgres at port 55432.
cd "$(dirname "$0")/../../.."; Q="psql -h /tmp -p 55432 -U postgres"; H=testing/v6/w7/stack
for d in qa qa_old; do $Q -qc "drop database if exists $d" 2>/dev/null; done; $Q -qc "create database qa"; q="$Q -d qa -q"
$q -f tests/fixtures/supabase-base.sql 2>&1 | grep ERROR | head -3; $q -f $H/boot.sql 2>&1 | grep ERROR | head -5
load() { local e; e=$($q -v ON_ERROR_STOP=1 -f "$1" 2>&1 | grep ERROR | head -1); [ -z "$e" ] || { echo "$(basename "$1"): $e"; again="$again $1"; }; }
again=; copied=
for f in $(ls supabase/migrations/*.sql supabase/candidates/*.sql | awk -F/ '{k=$NF; if (k ~ /^20261223199[178]_/) k="202612249999" k; print k" "$0}' | sort | cut -d' ' -f2); do b=$(basename $f)
  echo "$b" | grep -qE "202612050041|202612231910|202612251400|202612251700" && continue
  [[ $b == 202612254310* ]] && $q -c "create table if not exists auth.sessions(id uuid primary key, user_id uuid, not_after timestamptz)"
  if [[ -z $copied && $b > 202612254399 && $b != 2026122499* ]]; then for g in $again; do again=; load $g; done; $Q -qc "create database qa_old template qa"; copied=1; fi
  load $f; done
for f in supabase/course-seed/*.sql; do load $f; done
for g in $again; do load $g; done; echo done
