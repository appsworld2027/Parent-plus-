#!/usr/bin/env bash
# Starts the local test stack: a new Postgres with every SQL file, sign-in, REST, the gateway and the built app. Fictional data only; nothing hosted is contacted.
#   testing/v6/w7/stack/up.sh <checkout to build> <work folder> [SQL files to leave out, as a regex]
# Then: V6 on fixtures http://127.0.0.1:18090 · V6 on the real local services :18092 · V6 off :18093. Stop with: testing/v6/w7/stack/up.sh down <work folder>
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); PGBIN=/usr/lib/postgresql/16/bin; Q="psql -h /tmp -p 55432 -U postgres"; JWT=super-secret-jwt-token-with-at-least-32-characters-long # local dummy, not a secret
stop() { for f in "$1"/run/*.pid; do [ -f "$f" ] && { kill "$(cat "$f")" 2>/dev/null || true; rm "$f"; }; done; docker stop w7auth w7rest >/dev/null 2>&1 || true; local d; d=$(cat "$1/pgdir"); (cd / && su postgres -c "$PGBIN/pg_ctl -D $d -m fast stop") | tail -1; }
if [ "$1" = down ]; then stop "$(realpath "$2")"; exit; fi
APP=$(realpath "$1"); mkdir -p "$2"; DIR=$(realpath "$2"); LEAVE=${3:-^$}; mkdir -p "$DIR/run"
docker info >/dev/null 2>&1 || { nohup dockerd > "$DIR/dockerd.log" 2>&1 & sleep 8; }
PG=$(mktemp -d /var/lib/postgresql/w7XXXX); chown postgres "$PG"; echo "$PG/data" > "$DIR/pgdir" # outside the work folder: postgres may not read that one
(cd / && su postgres -c "$PGBIN/initdb -D $PG/data -A trust -U postgres" >/dev/null && su postgres -c "$PGBIN/pg_ctl -D $PG/data -o '-p 55432 -k /tmp -c max_connections=200 -c fsync=off' -l $PG/log -w start") | tail -1
$Q -q -v ON_ERROR_STOP=1 -f "$HERE/boot.sql" 2>&1 | grep ERROR || true
docker start w7auth >/dev/null 2>&1 || docker run -d --name w7auth --network host -e GOTRUE_API_HOST=127.0.0.1 -e GOTRUE_API_PORT=9999 -e API_EXTERNAL_URL=http://127.0.0.1:54321/auth/v1 -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_DB_DATABASE_URL=postgres://supabase_auth_admin:x@127.0.0.1:55432/postgres \
  -e GOTRUE_SITE_URL=http://127.0.0.1:18090 -e "GOTRUE_URI_ALLOW_LIST=*" -e GOTRUE_DISABLE_SIGNUP=false -e GOTRUE_JWT_ADMIN_ROLES=service_role -e GOTRUE_JWT_AUD=authenticated -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_JWT_EXP=3600 -e GOTRUE_JWT_SECRET=$JWT \
  -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true -e GOTRUE_MAILER_AUTOCONFIRM=true -e GOTRUE_RATE_LIMIT_EMAIL_SENT=100000 public.ecr.aws/supabase/gotrue:v2.180.0 >/dev/null
for _ in $(seq 30); do curl -sf 127.0.0.1:9999/health >/dev/null && break; sleep 1; done
n=0; for f in $(ls "$APP"/supabase/migrations/*.sql "$APP"/supabase/candidates/*.sql | awk -F/ '{k=$NF; if (k ~ /^20261223199[178]_/) k="202612249999" k; print k" "$0}' | sort | cut -d' ' -f2) $(ls "$APP"/supabase/course-seed/*.sql 2>/dev/null); do
  # 202612050041 needs pg_net; 202612231910, and 202612251400 and 1700 (replaced by 202612252300), must never be applied.
  if basename "$f" | grep -qE "202612050041|202612231910|202612251400|202612251700|$LEAVE"; then echo "left out: $(basename "$f")"; continue; fi
  e=$($Q -q -v ON_ERROR_STOP=1 -f "$f" 2>&1 | grep ERROR | head -1 || true); [ -z "$e" ] || again="${again:-} $f"; n=$((n+1)); done
# 202612231991, 1997 and 1998 need 202612232120, so they load after it and before 202612250000 (sort key above).
# Never let a names file run in this second try: it would put old functions over those of 202612252300 (found 24 Dec).
for f in ${again:-}; do e=$($Q -q -v ON_ERROR_STOP=1 -f "$f" 2>&1 | grep ERROR | head -1 || true); echo "second try $(basename "$f"): ${e:-applied}"; done; echo "$n SQL files"
docker start w7rest >/dev/null 2>&1 || docker run -d --name w7rest --network host -e PGRST_DB_URI=postgres://authenticator:x@127.0.0.1:55432/postgres -e PGRST_DB_SCHEMAS=public -e PGRST_DB_EXTRA_SEARCH_PATH=public,extensions -e PGRST_DB_ANON_ROLE=anon -e PGRST_JWT_SECRET=$JWT -e PGRST_SERVER_PORT=3300 -e PGRST_DB_MAX_ROWS=1000 -e PGRST_DB_POOL=40 public.ecr.aws/supabase/postgrest:v13.0.7 >/dev/null
$Q -qc "notify pgrst,'reload schema'"
build() { mkdir -p "$DIR/tmp-$1"; (cd "$APP" && TMPDIR="$DIR/tmp-$1" EXPO_NO_TELEMETRY=1 EXPO_NO_DOTENV=1 CI=1 EXPO_PUBLIC_APP_ENV=test EXPO_PUBLIC_DEV_PREVIEW=1 EXPO_PUBLIC_ENABLE_PARENT_ATTENDANCE=true EXPO_PUBLIC_PERSONALISED_SPACE=on EXPO_PUBLIC_GOOGLE_AUTH=on EXPO_PUBLIC_COACH_V6="$1" \
  EXPO_PUBLIC_SUPABASE_URL=https://example.supabase.co EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_example_public_test_key npx expo export --platform web --output-dir "$DIR/$1" > "$DIR/$1.log" 2>&1) || { tail -5 "$DIR/$1.log"; return 1; }
  rm -rf "${DIR:?}/real-$1"; cp -r "$DIR/$1" "$DIR/real-$1"; sed -i 's#https://example.supabase.co#https://127.0.0.1:54322#g' "$DIR/real-$1"/_expo/static/js/web/*.js; }
build on & A=$!; build off & B=$!; wait $A; wait $B
[ -f "$DIR/k.pem" ] || openssl req -x509 -newkey rsa:2048 -nodes -keyout "$DIR/k.pem" -out "$DIR/c.pem" -days 30 -subj /CN=127.0.0.1 -addext "subjectAltName=IP:127.0.0.1" 2>/dev/null
cp "$HERE/gate.mjs" "$DIR/gate.mjs"; sed -E "s#/tmp/claude-0/[^']*/scratchpad/?#$DIR/#" "$HERE/tls.mjs" > "$DIR/tls.mjs"
sed -E "s#/tmp/claude-0/[^']*/scratchpad/?#$DIR#g; s#for\(const \[d,p\] of \[.*\]\]\)#for(const [d,p] of [['on',18090],['real-on',18092],['real-off',18093]])#" "$HERE/serve.mjs" > "$DIR/serve.mjs"
for x in serve gate tls; do nohup node "$DIR/$x.mjs" > "$DIR/$x.log" 2>&1 & echo $! > "$DIR/run/$x.pid"; done; sleep 3
for p in 18090 18092 18093; do curl -so /dev/null -w "$p %{http_code}\n" "127.0.0.1:$p"; done; curl -sk -o /dev/null -w 'services %{http_code}\n' https://127.0.0.1:54322/rest/v1/
