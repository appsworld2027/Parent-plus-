# 05 Scenario catalogue (46 scenarios)

Use as the acceptance spine. Each scenario has Given / When / Then in one line, the features it exercises, and a test level (U unit, D database and permissions, B browser journey, M manual device). Prototype v4 has a runnable tour for each group. Every scenario starts Not run until evidence exists.

## Join and set up
| ID | Scenario (Given / When / Then) | Features | Level |
|---|---|---|---|
| S-01 | Given sign-up, when the password is under 15 characters or leaked, then it is refused with the exact message and nothing is created | CP-A1 | U B |
| S-02 | Given an unconfirmed account, when signing in, then "Open your confirmation email" appears; resend is limited to once per 60 seconds; a link opened on another device does not sign in | CP-A2 | B |
| S-03 | Given a new coach, when quick start has a class name and 3 first names, then batch, children and today's class exist; tapping twice creates one | CP-A5 CP-C1 | D B |
| S-04 | Given an unreadable register photo, then no field is guessed and the coach can type names; blank age stays blank | CP-C3 | B |
| S-05 | Given 4 spoken answers, when the draft path is made, then stages and signs use the coach's words and nothing is visible to parents until approved | CP-F10 | B |
| S-06 | Given a stage that says "will master by age 6", when approving, then it is refused: "reads as a promise" | CP-F11 | U |
| S-07 | Given an unapproved profile, when sharing the Class Page, then only preview works and sharing is blocked | CP-B4 | D B |
| S-08 | Given a page text with a flat number or 10-digit phone, when saving, then it is refused; child names are refused | CP-B4 | U |

## Trials, waitlist, connect
| ID | Scenario | Features | Level |
|---|---|---|---|
| S-09 | Accept holds one seat for 48 hours; when two accepts compete for the last seat, then the second is refused and offered another time; hold expiry returns the seat | CP-J2 | D |
| S-10 | Propose another time; no reply; then status becomes Expired and no further action is allowed on a closed request | CP-J2 | U B |
| S-11 | Enrol after trial when a child with the same name exists, then a warning appears and records are never merged by name; parent confirmation is required | CP-J3 | D B |
| S-12 | Seat opens; offer goes to the oldest waiting family; decline or no reply removes them; only one offer at a time | CP-J4 | U B |
| S-13 | Invite link sent; parent claims; coach approves; a wrong-child claim is rejected and nothing becomes visible | CP-G1 CP-G2 | D B |
| S-14 | Update approved for an unconnected family is held up to 30 days and delivered on connect; after disconnect nothing is delivered | CP-G4 | D |

## Schedule and class day
| ID | Scenario | Features | Level |
|---|---|---|---|
| S-15 | Repeating schedule preview lists dates, skips holidays and existing classes; retry creates no duplicates; changing the rule requires new preview | CP-D2 | U B |
| S-16 | A private lesson overlaps a batch, or two venues are under 30 minutes apart; then My Week shows a clash or a warning; no student data is shown for other academies | CP-N1 | U B |
| S-17 | Attendance: nobody is pre-marked; saving with unmarked children lists their names; roster changes while marking cause a review prompt; saved class cannot be saved twice | CP-E1 | D B |
| S-18 | One-minute class: topics tapped, 3 suggested children are those noticed longest ago, absent children cannot be noticed, a note naming another child is refused | CP-E3 CP-E4 | U B |
| S-19 | Offline at save: not saved, marks kept as unsent draft, no success message; reconnect asks to review | CP-E1 | B |

## Voice feedback
| ID | Scenario | Features | Level |
|---|---|---|---|
| S-20 | Happy path: coach speaks about Ria, Aarav, Kiara and Vihaan; drafts show one note each; approve publishes four in-app updates, each visible only to its family | CP-F1..F5 | U D B |
| S-21 | Two children share a first name: the sentence goes to "needs assigning"; approve is blocked until the coach assigns or discards it | CP-F3 | U B |
| S-22 | Nickname or unknown name: not guessed; text goes to unassigned; coach assigns | CP-F3 | U |
| S-23 | Voice about Ria mentions "unlike Aarav": approve is refused with "remove Aarav"; nicknames are not detected so the coach checks | CP-F5 | U B |
| S-24 | Transcription fails or times out: coach sees retry and keeps the audio up to 24 hours; nothing is sent; after approve or discard the audio is deleted | CP-F2 | D B |
| S-25 | Recording reaches 180 seconds: it stops and uses what was said; no loss | CP-F1 | B |
| S-26 | Draft includes a photo for a child without recorded consent: publish blocked for that child with reason | CP-F6 CP-K3 | D B |

