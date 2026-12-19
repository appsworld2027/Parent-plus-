# Q28 lane S run log (Security and role isolation)

- Session: Claude QA | Q28 | Security and role isolation, helper of Q18. Branch `qa/q18-lane-s`.
- Parent branch: `ccr-864109a0-wy4gpp` @ `902c58efa346b1d2f351b92d1a0999a07bc9c710` (starting SHA). Destination: PR/merge into the parent (Q18 integration), then MM/development.
- Purpose: execute owner=Q28 rows (389) of `testing/archive/2026-12-06/Q18-orchestrator/LANE_ROWS.csv`.
- Target commit `605aba0f8dd605a63aef99edbc566c8ca751b9f1`, preview https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app, backend parentplus-dev `zcgcnycnanqkbdlwojln`.
- Started 2026-12-06 04:05 UTC. Run id 0409.

## Progress
- 04:09 preview HTTP 200; landing screen loaded in headless Chrome.
- 04:10 owner X signed up through the preview UI (S-01 checks on the same form); other accounts via the app's own public client (supabase-js `auth.signUp`, publishable key), same request the UI sends.
- 04:15 run-scoped data created in academies X and Y; parent D linked to Ria Test (X) via invite + coach approval; assistant C redeemed an X invite.
- 04:20 probe harness started (5 actors x 45 tables, 10 direct writes, 153 RPCs, storage).
- 04:23 bundle downloaded and grepped; headers captured (evidence/bundle-and-headers.txt).
- 04:25-04:40 auth probe (enumeration, weak password at server, 15 wrong sign-ins, forged JWT, refresh after sign-out).
- Paused at the usage limit; resumed 09:33 UTC on Q18's instruction.
- 09:33-09:38 signed-in probes (owner Y, parent E unlinked, parent D linked to Ria, assistant of X): evidence/probe-signed.json (862 calls).
- 09:34 UI role sessions at 390x844 (owner X with XSS probe student, owner Y, assistant, parent E at /coach, parent D): evidence/ui-roles.json; sign-out check as assistant: evidence/ui-signout-asst.json.
- 09:37 UI enumeration and 35 further wrong sign-ins (50 total): evidence/ui-enum.json.
- 09:38 owner X snapshot after probes, diff explained: evidence/snapshot-diff.txt.
- 09:39 family notices (announcement, cancel) and invite token exposure: evidence/notices-probe.json; misc probes (push SSRF, public page tokens, oversize, self-verify): evidence/misc-probe.json.
- 09:43 all 80 authenticated-readable tables read as anon and four actors: evidence/tables-all-actors.json (no leak).
- Supabase connector (read-only metadata): anon-executable SECURITY DEFINER functions = get_shared_coach_page, submit_visitor_request, coach_private.unshare_page_on_unverify (trigger); all public tables have RLS; anon has no table grants; OpenAPI root refuses the publishable key. Advisors: evidence/supabase-security-advisors.json.
- Spec e2e/qa-hosted/q28-security.spec.ts run on the preview: 4 passed, 1 expected failure (QA-DEF-2803): evidence/q28-spec-run.txt.

## Screens reviewed (REMARKS.csv, 6 categories each)
Coach sign-up; Sign in; Coach Today/Students as owner Y; Coach Students as owner X (XSS probe); Assistant attendance; Workspace after sign-in for a parent account (/coach); Sign out.

## Timings and console
Sign-in to first screen about 6.0 s for each of 5 roles (headless, cloud sandbox). No console errors captured on any visited screen. No failed network calls other than the intended refusals.

## Permission notes
- Accounts other than owner X were created with the app's own public client (`auth.signUp`, publishable key), the same request the UI sends; the run password was kept outside the repository.
- Fixture transport: none. All checks hit the preview and parentplus-dev.
- No load or destructive tests: at most 50 wrong sign-ins on our own account; every write targeted run-scoped data.
- Parent sign-in via the app UI lands in Coach space for accounts created outside "Sign up as a Parent"; parent-side isolation was therefore verified through the public client (RPC and table reads), not through Parent screens.

## Result counts (389 rows)
PASS 214, FAIL 7, BLOCKED 15, NOT APPLICABLE 1, NOT RUN 152 (reasons in results.csv). Defects: QA-DEF-2801 S3, QA-DEF-2802 S2, QA-DEF-2803 S3, QA-DEF-2804 S4. No S1.

## Leftover fictional data
Auth users (cannot be deleted without the service key): qa-q28-0409-asstx@example.test, qa-q28-0409-ownerx@example.test, qa-q28-0409-ownery@example.test, qa-q28-0409-parentd@example.test, qa-q28-0409-parente@example.test, qa-q28-0409-weakpw@example.test (created by the server weak-password check).
Academy X `8aa1141a-fe07-4ac4-9e7a-48c6f71e427b` (QA Q28 Academy X): students Ria Test, Aarav Test, the XSS probe student "Mira Test" (all archived), batch archived, class session d1b45c57-8f12-4f09-b596-04fbb4148e93 cancelled, one fee invoice 32ab932d-0e61-4332-b0b6-89e6e65679b7 with a parent claim, payment settings q28x@okfakebank, trial request, venue note, safety note and card, coach photo object 8aa1141a-fe07-4ac4-9e7a-48c6f71e427b/student/1c41aa40-0054-47fd-a018-1979467e6dfa/187789a2-d660-4131-b6ab-464ac57917ab.png, observation draft, one announcement, one family-thread report (PP-B7560F68). Assistant revoked, pending invite revoked, parent D link disconnected.
Academy Y `766ba7fe-da15-47fa-8e1a-bef964aec55d`: student Kabir Test archived; batch not archivable while its upcoming class exists ("Cancel or complete the upcoming classes of this batch first"); session 6a7c2c03-aad4-4ff9-9c58-a480b87a9cf5, invoice, payment settings, trial, venue note, safety note/card, coach photo 766ba7fe-da15-47fa-8e1a-bef964aec55d/student/980a8dd0-0c05-4b49-937e-f2a5844b2695/6ad78ea4-87be-4e2a-a574-5142c2809541.png.
Families: parent D `41e14e59-2966-49b8-b3a7-5fdb37ff9e41` (child Ria Test), parent E `551b4b9a-2cfb-4d2e-b30f-a1ab536fa182` (child Zoya Test).
Removal: hosted `qa-hosted-write-journeys.yml` cleanup with the service key, run id 0409.
