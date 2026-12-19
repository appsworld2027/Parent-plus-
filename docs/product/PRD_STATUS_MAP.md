> **Dated snapshot (4 Dec 2026), not current status.** The counts below predate V4 gates G1 to G8 (all PASS, 6 Dec) and the V4+ build (168 of 173 requirements Done on 19 Dec). Current status: [SESSION_STATE.md](SESSION_STATE.md), [coach-build/FEATURE_MAP.md](coach-build/FEATURE_MAP.md) and [coach-v4plus/REQUIREMENTS-REGISTER.csv](coach-v4plus/REQUIREMENTS-REGISTER.csv). Refresh this map before using it for a status claim (conflict C-06 in [PRODUCT_MASTER.md](PRODUCT_MASTER.md)).

# PRD status map (4 December 2026)

Basis: reading code, tests and existing records on `MM/development` at 4203dea. App, device and hosted behaviour were not run for this map. Records cited: PROTOTYPE_TRACE.md, BACKLOG.md and SESSION_STATE.md (CI: 2,155 browserless tests passed on the 3 December merge).

## Definitions
- **Built and tested (dev):** the whole sub-feature exists with automated tests, on `MM/development` only.
- **Good to go in prod:** none are verified. `main` is untouched, release needs the founder's `/approve`, and export, device, screen reader and several hosted checks are not run. Count is 0 everywhere.
- **Partial:** some of the sub-feature exists or it has a known gap.
- **Not touched:** nothing found in code.

## Summary (existing 74 PRD sub-features)
| Side | Sub-features | Built and tested (dev) | Good to go in prod | Partial | Not touched |
|---|---|---|---|---|---|
| Parent (P1-P11) | 30 | 3 | 0 | 22 | 5 |
| Coach (C1-C11) | 31 | 2 | 0 | 29 | 0 |
| Shared (S1-S6) | 13 | 0 | 0 | 7 | 6 |
| **Total** | 74 | 5 | 0 | 58 | 11 |

## New sub-features from the home tutor additions (section 6A)
| Side | New sub-features | Built and tested (dev) | Good to go in prod | Partial | Not touched |
|---|---|---|---|---|---|
| Parent | 4 | 0 | 0 | 2 | 2 |
| Coach | 9 | 0 | 0 | 3 | 6 |
| **Total** | 13 | 0 | 0 | 5 | 8 |

## Combined (PRD plus additions)
| Side | Sub-features | Built and tested (dev) | Good to go in prod | Partial | Not touched |
|---|---|---|---|---|---|
| Parent | 34 | 3 | 0 | 24 | 7 |
| Coach | 40 | 2 | 0 | 32 | 6 |
| Shared | 13 | 0 | 0 | 7 | 6 |
| **Total** | 87 | 5 | 0 | 63 | 19 |

## Parent side
| ID | Status | Evidence or gap |
|---|---|---|
| P1.1 | Partial | Email and password sign-in; PRD wants phone OTP |
| P1.2 | Partial | Recovery built; no OTP |
| P1.3 | Built and tested (dev) | Family and child setup; tests/parent-identity-database.test.ts |
| P1.4 | Partial | Coach/Parent space switch built; multiple guardians not built |
| P2.1 | Partial | New-from-coach banner; no action queue |
| P2.2 | Partial | Home shows real week totals; no provider summary |
| P2.3 | Partial | Family plans and reminders; no provider materials |
| P3.1 | Partial | Week view of family plans; not class calendar |
| P3.2 | Partial | Coach repeating classes built; no parent calendar view |
| P3.3 | Partial | Coach make-up offer record; parent view not built |
| P4.1 | Not touched | Explore is a static activity list; no provider search |
| P4.2 | Partial | Public coach page and visitor form; off by default |
| P4.3 | Partial | Provider verification exists; no moderation |
| P5.1 | Partial | Visitor trial form; no parent-account request |
| P5.2 | Partial | Coach responds; parent view limited |
| P5.3 | Partial | Trial enrolment, pause and resume on coach side |
| P6.1 | Partial | Static activity catalogue |
| P6.2 | Built and tested (dev) | Private together-time logs; tests/parent-model.test.ts, e2e/parent-workspace.spec.ts |
| P7.1 | Partial | Timeline built; attendance view is behind a non-production flag |
| P7.2 | Partial | Reviewed feedback and reactions; home activity is a manual line |
| P7.3 | Not touched | No development-history sharing found |
| P8.1 | Partial | Coach class media in private storage; parent memories are text only |
| P8.2 | Built and tested (dev) | Parent media permissions; tests/class-media.test.ts |
| P9.1 | Not touched | No parent fee screen found |
| P9.2 | Not touched | Receipts go from coach by WhatsApp; no parent payment |
| P10.1 | Partial | In-app banner and web push; no native push |
| P10.2 | Partial | In-app thread with block and report; no delivery or read state |
| P11.1 | Partial | Media permissions only; no full privacy centre |
| P11.2 | Not touched | Export and closure exist for coach only |
| P11.3 | Partial | Block and report in messages |

