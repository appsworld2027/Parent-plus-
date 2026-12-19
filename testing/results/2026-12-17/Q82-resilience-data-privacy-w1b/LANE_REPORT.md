# Q82 lane report (resilience, data, privacy NF), target cfd8cd03, 17 Dec 2026

Ran: NF-33 (hosted vs repo migrations, FAIL, 2 drift findings), NF-32 signed-out static scan (PASS), pre-auth parts of NF-19/20/22/23 (offline sign-in message, double-click sign-up, reload).
Did not run: NF-19 to NF-25 signed-in parts and NF-32 signed-in part: BLOCKED(backend). From about 08:52 to 09:40 UTC parentplus-dev PostgREST timed out on every call (25 s), auth signup returned 504 after 36 to 57 s, sign-in worked only for failed credentials, Supabase MCP SQL timed out intermittently. qa-q82-coach and qa-q82-parent could not be created (signups may or may not have partially landed; sign-in with them returned invalid credentials). Re-run needed when the backend is healthy; scripts/lib.js and pre.js are ready to reuse.
Coverage: 15 rows: PASS 4, FAIL 1, BLOCKED 7 (plus 3 partial pre-auth PASS counted above). Honest limit: pre-auth tests ran against a failing backend, so the pending-state UI was not verified.
Observed outage itself is worth the build team's attention (signup trigger or DB saturation on parentplus-dev); not filed as a product defect.
Known defects referenced, not re-reported: QA-DEF-6323, 6331, 6337, 1101 (2.5 MB single bundle seen again).
