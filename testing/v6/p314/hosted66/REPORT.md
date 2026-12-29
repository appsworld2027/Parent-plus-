# V6.6 preview on parentplus-dev, hosted walk, 28 Dec 2026, 12:54 to 13:26 UTC

Address: https://parent-plus-varcel-git-v66-development-appsworld2027.vercel.app, deployment dpl_B2SLYm8KeyRUK1u3ttWwfGb3T2fE, commit 6d7e331a0.
The first build (dpl_5Y5kPwi7Gd3u5FKZ2r4HzXWn9QFA) hung at cloning and was cancelled. Chromium 390 x 812, pretend camera and microphone, IST.
Invented people only. Accounts: p314-v66-coach@example.test, p314-v66-parent@example.test. The live app of main was open with the same coach.

| Step | Result | What was seen | Pictures |
|---|---|---|---|
| 1 Sign-up, profile, academy, class, children, Home, Class, Plan | PASS | Set up by text. A class whose start time today had already passed is first made for its next weekday (Thu), so a second class 6:31 to 6:46 PM was made; it ran and ended during the test. Children: Diya Kestrel, Aarav Wren, Arnav Plover, Rehan Finch | 00 to 32 |
| 2 Record | PASS | Text note about Diya, sound with words, sound with the original kept, photo without a child. All there after a reload; one deleted and still gone after a reload | 37 to 58 |
| 3 Class review by writing | PASS | AI off: check step after 0.3 s. "Arav" was asked, Save waited, answered Arnav. Safety line on Rehan's page only, marked "Never sent to parents". Two names in one sentence: each got their part, the other is "a classmate". "I spent too much time" went to You; "Next time" to Next class. Class history, student page, activity memory, My teaching and next class show it. Adding more: joined the same review | 104 to 120, 127 |
| 3 Two tabs | PASS | Second save: "This class was reviewed on another phone meanwhile. Your lines are still here: Save adds them to that review." Then saved, the common line not doubled. A new tab has to sign in by itself (sign-in per tab) | 121 to 126 |
| 4 Activity done, offline note | PASS, with fault 2 | Ticks stay after a reload; a tick made offline arrived once. Offline note: "Not saved yet", arrived with one request | 33, 36, 59 to 63 |
| 5 Parent and pictures | PASS, with fault 1 | Connected through the app alone. Before agreement a photo of Diya was refused. Picture without a child and picture of Diya reached the parent. Another child's name in the caption: "Take out Rehan". Taken back: old address (1.6 s old at that moment) still opened at 5 s, refused from 8 s on (400), also at 10 and 70 s. In the parent's open page it was still there at 20 s and gone at 30 s: "This picture is no longer shared with you" | 64 to 101 |
| 6 Live app of main | PASS | Home, Classes, Class, Students, Student, Feedback open; feedback for Diya saved, sent, and read by the parent. Still works after the coach signed out of the preview | M1 to M8 |
| 7 Sign out | PASS | It asks, then: kept sound, draft, names and session gone. Left: IndexedDB mark (id and time, allowed); localStorage `record-prefs.v1` and `off-classes.v1` with the coach's id and settings, no names or content; sign-in helper values of the sign-up | 128 to 130 |

## Faults
1. MEDIUM. Inviting and approving a parent is hard to find.
   a. Student > Families connected > "Invite" for the same child: nothing happens, no message (tried twice). For another child too: that child's page opens underneath, seen only after Back. The button already does this in main.
   b. Notification "A parent asks to connect to Diya Kestrel" opens her Overview, which says nothing about the request. It is behind the third tab, Next steps > Parent. That is new with the three tabs of V6.6; in main the Parent card stands on the page (pictures 65, 66, 80, 81, 82, M4).
2. MEDIUM. Offline during a running class, Quick note and the activity's own Record button offer only "My teaching" and "Others", without a word why, although Home shows the class. The note is then not linked to class, activity or child (picture 63). Cause: src/v6/record/check/useAround.ts, `if (failed) return { class: null, kids: [] ...`.
3. LOW. "You can take it back" after sharing, but the recording's own page has no way to do it; it is under Feedback > To parents (92, 94, 95, 96).
4. LOW. With AI off the fixed rules' ideas are labelled "AI idea", and nothing says AI was not used (108, 109).
5. LOW. A photo where Diya was marked as visible, kept for "Class", stands under The class ("Diya finished her pattern animal"), not on her page (106).
6. LOW. "Diya shared her crayons with Rehan." asks "You said Diya. Who is it?" with only one Diya; "Diya kept her lines very steady" does not (119b).

## Console and requests
- `batches.page_left_off does not exist` (400): expected fallback, candidate 202612232000 is not applied; the app goes on.
- `review-sort`: the address answers 404 (it looks not deployed, rather than switched off), so the preflight is refused, shown as a CORS error in the console; the app goes on with its fixed rules.
- `save_class_review` answered 500 with code P0409 "changed" for the second tab: handled by the app.
- No page error.

## NOT RUN
A real phone, a video, a class review by voice, saving a whole review offline, a second connected parent, withdrawing the agreement, "Write to a parent" from the review. Sign-up on main itself (account made on the preview).
