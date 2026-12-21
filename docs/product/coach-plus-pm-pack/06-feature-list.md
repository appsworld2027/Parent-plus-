# 06 Feature list (Coach side, v4)

Columns: **ID** (this pack) · **PRD** (ID in `PRD.md`, or New) · **Pri** M must for pilot, S should, C could, D deferred · **Wave** (`docs/product/coach-build/`) · **Status** from `docs/product/PRD_STATUS_MAP.md` and `BACKLOG.md`: Built-dev = whole sub-feature tested on dev; Partial = code exists, gaps; Slice = a Coach Plus slice was built with tests but the PRD row is still Partial; Not touched · **Proto** = shown in prototype v4 (Y clickable, S simplified, N not shown).
Production-ready: none. Counts at the end.

## A. Account and setup
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-A1 | Sign up with email, password of 6+ characters with a hint, optional Google (flag); see ONB-R01 in `../onboarding-v2/SPEC.md` | C1.1 | M | 4 | Partial | Y |
| CP-A2 | Email verification, resend limit, link on other device | C1.1 | M | 4 | Partial | Y |
| CP-A3 | Password recovery, change password | C1.1 | M | 4 | Partial | Y |
| CP-A4 | Session expiry, sign out this device or all, unsent drafts kept 7 days | C1.1 S1.1 | M | 4 | Partial | Y |
| CP-A5 | Quick start: one class, first names, today's session | New (slice built) | M | 2 | Slice | Y |
| CP-A6 | Create workspace (coach name, class name, time zone, INR) | C2.1 | M | 4 | Partial | Y |
| CP-A7 | One own academy per coach (may also join others; replaces "one academy per tutor", Onboarding v2) | C2.1 | M | 4 | Partial | S |

## B. Profile, page, discovery
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-B1 | Provider profile (type, area, subjects, ages, delivery, qualifications) | C1.2 | M | 4 | Partial | Y |
| CP-B2 | Verification states with reasons, resubmit, evidence private | C1.2 | M | 4 | Partial | Y |
| CP-B3 | Listing setup, preview is not publish | C1.3 | S | 4 | Partial | Y |
| CP-B4 | Class Page: about, area only, open seats, no child names or flat number | New (slice built) | M | 4 | Slice | Y |
| CP-B5 | Share Class Page link (WhatsApp, non-child) and QR poster | New | M | 4 | Slice | Y |
| CP-B6 | Turn page off; link shows nothing | New | M | 4 | Slice | Y |

## C. Children and roster
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-C1 | Add and edit child (name, age, level, guardian name) | C3.2 | M | 2 | Partial | Y |
| CP-C2 | Batches: create, edit, archive, restore, capacity | C3.1 | M | 2 | Partial | Y |
| CP-C3 | Import roster from register photo, checked row by row | C3.2 | S | 2 | Partial | Y |
| CP-C4 | Enrolment states: active, trial, pending, paused, transferred, exited | C3.2 | M | 4 | Partial | Y |
| CP-C5 | Leave a batch with end date; transfer; archive child | C3.2 | M | 4 | Partial | Y |
| CP-C6 | Child story: timeline of stage, attendance, updates, fees in one place | New | S | 5 | Not touched | Y |

## D. Schedule and changes
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-D1 | One dated class with overlap warning | C5.1 | M | 2 | Partial | Y |
| CP-D2 | Repeating schedule with preview and no duplicates | C5.1 | M | 2 | Partial | Y |
| CP-D3 | Holidays: fixed national dates and tutor-entered dates | C5.1 | M | 2 | Partial | Y |
| CP-D4 | Reschedule keeps same record and old time | C5.2 | M | 2 | Partial | Y |
| CP-D5 | Cancel with reason; restore without duplicate | C5.2 | M | 2 | Partial | Y |
| CP-D6 | Notice state: "families not told" until sent in app | C5.2 | M | 2 | Partial | Y |
| CP-D7 | I cannot teach today: cancel all remaining today | New (slice built) | M | 2 | Slice | Y |
| CP-D8 | Venue closed or rain preset reasons | C5.2 | S | 2 | Partial | Y |
| CP-D9 | Parent calendar shows changes | C5.2 P3 | M | Parent | Partial | S |
| CP-D10 | Make-up classes: eligible, request, propose, accept, complete | C5.3 | S | 2 | Partial | Y |
| CP-D11 | Venue notes (slot, rent, approval, end date, 45-day warning) | New | C | 4 | Not touched | Y |
| CP-D12 | Class info sheet (bring, make-up rule, next classes) | New (slice built) | S | 2 | Slice | Y |

