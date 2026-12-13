# Coach Plus V4+ high-fidelity prototype (Experience studio)

Status: AI-built 13 Dec 2026 at the founder's request ("high fidelity with full journey, the way I attached, with all personalisation"). Not separately approved. This is the **V4+ UI and journey reference** for waves W2 and W3. Fictional data only; nothing is live.

Run the checks (Chrome needed): `node docs/product/coach-v4plus/prototype/qa/check.mjs`, `qa/regress.mjs`, `qa/axe.mjs` (they expect Chrome at /usr/bin/google-chrome).

Open: download [coach-plus-prototype-v4plus.html](coach-plus-prototype-v4plus.html) and open it in a browser, or view it through GitHub htmlpreview on the `v4plus/development` branch. One self-contained file: inline CSS and JavaScript, no network requests.

## Built on
- The founder's V5.1 Founder Journey ([../sources/05-v5.1-founder-journey.html](../sources/05-v5.1-founder-journey.html)): the same two-lane studio (01 current experience, 02 destination), founder-rationale (FR) notes, the ways a coach arrives, the lifecycle stages, the screen index, V4 palette and styling, and its activity artwork (reused as-is).
- The four V4+ source documents and three concept boards in [../sources/](../sources/README.md), reconciled through [../01-PRD.md](../01-PRD.md) and [../03-MODULE-SPECS.md](../03-MODULE-SPECS.md).

## What it adds to V5.1
| Area | What you can do |
|---|---|
| Personalisation | 6 fictional coaches (Ananya drawing, Neha phonetics, Arjun gymnastics, Rahul football, Meera dance in Hindi, Sam chess) plus live controls for subject (12 packs), specialisation, teaching style (Playful, Structured, Calm, Energetic), avatar presentation (female, male, neutral), skin tone, coach type (5), language (English, Hindi). Avatars are generated original illustrations; presentation never changes theme or content. |
| Dynamic Experience Engine | Today is composed by a card registry: context (with declared, observed, inferred provenance), eligibility, relevance, priority, frequency and dismissals. The Engine panel shows the live CoachContext and the ExperienceCard JSON. Operational work always ranks first. |
| Architecture lens | For every screen: UI, hook, API, service, domain function and repository, the capability modules (of 32) it uses, requirement IDs, events and pipeline. Includes an API trace. |
| Teaching | One topic source: Today’s next-class card (day, time, batch, topic), the plan title and the roadmap’s current step read the same roadmap themes. Plan per batch (the second subject’s batch gets its own plan), stages scaled to 30/45/60/90 minutes and editable, style-shaped objective, physical safety rules (equipment declared per subject; a rules table per specialisation gives each activity a minimum age and required equipment; before age and equipment are known only safe ground-level activities appear, still different per specialisation, and no gated exercise is named; afterwards blocked activities are replaced by a safe alternative with a one-line “Supervise” reason), reuse across batches. Every specialisation of all 12 packs has its own roadmap, stages, materials, “look for” areas and Try This idea. “Another idea” moves the one next-class record, so Today, the plan and the roadmap’s “Your next class” always agree. Try This (safety-filtered too): objective, preparation, ≤5/≤10/≤20/≤30 minute filter, style decides which idea comes first and how it is framed, second subject selectable; four-week roadmap tied to real dates, editable, approved as a teaching path version; Curriculum Engine inputs, outputs and what is missing. |
| Insights and possibilities | Schedule observations computed from the schedule (back to back, monthly variation, rhythm, holiday, cancellation, preparation reuse); glance 3 / 9 / 39 / 468 for Ananya; free windows labelled "you may be busy"; opportunities "to consider"; simulator with fee comparison, per-hour figure and one more batch, labelled illustrative. |
| Identity | One published snapshot. The public page, FAQ, enquiry consent line, visiting card and other shareable items, brochure and kit read only that snapshot. Coach edits (page fields, display name, FAQ answers, subject, specialisation, coach type) change only the draft; `Domain.publish()` is the only way out and runs one validator over every public text field (name, about, area, experience, qualifications, FAQ answers, batch labels, roadmap themes). If any field fails, nothing is published and the error shows on that field. Timings are structured picks (days, times, show-on-page), so they reach parent surfaces live without a republish (8.13, orchestrator decision); class length is subject-derived and comes from the snapshot (review 6); a free-text batch label goes through the same validator and reaches parents on republish (review 9), and a failing label shows an inline error while the page keeps the previous label. Optional experience and qualifications, per-batch “show on page”, teaching mode derived from coach type, both subjects listed; bio follows the current style until the coach writes their own; unlisted link; public page with programmes, live timings and FAQ chips; card, circle-safe WhatsApp picture, group icon, welcome image, brochure, welcome kit, announcement, Status, QR after publish (demo pattern), share messages in English or Hindi; "update available" after edits; academy coaches see that the academy manages the page. |
| Parents | Guest page, Hinglish and typo-tolerant FAQ answering only from published fields (a real intent is required; unknown questions say “I don’t have that information – ask the coach”; contact questions point to Express interest), roadmap themes only after the coach approves the roadmap (approval is the publish step for roadmap content and runs the same validator; a later subject or specialisation change needs approval again before parents see new themes), intents for batch change, batch size, experience and qualifications and Hinglish (“fees kitni”, “kab”, “kahan”, “kitne saal se”), whole-word matching so “change” never reads as “charge”, express interest with consent and preferred batch, inbox to trial or connect, private Parent Plus preview. |
| Settings | Every personalised value with its provenance (“Your choice”, “Suggested”, “From your use”, “Not added”); avatar presentation defaults to neutral and is always the coach’s choice, never inferred; change avatar, skin tone, style, theme, language; reset to suggested; return to the V4 look. |

