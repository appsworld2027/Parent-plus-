# 11 Prototype v4 guide

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product; it replaces every earlier product, design and flow decision here. Use this file only to understand code that already exists.

File: `prototype/coach-plus-prototype-v4.html` (single file, opens in any browser, no install). Built from the v3 prototype; all people and data are fictional; nothing is sent or saved; reload resets.

> **Superseded views (21 Dec 2026, DEV-ONB):** the sign-up, set-up and "create academy" views of this prototype are superseded by Onboarding v2 (`../onboarding-v2/SPEC.md`). Build to the spec, not to those views. All other views stay the UI reference.

## What changed from v3
| Area | v3 | v4 |
|---|---|---|
| Child feedback | WhatsApp share kit, one chat per child | Speak feedback: voice, split by child, approve, delivered inside Parent Plus |
| Parents | optional app view | Families ring, invite (no child content), claim and approve, held updates for 30 days, "what this parent sees" |
| Money | records and reminders | adds UPI link, parent says paid, coach confirms once |
| Journeys | 14 phases | 26 tours: 15 coach stages, 5 children's stories, 6 scenario groups (46 scenarios S-01 to S-46) |
| Still WhatsApp | everything | only non-child items: Class Page link, info sheet, group recap with no names, fee reminder, invite link |

## How to review
1. Open the file. Tap **Coach journeys**. Pick any tour, then **Next** at the top of the phone.
2. Coach stages: the full life of a coach. Children's stories: Aditya, Ria, Aarav, Kiara, Zoya. Scenario library: each scenario opens the right screen with the Given/When/Then as the hint.
3. Speak feedback: the speech is simulated, the name splitting is real. Edit the "What was said" text and press Stop to see the split. Try the five samples.
4. Offline checkbox shows honest states. "View as" switches Owner, Admin, Coach.

## What is real and what is simulated
Real: roster-based name splitting, ambiguity and comparison handling, name guard on approve, held and delivered states, connect and disconnect, UPI confirm-once, tours and scenarios.
Simulated: recording, transcription, WhatsApp, push, photo reading, QR, email.

## Known limits
Assistant role is not in the role selector; S-40 opens Staff only. Voice samples assume the Clay Juniors roster. Counts of v3 requirement coverage in the side panel are carried over unchanged.

## Test evidence (4 Dec 2026, headless Chrome)
All 26 tours walked, 128 steps, no console errors. Checked: happy path creates four updates (Ria connected, others held); same-first-name sentence blocks approve until assigned; comparison blocks approve with "Remove Aarav"; failure shows retry; invite claim and approve delivers held updates; UPI confirm creates one receipt.
