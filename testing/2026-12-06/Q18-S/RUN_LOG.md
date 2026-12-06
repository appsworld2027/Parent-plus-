# Q28 lane S run log (Security and role isolation)

- Session: Claude QA | Q28 | Security and role isolation, helper of Q18. Branch `qa/q18-lane-s`.
- Parent branch: `ccr-864109a0-wy4gpp` @ `902c58efa346b1d2f351b92d1a0999a07bc9c710` (starting SHA). Destination: PR/merge into the parent (Q18 integration), then MM/development.
- Purpose: execute owner=Q28 rows (389) of `testing/2026-12-06/Q18-orchestrator/LANE_ROWS.csv`.
- Target commit `605aba0f8dd605a63aef99edbc566c8ca751b9f1`, preview https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app, backend parentplus-dev `zcgcnycnanqkbdlwojln`.
- Started 2026-12-06 04:05 UTC. Run id 0409.

## Progress
- 04:09 preview HTTP 200; landing screen loaded in headless Chrome.
- 04:10 owner X signed up through the preview UI (S-01 checks on the same form); other accounts via the app's own public client (supabase-js `auth.signUp`, publishable key), same request the UI sends.
- 04:15 run-scoped data created in academies X and Y; parent D linked to Ria Test (X) via invite + coach approval; assistant C redeemed an X invite.
- 04:20 probe harness started (5 actors x 45 tables, 10 direct writes, 153 RPCs, storage).