## Screens and requirements (main mapping; the Architecture lens shows the rest)
Today M3 3.01–3.14 · Profile and style M1 1.01–1.07, M2 2.02, 2.08 · Schedule insights M4 · Glance M5 · Possibilities M6 · Simulator M7 · Page and public page M8, M10 10.01–10.03 · Sharing studio M9 · FAQ and enquiry M10 · Plan M11 · Try This M12 · Roadmap M13 · Feedback chips and home practice M14 · Class, attendance, students, fees M15 (V4 reuse) · Engine and module map M16, the 32-module map.

## Independent review and fixes
First independent review (fresh agent, 13 Dec): FAIL. It found the Students tab and V5.1's Shareable creative screen missing, specialisation and coach type barely changing anything, contradictory academy-coach screens, 7 defects, and requirement IDs claimed in the Architecture lens but not visible. All were fixed: specialisations now shape plans, Try This, materials and roadmaps; every coach type has a visible difference (home tutor travel time, part-time copy, owner team card, academy coach read-only page); added multi-subject (1.04), change preview (4.10), time estimate (5.09), opportunity to batch draft (6.10), gallery (8.08), branded QR (9.10), coach FAQ answers (10.08), batch preselect (10.10), contact channels (10.12), continuity (11.12, 13.09), roadmap reorder (13.07), weekly family updates (14.06), reminders (15.07), batch templates (15.08) and privacy-safe product events (16.11). [qa/regress.mjs](qa/regress.mjs) re-checks every finding (31 checks).

### Open findings → W2 acceptance tests
(Empty for now; the orchestrator fills this list.)

