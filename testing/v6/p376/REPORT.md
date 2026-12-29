# Pilot walk, coach and parent, on the live address, 29 Dec 2026 (P376)

**Robot-tested only.** Phone-tested: NOT RUN. Coach-tested: NOT RUN.
https://parent-plus-varcel.vercel.app, production deployment `dpl_FTXabK3thcBSK4HwfR1wZYdNStnU`, commit **ad7ceaf80**. Database `parentplus-dev`. Chromium 390 x 812, Asia/Kolkata, invented camera and microphone, from 15:00 IST. Two separate browsers: the coach's and the parent's.
Invented people only: P376 Test Studio, coach "Testa Marlow (P376 test)", children Pia Testwood, Milo Testfern, Zuri Testoak, one parent of Pia. Expected results come from `docs/product/coach-v6` (V6.6 = 10-V6.6-CHANGES.md).

**Verdict: the whole path works, from sign-up to a parent reading the message, and no child was ever shown to the wrong person. One fault loses work: P376-1.**

## Never run live before

| Step | Expected | Actual | Result |
|---|---|---|---|
| Approve and send | Only the exact approved text, only to that child's parent (R-24, R-26) | The parent read the exact words within seconds; no other child named | PASS |
| Message for Pia that names Milo | Refused | Warning, nothing sent; see P376-5 | PASS |
| Photo, parent has not agreed | Cannot be used | "hasn't agreed ... can't be used", only the words can be kept | PASS |
| Photo, parent agreed, shared | Off at first; one picture and caption (4.6) | Off at first; the right parent saw it | PASS |
| Caption with another child's name | Stopped or asked | Milo, milo, Zuri's: stopped. "Miloo", Hindi letters: asked | PASS |
| Take the picture back | Gone for the parent, address dead (12.9) | Gone after Refresh; the old address refused when tried again (it still answered 4 seconds after, it lives 10) | PASS |
| Video, 10 seconds | Never in the cloud, deleted at Save (R-77) | Largest request 393 bytes; "Video deleted, sound kept" | PASS |
| File | PDF taken, other kinds refused, stays on the phone | So it was; 358 bytes sent | PASS |
| Parent answers and reacts | Coach sees it | Notice and message, right family | PASS |
| Coach answers the parent | Parent sees it | Only after the page is loaded anew: P376-3 | FAIL |
| Offline, write and sort a review | Works with the fixed rules (4.7) | Sorted right, "Not saved yet" | PASS |
| Offline save, page closed, online again | Waits and is sent once (4.7) | Lost: P376-1 | FAIL |
| Inner addresses, forward and reload after sign-out | Nothing of the coach | Welcome each time; no name in the page or in the phone's storage | PASS |

| Offline save, page left open, online again | Sent once (4.7) | A note went by itself, one call | PASS |
| Unsaved note, page closed, signed in again | Offered again (section 5) | "Continue my draft" | PASS |
| Send while offline | Nothing goes, words stay | "Nothing goes to parents until you are online and tap again"; it did not go by itself | PASS |
| Weak line (1.5 s delay, 12 kB a second), three quick taps on Approve and send | One message | Sent in 5.4 s, one copy at the parent | PASS |
| Two coaches one after the other on one phone, and back | Nothing of the other | Nine places of the second coach and the phone's storage clean; no e-mail filled in; the first coach's unfinished words were gone, as the sign-out question said | PASS |

## A new coach's first day

| Step | Actual | Result |
|---|---|---|
| Sign up, profile, academy, class by hand, page, Home | All there | PASS, see P376-6 |
| Second class by "Text" | Right name, days, time; warns of the clash | PASS |
| Three children, added to the class | "3 students added" | PASS |
| Invite a parent, parent signs up from the link, coach approves | The invitation names no child; the code leaves the address bar and survives sign-up; approval needs a tick; right child on both sides | PASS |
| Start class, attendance, end class | Works, also 10 minutes early | PASS |
| Record from the bar in that class | No "Class" to choose | FAIL: P376-2 |
| Class review in writing | Each line with the right child; the hurt line is asked about and marked "Never sent to parents"; "I spent too long" only under My teaching | PASS |
| Pages of the three children, all tabs | Only their own words | PASS |
| Class history, My teaching, next plan | "Remember for this class" shows the idea and Milo's patience; no pattern from one class | PASS |

## Faults (numbers are for the orchestrator to give)

| Id | Severity, my guess | Steps | Expected | Actual |
|---|---|---|---|---|
| **P376-1** | S1 or S2, lost work | Class review written, no connection, Prepare, Save, Done; close the page; online; open the app, sign in | It waits in the browser's local storage and is sent once (4.7) | Signed out; then "Review Story Colours" as if never written; no word of it in any store of the phone, no save call. Seen once |
| P376-2 | S3 | Start a class before its time (about 10 minutes early), tap Record in the bar | "Class", already filled in with the running class (4.1) | Only My teaching, A student, Others; a video went to "Not linked to a class or child". Four of four times before 3:15, right after it |
| P376-3 | S3 | Parent has the app open, coach answers a message | The answer comes with Refresh, and something says so | Neither refresh button brings it, only loading the page anew; nothing on the parent's Home says a message came |
| P376-4 | S4 | Keep a note or photo with Pia's name for "Class", open her page > Moments | Her words, or where they are | "No moments with Pia yet" above "Kept without a note", though the note has words. Near 15040 |
| P376-5 | S4 | Message that names another child, Approve and send | The button is off, or answers | It looks ready and does nothing; the warning above it is right |
| P376-6 | S4 | Sign up, name the academy, Continue | The next step | An empty grey Home with working tabs for some seconds, then the next step |
| P376-7 | S4 | Parent asks to connect, coach says yes | The old line goes | "Connection request sent. Feedback stays private until ..." stays above "Your coach is connected" |

**About P376-1.** `src/v6/outbox/live.ts:25` keeps what waits in the storage of the tab when sign-in is per tab, as on the live address. `src/v6/outbox/README.md:5` states this as a choice; it goes against 4.7. The browser does ask before closing (seen in Chromium for a waiting note); the robot closed without that question. A phone that drops the page by itself is not expected to ask: NOT RUN. For the same reason every coach is signed out whenever the page is closed.
**Leads.** P376-2: `begun` in `src/v6/classes/model.ts:44` looks at the timetable, not at the class started by hand. P376-3: `src/messages/MessageThread.tsx:46` reads once, when the page opens.

**Already on the list, seen again:** 15059 (Home "8 notes saved" while nothing was sent); a class set up while it should be running is not in today's list (P366, finding 1).

**The test itself:** Vercel's own check refused the robot several times ("Failed to verify your browser", or single files with 403), each time after quick page loads. It passed again after a pause; nothing was done to get around it. Whether a real coach can meet it is not known.

## NOT RUN
A real phone, Safari, Android, a screen reader, a real coach or parent; voice (waits for the orchestrator's word); a second child's parent, and a message to the whole group; "Write to a parent" from the review with the hurt line; attendance, plans and ticks waiting offline when the page is closed (same storage, so probably lost too); a video still shared with a parent; the parent takes the agreement back; first opening on a weak line; notifications to the phone; invited coach; fees, page, enquiries.
AI: "Text" class setup answered; `review-sort` answered the online review, but the lines were the same as those of the fixed rules, so its quality was not judged.

Left on the shared test database: coaches p376-coach-a-0930 and p376-coach-b-0930, parent p376-parent-pia-0930 (all @example.test), two academies, two classes, three children.
