#!/bin/bash
for i in $(seq 1 40); do
 a=$(curl -s -m 30 -o /dev/null -w "%{http_code}/%{time_total}" -X POST "https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/rpc/record_page_event_by_ref" -H "apikey: sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5" -H "content-type: application/json" -d '{"p_ref":"qa-q77-none","p_kind":"view"}')
 echo "$(date +%T) rest $a"; sleep 20; done
