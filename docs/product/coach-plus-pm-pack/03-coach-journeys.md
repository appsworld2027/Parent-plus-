# 03 Coach journey: 15 stages

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product; it replaces every earlier product, design and flow decision here. Use this file only to understand code that already exists.

Each stage lists the coach's goal, the steps, the moment of truth, what can go wrong, and the feature and scenario IDs (`06`, `05`). The prototype v4 has one guided tour per stage.

| # | Stage | Coach says | Main steps | Moment of truth | Feature IDs | Scenarios |
|---|---|---|---|---|---|---|
| 1 | Join | "Let me in without paperwork" | Sign up with email; verify; 3-step onboarding (about you, name your academy, launchpad: first class or first students); sign in later (Onboarding v2: `../onboarding-v2/SPEC.md`) | Workspace ready in under 3 minutes | CP-A1..A4 | S-01 S-02 |
| 2 | First 10 minutes | "Show me something useful today" | Quick start: class name, type, day/time, first names (or sample register photo); safety cards prompt | A class with a roster and today's session exists | CP-A5, CP-C1, CP-K1 | S-03 S-04 |
| 3 | Capture my way | "I know it. Help me say it" | Answer 4 spoken questions; AI drafts stages and signs in coach's words; edit; approve; preview for parents | Coach reads the draft and says "that sounds like me" | CP-F10..F13 | S-05 S-06 |
| 4 | Get found | "Let the right families nearby find me" | Complete profile; submit for check; build Class Page (about, seats, no address); share link; QR poster | Page shows real open seats without exposing flat number | CP-B1..B6 | S-07 S-08 |
| 5 | Trial, waitlist, enrol | "Fill my few seats well" | Receive trial request; accept (holds a seat 48 h), propose time or decline; enrol after trial; waitlist offer to oldest | Seat goes to the right child once, fairly | CP-J1..J6 | S-09..S-12 |
| 6 | Connect families | "Parents must actually join" | Invite by link (no child content) via WhatsApp or QR; approve claim after checking child; see connected ring; re-invite; held-update delivery on connect | 60% of families connected within 4 weeks | CP-G1..G6 | S-13 S-14 |
| 7 | Plan my week | "Show me every place I must be" | Repeating schedule with preview; holidays; venue notes; My Week with clashes and travel gaps | A clash is found before parents see it | CP-D1..D6, CP-N1..N2 | S-15 S-16 |
| 8 | Run the class | "Under a minute while kids pack up" | Safety glance; attendance (nobody pre-marked); topics; notice 2 or 3 children with level tap | Class saved in under 60 seconds after attendance | CP-E1..E6 | S-17..S-19 |
| 9 | Speak feedback | "Just let me talk" | Tap Speak; talk up to 3 minutes about the class and children; AI splits per child; review each draft; fix unassigned; approve; parents see in app | 4 children, 4 correct drafts, 1 tap approve | CP-F1..F9 | S-20..S-26 |
| 10 | Show progress | "Help parents notice small wins" | Monthly child card from attendance, topics, observations; add home idea; approve; portfolio and reading clips; home practice suggestions | Parent sees "what we worked on" and "what I noticed" for their child only | CP-F14..F20 | S-27 S-28 |
| 11 | Get paid | "No awkward money talks" | Fee plan; monthly invoices; UPI link; parent says paid; coach confirms; part payment; reminder tone; packs, terms, camps, kit | Balance is right and the reminder is polite | CP-I1..I9 | S-29..S-32 |
| 12 | When things change | "Tell everyone, once" | I cannot teach today; cancel; reschedule; holiday; venue closed; make-up offer and acceptance | Every affected family is told once in app, with a next step | CP-D7..D12 | S-33..S-36 |
| 13 | Keep families | "Notice early; protect my evenings" | Kind check-in after 2 absences; messages with block/report; announcements with recipient count; follow-up queue | A child who might drift is noticed without prediction | CP-H1..H6 | S-37..S-39 |
| 14 | Grow and delegate | "Add help without losing control" | Invite assistant (attendance only); batches; workshops and camps; kit fees; reports; export | Helper marks attendance; coach corrects with reason | CP-L1..L4, CP-M1..M3, CP-J7..J8 | S-40..S-42 |
| 15 | Trust and account | "My data, my choice" | Support and safety cases; problem report without personal data; data export; closure request; sign out everywhere | Closure and export are verifiable | CP-M4..M9 | S-43..S-46 |

## Stage details that builders often miss
**Stage 2.** Class length defaults to one hour; ages, fees and parent details can wait. The first class is today at 19:00 unless the coach says otherwise. Quick start must never create duplicates if tapped twice.
**Stage 3.** The path is optional: attendance, fees and updates work without it. A stage's "when" is what the class works on, never a child deadline; promise language is blocked.
**Stage 5.** Accept holds one seat for 48 hours (default D-07). Decline needs a reason from a list. Enrol is one atomic action with a recorded parent confirmation; no automatic merge by name.
**Stage 6.** The invite text contains no child name or content, only the coach name, class name and link. Claims are never auto-approved; the coach checks child, age and batch. Disconnect ends access at once.
**Stage 8.** Notice list suggests children not noticed for longest; it is a turn list, not a judgement. A child absent today cannot be noticed.
**Stage 9.** Voice is capped at 180 seconds; audio is deleted at approve or discard and at most after 24 hours; unapproved transcript and drafts are deleted after 7 days.
**Stage 12.** Notices are in-app and push is content-free ("New update from your coach"). A change that affects families always has a "notice not yet sent" state until the coach sends it.
**Stage 15.** Closure records a request and does not delete anything until verified; retention rules need legal review.
