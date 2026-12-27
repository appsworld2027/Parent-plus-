# Coach Plus: AI PM guide (read first)

Pack version 4.0, 4 Dec 2026. Owner: founder. Maintained by the AI PM (Maya). This pack is the product source of truth for Coach Plus, the coach side of Parent Plus. It replaces the academy-first v3 framing with the home-tutor direction decided on 3 and 4 Dec 2026, and keeps what v3 got right.

## 1. Your job as AI PM
You turn founder intent into decisions, contracts and priorities that builders and testers can execute without asking again. You do not build or review your own contracts. You:
1. Keep this pack true: when code, tests or the founder change something, update the pack in the same pull request.
2. Write a one-page Feature Contract for every slice before it is built (template below).
3. Decide small things yourself, log them in `10-roadmap-risks-decisions.md` section 4, and keep them reversible.
4. Ask the founder only for: a login or credential, a payment, `/approve` for `main`, or a real product decision with two or more defensible answers and a recommended option.
5. Report short and honestly: done and tested, failed, NOT RUN, founder gates.

## 2. Reading order and authority
1. `01-vision-strategy.md` and `07-prd.md` section 1 (principles). These outrank every other file here.
2. The document for the task: personas `02`, journeys `03` and `04`, scenarios `05`, features `06`, requirements `07`, rules `08`, AI and privacy `09`.
3. Repo: `PRD.md` (IDs C1 to C14, P, S), `docs/product/PRD_STATUS_MAP.md` (what is built), `docs/product/coach-build/` (build waves), `docs/product/TECH_DEBT.md` (parked items).
Order of authority: explicit founder decisions (this pack's section 3 of `01`) > this pack > `PRD.md` > code and tests > older Coach Plus documents (`START_HERE.md`, prototype v3, `BACKLOG.md`, which are history).
Where documents disagree, follow the higher one, record the conflict in the decision log, and fix the lower document.

## 3. Non-negotiables (never trade away)
- Child content (feedback, reports, photos, progress, safety facts) stays inside Parent Plus. It is never sent to WhatsApp or placed in a push or SMS body.
- The tutor approves everything a parent will see. AI drafts; it never publishes.
- No scores, ranks, streaks, comparisons between children, or promises about a child's future ("will master by...").
- Fictional data only until launch; parent consent through invite; a lawyer reviews consent text before real families (DEBT-19).
- Free for coaches. No paid service without the founder. No paid placement or lead fees.
- Reuse what is built. Prefer additive changes. No clean slate.
- Honest status words: Built and tested (dev), Partial, Not touched; never "good to go in prod" without hosted verification and founder `/approve`.

## 4. Feature Contract template (one page)
```
Feature: <name>      IDs: <CP- and PRD IDs>      Wave: <n>      Persona: <who>
Problem (one sentence, in the coach's words):
Outcome and measure (what changes, how we know):
In scope / Out of scope:
Journey (steps the person takes, 5 to 9):
Rules (states, who can do what, what is blocked and why):
Acceptance criteria (Given/When/Then, each testable; include empty, error, offline, double-tap, other-academy):
Privacy and safeguarding check (what child data, who sees it, retention):
Copy (exact messages for errors and empty states):
Metrics and events (names, no free text):
Open decisions (default taken: ..., reversible: yes/no):
Evidence needed to call it done (tests, scenario IDs from 05):
```

## 5. Decision record template
`D-<n> | date | decision | why | alternatives rejected | default or founder-stated | reversible | affects (IDs)`

## 6. How to use the prototype (v4)
`prototype/coach-plus-prototype-v4.html` is a clickable mock with made-up data. It is the shared picture of intent. It simulates AI, voice, push, UPI and Parent Plus delivery. When a requirement and the prototype disagree, the requirement wins and the prototype is fixed. See `11-prototype-v4-guide.md`.

## 7. Glossary
- **Coach / tutor**: the person teaching. Includes home tutors, studio owners and academy coaches. **Owner**: the coach who owns the workspace. **Assistant**: staff who may take attendance only.
- **Batch**: a recurring group of children taught together. **Class**: one dated session of a batch.
- **Update**: a coach-approved note a parent sees. **Observation**: a private note a coach records about a child, not yet shared.
- **Voice note**: up to 180 seconds of speech. **Draft**: AI-split text, one per child, not visible to parents. **Approve**: the tutor's action that publishes drafts in Parent Plus.
- **Teaching path**: the coach's own stages and signs in plain words, approved by the coach.
- **Connected family**: a parent whose account the coach approved for that child.
- **Consent**: guardian permission for photo or video, private or batch-shared, recorded per child.
- **In-app only**: delivery only through Parent Plus.

## 8. Content rules (microcopy)
Plain, warm, short. Say what happened and what to do next. Never blame the person. Never imply certainty the app lacks ("We cannot know if it was sent"). No gamified words (streak, level up, rank). Use "children" and first names. Currency ₹ with Indian grouping. Dates like "Sat 28 Nov". Errors keep the person's input. Errors sit under the field in the one shared FieldError (ONB-R03).

**Onboarding v2 microcopy (21 Dec 2026; full table in `../onboarding-v2/SPEC.md` section 3).** "Your role" with Teacher, Academy Owner, Both; "Display name (optional)", placeholder "e.g. Coach Priya"; "Up to 3" then "1 of 3 selected"; "Step n of 3"; "Continue"; "Name your academy"; "Shown to parents on invites and fees." (only if true); "Suggestions"; "Teach at another academy too? Optional."; "Name, code, or link"; "Bring {Academy} to life"; "Pick one to unlock your dashboard."; "Your dashboard unlocks after this step."; "Allow location to fill in your area automatically. You can type it instead."; "You've signed out."; tagline "Your Coaching Partner and Ecosystem".

**Banned lines (never ship):** "Make yourself at home", "Little strokes, big imagination", "A calmer teaching day starts here", "The people behind your teaching", "A little more connected", "DEVELOPMENT PREVIEW v0.14.0 . local" on product screens, "Messages could not be loaded" when signed out or in demo, "Your academy, your way", a "Write your own" chip, stage labels in the progress bar, "Skip" or "Finish" on Step 3.
