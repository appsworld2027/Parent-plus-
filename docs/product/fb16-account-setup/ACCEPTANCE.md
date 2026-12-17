# FB16: Founder review of Account and setup, Profile, page and discovery (16 Dec 2026)

Status: contract written by AI (Maya, AI PM) from the founder's row-by-row review of the Coach Plus feature matrix (13 rows, CP-A1 to CP-A7 and CP-B1 to CP-B6) and eight answers the founder gave in chat on 16 Dec 2026. The decisions in section 2 are **founder decisions**. The staging in section 3 and the acceptance wording are AI-drafted and **not separately approved**.

Personas: **HT** home tutor (independent), **AC** academy-employed coach, **AO** academy owner.

## 1. What the founder asked for (by row)
| Row | Founder note (summary) |
|---|---|
| CP-A1 | Test emails allowed without an email check until launch. Drop the 15-character rule; a low minimum and no other rules for now. Add sign-up and sign-in with Google and Apple. |
| CP-A2 | Email verification, resend limit and links only in production, never in dev. Never ask a known user to sign in again: reopen at the last screen or the next onboarding step; Home is dynamic by journey. Deep links (SMS, notification) open in the app on the registered device; on a new device send the user to the Play Store or App Store first. |
| CP-A3 | Password recovery by OTP to the registered email or phone. |
| CP-A4 | No session expiry on mobile (primarily a mobile app). On web, for testing, no expiry and a simple Sign out in the menu. |
| CP-A5 | After sign-up, HT and AO get a short profile: name, gender (M or F only, required), expertise (multi-select, credible list). Class name and batch name are separate, suggested by the system, editable before saving. HT needs no review. AO may want AC input. AC can set up classes for an academy; if the academy is on Coach Plus the class needs one round of AO approval, auto-approved after 24 hours, and the AC is never blocked. AO approval shows likely duplicates intelligently, then merges with a simple confirmation to both. AO can invite a coach with or without a class. |
| CP-A6 | Do not ask for or show time zone and currency; default IST and INR, later from location. Profile and class changes made by one side reach the academy (or coach) with a notice and confirmation. |
| CP-A7 | Every user gets their own academy in the backend, presented as their "teaching business profile". |
| CP-B1 | Every persona sets up their own profile; AO may set up a coach's profile, which the coach confirms if on Coach Plus. AO uses their version meanwhile. Identity set up by someone else is used privately until its owner confirms; only then may it be shared or used to communicate. Lean profile: name, gender (required), expertise, phone (optional), location fetched with permission. |
| CP-B2 | Question: what is verification? (answered in chat; see D3) |
| CP-B3 | Question: what listing? AC may preview and publish too, with AO review; if the academy is not on Coach Plus the AC publishes like an HT, without the academy name until verified. |
| CP-B4 | HT venue = society and wing or building; flat number may be collected, never shown publicly. AC and AO can set seats and venue, and enter students; student details are never published without parent consent. |
| CP-B5 | Everyone can share. An AC shares only classes they teach, spotlighting themselves, never advertising the academy without consent. HT and AO pages highlight the coach and the academy. |
| CP-B6 | An AC can request that the page is turned off; if the academy does not respond, the AC's details are removed while the page stays on. |

## 2. Founder decisions (16 Dec 2026, chat)
| ID | Decision |
|---|---|
| FB16-D1 | **Every coach owns a space.** Each coach has their own workspace (shown as "teaching business profile"); an academy links to coaches; details shared between them need confirmation. Replaces the AC-as-staff-only model, built in stages. |
| FB16-D2 | **Minimum password 6 characters** (the lowest the login service accepts); leaked-password check stays off until launch (DEBT-21). |
| FB16-D3 | **Coach verification parked** until a public directory exists; code kept. |
| FB16-D4 | **One coach page.** The separate provider listing is merged into the coach page (My Class Page now, the V4+ personal page behind the flag). |
| FB16-D5 | **No verification gate on publishing** a coach page while verification is parked. |
| FB16-D6 | **The academy owner** confirms that an AC teaches at the academy; only then does the academy name show on the AC's page. |
| FB16-D7 | **Late join:** an AC's class for an academy not yet on Coach Plus stays in the coach's space; when the academy joins, the owner sees it as "possibly yours" and confirms or merges it with a duplicate. |
| FB16-D8 | **Same rule for AC edits to academy data** (students, seats, venue): applies at once for the coach's own use, the owner gets a simple confirmation, auto-approved after 24 hours. |
Gender: built as asked (M or F, required). AI note, not a blocker: the DPDP Act expects only necessary data; the form says what gender is used for.

