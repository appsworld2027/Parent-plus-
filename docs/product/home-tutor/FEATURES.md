# Home tutor scope: features and status (3 December 2026)

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product; it replaces every earlier product, design and flow decision here. Use this file only to understand code that already exists.

Status basis: file and keyword review of `MM/development` at c38c2e7. App and tests were not run for this review. "Built" means code exists, not that it is released or verified on hosted.

## Persona (hypothesis, not yet validated with tutors)
A home tutor teaching phonics, art or craft in a residential society, in small batches, working from a phone and handling teaching, admin and fees alone.

Value proposition: speak briefly after class; parents see their child's progress privately in Parent Plus.

## Founder decisions (3 December 2026, chat)
- MVP and Next phases are in scope; Later is parked.
- Child reports are shared only inside Parent Plus, never on WhatsApp groups.
- Parent Plus must be a secure place for parents and coaches to share.
- Feedback capture must add very little tutor load (voice or transcript).

## Open decisions
- Removal of report sharing outside Parent Plus follows from the founder decision; open: timing, class-update sharing, and whether fee reminders and receipts may stay on WhatsApp (recommended: remove report and class-update sharing, keep fee reminders with no report content). Existing outbound paths to review: src/classshare, src/observations/WhatsAppReview.tsx, src/reports, src/checkins, src/fees.
- Older documents (for example DEVELOPER_GUIDE.md and AGENTS.md) still mention WhatsApp sharing.
- Optional content-free WhatsApp/SMS nudge (any paid messaging needs approval).
- First tutor segment (recommended: phonics).
- UPI link: earlier pilot direction shelved payment work; confirm sequencing and approach before build. No paid service without approval.

## Features (9 built, 11 partial, 5 not built)
| # | Feature | Phase | Status | Exists today | Remaining |
|---|---|---|---|---|---|
| 1 | Tutor profile | MVP | Built | Provider profile screen | Home-tutor wording not reviewed |
| 2 | Batches and students | MVP | Built | Classes and roster | - |
| 3 | Parent invite, OTP login, consent | MVP | Partial | Invitation and parent approval | Phone OTP |
| 4 | Class schedule | MVP | Built | Schedule, repeating classes | - |
| 5 | Reschedule and make-up classes | MVP | Built | Make-up and venue/reschedule | - |
| 6 | One-tap attendance | MVP | Built | Attendance | Tap count not measured |
| 7 | Voice feedback (Hindi, English, mixed) | MVP | Not built | - | Recording and transcription |
| 8 | AI draft split by child, unclear names flagged | MVP | Not built | - | All |
| 9 | Tutor review, edit, approval | MVP | Partial | Review of typed feedback | Approval of voice drafts |
| 10 | Optional photo of child's work | MVP | Partial | Class media code | Hosted enablement unconfirmed |
| 11 | Private parent feed | MVP | Built | Reviewed per-child feed | - |
| 12 | Private one-to-one replies | MVP | Built | Parent messages, block and report | - |
| 13 | New-update notification | MVP | Partial | In-app banner, web push | Native Android push; batch notice sends batch name and coach's free text, so make it content-free |
| 14 | Fee tracking and payment status | MVP | Built | Fees and receipts | - |
| 15 | UPI payment link and fee reminders | MVP | Partial | WhatsApp fee reminders | UPI link |
| 16 | Privacy controls | MVP | Partial | Child-scoped access, consent | Remove report sharing outside Parent Plus; delete audio after approval |
| 17 | Skill checklists (phonics, art, craft) | Next | Partial | Fixed skill tags in Post form | Per-subject checklists and progress |
| 18 | Portfolio: artwork and reading clips | Next | Partial | Photos with feedback | Portfolio view, reading clips |
| 19 | Monthly progress report | Next | Partial | Monthly report card; sends by WhatsApp share or copy text | Deliver inside Parent Plus; remove WhatsApp share; include approved voice feedback once built |
| 20 | Home practice suggestions | Next | Partial | Manual 'try at home' line | AI suggestion with tutor approval |
| 21 | Public tutor profile | Later | Built | Listing and coach page (off by default) | Publishing setup to verify |
| 22 | Parent referrals | Later | Not built | - | All |
| 23 | Demo class booking | Later | Partial | Trial requests and enrolment | Demo booking flow to confirm |
| 24 | Workshops and camps | Later | Not built | - | All |
| 25 | Material kit fees | Later | Not built | - | All |

## Requirements for new and partial items (proposed, need a Feature Contract)
- Voice (7-9): one recording per batch; only the tutor's voice summary is captured; AI splits by child, never invents observations, flags unclear names; nothing reaches a parent before tutor approval; audio is deleted after approval. Target: under 60 seconds per batch including approval.
- Identity (3): parents join by tutor invite and verify by OTP; parent consent before child data is shared.
- Privacy (16): parents see only their child, tutors only their batches; no public report links or report share button; one child per photo by default, group photos need every family's consent; notifications carry no name, report or photo.
- UPI (15): payment status must not be marked paid without evidence (PRD C10).
- Next (17, 18, 20): subject skill checklists; portfolio with consented artwork and reading clips; home practice suggestions approved by the tutor. Reading clips record a child, so need explicit parent consent and a retention rule.

## Validation proposed before building voice
8-10 tutors send voice notes for two weeks, processed manually, with consent and without storing real child data in the repo or development database. Proposed pass marks: 70% of classes get feedback; at least half the tutors say they would pay. Not run.

PRD section 6A and the full sub-feature status map: [PRD status map](../PRD_STATUS_MAP.md).