## E. Class day
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-E1 | Attendance: nobody pre-marked, draft, roster-changed check | C7.1 | M | 6 | Built-dev | Y |
| CP-E2 | Correct attendance with reason and history | C7.2 | M | 6 | Built-dev | Y |
| CP-E3 | One-minute class: topics tapped from path or typed | New (slice built) | M | 2 | Slice | Y |
| CP-E4 | Notice 2 or 3 children with sign and level (tried, with help, on own) | New (slice built) | M | 2 | Slice | Y |
| CP-E5 | Safety glance at class start (health note, pick-up) | New (slice built) | M | 2 | Slice | Y |
| CP-E6 | Smart defaults and signals from parents (running late, missing) | C7.1 | S | 2 | Partial | Y |
| CP-E7 | Excused status and attendance patterns (3 in a row) | C7.1 C4.2 | S | 2 | Partial | S |

## F. Feedback and progress
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-F1 | Speak feedback per batch (record up to 180 s, retry, auto-stop) | C12.1 | M | 1 | Not touched | Y |
| CP-F2 | Transcribe via swappable adapter (Free now, Paid off); failure keeps audio up to 24 h | C12.2 | M | 1 | Not touched | Y (sim) |
| CP-F3 | Split transcript by child from roster; ambiguous or unknown go to "needs assigning" | C12.2 | M | 1 | Not touched | Y (real splitter) |
| CP-F4 | Review drafts: edit, skip child, assign text, add skills | C12.3 | M | 1 | Not touched | Y |
| CP-F5 | Approval guard: no other child's name in a child's note | C12.3 C8.1 | M | 1 | Partial | Y |
| CP-F6 | Approve publishes one in-app update per child; media only with recorded consent | C12.3 C8.2 | M | 1 | Partial | Y |
| CP-F7 | Audio and draft retention: audio deleted on approve or discard (max 24 h); unapproved text 7 days | C12 S4.2 | M | 1 | Not touched | Y (shown) |
| CP-F8 | Typed update with audience review (batch or one child), revise with versions, remove | C8.1 C8.2 | M | 2 | Partial | Y |
| CP-F9 | Publish states: draft, scheduled, published, failed, removed; retry once | C8.1 | M | 2 | Partial | Y |
| CP-F10 | Teaching Path: capture by four spoken questions or start from a sample | New (slice built) | S | 5 | Slice | Y |
| CP-F11 | Edit and approve path; promise-language guard; versions kept | New (slice built) | S | 5 | Slice | Y |
| CP-F12 | Parent view of path ("what we work on", "what you may notice") | New (slice built) | S | 5 | Slice | Y |
| CP-F13 | Subject skill checklists (phonics, art, craft, dance, karate) as data | C13.1 | S | 5 | Partial | Y |
| CP-F14 | Monthly child card from attendance, topics, observations; approve, withdraw if stale | New (slice built) | M | 5 | Slice | Y |
| CP-F15 | Portfolio and reading clips (consented, private bucket) | C13.2 | C | 5 | Partial | S |
| CP-F16 | Home practice suggestions from ticked skills only | C13.3 | C | 5 | Partial | Y |
| CP-F17 | Parent reactions (one tap) visible to coach as counts | P7 | S | 2 | Slice | S |
| CP-F18 | Milestone moments (finished piece) with optional photo | C8.1 | S | 5 | Partial | S |

## G. Families and connection
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-G1 | Invite parent by link or QR; text carries no child content | C8.2 P1 | M | 2 | Partial | Y |
| CP-G2 | Approve or reject parent claim; disconnect ends access at once | C8.2 | M | 2 | Partial | Y |
| CP-G3 | Families connected ring and per-batch list | New | M | 2 | Not touched | Y |
| CP-G4 | Held updates for unconnected families (30 days), delivered on connect | New | M | 2 | Not touched | Y |
| CP-G5 | Re-invite with one tap; invite at trial accept | New | S | 4 | Not touched | Y |
| CP-G6 | Parent preview ("what this parent sees") | New (slice built) | M | 2 | Slice | Y |

## H. Messaging and notices
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-H1 | In-app threads per family and child | C9.1 | M | 2 | Partial | Y |
| CP-H2 | Block, unblock, report; independent triage | C9.1 S5.1 | M | 6 | Partial | Y |
| CP-H3 | Announcements to a batch with recipient count, retry failed only | C9.2 | M | 2 | Partial | Y |
| CP-H4 | Kind check-in after 2 missed classes (in app) | New (slice built) | S | 2 | Slice | Y |
| CP-H5 | Follow-up queue, closes with an outcome | C9.3 | S | 2 | Partial | Y |
| CP-H6 | Content-free push and delivery state (queued, sent, failed) | C9.2 S3.1 | M | 0 / 2 | Partial | S |