## 3. Stages (AI-drafted; each stage is its own PR into `v4plus/development`)
| Stage | Scope | Needs |
|---|---|---|
| S1 (this PR) | A1 client minimum 6 characters and copy; A6 no time zone or currency on workspace setup; B3/D4 listing merged: no Listing menu row, the page screen opens on My Class Page, the parked listing does not load. | None. Locked acceptance tests that pin the old rules change only through a separate founder-requested contract PR (`ai:contract`). |
| S2 | D3/D5: hide verification from coaches ("Profile" instead of "Profile and verification"); publish and public read of the coach page no longer require a verified profile (SECURITY DEFINER functions replaced additively on `parentplus-dev`, C2/C9 tests for the fail-closed paths). | Hosted change on dev (AI, routine). |
| S3 | A5/B1 lean profile and first-run: name, gender (M/F, required), expertise multi-select from the curriculum packs, phone optional, location with permission; suggested class and batch names, editable; A2 reopen at the last screen or next onboarding step. | None. |
| S4 | D1, D6, D7, D8 and A5 #4-6, B1 identity confirmation, B4-B6: coach-owned spaces, academy links, AC changes with owner confirmation and 24-hour auto-approval, duplicate hints, invite with or without a class, AC page spotlight rules and turn-off request. | Architecture design first (data model, RLS, migration of existing staff coaches). |
| S5 | A1 Google and Apple sign-in; A3 OTP recovery by email (phone OTP needs paid SMS: not built, no budget); A4 sessions without expiry and Sign out in the menu; A2 deep links and store redirect; production-only email confirmation (DEBT-21 at launch). | Founder: Google OAuth client and Apple Developer account, keys entered by the founder in Supabase. |

## 4. Acceptance criteria for S1
| ID | Criterion | Test |
|---|---|---|
| FB16-S1-01 | Sign-up and new-password forms refuse a password under 6 characters with "Choose a password with at least 6 characters." and accept exactly 6; the 72-byte limit and the match check are unchanged. | `tests/auth.test.ts`; `testing/v4/unit/auth/S-01-signup-password.test.ts`; `testing/v4/unit/g1-scenarios.test.ts` |
| FB16-S1-02 | The sign-up, new-password and Settings hints say "Use at least 6 characters." and never "15 characters". | `tests/component/AuthGate.p101.test.tsx` |
| FB16-S1-03 | Workspace setup shows no time zone or currency; the workspace is still created with IST and INR (database defaults, unchanged). | `tests/component/AuthGate.p101.test.tsx` |
| FB16-S1-04 | No role sees a Listing row in the menu; My Class Page stays under New in v3 for the owner. | `tests/menuRows.test.ts` |
| FB16-S1-05 | The page screen opens on My Class Page by default, with no "Back to listing" and no listing load. | `tests/component/ClassPageSection.test.tsx` |
| FB16-S1-06 | Opening the page screen follows the My Class Page permission (owner yes, staff coach no). | `tests/component/role-navigation.test.tsx` |

## 5. Not in S1 and known gaps
- The login service still enforces its own minimum on `parentplus-dev` until the founder sets "Minimum password length" to 6 in Supabase Auth (no connected tool can change it). Until then a 6-to-14-character password passes the app and is refused by the service with M05.
- Locked acceptance specs `e2e/acceptance/login-*.spec.ts` and `provider-listing-publish.spec.ts` still pin the 15-character rule and the listing; they change only in the founder-requested contract PR.
- Verification still gates page publishing until S2.

## 6. S4 design decisions (16 Dec 2026, S4 lane; PROVISIONAL, AI-drafted, not separately approved; options in S4-DESIGN.md section 7)
- S4-D1 A: a space is the existing `academies` row (label "teaching business profile"). S4-D2 A: the academy space is system of record, the coach sees an overlay.
- S4-D3 A: 24 h auto-approval is evaluated lazily (settle on read/write), no scheduled task. S4-D4 A: duplicates are hints, the owner merges, the dropped class is archived with a pointer, never auto-merged.
- S4-D5 A: academy name on an AC page only when the link is active and the owner turned it on (default off). S4-D6 A: turn-off request lapses after 24 h; AC details removed, page stays.
- S4-D7 A: identity set up by someone else stays private to them until the owner confirms; never auto-approved. S4-D8 A: flat number in a separate owner-only table. S4-D9 A: "possibly yours" only after an active link, tagged classes, four fields. S4-D10 A: Admin role unchanged.

