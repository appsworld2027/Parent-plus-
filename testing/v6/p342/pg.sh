#!/usr/bin/env bash
# P342: a disposable PostgreSQL with every SQL file that is live, then the files of V6.6. Fictional data only; nothing hosted is contacted. Run as root.
#   testing/v6/p342/pg.sh up <port> [bin folder of PostgreSQL, default 16]   ·   testing/v6/p342/pg.sh down <port> [bin folder]
# PostgreSQL 17.11, the hosted version: npm i @embedded-postgres/linux-x64@17.11.0-beta.19 in a folder of its own, copy its native/ to /opt/pg17, then /opt/pg17/bin.
set -uo pipefail
APP=$(cd "$(dirname "$0")/../../.." && pwd); PORT=$2; B=${3:-/usr/lib/postgresql/16/bin}; Q="psql -h /tmp -p $PORT -U postgres"; AT=/var/lib/postgresql/p342-$PORT
if [ "$1" = down ]; then (cd / && su postgres -c "$B/pg_ctl -D $AT/data -m fast stop" | tail -1); rm -rf "/var/lib/postgresql/p342-${PORT:?}"; exit; fi
mkdir "$AT" && chown postgres "$AT" || exit 1
(cd / && su postgres -c "$B/initdb -D $AT/data -A trust -U postgres" >/dev/null && su postgres -c "$B/pg_ctl -D $AT/data -o '-p $PORT -k /tmp -c listen_addresses= -c max_connections=200 -c fsync=off' -l $AT/log -w start") | tail -1
# shellcheck disable=SC1090 -- the sign-in and storage tables of P318's script, its lines from "$Q -q -f" to the end of its SQL
. <(sed -n '/^\$Q -q -f/,/^SQL$/p' "$APP/testing/v6/p318/pg.sh")
load() { local e; e=$($Q -q -v ON_ERROR_STOP=1 -f "$1" 2>&1 | grep -E 'ERROR|FATAL' | head -1); [ -z "$e" ] || echo "NOT APPLIED $(basename "$1"): $e"; n=$((n+1)); }
n=0; for f in $(ls "$APP"/supabase/migrations/*.sql "$APP"/supabase/candidates/*.sql | awk -F/ '{k=$NF; if (k ~ /^20261223199[178]_/) k="202612249999" k; print k" "$0}' | sort | cut -d' ' -f2); do basename "$f" | grep -qE "202612050041|202612231910|202612251400|202612251700|^20261228" || load "$f"; done; echo "$n live SQL files on port $PORT"
if [ "${V66:-yes}" = yes ]; then n=0; for f in "$APP"/supabase/candidates/2026122810[0-57]*.sql; do load "$f"; done; echo "$n files of V6.6"; fi