## Progress, money, change
| ID | Scenario | Features | Level |
|---|---|---|---|
| S-27 | Monthly card on a thin month says little was noted and implies nothing; if records change after approval, approval is withdrawn and recheck is required | CP-F14 | U B |
| S-28 | Home practice suggestions come only from ticked skills; none when no skills | CP-F16 | U |
| S-29 | UPI link opens with the right amount; parent taps "I paid"; coach confirms once; double confirm creates one receipt | CP-I3 CP-I4 | U D |
| S-30 | Part payment and receipt reversal: original kept, balance recalculated, reason required | CP-I5 | D B |
| S-31 | Dispute opened; credit note of an amount not above balance; void only when all receipts reversed | CP-I6 | D |
| S-32 | Follow-up "Paid, recorded" cannot close while a balance remains | CP-I7 | U |
| S-33 | "I cannot teach today": every class left today cancels in one action with a reason; no health reason is shared; notices await the coach's send | CP-D7 | B |
| S-34 | Heavy rain cancels a class: status Cancelled, notice "not yet sent" until sent in app once; restore creates no duplicate | CP-D8 | B |
| S-35 | Make-up: eligible, parent requests, coach proposes, parent accepts; a full class refuses; original absence never changes | CP-D10 | D B |
| S-36 | Hall rental ends within 45 days: venue note warns | CP-N2 | U |

## Families, staff, trust
| ID | Scenario | Features | Level |
|---|---|---|---|
| S-37 | Missed the last 2 recorded classes: kind check-in appears with a fact only; sending is in-app; dismiss hides it | CP-H4 | U B |
| S-38 | Parent message: coach can block or report; report opens a private case triaged independently of the academy | CP-H2 CP-M6 | D B |
| S-39 | Announcement shows recipient count and unconnected children; send once; failed deliveries are retried only for failed | CP-H3 | D B |
| S-40 | Assistant can take first-time attendance only; cannot correct, see fees, or message parents | CP-L2 | D |
| S-41 | Child leaves with end date: parent access ends; history kept; restore does not re-enable parent access | CP-C5 | D |
| S-42 | Camp with kit fee: capacity, fee and kit appear as separate invoice lines; cancellation notifies enrolled families | CP-J7 CP-J8 | D B |
| S-43 | Problem report: emails, numbers, child and parent names, tokens are scrubbed; coach checks before sending | CP-M5 | U |
| S-44 | Urgent safeguarding case: if the alert to the owner fails, the coach sees "call now"; emergency number shown; app is not an emergency service | CP-K5 | B |
| S-45 | Data export and closure request: verified, nothing deleted until verification; retention rule applies | CP-M7 | D |
| S-46 | Session ends with unsent drafts: drafts stay locked to that coach up to 7 days; sign out of this device warns; sign out everywhere requires confirm | CP-A4 | B |

## Standard checks applied to every feature
Required field empty; wrong format; boundaries; Indian scripts and emoji; loading, empty and error states with retry; double tap saves once; failed save keeps input; stale edit refused; signed-out, other academy and direct API call denied; leave-with-unsaved warning; large lists; 320 px width, keyboard and screen-reader names; history records actor, time, old and new; offline refused or safely held. (Source: `docs/product/coach-plus/REQUIREMENTS.md` X1 to X10.)

## Onboarding v2 (21 Dec 2026; supersedes S-01 password wording)
Scenarios S01 to S31 of Onboarding v2 (S03 retired) are listed in `../onboarding-v2/SPEC.md` section 2 by requirement; S-01 above now reads: password under 6 characters is refused with the hint.
