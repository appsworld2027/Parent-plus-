# Coach Plus V4+ — Product requirements (my personalised coaching space)

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product; it replaces every earlier product, design and flow decision here. Use this file only to understand code that already exists.

Status: AI-drafted 13 Dec 2026 by the V4+ PM role from the founder's "Coach Plus V4+ Complete Feature Master List", the "personalised coaching experience" design concept and three high-fidelity concept boards. The founder directed the build. Decisions marked PROVISIONAL follow AGENTS.md A5 and C11: the recommended option is taken, logged in [05-DECISIONS.md](05-DECISIONS.md) and reversible. **Not separately approved.**
Authority: level 4 (current product requirements) for V4+ work only. It never overrides founder decisions in `governance/DECISIONS.md`, AGENTS.md, or the V4 privacy rules (A8). Where V4+ and V4 disagree, [05-DECISIONS.md](05-DECISIONS.md) records which one wins and why.
Source note: the founder also linked a ChatGPT thread. It needs a sign-in, so it could not be read. The two attached documents come from that thread and are treated as its content.

## 1. The problem, from first principles
**Who:** a home tutor or small-batch coach in India (drawing, phonics, gymnastics, football, dance, music and similar). They teach alone from a phone. Most have no website, no designer and no time.
**What happens today:** Coach Plus V4 is a strong operations tool (classes, attendance, voice feedback, fees, families). It starts paying back only after the coach has entered students, taught classes and collected fees. The first session after sign-up shows a near-empty Today screen. The product feels like admin software, not like something made for *their* profession.
**Why it matters:** activation. A coach who creates a first batch and sees nothing useful does not come back for the second class. Retention in this segment is decided in the first ten minutes and the first week.
**The bet:** if the coach gets visible, personal value **immediately after creating their first batch** (without any more setup), they stay long enough for the operational features to pay back.

**Value moment ("Aha"):** within one minute of saving the first batch, the coach sees (1) an app that looks like it was made for their subject, with their name; (2) a ready plan for the next class; (3) one new idea to try; (4) an honest picture of the coaching they have set up; (5) a draft page about their classes that they could share.

## 2. Product principles (non-negotiable, each one is tested)
| # | Principle | Requirement | How we test it |
|---|---|---|---|
| P1 | Value before effort | Every V4+ surface works with only the first batch and the expertise. Extra inputs only refine. | Fixture "first batch only" renders every Phase 1 card with content. |
| P2 | Personalisation from day one | Expertise and schedule are used at once. | Pack chosen from batch name or profile without asking. |
| P3 | Professional pride, not sales | Coach-facing copy avoids "marketing", "sales funnel", "lead", "business setup". | Banned-words copy test across V4+ strings. |
| P4 | No fabricated information | Never invent qualifications, fees, reviews, students, demand, seats or ratings. Missing facts are left out or marked "Not provided". | Fabrication guard tests; phrase list ("high demand", "students love", "rated", "certified") fails the build. |
| P5 | Coach ownership | The coach approves anything public and can dismiss, edit or reset any suggestion. | Publish needs an explicit action; dismiss persists. |
| P6 | Privacy by design | No child name, photo, count of named children, contact or address on any public page or shareable asset. Child feedback stays inside Parent Plus. | Static and unit guards reuse `looksLikeContact` and child-name checks. |
| P7 | Optional growth | Growth simulator and opportunities are never required and never on the coach's first screen above class work. | Today priority tests. |
| P8 | No redundant data entry | One coach profile feeds theme, page, card, brochure, FAQ and plans. | Asset composers read only from the persona and approved page fields. |
| P9 | Consistent V4 design | Personalisation changes accent, illustration and copy only, inside V4 tokens (`src/ui/prototypeTheme.ts`). | Contrast test (WCAG AA) for every theme. |
| P10 | Free for coaches, no budget | No paid service, no LLM per request. Structured content packs, templates and deterministic rules. | Dependency review: only free open-source libraries. |
| P11 | Operations first | When a class needs action (attendance, held update, fee), it outranks discovery content. | Today ordering tests. |
| P12 | Physical safety | Gymnastics, football, dance, yoga: specific exercises only after age band and equipment are known; otherwise warm-up, observation and a "supervise" note. | Safety gate unit tests per physical pack. |