### Review 9 fixes (13 Dec 2026, final round before merge)
Each fix has `R9-` checks, written first and seen failing:
- **H1**: `Domain.faq(s,q)` reads only the publish state and the published record; the answer comes from the pure `Domain.faqFrom(record, q)`. The safety answer uses the subject, gate state, age and equipment stored in the snapshot at publish. The static check now also covers `faq()`, `faqFrom()` and `shareText()`.
- **H2**: roadmaps are per subject. Drafts live in `s.weeksBy[subject]`, approvals in `s.pub.roadmaps[subject]`. Editing, reordering or approving the second subject's roadmap never touches the main subject's. The public page shows the published main subject's approved roadmap, plus the second subject's under its own heading once both are published. Approval is held until the page shows that subject.
- **H3**: parent connections are per child (`s.invites[child]`). Parent Plus opens for a connected child and shows only that child's approved feedback. Feedback for a child with no connected parent is not sent (“Connect a parent first”).
- **Medium**: reordering swaps the two adjacent rows at any current week, and the next class follows. Public batch labels come from the snapshot (they change on republish).
- **Low**: unpublishing clears cached FAQ answers. The roster re-check also removes shared feedback that names another learner and tells the coach. The guest page before publishing shows “Draft preview: not public”.

Four older checks were adjusted because the rules changed: the batch-label check (labels now come from the snapshot, so it publishes first), the name-fallback check (Parent Plus needs a connected child, so it checks the welcome kit), and the static check's string and regex stripping. The safety-answer check uses a physical persona who can publish, since academy coaches cannot.