## 7. Acceptance criteria for S4a (spaces; AI-drafted, not separately approved)
| ID | Criterion | Test |
|---|---|---|
| FB16-S4a-01 | `ensure_my_space` gives a signed-in user their own space once (idempotent), default name "My teaching space"; refuses no sign-in, anonymous accounts and names over 100 characters; anon role cannot execute. | `tests/fb16-s4a-spaces-candidate.test.ts` |
| FB16-S4a-04 | Both functions also refuse (write) or return nothing (read) for an account whose email is not confirmed, as `create_academy` does (QA #590). | `tests/fb16-s4a-spaces-candidate.test.ts` |
| FB16-S4a-02 | `my_spaces` lists the own space first, then active admin or coach grants, with the caller's role; a stranger, an anonymous account, a revoked coach and the anon role get nothing. | `tests/fb16-s4a-spaces-candidate.test.ts` |
| FB16-S4a-03 | The client reader drops malformed rows and unknown roles, picks the remembered space, else the own space, else the first, and throws on a database error. The label is "Teaching business profile". | `tests/fb16-s4a-spaces.test.ts` |
Not in S4a (design 6, S4-D1): no app screen changes. Wiring the shell to `my_spaces` and the space switcher ship with S4b, because creating an own space for a staff coach today would change what they see first. Candidate `202612161010_fb16_spaces.sql` is NOT APPLIED to any hosted database.
- S4-D11 A: time is a parameter of pure helpers, no GUC. S4-D12 A: pure time filter on public and parent reads plus fail-soft POST settle. S4-D13 A: guardian phone edits excluded from auto-approval. S4-D14 A: academy name added at read time, not in the snapshot. S4-D15 A: invites expire in 14 days and are purged; candidates from 202612161010 (QA review of #586, 16 Dec).

## 8. Acceptance criteria for S4b (links and invites; AI-drafted, not separately approved)
| ID | Criterion | Test |
|---|---|---|
| FB16-S4b-01 | Existing active coach grants are backfilled as active links confirmed by the owner (admins get none); new grants (`grant_staff_role`, invite accept) create a link and `revoke_staff_role` ends it. Nothing existing is edited or deleted. | `tests/fb16-s4b-links-candidate.test.ts` |
| FB16-S4b-02 | Only the owner creates an invite, with or without a class; only the SHA-256 is stored; max 20 open; expiry 14 days; profile limited to name, gender M or F, expertise (max 10), phone. Coach, admin, stranger, unconfirmed, anonymous, signed-out and the anon role are refused. | same |
| FB16-S4b-03 | The invitee previews the academy, class and proposed profile; accept creates the grant (assigned class or none) and the link with the coach's own space; invalid, used, expired, revoked tokens, the owner and an academy admin all get the same "Invite not available". | same |
| FB16-S4b-04 | The proposed profile (third-party data, B1) is nulled on accept, decline, revoke and expiry; the owner's invite list never contains a token or hash. | same |
| FB16-S4b-05 | Only the owner and the coach read a link; either may end it (revoking the grant); a stranger, unconfirmed account or another academy's owner cannot. | same |
| FB16-S4b-07 | An invite made for an email works only for the account with that email (preview, accept, decline; same neutral message for others); an invite without an email is a bearer link. A profile with no name or a JSON null field is refused (QA #601; S4-D17). | `tests/fb16-s4b-links-candidate.test.ts` |
| FB16-S4b-06 | Client: invite token parsed only as 64 hex from `?coach_invite=`; profile rules mirror the database; service calls fail closed with one safe message. | `tests/fb16-s4b-links.test.ts` |
Not in this PR (S4b-UI, next): the owner's "Invite a coach" card, the invite accept screen, the space switcher and shell wiring to `my_spaces` / `my_academy_links`. Candidate `202612161020_fb16_links_invites.sql` is NOT APPLIED.

## 9. Acceptance criteria for S4c (confirmed changes and 24 h auto-approval; AI-drafted, not separately approved)
| ID | Criterion | Test |
|---|---|---|
| FB16-S4c-01 | An assigned coach may propose a change to their class (name, room, seats), a child of their class (name, age) or that child's guardian phone; unassigned items, other academies, the owner, admins, strangers, unconfirmed, anonymous and anon callers are refused; only listed fields with valid values; a newer proposal for the same item withdraws the older. Nothing applies yet. | `tests/fb16-s4c-changes-candidate.test.ts` |
| FB16-S4c-02 | Only the academy owner decides; a coach (including the proposer), admin, stranger, unconfirmed or anonymous cannot; approve applies the patch, reject keeps the base; a decided change cannot be decided again. | same |
| FB16-S4c-03 | By time: `change_status` is `approved` exactly at 24 hours, never before; settlement at 23:59 does nothing and at 24:01 applies; reads (owner, coach) settle through the VOLATILE POST wrapper; no clock setting exists. | same |
| FB16-S4c-04 | Guardian phone is exempt from auto-approval and applies only after the owner confirms. An owner edit made after the proposal wins: the stale change is superseded. | same |
| FB16-S4c-05 | A new class applies at once for the coach and is archived (removed from the coach) if the owner rejects; with no answer it stays after 24 hours (S4-D16). | same |
| FB16-S4c-06 | The owner sees every change of the academy, a coach only their own, others nothing; the table has no direct access. | same |
| FB16-S4c-08 | A coach whose access ends has their open updates withdrawn at once (trigger) and a change is applied only while its proposer holds an active coach grant (QA #604). | `tests/fb16-s4c-changes-candidate.test.ts` |
| FB16-S4c-09 | The owner's late tap on a change that is already due by time settles it as the 24-hour rule says (never rejects it); the verified-email rule is pinned for a coach grant on an unconfirmed account (propose, list, settle). | same |
| FB16-S5-MENU | A top-level Sign out sits at the foot of the main menu under Account (web and mobile), signs out this device, keeps the unsent-draft warning, shows Return to sign in in preview mode; no menu row is added; Settings and account keeps its Sign out. | `tests/component/MenuSignOut.test.tsx`, `tests/menuRows.test.ts` |
| FB16-S4c-10 | Class-access re-check (P232, independent review): at owner confirm AND at 24-hour auto-approve the proposer must still hold the coach grant, an active academy link and the class (or the child's or guardian's class); otherwise the change is withdrawn, never applied. Also at propose time (ended link refused). Same re-check for an invite whose class was archived after sending (`accept_coach_invite`) and for `confirm_merge` (both classes still open). | `tests/fb16-s4c-changes-candidate.test.ts`, `fb16-s4b-links-candidate.test.ts`, `fb16-s4d-duplicates-candidate.test.ts` |
| FB16-S4c-07 | Client: the 24-hour rule and patch checks mirror the database; the coach overlay copies base rows and applies only their own open updates; service calls fail closed. | `tests/fb16-s4c-changes.test.ts` |
S4-D16 (PROVISIONAL): a new class applies immediately (the coach is never blocked, A5 #4) and is archived on rejection; updates and guardian phone wait as a patch. Enrolment add/remove and academy-side notice delivery are not in S4c (notice surface + UI arrive with S4b-UI/S4c-UI). Candidate `202612161030_fb16_pending_changes.sql` is NOT APPLIED.

## 12. Acceptance criteria for S4d (duplicate hints, class claims, late join, merge; AI-drafted, not separately approved)
| ID | Criterion | Test |
|---|---|---|
| FB16-S4d-01 | `duplicate_hints` (owner only) scores pairs: same normalized name +2, same weekday and start within 15 minutes +2, same room +1, same teacher +1; shown at 3 or more; reading hints changes nothing (never an automatic merge). Coach, stranger, other owner, unconfirmed, anonymous and the anon role are refused. | `tests/fb16-s4d-duplicates-candidate.test.ts` |
| FB16-S4d-02 | `claim_class` is the coach's explicit act, by academy id: allowed only for the coach's own class and an academy they have an active link to; never into the own space, never by name; a double claim is refused; the coach can withdraw. | same |
| FB16-S4d-03 | "Possibly yours" (`possible_claims`, owner only) returns exactly four things per claim (name, schedule, venue, seats) plus the claim id, only while the link is active; an unlinked owner with the same academy name sees nothing and no claim row. | same |
| FB16-S4d-04 | The owner confirms or dismisses a claim; nobody else can. A claimed class is also scored against academy classes as a hint, without the coach's class id. | same |
| FB16-S4d-05 | `merge_batches` is non-destructive: inside one academy the owner merges at once (dropped class archived with `merged_into`, students enrolled in the kept class, assigned coaches follow, sessions and history stay). For a claimed coach class the owner proposes and the coach confirms (`confirm_merge`); nothing changes before that and no child data crosses spaces. Only the two sides see the merge. | same |
| FB16-S4d-06 | Client: name normalisation and scoring mirror the database; hints under 3 and malformed rows are dropped; service calls fail closed with one safe message. | `tests/fb16-s4d-duplicates.test.ts` |
| FB16-S4d-07 | A claim never outlives the link (QA #610): ending the link dismisses the coach's open claims and cancels their pending merges; hints, `merge_batches` and `confirm_merge` also require an active link; a merge cannot be opened on a class claimed for another academy; a coach cannot tag another academy's class by id; unconfirmed owners get nothing; hints skip pairs with no shared name, room or teacher before any schedule work and compare at most 300 classes. | same |
S4-D17b (PROVISIONAL): within one academy the owner's merge applies at once and the coach follows the kept class; the "confirmation to both" is a real two-sided step for a claimed coach class (owner proposes, coach confirms), because the owner may never archive a coach's own space alone. In-app notices and screens arrive with S4b-UI/S4c-UI. Candidate `202612161040_fb16_duplicates_claims.sql` is NOT APPLIED.
## 11. Acceptance criteria for S4e (page spotlight, turn-off request, venue; AI-drafted, not separately approved)
| ID | Criterion | Test |
|---|---|---|
| FB16-S4e-01 | The academy name is added to an Associate Coach's page AT READ TIME (`coach_private.page_academy`) by `public_coach_page_v2`, `get_shared_coach_page` and `get_my_coach_page` (one added key `academy`); never stored in the snapshot; shown only for an active link with the owner's switch on (default off); withdrawal (switch off, link ended) takes effect on the next read without republishing. | `tests/fb16-s4e-page-venue-candidate.test.ts` |
| FB16-S4e-02 | Only the academy owner switches it (`set_show_academy`); coach, stranger, other owner, unconfirmed, anonymous and the anon role are refused. | same |
| FB16-S4e-03 | Spotlight: the AC page never carries the academy's classes, other people or any learner name. | same |
| FB16-S4e-04 | Turn-off request: only the AC of an active link asks (`request_turnoff`); only the owner answers (`decide_turnoff`); accept removes the details and the owner cannot switch them back on; decline keeps them; with no answer, the AC's details are removed at exactly 24 hours (read-time, 23:59 shown, 24:01 gone) and the page stays on; `settle_my_turnoffs` writes the lapse and never fails a caller. | same |
| FB16-S4e-05 | Venue: society and wing (100 characters) are columns on the class; the flat number lives in the owner-only `batch_venue_private`; no function reads that table and the flat never reaches a page or class read. | same |
| FB16-S4e-06 | Client: the 24 hour rule and the name rule mirror the database; the page key is read defensively; service calls fail closed. | `tests/fb16-s4e-page-academy.test.ts` |
S4-D18 (PROVISIONAL): once a turn-off is accepted or lapsed, the owner cannot switch the academy name back on for that link (end the link and link again). Not in S4e: society and wing on the public class list (they reach pages with the S4e screens), the academy page card of the AC (no academy page exists yet; the same turn-off rule applies when it is built). Candidate `202612161050_fb16_page_venue.sql` is NOT APPLIED; apply after 202612160910/0911.
## 10. Acceptance criteria for S4 UI (screens for S4a, S4b, S4c; lane P217; AI-drafted, not separately approved)
| ID | Criterion | Test |
|---|---|---|
| FB16-S4ui-01 | Own space reads "<name> · Teaching business profile"; a linked space reads "<name> · Coach" or "Admin"; a space maps to the academy shape with the caller's role. | `tests/fb16-s4-ui.test.ts` |
| FB16-S4ui-02 | A coach invite token is kept in this tab only, off the address bar, only if 64 hex; peeking does not consume it (a reload keeps the screen); it is forgotten when answered or closed. | same |
| FB16-S4ui-03 | Owner invite list keeps valid rows only and fails closed; cancel revokes and reports a safe failure. | same |
| FB16-S4ui-04 | Change wording uses plain words for allowed fields only; every outcome gives each side a notice with a next action, judged by time (24 h; phone numbers never by time). | same |
| FB16-S4ui-05 | The space switcher shows nothing for 0 or 1 space (no change for a single-space coach), lists own first, marks the open one, selects another. | `tests/component/fb16s4ui.test.tsx` |
| FB16-S4ui-06 | Owner "Invite a coach": name required, class optional, phone and email optional, one call on a double tap, link shown once and hideable, list with Cancel (confirm, only pending), empty / error / loading states. | same |
| FB16-S4ui-07 | Invite screen: academy, class (or "No class yet"), proposed details to check; Accept once joins; Decline answers once; unavailable invites show one neutral message and leak nothing. | same |
| FB16-S4ui-08 | Confirm changes: owner sees who asked, what and the deadline; Confirm and Decline answer once; a failed answer changes nothing; past 24 h reads as confirmed; coach sees only their own requests with outcome and next step; quiet on Today when empty or unavailable. | same |
| FB16-S4ui-09 | The gate shows the invite screen first (also for an owner); answering or closing forgets the token; Continue reloads the shell. | `tests/component/AuthGate.fb16s4ui.test.tsx` |
| FB16-S4ui-10 | Only the owner's Staff and roles page carries Invite a coach and Confirm changes. | `tests/component/StaffView.fb16s4ui.test.tsx` |
| FB16-S4ui-11 | The own-profile menu row reads "Your teaching business profile". | `tests/fb16-s4-ui.test.ts` |
| FB16-S4ui-12 | The provider exposes the account's spaces (own first), keeps the own space open, switches only to a listed space with that role, and a failing `my_spaces` never breaks sign-in. | `tests/component/AuthProvider.fb16s4ui.test.tsx` |
S4-UI decisions (PROVISIONAL): S4-D18 A: an invite for a coach is answered before the workspace or academy setup, also for an owner (declining keeps their own space). S4-D19 A: the switcher is on Today only and hidden with fewer than two spaces. S4-D20 A: Confirm changes lives on the owner's Staff and roles page and as a quiet card on Today; notices are shown in-app on the same cards (push delivery is not part of this slice). Not in this PR: enrolment add/remove changes, a coach-side "propose a change" form, duplicates (S4d), page spotlight (S4e). Hosted apply of candidates 1010, 1020, 1030 stays with P210; until then the cards fail quiet.

## 10. Acceptance criteria for the UX lane (sign-in, errors, shell; AI-drafted, not separately approved)
| ID | Criterion | Test |
|---|---|---|
| FB16-UX-01 | Sign-in fits 375x667 without scrolling: logo and large app name, one greeting from device state (first visit "Welcome to Coach Plus" with one benefit line; returning "Welcome back."), no vague tagline, no "workspace". | `tests/signin-copy.test.ts`, `tests/component/AuthGate.ux.test.tsx` |
| FB16-UX-02 | Email and password with the eye inside the field; the password hides again after 5 s; Sign in and Create an account side by side; Forgot password? small under the password field; Google first only when its flag is on. | `tests/component/AuthGate.ux.test.tsx` |
| FB16-UX-03 | Every error sits under the field to fix, red on yellow; editing a field clears its error; a wrong password shows under Password. | same |
| FB16-UX-04 | Create account looks not ready until valid; tapping it shows the field errors and "To continue, …" and sends nothing. | same |
| FB16-UX-05 | No developer text (preview banner, version) and no "Explore interface preview" unless `EXPO_PUBLIC_DEV_PREVIEW=1` outside production. | same; `src/config.ts` |
| FB16-UX-06 | With no session the inbox calls no RPC; a 401/403/JWT answer is not retried and offers Sign in, never Try again. | `tests/messages-inbox-auth.test.ts`, `tests/component/CoachMessagesToday.auth.test.tsx` |
| FB16-UX-07 | Sign out exists only at the pinned foot of the menu root; not on Settings and account (Sign out of all devices stays) and not on setup, which has Back. | `tests/component/AccountSettings.signOut.test.tsx`, `tests/component/AuthGate.ux.test.tsx`, `e2e/coach-v3-menu.spec.ts` |
| FB16-UX-08 | The coach top bar shows the logo, a larger title and a Back button named "Go back" (the sign-in, recovery and setup screens use "Back"; in-screen "Back" buttons share the app page, so one name for both would be ambiguous). | `tests/component/CoachTopBar.test.tsx` |
Design and decisions: `UX-SIGNIN.md`. The address-style "use my location" block on setup belongs to the onboarding lane (P237).