## Coach side
| ID | Status | Evidence or gap |
|---|---|---|
| C1.1 | Partial | Sign-in proven on hosted; recovery and real email delivery not run |
| C1.2 | Partial | Profile and verification; locked acceptance tests |
| C1.3 | Partial | Listing screen; label mismatch noted |
| C2.1 | Partial | One academy only |
| C2.2 | Partial | Assistant role, attendance only |
| C2.3 | Partial | Staff lifecycle tests; suspension not built |
| C3.1 | Partial | Batches create, edit, archive, restore built (tests/roster-lifecycle.test.ts); founder checks 35-36 not run |
| C3.2 | Partial | Roster and scan import built; pause and resume migration is a candidate, not applied |
| C4.1 | Partial | Today built; parts of prototype missing |
| C4.2 | Partial | Needs-you, end of day, follow-ups |
| C4.3 | Partial | Today tiles and reports |
| C5.1 | Partial | Repeating classes; fixed holidays only |
| C5.2 | Partial | Cancel and reschedule with history |
| C5.3 | Partial | Make-up offer record only |
| C6.1 | Partial | Trial requests built |
| C6.2 | Partial | Propose time built |
| C6.3 | Partial | Enrol after trial; accepting does not hold a seat |
| C7.1 | Built and tested (dev) | Attendance with excused status; tests/attendance-excused.test.ts |
| C7.2 | Built and tested (dev) | Correction with history; tests/attendance-history.test.ts, e2e/attendance-correction.spec.ts |
| C8.1 | Partial | Typed post form; no voice |
| C8.2 | Partial | Per-child reviewed audience; WhatsApp sharing removed from the screens 4 Dec 2026 (W0-T1) |
| C8.3 | Partial | Class media built; hosted enablement unconfirmed |
| C9.1 | Partial | In-app threads; no delivery state |
| C9.2 | Partial | Announcements and reminders |
| C9.3 | Partial | Manual follow-ups; WhatsApp reminders |
| C10.1 | Partial | Fee plan calculator; no plan versions |
| C10.2 | Partial | Invoices and part payments; dispute migration parked |
| C10.3 | Partial | Receipts and reminders; no reconciliation |
| C11.1 | Partial | Monthly and attendance reports |
| C11.2 | Partial | Settings, export, closure request only |
| C11.3 | Partial | Support cases built |

## Shared platform
| ID | Status | Evidence or gap |
|---|---|---|
| S1.1 | Partial | Auth built; account states incomplete |
| S1.2 | Partial | Row-level security and tests; role matrix incomplete |
| S2.1 | Partial | Core tables exist |
| S2.2 | Not touched | No versioned event contracts found |
| S3.1 | Partial | Web push; no delivery state |
| S3.2 | Not touched | Payment gateway work shelved |
| S3.3 | Partial | Private media; no identity verification |
| S4.1 | Partial | Attendance correction history only |
| S4.2 | Not touched | Closure records a request; nothing deleted |
| S5.1 | Partial | Support cases |
| S5.2 | Not touched | Operations process, none in repo |
| S6.1 | Not touched | No analytics events found |
| S6.2 | Not touched | No outcome measures built |

## New sub-features
| ID | Name | Status | Evidence or gap |
|---|---|---|---|
| P7.4 | Private-only reports | Partial | In-app feed built; WhatsApp share controls removed 4 Dec 2026 (W0-T1); builders kept for in-app use |
| P9.3 | Pay by UPI link | Not touched | None |
| P10.3 | Content-free notifications | Partial | Push exists; batch notice sends free text |
| P12.1 | Refer a family | Not touched | None |
| C10.4 | UPI payment link | Not touched | None |
| C12.1 | Voice capture per batch | Partial | Web recorder and upload fallback; tests/component/Recorder.interact.test.tsx, tests/voice-service.test.ts, e2e/voice-feedback.spec.ts. Native microphone not built; live provider NOT RUN (DEBT-17) |
| C12.2 | AI draft split by child | Partial | Splitter and function: tests/voice-split.test.ts, tests/voice-draft-handler.test.ts, tests/voice-notes-database.test.ts; deployed on parentplus-dev with fake transcriber flag pending; live provider NOT RUN |
| C12.3 | Review and approve voice drafts | Partial | tests/voice-approve.test.ts, tests/voice-approve-database.test.ts, tests/component/ReviewDraft.interact.test.tsx, e2e/voice-feedback.spec.ts. Needs-you row not wired (shell lane) |
| C13.1 | Subject skill checklists | Partial | Fixed skill tags |
| C13.2 | Child portfolio and reading clips | Partial | Photos with feedback |
| C13.3 | Home practice suggestions | Partial | Manual try-at-home line |
| C14.1 | Workshops and camps | Not touched | None |
| C14.2 | Material kit fees | Not touched | None |

Limits: classifications are judgement from code reading. Two Parent items (P1.4, P7.1) depend on flags or setup not confirmed on hosted. An independent reviewer should spot-check before this is used for release decisions.