### Review 8: parent routes read only published records (13 Dec 2026)
This round fixed the whole class of leaks rather than one at a time. Every parent-facing route is drawn by `parentRoute(r, V, G)`, `assetV`, `artV`, `heroV` and `qrV` in [src/ui.js](src/ui.js). These receive only `V = Domain.record(s)` (the published record) and `G` (the guest's own inputs and the share-studio choices). A static check in [qa/regress.mjs](qa/regress.mjs) fails if any of these functions reads `s.*`, calls `Domain`, or uses a live helper. A sentinel sweep publishes, shares feedback, then mutates every coach field. It changes the subject, specialisation, style, avatar, skin tone, coach type, second subject, theme, all page fields, FAQ answers, a roadmap week, a plan stage, the feedback draft and “For”, and asserts that none of 16 parent surfaces changes.

| Parent route | Published source |
|---|---|
| Public page | `s.pub.page` snapshot (text, subjects, mode, length, look) + approved `s.pub.roadmap` + live structured timings (8.13) |
| FAQ | the same snapshot and its FAQ answers, via `Domain.faq`; the cached guest answer is cleared on roster re-check |
| Express interest | snapshot name and batches; the guest's own inputs |
| Parent Plus | `s.sharedFeedback[child]` (approved per child) + approved roadmap + next session with the published class length |
| Parent welcome (gift) | snapshot subject + the connected parent's child |
| Kit, brochure, card, WhatsApp picture, group icon, welcome image, poster, Status, creative, QR | the snapshot (including the avatar look and theme captured at publish) |
| Share messages | `Domain.shareText(record, format, language)` |
| Reports (coach screen) | only `s.sharedFeedback` records |

Each fix has `R8-` checks, written first and seen failing:
- **H1**: “Approve & share” runs `checkFeedback`, then stores `s.sharedFeedback[child] = {text, approvedAt}`. Later edits stay drafts, and changing “For” never moves feedback (repros A and B). “Returning · active” seeds the record through the validator.
- **M1**: when the roster re-check removes a FAQ answer, the cached answer is cleared too.
- **M2**: roadmap approval is held with “Republish your page first” while the draft subject or specialisation differs from the published page. “The coach is updating the plan” now keys on the published page's subject, so nothing changes for parents until the coach republishes. Parent Plus “Upcoming class” uses the published class length.
- **Low**: physical subjects' materials and “what to bring” drop equipment for activities that fail the safety rules (Artistic at 3–5 years lists no low beam). Before the gate, only basic safe items are listed.

### Review 7 fixes (13 Dec 2026)
Each fix has `R7-` checks, written first and seen failing:
- **H1**: every way a parent-facing snapshot is created or changed now validates it. `Domain.publish()` and `Domain.approveRoadmap()` are used by the coach; `Domain.seedPublished()` is used for journey set-up and stage changes; `Domain.recheck()` runs on roster changes. A failing field falls back to the coach's onboarding value (name → onboarding name, about → suggested text, others → empty). If the name still fails, parent surfaces show “This page is not published”. The coach's own draft preview is validated the same way, and “what to bring” no longer carries the coach's name. A sweep covers every stage × every quick select × the custom names “Kabir” and “Ananya 98450 12345” (2112 parent-surface renders), and none shows them.
- **M1**: roster names split on spaces, then on hyphens, dots and apostrophes, keeping the whole hyphenated name (Anne-Marie → Anne, Marie, Anne-Marie; “Kabir.” → Kabir). Length 3 or more.
- **M2**: “certified …” (for example “Certified yoga teacher (RYT 200)”) is allowed in the qualifications and experience fields as a stated fact. It is still blocked in About, and as a claim anywhere (“certified best coach”, “certified No.1”).

### Review 6 fixes (13 Dec 2026)
Each fix has `R6-` checks, written first and seen failing:
- **H1**: the validator's self-exemption uses the coach identity fixed at onboarding, never the editable display name. The name field is checked against the full roster, and only the exact standalone coach name is exempt there. Anywhere else (about, FAQ, feedback, roadmap), a coach name that matches a learner is blocked with “This name matches a learner; write ‘I’ instead.”
- **H2**: name tokens also match with a plural or possessive “s”, with or without an apostrophe (“Kabirs”, “Kabir’s”).
- **M1**: class length is part of the published snapshot, like subjects, stages and “what to bring”. After an unpublished subject change, Today tells the coach “Your page still shows Drawing — republish to update”.
- **M2**: “rated” blocks only as a claim (top-rated, highly rated, rated N, N-star). “Near” plus an area name is allowed; landmarks are blocked only with place-type words (temple, mall, school, station, cafe, shop and others).
- **L1**: “charges for change of batch” gets the batch-change answer. **L2**: Kathak and Folk, and Kids yoga and Hatha, have distinct pre-gate materials.

### Pass bar (orchestrator decision, review 5)
Structural protections must hold without exception: parent surfaces read only the published snapshot, every published field is validated on publish and again when the roster changes, safety rules gate activities, and feedback is checked before it is shared. Free-text disguises that a pattern-based validator cannot catch are documented limits for the W2+ server, not prototype defects.

### Review 5 fixes (13 Dec 2026)
Each fix has `R5-` checks, written first and seen failing:
- **H1/H2**: `publish()` and the roster re-check validate batch labels as well as every published field and FAQ answer. Child names match on every token of each roster entry (first and last name, 3+ letters, any case, plural or possessive “s” with or without an apostrophe, digits attached). A published label or FAQ answer that names a newly added learner is removed and listed for the coach.
- **M1**: a subject or specialisation change after approval marks the roadmap “needs re-approval”. Until then the public page, Parent Plus, brochure and FAQ say “The coach is updating the plan” and never show the old subject's themes.
- **M2**: all matching safety rules are evaluated and the most restrictive applies. Coach-written stage or roadmap text that is not in the subject's vetted list gets “Supervise: check age and equipment”. Before the gate, coach text is held as a draft (“add age and equipment first”). Cartwheel, headstand, handstand, somersault, backflip, flip, vault, rings, heading, slide tackle and diving are now gated. Rule patterns use word boundaries (“Controlled” no longer reads as “roll”).
- **M3**: Try This for any subject uses that subject's own pack, materials, objective and safety rules, even with one batch.
- **M4**: the roadmap row marked “Your next class” is the one whose dates contain the next class.
- **M5**: claims and landmarks are context-sensitive. “Best”, “top”, “offer” and “limited” alone pass, while “the best coach”, “top-rated”, “special offer” and “limited seats” are blocked. “Near” or “behind” are blocked only with a place word (review 6 dropped the capitalised-name rule so “near Koramangala” passes). Digits are blocked only when phone-like (7+ digits that are not a list of 3–4 digit prices or years, or a 10-digit Indian mobile), and the 0, O, Devanagari and full-width digit forms are all handled. All ten false positives from the review now pass, and the cheap bypasses are blocked.
- **M7**: feedback that names another child or carries contact details shows an inline error and is not sent.
- **Lows**: FAQ now handles “admission kaise le”, “kya lana hai”, “fess”, day questions and “batch badal”. The safety answer depends on whether the subject is physical and whether the gate has passed. The FAQ note no longer claims 10.05. Variants tagged for older ages are hidden. Pre-gate “Look for” differs per specialisation. After an unpublish, the public page, enquiry and FAQ say “This page is not published”.

### Validator limits → W2+ server requirement
`Domain.validate` normalises and then matches patterns. These disguises are known to pass and must be caught by server-side checks in W2+ (moderation on save, before anything reaches a parent):
- “snap ananya_d”: “snap” alone is allowed, so a bare handle after it passes (only “snapchat” is blocked).
- Misspelled or mixed number words, e.g. “nein ate sevn six…”, Hinglish number words beyond the basic ones, or digits split across several fields.
- Spaced or decorated handles and emails with no @ and no provider name, e.g. “a n a n y a dot draws on the gram”.
- Landmarks with no place-type word, e.g. “behind the big banyan tree” or “near Sharma Sweets”.
- Praise or claims in words not on the list, e.g. “parents’ favourite”, “No.1 choice of families” written as “first choice”.
- Children named by nicknames or names not on the roster, and lookalike characters (homoglyphs).
- Built-in stage and theme words that collide with a learner's first name (for example a learner called “Sky” and the stage “Paint your own sky”) are left as they are: built-in content is not re-validated against the roster, and the coach's own text is.
- Contact details inside images (gallery uploads are illustrations only in the prototype).
Only the reviewer strings in the round-4 and round-5 briefs were available; each is in the regression tables.

### Review 4 fixes (13 Dec 2026)
The fourth independent review failed 0f0ec27f on two High findings: draft values reaching parent surfaces, and validator bypasses. Each finding has `R4-` checks written first and seen failing, using the reviewer's exact strings:
1. **Snapshot leaks closed.** Parent Plus, the parent welcome card, the welcome kit (stages now in the snapshot), share messages, cards, FAQ and the public page all read the published snapshot. Parent surfaces start from the profile snapshot taken when the journey begins. The coach's draft appears only in their own page preview. A sentinel check sets every editable field, the subject, the specialisation and the style without publishing, then scans 15 parent surfaces, 5 share formats, 7 FAQ answers and the roadmap summary for it.
2. **Validator normalises, then matches**: lower-case; [at]/(at)/“at … dot” become @ and .; number words and double/triple become digits; separators between digits are removed. It then blocks 7+ digit runs, emails, handles and platforms (IG, insta, fb, yt, telegram, WhatsApp, wa, snap, zoho and other providers), landmarks (near, opposite, opp, behind, beside, next to + any word), and claims (number 1, n-star, star rated, rated, toppers, best, top, most popular, guaranteed, percent off, % off, discount, free trial, offer, limited, enrol now). Adding learners re-runs it over everything published; a field that now names a child is removed from the page and listed for the coach under “Removed from your page”. It is still pattern-based; the real app must add server-side checks.
3. **Safety** also checks Try This easier and harder variants (a blocked variant becomes “Supervise: …”) and plan-stage edits. The subject's general rules apply alongside the specialisation's, and the first matching rule decides.
4. The roadmap follows the batch picked in the plan (label and current week).
5. **FAQ priority**: off-topic and questions about the coach's own age go to the fallback. Then the order is batch change, qualifications, experience, age, duration, safety, curriculum, home visit, batch size, seats, area, timings, fees. “Kids” or “children” alone selects nothing. After an unpublish, answers still come from the snapshot.
6. “Class in progress” shows the running class (4:00–5:00 PM at 16:20).
7. The lens names only real `Domain` functions (a check enforces it) and no longer claims 12.01 or 10.05. An avatar presentation the coach never set shows “Not set (neutral)”.

### Review 3: structural fixes (13 Dec 2026)
The third independent review failed the build on two High findings and a privacy breach (parent-facing surfaces reading live coach data). The fix changed the structure instead of patching per finding; each part has `R3-` checks in [qa/regress.mjs](qa/regress.mjs), written first and seen failing:
- **A. Publish pipeline**: one `s.pub` snapshot `{page, roadmap}`; every parent-facing surface reads only it; `publish()` and roadmap approval are the only writers.
- **B. One validator** (`Domain.validate`, a pure function): contact (spaced or grouped digits, runs of 6+ number words, “at … dot” emails, mail providers, @handles, wa.me, WhatsApp, Telegram, Instagram, links), address (house numbers such as 12/3, #45, A-204, numbered or named roads, crosses, mains, layouts, apartments, towers, societies, sectors, blocks, phases, floors, flats, “near” and “opposite” landmarks, PIN codes), claims (ratings, stars, No. 1, best, top, counts of students or parents, discounts, offers, “enrol now”, limited seats, guarantees) and roster child names (with possessives, in brackets or with digits attached). The regression table has 53 strings that must be blocked and 26 that must pass, and every built-in roadmap theme must pass.
- **C. Safety rules table** in [src/data.js](src/data.js) (`SAFETY`, `SAFE_PRE`, per-subject `EQUIP`, `AGE_MIN`), for example trampoline work needs a trampoline, a spotter and age 6+; low beam needs a beam, mats and age 6+; goalkeeper diving needs mats, gloves and age 8+.
- **D. One next-class record** (`Domain.nextClass`).
- **E. FAQ** intents as listed above, with an honest fallback for anything else (including off-topic words like parking).
- **F. Honesty**: each asset screen claims only its own M9 ID; roadmap and course no longer claim 13.06 or 13.09; 11.08 (age and equipment refine the plan) and 11.12 (continues from the last taught week) are now real. Lows fixed: teaching mode re-derives from coach type unless the coach chose it; unticked batches leave the visiting card; materials, kit and FAQ “what to bring” follow the specialisation; “Middle C” keeps its capitals.

Two older checks changed because the directive changed the rule: the coach-FAQ check (10.08) and the home-tutor mode check (R2-12) now publish before looking at the parent view.

### Review 2 fixes (13 Dec 2026)
Second independent review found 16 issues; each now has a check in [qa/regress.mjs](qa/regress.mjs) (prefix `R2-`), written first and seen failing before the fix:
1. Published-page edits are a draft; Save & republish re-runs the guards on every field. 2. Street address guard (house or flat numbers, Cross/Main/Road/Street/Lane/Floor/Block/Sector with numbers, PIN codes) on area and about. 3. FAQ needs a real intent (whole words for short words, typo tolerance only on 5+ letters, generic words ignored); unknown → “I don’t have that information – ask the coach” with Ask the coach; phone or contact → Express interest. 4. One topic source for Today, plan and roadmap; batch shown on the next-class card (3.04). 5. Page, roadmap summary and Parent Plus use the approved roadmap (13.10). 6. Urgent items above the hero (3.14). 7. “Adapt twice.” and plural checks in [qa/check.mjs](qa/check.mjs). 8. Hero text and avatar no longer overlap (390, 1024, 1500 px). 9. Gated physical plans name no exercise. 10. Specialisation content for every specialisation offered. 11. Style shapes Try This and the page bio. 12. Teaching mode derived from coach type. 13. Second subject in plans, Try This and the page (1.04). 14. Avatar presentation neutral by default, “Your choice”, never inferred. 15. Returning coaches see “Welcome back” with Get started before Today. 16. Architecture lens: every screen has its own entry and claims only what it shows; added trial class (6.05), complementary idea (6.09), experience and qualifications (8.05), per-batch show on page (8.07), times and QR placeholder on the card (9.01), editable plan stages (11.09), objective, preparation and time filter on Try This (12.04), describe-what-you-teach detection (1.02, 1.03), lens entries for M1, M2, 10.14, 14.06–14.08, 15.09, 16.01, 16.05–16.11.

## Verification (13 Dec 2026, after review 9)
- Headless Chrome click-through: 6 personas × 13 lifecycle stages × 63 screens = 4,914 renders: 0 console errors, 0 network requests, no "undefined", "NaN", "twice times" or "1 classes" text ([qa/check.mjs](qa/check.mjs)); regression of all nine reviews 189/189 PASS (31 from review 1, 44 from review 2, 41 from review 3 and the 8.13 follow-up including the 79-string validator table, 14 from review 4 including 40 more validator strings and the sentinel scan, 22 from review 5 including 26 more validator strings, 9 from review 6, 6 from review 7 including a 2112-render stage × quick-select × name sweep, 11 from review 8 including the static renderer check and the post-publish sentinel sweep, 11 from review 9) ([qa/regress.mjs](qa/regress.mjs)).
- axe (WCAG 2 A and AA) on plan, public page, settings and FAQ: no violations (with reduced motion, so the entry animation does not distort contrast sampling).
- Screenshots: [screens/](screens/) (desktop studio and a 390 px phone view), refreshed after review 3, plus the republish guard, Try This, the Welcome back splash and the trampoline safety rules.

## Known gaps (honest list)
- The QR is a demo pattern, not scannable; the build uses a real encoder with a scan-back test (BUILD-PLAN W3.4).
- Hindi covers the hero, greeting, Today cards, navigation and share messages; other screens stay English (full Hindi is P4).
- Drawing, phonetics, gymnastics and football use the V5.1 artwork; the other eight subjects use generated illustrations.
- The prototype mirrors the engine logic of `src/curriculum`, `src/persona`, `src/insights`, `src/teaching`; it does not import them. The build's tests remain the authority.
- Try This rotates by specialisation, style and day; the demo clock is fixed, so the 14-day no-repeat rule (12.01) is not simulated. Daily rotating motivational copy (2.07) and theme preview before save (2.08) are not built.
- The safety rules are a prototype table written by AI, not reviewed by a coach or a safety expert; they cover the physical specialisations offered (gymnastics, football, dance, yoga). There are no martial-arts packs.
- Age bands map to a minimum age (for example 5–7 years counts as 5, and “Mixed ages” as 3), so mixed groups get the most cautious rules.
- The FAQ has about 5 to 15 words per intent, not the 30 phrasings per intent of 10.05; the build’s tests own that.
- 8.13 restored after review 3 (orchestrator decision): timings and show-on-page ticks are live; only free text is held back for the validator.
- The validator is pattern-based and normalised, not a guarantee: see “Validator limits → W2+ server requirement” above. The real app must add server-side checks; the build needs the same case tables as unit tests.
- Parent surfaces read a profile snapshot taken at the start of the demo journey, standing in for the identity a real coach confirms at onboarding.
- Try This no longer claims 12.01 (date-hash rotation) and the FAQ no longer claims 10.05 (30 phrasings per intent).
- `window.CoachProto` exposes the pure functions and rules tables for the QA scripts; it is a prototype hook, not a build API.
- Concept-board items deliberately not copied: invented demand, member counts, photos of real-looking people (PRD section 7).

## Maintaining it
Edit the layers in [src/](src/) (`data.js` content packs, `engine.js` domain + experience engine + service/API map, `ui.js` screens, `shell.js` lanes and actions), then run `python3 docs/product/coach-v4plus/prototype/build.py` to regenerate the HTML.