## I. Money
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-I1 | Fee plan with versions; old invoices never change | C10.1 | M | 3 | Partial | Y |
| CP-I2 | Monthly invoices per enrolment, preview before create | C10.2 | M | 3 | Partial | Y |
| CP-I3 | UPI payment link (plain `upi://pay`), set once | C10.4 | M | 3 | Not touched | Y |
| CP-I4 | Parent "I paid" then coach confirms receipt (idempotent) | C10.3 C10.4 | M | 3 | Not touched | Y |
| CP-I5 | Part payment, reverse receipt with reason, void invoice | C10.2 | M | 3 | Partial | Y |
| CP-I6 | Dispute, credit note, receipt preview | C10.2 | S | 3 | Partial | Y |
| CP-I7 | Fee reminder tones; one family only (WhatsApp allowed, default) | C10.3 | S | 3 | Slice | Y |
| CP-I8 | Packs, terms, camps (records only) | New (slice built) | C | 5 | Slice | Y |
| CP-I9 | Reconciliation expected vs received | C10.3 | S | 3 | Not touched | S |

## J. Trials, waitlist, growth
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-J1 | Trial queue and request | C6.1 | M | 4 | Partial | Y |
| CP-J2 | Accept (seat held 48 h), propose time, decline with reason, expiry | C6.2 | M | 4 | Partial | Y |
| CP-J3 | Enrol after trial with parent confirmation | C6.3 | M | 4 | Partial | Y |
| CP-J4 | Waitlist and fair seat offer | New | S | 4 | Not touched | Y |
| CP-J5 | Visitor request from Class Page (trial or waitlist) | New (slice built) | M | 4 | Slice | Y |
| CP-J6 | Refer a family (tutor-to-tutor later) | P12.1 | C | Parent | Not touched | N |
| CP-J7 | Workshops and camps with capacity and fee | C14.1 | C | 5 | Not touched | Y |
| CP-J8 | Material kit fee as extra line | C14.2 | C | 5 | Not touched | Y |

## K. Safety and trust
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-K1 | Safety card (contact, health note, pick-up, parent agreed); missing is shown | New (slice built) | M | 2 | Slice | Y |
| CP-K2 | Private safety notes never shown to parents | New (slice built) | M | 2 | Slice | Y |
| CP-K3 | Photo and video consent per child, private and batch; withdrawal removes media | C8.3 P8 | M | 2 | Partial | Y |
| CP-K4 | Audit trail of actions (who, when, what) | S4.1 | S | 6 | Partial | Y |
| CP-K5 | Support and safeguarding cases with urgent path | C11.3 S5.1 | M | 6 | Partial | Y |

## L. Staff and insights
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-L1 | Invite staff; owner handover; suspend | C2.2 C2.3 | S | 4 | Partial | Y |
| CP-L2 | Assistant role: first attendance only | C2.2 | S | 4 | Partial | Y |
| CP-L3 | Reports: attendance, enrolment, collection, communication; export with formula guard | C11.1 | S | 5 | Partial | Y |
| CP-L4 | Today metrics with definitions and sources | C4.3 | S | 2 | Partial | Y |

## M. Account, data, support
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-M1 | Today: next class, needs-you queues, tiles | C4.1 C4.2 | M | 2 | Partial | Y |
| CP-M2 | Preferences (time zone, reminders, quiet hours) | C11.2 | S | 6 | Partial | Y |
| CP-M3 | Activity history (owner) | S4.1 | S | 6 | Partial | Y |
| CP-M4 | Report a problem with personal data scrubbed | C11.2 | S | 6 | Partial | Y |
| CP-M5 | Data export request | C11.2 S4.2 | S | 6 | Partial | Y |
| CP-M6 | Account closure request (verified, retention rule) | C11.2 S4.2 | S | 6 | Partial | Y |
| CP-M7 | Offline: refuse or keep draft; never claim success | X10 | M | all | Partial | Y |

## N. Multi-venue week
| ID | Feature | PRD | Pri | Wave | Status | Proto |
|---|---|---|---|---|---|---|
| CP-N1 | My Week: this workspace plus own slots plus other academies (time and place only), clash and travel gaps | New (slice built) | S | 4 | Slice | Y |
| CP-N2 | Venue note warnings | New | C | 4 | Not touched | Y |

## Deferred (D)
Phone OTP sign-in (paid SMS), payment gateway (S3.2), identity verification (S3.3), public directory and ratings, paid placement, lunar-festival calendar auto-prompts, multi-academy ownership, AI-written reports without coach edit, parent-to-parent features.

## Counts
Features listed: 103 rows across A to N. Priority: Must 63, Should 32, Could 8. Status: Built-dev 2, Slice 22, Partial 61, Not touched 18. Prototype v4: clickable (Y) 94, simplified (S) 8, not shown (N) 1. Production-ready: 0.
