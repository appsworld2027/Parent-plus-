#!/usr/bin/env bash
# Starts the stack that up.sh built, with a database clock that a test can move: testing/v6/w7/stack/week-up.sh <work folder>. The offset in seconds stands in <work folder>/clock ("+0"). Needs `apt-get install faketime`. Fictional data only.
set -euo pipefail
DIR=$(realpath "$1"); LIB=/usr/lib/x86_64-linux-gnu/faketime/libfaketime.so.1; JWT=super-secret-jwt-token-with-at-least-32-characters-long # local dummy, not a secret
D=/var/lib/postgresql/w7clock; [ -f "$D" ] || echo "+0" > "$D"; chmod 666 "$D"; ln -sf "$D" "$DIR/clock" # postgres may not read the work folder
(cd / && su postgres -c "LD_PRELOAD=$LIB FAKETIME_TIMESTAMP_FILE=$D FAKETIME_NO_CACHE=1 FAKETIME_DONT_FAKE_MONOTONIC=1 /usr/lib/postgresql/16/bin/pg_ctl -D $(cat "$DIR/pgdir") -o '-p 55432 -k /tmp -c max_connections=200 -c fsync=off' -l $(dirname "$(cat "$DIR/pgdir")")/log -w start") | tail -1
docker rm -f w7auth >/dev/null 2>&1 || true # a key of 30 days, so that a browser a week ahead does not take it for run out
docker run -d --name w7auth --network host -e GOTRUE_API_HOST=127.0.0.1 -e GOTRUE_API_PORT=9999 -e API_EXTERNAL_URL=http://127.0.0.1:54321/auth/v1 -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_DB_DATABASE_URL=postgres://supabase_auth_admin:x@127.0.0.1:55432/postgres -e GOTRUE_SITE_URL=http://127.0.0.1:18090 -e "GOTRUE_URI_ALLOW_LIST=*" -e GOTRUE_DISABLE_SIGNUP=false \
  -e GOTRUE_JWT_ADMIN_ROLES=service_role -e GOTRUE_JWT_AUD=authenticated -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_JWT_EXP=2592000 -e GOTRUE_JWT_SECRET=$JWT -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true -e GOTRUE_MAILER_AUTOCONFIRM=true -e GOTRUE_RATE_LIMIT_EMAIL_SENT=100000 public.ecr.aws/supabase/gotrue:v2.180.0 >/dev/null
docker start w7rest >/dev/null; mkdir -p "$DIR/run"
for x in serve gate tls; do nohup node "$DIR/$x.mjs" > "$DIR/$x.log" 2>&1 & echo $! > "$DIR/run/$x.pid"; done; sleep 3
for p in 18090 18092; do curl -so /dev/null -w "$p %{http_code}\n" "127.0.0.1:$p"; done; curl -sk -o /dev/null -w 'services %{http_code}\n' https://127.0.0.1:54322/rest/v1/
