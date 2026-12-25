#!/usr/bin/env bash
# Lane P307: how the p7* probes are run on the local stack (stack/up.sh). Fictional data only; nothing hosted is contacted.
#   p7-run.sh seed <name>...                          own accounts from sxa_seed.py: /tmp/w7/sxa/<name>.json (one after the other; many at once can answer 502)
#   p7-run.sh probe <seed> <spec> <grep> <log> [port]  port 18092 V6 on real services (default), 18093 V6 off; PART, HALF, WIDE, TAG, DOORS are passed on
#   p7-run.sh old3600                                  takes 202612253600 (blob 09814c7e1) out of name_check again, so that 202612253500 stands
# Before the first run: ln -sfn <work folder> /tmp/w7; mkdir -p /tmp/w7/{sxa/shots,svc,log}; psql: alter system set jit=off; select pg_reload_conf();
# Seeds: p7_rows_seed.py <n> (near<n>a, b, c for p7q-rows), p7_hidden_seed.py <n> (near<n> for p7q-rows and p7y-batch18), p7_near_seed.py <n> (near<n> for p7m-near), swa_seed.py for p7l and "page" of p7u.
# Tables, no browser: p7_own.py, p7_endings.py, p7_shared.py, p7_emphasis.py <label>; the app beside them: W7_BUILD=<checkout> LABEL=<label> npx vitest run --config testing/v6/w7/p7-shared.vitest.mts (or p7-emphasis.vitest.mts) --silent=false
# E-mails (p7n-mail, p7z-reset): node p7_mail.mjs <folder>, and the w7auth container started again with GOTRUE_SMTP_HOST=127.0.0.1, GOTRUE_SMTP_PORT=1025, GOTRUE_SMTP_ADMIN_EMAIL, GOTRUE_SMTP_MAX_FREQUENCY=1s; MAIL=<folder>.
# Admin pages carry the hosted address: serve a copy of the build with public/admin/*.js pointed at https://127.0.0.1:54322, never the build itself.
set -euo pipefail; HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../../.." && pwd); mkdir -p /tmp/w7/log
case "$1" in
  seed) shift; cd "$HERE"; for t in "$@"; do python3 -c "import sys; sys.path.insert(0,'.'); exec(open('sxa_seed.py').read().replace('main.json','$t.json').replace('sxa-','$t-'))" > "/tmp/w7/log/seed-$t.log" 2>&1 && echo "$t ok" || { echo "$t FAILED"; tail -1 "/tmp/w7/log/seed-$t.log"; }; done;;
  probe) cd "$ROOT"; PLAYWRIGHT_BASE_URL="http://127.0.0.1:${6:-18092}" PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium P7="$2" W7_OUT="/tmp/w7/pw-$5" npx playwright test -c testing/v6/w7/playwright.config.ts --trace off --workers=1 --reporter=line "$3" -g "$4" > "/tmp/w7/log/$5.log" 2>&1 || true; grep -E '^>>|Error:| (passed|failed)' "/tmp/w7/log/$5.log";;
  old3600) psql -h /tmp -p 55432 -U postgres -qAt <<'Q'
do $$ declare f text := pg_get_functiondef('coach_private.name_check(text,text[],text[])'::regprocedure); begin execute replace(replace(f,'word_keys || coach_private.name_bases(word_keys) || array(','word_keys || array('),'  ask := coach_private.names_own_ended(ask, others, owns) || coach_private.names_emphasised(said, ask, others, owns) || coach_private.name_twins(said, others, owns);','  ask := ask || coach_private.name_twins(said, others, owns);'); end $$;
select 'name_check '||md5(prosrc)||' (202612253500: d3117fd9da6d84230eb69f9195716f9a)' from pg_proc where proname='name_check' and pronamespace='coach_private'::regnamespace;
Q
  ;;
esac
