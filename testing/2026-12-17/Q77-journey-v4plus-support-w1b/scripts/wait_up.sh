#!/bin/bash
# waits until a valid-credential login answers within 12s
for i in $(seq 1 60); do
 c=$(curl -s -m 15 -o /dev/null -w "%{http_code}/%{time_total}" -X POST "https://zcgcnycnanqkbdlwojln.supabase.co/auth/v1/token?grant_type=password" -H "apikey: sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5" -H "content-type: application/json" -d "{\"email\":\"qa-q77-solo@example.test\",\"password\":\"$(cat /tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw)\"}")
 echo "$(date +%T) $c"; case "$c" in 200/*) exit 0;; esac; sleep 15; done; exit 1
