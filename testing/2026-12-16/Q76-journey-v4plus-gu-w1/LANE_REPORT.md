# Q76 lane report: Guest, V4+ (J-GU-1, J-GU-6, J-GU-9), build 2182887143

Run 16-17 Dec 2026. Rows: 51 (PASS 43, FAIL 5, NOT RUN 2, NOT APPLICABLE 1, BLOCKED 0). Files: RESULTS.csv, DEFECT_DRAFTS.csv, evidence/, scripts/.

## How it ran
- Own accounts: qa-q76-coach, qa-q76-coachb, qa-q76-guest (@example.test). Coach A: academy, page published with slug qa76-art-studio, programmes, a batch with 2 upcoming sessions, FAQ answers (fees, bring), flag on via own coach_persona.prefs.space. SQL writes were limited to own rows: provider_profiles verified (own two coaches), coach_persona, one batch and two class_sessions in own academy.
- Hosted preview (dpl_8fayTJ...) was used for server head, REST and the flag-off view. Because the preview build has the guest flag off, the V4+ guest UI was exercised on a local export of the same product code (git diff of src, supabase, api vs 2182887143 is empty) built with EXPO_PUBLIC_PERSONALISED_SPACE=on, served locally, talking to the real parentplus-dev backend. Rows are labelled with the surface.
- Expected results were written in the scripts before each run. FAILs were re-run once (R01 to R15, R07 to R14, R04 to R14): all reproduced.

## Findings (drafts in DEFECT_DRAFTS.csv)
- DD-01 S2: the hosted preview does not serve the V4+ guest page; guests cannot carry the per-coach flag.
- DD-02 S3: client JS flips robots to index,follow for slug pages, against D-V4P-03 default and the server head (links to R-052).
- DD-03 S4: seats FAQ answer repeats the class per session.
- DD-04 S4 / DD-05 S4: markup accepted in about text (inert); publish accepts a coach without a provider row (guests still see nothing).
No privacy or money defect found: anon cannot read any coach table or coach-only RPC, public payload has no token/uid/phone, unknown or malformed refs return null, unpublish takes the slug, token, FAQ, batches, enquiry and view counting down at once, FAQ phone/address and injection questions leak nothing, private photo bucket not listable.

## Not covered / limits
- QR scan (9.09, 9.10) NOT RUN: poster generation is coach-side studio; 10.02 has no definition (NOT APPLICABLE). Real WhatsApp/crawler preview NOT RUN (no real channels).
- Preview flag-on guest UI could not be tested on the hosted build (DD-01); local export is a proxy, with no Vercel head function, so server head was checked on the preview separately.
- Only 390px viewport and Chromium; no axe run, no Hindi, no slow-network profile. Rate limiting on slug guessing not present (observed, S4 note on R09). Consent is client-side only, per recorded decision D-V4P-L10-04 (R13 PASS against decision, legal review still founder-owned).
- A FAQ "address" question answers with the public area (maps to the where intent), which is by design.
- Known defects not re-reported: none overlapped; R-052 referenced by DD-02. Fictional test data left in place.