## 3. Users and jobs
| User | Main job | V4+ answer |
|---|---|---|
| Independent home tutor (primary, founder decision 3 Dec) | "Help me feel like a professional and teach well without extra work." | Identity, next-class plan, Try This, roadmap |
| Part-time coach | "Make my few classes look serious." | Page, visiting card, brochure |
| Academy owner | "Help my coaches prepare and present the academy well." | Same, per coach; entitlements (Module 16.10) |
| Academy-employed coach | "Show me what to teach next." | Teaching studio only; identity assets owned by the owner |
| Parent (guest, no app) | "Is this coach right for my child? When, how much, can my child join?" | Public page, FAQ, enquiry |

## 4. Experience map: six areas on one profile
| Area | Coach sees | Built from |
|---|---|---|
| My identity | Theme, avatar, page, card, WhatsApp images, brochure, QR | Persona + pack + approved page fields |
| My teaching | Next-class plan, Try This, four-week roadmap | Pack content + schedule + teaching path |
| My insights | Schedule observations, coaching at a glance | Class sessions, batches, holidays |
| My possibilities | Opportunities, growth simulator | Pack ideas + free windows + coach assumptions |
| My connections | Parent page, FAQ, enquiries | Page + FAQ + existing visitor and trial requests |
| My everyday work | Classes, attendance, feedback, fees (V4, unchanged) | Existing modules |

These are not five new tabs. Today shows short teaser cards; each opens a dedicated screen (studio). The bottom navigation stays as V4 (Today, Classes, Families/Feedback, Profile) unless the founder decides otherwise (D-V4P-07).

## 5. Coach journey and progressive enrichment
| Stage | Trigger | What appears |
|---|---|---|
| Profile created | Sign-up done | Name, default theme, neutral avatar |
| First batch saved | `batches` row + sessions | Celebration, themed Today hero, next-class plan, Try This, glance, schedule observations, roadmap teaser, draft page teaser |
| Exploring | Coach opens studios | Card, WhatsApp images, brochure, simulator, opportunities |
| More info given | Age band, level, equipment, about text | Sharper plans, richer page, more FAQ answers |
| First class taught | Attendance saved | Class closure, feedback chips from session objective |
| Families connected | Parent claims | Individual observations, parent preview (V4) |
| Regular use | 4+ weeks of history | Continuity: next plan follows the last approved one; real milestones |
| Mature | Months of data | Operational insights from real attendance and fees |

## 6. Scope: 16 modules, 173 requirements, mapped to the existing build
Status legend: **Reuse** = exists in V4, only wired in · **Extend** = an existing module changes · **New** = new module · **Later** = Phase 3 or 4 · **Out** = conflicts with a founder decision (see decision).

