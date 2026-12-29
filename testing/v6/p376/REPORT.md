# Pilot walk, coach and parent, on the live address, 29 Dec 2026 (P376)

**Robot-tested only.** Phone-tested: NOT RUN. Coach-tested: NOT RUN.
https://parent-plus-varcel.vercel.app, production deployment `dpl_FTXabK3thcBSK4HwfR1wZYdNStnU`, commit **ad7ceaf80**. Database `parentplus-dev`. Chromium 390 x 812, Asia/Kolkata, invented camera and microphone, 15:00 to 15:20 IST. Two separate browsers: the coach's and the parent's.
Invented people only: P376 Test Studio, coach "Testa Marlow (P376 test)", children Pia Testwood, Milo Testfern, Zuri Testoak, one parent of Pia. Expected results come from `docs/product/coach-v6` (V6.6 = 10-V6.6-CHANGES.md).

**Verdict so far: the whole path works, from sign-up to a parent reading the message, and no child was ever shown to the wrong person. One fault loses work: P376-1.**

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
