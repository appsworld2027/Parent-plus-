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
| Teaching | Plan with stages scaled to 30/45/60/90 minutes, style-shaped objective, physical safety gate (age group and equipment), reuse across batches; Try This with time filter, easier and harder, useful / tried / not relevant; four-week roadmap tied to real dates, editable, approved as a teaching path version; Curriculum Engine inputs, outputs and what is missing. |
| Insights and possibilities | Schedule observations computed from the schedule (back to back, monthly variation, rhythm, holiday, cancellation, preparation reuse); glance 3 / 9 / 39 / 468 for Ananya; free windows labelled "you may be busy"; opportunities "to consider"; simulator with fee comparison, per-hour figure and one more batch, labelled illustrative. |
| Identity | Page draft prefilled from the profile with contact, address and child-name guards; unlisted link; public page with programmes, live timings and FAQ chips; card, circle-safe WhatsApp picture, group icon, welcome image, brochure, welcome kit, announcement, Status, QR after publish (demo pattern), share messages in English or Hindi; "update available" after edits; academy coaches see that the academy manages the page. |
| Parents | Guest page, Hinglish and typo-tolerant FAQ answering only from published fields, express interest with consent and preferred batch, inbox to trial or connect, private Parent Plus preview. |
| Settings | Every personalised value with its provenance; change avatar, skin tone, style, theme, language; reset to suggested; return to the V4 look. |

## Screens and requirements (main mapping; the Architecture lens shows the rest)
Today M3 3.01–3.14 · Profile and style M1 1.01–1.07, M2 2.02, 2.08 · Schedule insights M4 · Glance M5 · Possibilities M6 · Simulator M7 · Page and public page M8, M10 10.01–10.03 · Sharing studio M9 · FAQ and enquiry M10 · Plan M11 · Try This M12 · Roadmap M13 · Feedback chips and home practice M14 · Class, attendance, students, fees M15 (V4 reuse) · Engine and module map M16, the 32-module map.

## Independent review and fixes
First independent review (fresh agent, 13 Dec): FAIL. It found the Students tab and V5.1's Shareable creative screen missing, specialisation and coach type barely changing anything, contradictory academy-coach screens, 7 defects, and requirement IDs claimed in the Architecture lens but not visible. All were fixed: specialisations now shape plans, Try This, materials and roadmaps; every coach type has a visible difference (home tutor travel time, part-time copy, owner team card, academy coach read-only page); added multi-subject (1.04), change preview (4.10), time estimate (5.09), opportunity to batch draft (6.10), gallery (8.08), branded QR (9.10), coach FAQ answers (10.08), batch preselect (10.10), contact channels (10.12), continuity (11.12, 13.09), roadmap reorder (13.07), weekly family updates (14.06), reminders (15.07), batch templates (15.08) and privacy-safe product events (16.11). [qa/regress.mjs](qa/regress.mjs) re-checks every finding (31 checks).

## Verification (13 Dec 2026)
- Headless Chrome click-through: 6 personas × 13 lifecycle stages × 63 screens = 4,914 renders: 0 console errors, 0 network requests, no "undefined" or "NaN" text ([qa/check.mjs](qa/check.mjs)); regression of review findings 31/31 PASS ([qa/regress.mjs](qa/regress.mjs)).
- axe (WCAG 2 A and AA) on plan, public page, settings and FAQ: no violations (with reduced motion, so the entry animation does not distort contrast sampling).
- Screenshots: [screens/](screens/) (desktop studio and a 390 px phone view).

## Known gaps (honest list)
- The QR is a demo pattern, not scannable; the build uses a real encoder with a scan-back test (BUILD-PLAN W3.4).
- Hindi covers the hero, greeting, Today cards, navigation and share messages; other screens stay English (full Hindi is P4).
- Drawing, phonetics, gymnastics and football use the V5.1 artwork; the other eight subjects use generated illustrations.
- The prototype mirrors the engine logic of `src/curriculum`, `src/persona`, `src/insights`, `src/teaching`; it does not import them. The build's tests remain the authority.
- Concept-board items deliberately not copied: invented demand, member counts, photos of real-looking people (PRD section 7).

## Maintaining it
Edit the layers in [src/](src/) (`data.js` content packs, `engine.js` domain + experience engine + service/API map, `ui.js` screens, `shell.js` lanes and actions), then run `python3 docs/product/coach-v4plus/prototype/build.py` to regenerate the HTML.
