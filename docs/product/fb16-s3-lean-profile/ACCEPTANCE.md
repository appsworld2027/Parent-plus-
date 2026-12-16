# FB16 S3: lean profile and first-run setup (CP-A5, CP-A6, CP-B1, CP-A2 reopen)

Status: AI-drafted, **not separately approved**. Parent `v4plus/fb16-integration` (start SHA 37ce9a34), branch `v4plus/fb16-s3`, destination the same parent. Source: `docs/product/fb16-account-setup/ACCEPTANCE.md` section 3 (stage S3). Personas: HT and AO.

PR 1 (#592) = pure rules in `src/onboarding/profile.ts`. PR 2 = form (`src/onboarding/ProfileFields.tsx`, the AcademySetup block of `AuthGate.tsx`, `location.ts`). PR 3 = additive SQL candidate `supabase/candidates/202612161100_fb16_s3_coach_profile.sql` (table `coach_profile`, function `save_coach_profile`, owner-only RLS, rollback header), validated on a disposable database, applied by P210 only.

Decisions (AI, reversible): class name is stored on the profile (`class_name`) and the batch name creates the first batch through the existing `saveBatch` (fee 0, failure non-blocking); the form keeps the labels "Your name", "Academy name" and the button "Create my workspace"; until the candidate is applied the setup still completes (missing function PGRST202/42883 tolerated); `save_coach_profile` is SECURITY INVOKER with no email gate, like `create_academy` (DEBT-21).

| ID | Criterion | Test | PR |
|---|---|---|---|
| FB16-S3-01 | Name required; gender M or F required (anything else refused); the form states what gender is used for. | tests/setupProfile.test.ts | 1 |
| FB16-S3-02 | Expertise is multi-select from the curriculum pack labels (never "general"); at least one; unknown codes refused. | tests/setupProfile.test.ts | 1 |
| FB16-S3-03 | Phone optional; blank, 10 digits and +91 forms accepted and stored as 10 digits; anything else refused. | tests/setupProfile.test.ts | 1 |
| FB16-S3-04 | Location is fetched only after the user taps to allow it; denied or unavailable never blocks save. | tests/component/AuthGate.fb16s3.test.tsx | 2 |
| FB16-S3-05 | No time zone or currency anywhere in the profile (IST and INR defaults). | tests/setupProfile.test.ts | 1 |
| FB16-S3-06 | Class name and batch name are separate fields, suggested from expertise, age band and schedule, editable before saving. | tests/setupProfile.test.ts, tests/component/AuthGate.fb16s3.test.tsx | 1, 2 |
| FB16-S3-07 | A known user reopens at the first incomplete step and is never asked to sign in or start again. Wired (PR 2): the profile is saved before the workspace; if a saved `coach_profile` exists and no workspace, setup shows only the workspace step ("Your profile is saved. One more step"). Class step and Home are already dynamic by journey (unchanged). | tests/setupProfile.test.ts, tests/component/AuthGate.fb16s3.test.tsx | 1, 2 |
| FB16-S3-08 | Identity set up by someone else is stored unconfirmed and used privately until its owner confirms (data model only; S4 owns the flow). | tests/v4plus/fb16-s3-coach-profile-db.test.ts | 3 |
| FB16-S3-09 | A failed save keeps entries and shows a message; fields have labels; empty and error states shown. | tests/component/AuthGate.fb16s3.test.tsx | 2 |

Decisions (reversible, recorded): gender note wording and the 10-digit Indian mobile rule are AI-drafted. Expertise labels come from `PACK_MANIFESTS`. DPDP note: only necessary data is asked and the form says why.
**Locked spec for P210 (contract PR, never touched here):** `e2e/acceptance/login-academy-isolation.spec.ts` (lines about 55-63, 120, 138-139) fills only "Your name" and "Academy name" and expects the workspace to be created. Gender (M or F) and one expertise are now required (founder FB16), so that flow needs two extra clicks (radio F, checkbox Drawing). `e2e/auth.spec.ts` and `e2e/support/backend.ts` (not locked) were updated here.