| Module | IDs | Status | Existing code to reuse | Phase |
|---|---|---|---|---|
| M1 Persona engine | 1.01–1.10 | New (`src/persona`, `src/curriculum`) | `src/provider` profile, `src/onboarding` | P0 |
| M2 Theme and avatar | 2.01–2.10 | New (`src/identity`) | `src/ui/prototypeTheme.ts` tokens | P1 |
| M3 Today activation | 3.01–3.14 | Extend `src/today` | `TodayTop`, `TodayTiles`, `NeedsYou`, `todayHeader.ts` | P1 |
| M4 Schedule observations | 4.01–4.11 | New engine (`src/insights`) | `src/classes/weekClash.ts`, `src/holidays`, `repeat.ts` | P0 engine, P1 UI |
| M5 Coaching at a glance | 5.01–5.09 | New engine (`src/insights`) | class sessions, attendance (5.08 later) | P0 engine, P1 UI |
| M6 Expansion opportunities | 6.01–6.10 | New (`src/possibilities`) | `repeat.ts` for 6.10 batch draft | P3 |
| M7 Growth simulator | 7.01–7.08 | New (`src/possibilities`) | none | P3 |
| M8 Personal webpage | 8.01–8.14 | Extend `src/coachpage` | `page.ts` rules, `PublicCoachPage`, `coach_pages` | P1 draft, P2 publish |
| M9 Identity and sharing studio | 9.01–9.14 | New (`src/identity/assets`) | `shareMessage`, `src/outbound` | P2 |
| M10 Parent journey, FAQ, enquiry | 10.01–10.14 | New FAQ (`src/faq`); Reuse enquiry | `src/visitors`, `src/trials` | P2 |
| M11 Next-class plan | 11.01–11.12 | New (`src/teaching`) | class sessions; `src/teachingpath` | P1 |
| M12 Try This Out | 12.01–12.08 | New (`src/teaching`) | none | P1 |
| M13 Monthly roadmap | 13.01–13.10 | New generator, Extend teaching path | `src/teachingpath/path.ts` (stages, approve, versions) | P1 |
| M14 Observation and parent communication | 14.01–14.08 | Extend | `src/voice`, `src/observations`, `src/learning` | P3 |
| M15 Prepared workspace | 15.01–15.09 | Mostly Reuse | registers, attendance, cancel kit, reminders exist | P1 audit, P3 gaps |
| M16 Platform capabilities | 16.01–16.12 | New + Extend | Supabase RLS, `src/privacy`, `src/diagnostics.ts` | With each phase |

Requirement-level traceability (every ID, its acceptance criterion and its test) is in [03-MODULE-SPECS.md](03-MODULE-SPECS.md). Expertise content rules are in [04-EXPERTISE-PACKS.md](04-EXPERTISE-PACKS.md).

## 7. What is deliberately different from the concept boards (honesty fixes)
| Concept board shows | Problem | V4+ does instead |
|---|---|---|
| "High demand for early slots" | Invented demand (P4) | "Free window: Saturday morning. Something to consider." |
| "Business Growth Simulator", "Marketing Kit", "Coaching Business at a Glance" | Sales language (P3) | "Imagine the possibilities", "Made for you to share", "A little look at your coaching world" |
| "Group · 24 members" on a WhatsApp card | Invented number | No member count on any generated asset |
| Photographic coach faces | Claims a likeness; real-person imagery | Original illustrated avatars, generic, no face likeness (2.02, D-V4P-04) |
| "coachplus.in/c/ananya-art" public URL with Google indexing | Founder D-03 kept public listing out at first; D-V4P-03 (decided 14 Dec 2026) allows a readable slug and indexing | Published slug pages are indexable (`index,follow`); the unlisted token link still works; drafts and unpublished pages are never indexed |
| Child photos on brochure and posters | Child imagery on promotional assets (A8) | Illustrations only; no child photo on any shareable asset |
| "Watch Intro" video | No video feature exists | Out until a media decision |

## 8. Success metrics (measured, never estimated; instrumentation in Module 16.11)
| Metric | Definition | Target (hypothesis, to validate) |
|---|---|---|
| Activation | Coach who saves a first batch and opens at least one V4+ card within 24 h | 60% |
| Aha depth | Distinct V4+ cards opened in the first session after batch creation | ≥ 2 |
| Teaching return | Coaches opening the next-class plan in week 2 | 40% |
| Pride action | Coaches who download or share one identity asset within 14 days | 25% |
| Week-4 retention | Coach active in week 4 after first batch | +10 points vs V4 baseline |
| Trust | Reports of wrong or invented information on a page or plan | 0 |
Analytics are privacy-safe: event names and coach id only; never child data, never page text.

## 9. Out of scope for V4+
Public directory or search of coaches; payments on the public page; reviews or ratings; AI-generated faces or likeness; an LLM answering parents; automatic posting to WhatsApp; WhatsApp Business API; video; any paid service.

## 10. Phases (detail and gates in [02-ROADMAP-WITH-GATES.md](02-ROADMAP-WITH-GATES.md))
`P0 Foundations · P1 Aha moment · P2 Identity and connections · P3 Long-term intelligence · P4 All packs, language, hardening · P5 Integration into MM/development and founder test`
