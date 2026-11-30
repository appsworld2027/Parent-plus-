# Founder test script — Vercel preview only
Each row maps to a Coach Plus prototype step in docs/product/coach-plus/PROTOTYPE_TRACE.md (last column). Row numbers are unique and stable: other records cite them (rows 80-81 sit between 33 and 34 for that reason; Child card and Trial rows are 83-84, the parent teaching-path view is 82, the one-minute class close and share kit is 85; older notes that say row 33 for the share kit mean 85). Rules: use the Vercel preview link, a coach account with a verified email, and ONLY the fictional sample data below. Never real families or children. Tick each row; if it differs, write one line: "row 5: Overdue section missing". Each feature has an Excel with all scenarios in `testing/workbooks/`.

## Sample data to create first (Students and Fees screens)
- Batches: **Fictional Clay Class** (₹2,500/month), **Fictional Art Class** (₹3,000/month).
- Students: **Fictional Aarav**, **Fictional Bela**, **Fictional Chirag**, **Fictional Dev** in Clay; **Fictional Esha** in Art. Add one more, **Fictional Old**, then archive it.
- A class today for each batch on Schedule.
- Invoices: Aarav ₹2,000 due last month, unpaid; Bela ₹3,500 due last month, half paid (₹1,750 recorded); Chirag ₹2,500 due today (not overdue).

| # | Do this | Expect | Feature |
|---|---|---|---|
| 1 | Open Today | Heading "Needs you" above the classes | M2-41 |

<!-- feature:coach-needs-you -->
| 2 | With no feedback written for Aarav | "N children need feedback" with "No update for over a week"; tap it, "Feedback for parents" opens | coach-needs-you |
| 3 | Record feedback for every child, reopen Today | "All caught up" (if no fees overdue) | coach-needs-you |

<!-- feature:needs-you-fees-overdue -->
| 4 | Open Today with the invoices above | "2 fees overdue" with "₹3,750 pending" (Aarav ₹2,000 + Bela ₹1,750); Chirag not counted | needs-you-fees-overdue |
| 5 | Tap it | Fees opens with an "Overdue" section on top: Aarav then Bela, batch and month, amount due | needs-you-fees-overdue |
| 6 | Record Aarav's full ₹2,000; reopen Today | "1 fee overdue", "₹1,750 pending" | needs-you-fees-overdue |
| 7 | Airplane mode, open Today | An error line with "Reference:", no crash (failure case) | needs-you-fees-overdue |

<!-- feature:coach-spotlight -->
| 8 | Record a note for Bela only; open Today | "Spotlight today" lists up to 3 others first (Aarav, Chirag, Dev, "No note yet"); Bela later with "Last note today"; Esha not listed if her class is cancelled; Old never listed | coach-spotlight |
| 9 | Record notes for every child in today's classes | "Everyone in today's classes has a note today" (empty case) | coach-spotlight |
| 10 | Tap a Spotlight row | "Feedback for parents" opens | coach-spotlight |

<!-- feature:parent-quick-signals -->
| 11 | In Parent view tap "running late" for Aarav | Coach Today shows "From parents today: Aarav · Running late" | parent-quick-signals |

<!-- feature:class-announcements -->
| 12 | Post an announcement to Clay only | Clay families see it; Art families do not | class-announcements |

<!-- feature:attendance-patterns -->
| 14 | Save attendance for Fictional Aarav as absent in 3 Clay classes in a row (create past classes on Schedule), then open Today | Alert 'Fictional Aarav · Clay · absent 3 classes in a row' with a WhatsApp button. Mark him present once: the alert disappears | attendance-patterns |

<!-- feature:fee-receipts -->
| 15 | Record a ₹1,000 payment on Bela's invoice, open the payment | A receipt with number, student, month, amount; Share opens WhatsApp. A test-mode or reversed payment shows no receipt | fee-receipts |

<!-- feature:child-progress-timeline -->
| 16 | As parent, open the child with 2 reviewed feedback notes in different months | Updates grouped by month, newest first. A child with none shows a friendly empty message | child-progress-timeline |

<!-- feature:schedule-changes -->
| 17 | Cancel today's Clay class, add note 'Diwali', then Restore it | Families see 'Class update … is cancelled. Diwali' then '…is on again'. Mark the day as a holiday: one notice per batch | schedule-changes |

<!-- feature:end-of-day-queue -->
| 18 | With today's class started and no attendance saved, open Today | Wrap-up shows '1 class needs attendance'; after saving attendance it disappears | end-of-day-queue |

<!-- feature:coach-spotlight -->
| 19 | See Spotlight on Today | Up to 3 least-recently-noted children; one noted today is skipped | coach-spotlight |

<!-- feature:parent-notification-badge -->
| 20 | As parent after the coach posts an announcement | '1 new update from your coach' banner; Mark as read hides it; an update older than 7 days does not show | parent-notification-badge |

<!-- feature:fee-reminders -->
| 21 | On Aarav's invoice (₹2,000, overdue) tap Remind on WhatsApp | Friendly message with amount and month. Chirag (due today) has no reminder button | fee-reminders |

<!-- feature:class-reminders -->
| 22 | Tap Remind families on today's Clay class | Clay families see 'Reminder: Fictional Clay Class class today at HH:MM'. A cancelled class has no button | class-reminders |

<!-- feature:web-push -->
| 23 | As parent in a desktop browser turn alerts on, then the coach posts to Clay | A browser notification appears (NOT yet verified live by AI). Block notifications: guidance shown, nothing saved | web-push |

<!-- feature:smart-attendance-defaults -->
| 24 | Give Fictional Aarav 'present' in 3 of the last 5 Clay classes, open today's unmarked class | 'Fill usual attendance (1)' appears; tapping marks him present as an unsent draft; nothing is saved until you Save. A child who was absent last time is not filled | smart-attendance-defaults |

<!-- feature:holiday-calendar -->
| 25 | On Schedule choose 2026-08-15 | Prompt 'Independence Day is a national holiday…'; nothing is cancelled until you tap Mark this day as a holiday. Diwali dates show no prompt (not covered) | holiday-calendar |

<!-- feature:monthly-progress-report -->
| 26 | Open Fictional Aarav's profile and tap this month under Monthly progress report | Text 'attended X of Y' for this month and up to 3 notes written for him alone. A month with nothing recorded says so and offers no share | monthly-progress-report |

<!-- feature:parent-attendance -->
| 27 | As a connected parent (preview with attendance flag ON), pick a class date where the coach saved Aarav as present | Aarav's class with 'present'; a date with no class says 'No shared classes for this date.'; a class without saved attendance shows unrecorded | parent-attendance |

<!-- feature:safety-notes -->
| 28 | As coach, Students → open **Fictional Aarav** → in "Safety and health note" type `Peanut allergy. Inhaler in blue bag.` → Save safety note | "Safety note saved. Only you can see it."; reopen the profile and the text is still there. Then type 501+ characters and save: message "Keep the note to 500 characters or fewer", nothing saved. Clear the box and tap "Clear safety note": "Safety note cleared." | safety-notes |

<!-- feature:parent-reactions -->
| 29 | After the coach has shared a reviewed note about Aarav to a connected test parent: as parent, under the note tap **Helpful**, then **Thank you**; reload. As coach open Today | Parent sees "Thank you · sent to coach" even after reload; **Undo** returns "Let your coach know:". Coach Today shows "Parents reacted to your feedback (1)" with "Thank you ×1", no parent names. With no reactions the card is absent. | parent-reactions |

<!-- feature:signal-attendance -->
| 30 | As parent, on **Fictional Aarav**'s card tap **Missing today** (class today). As coach: Schedule → Attendance for today's Clay class | Text "Parents told you: 1 missing. Nothing is saved until you tap Save." and button "Apply parent signals (1)"; tap it: Aarav shows absent but is not saved until Save. With no parent signal the button is absent. | signal-attendance |

<!-- feature:quick-start-safety-card -->
| 31 | Sign up a NEW coach with an empty academy. On Today, "Start your first class" shows. Enter class **Fictional Saturday Art**, time **16:30**, children (one per line) **Fictional Aarav** and **Fictional Bela**; tap "Create class and take attendance". Then on Students open **Fictional Aarav**, save safety note **Fictional peanut allergy**, go to Schedule → Attendance for the class | Attendance opens with "0/2 marked" and nobody marked present; back on Today the form is gone. At attendance a card "Safety notes for this class (private to you)" lists "Fictional Aarav: Fictional peanut allergy" and not Bela. Failure case: enter time **4pm** → "Enter the start time as hours and minutes". Empty case: a class with no notes shows no card. | quick-start-safety-card |

<!-- feature:teaching-path -->
| 32 | Students → Batches → Open batch **Fictional Clay Class** → "Teaching path". Tap "Describe how you teach", type **First month we roll and pinch clay. Then pinch pots.**, tap "Draft my path". Rename stage 1 to **Fictional first month**, tap "Approve path". Reload and reopen the batch. Failure case: tap Draft with the box empty; or clear a stage name and Approve | A 3-stage draft labelled "Template draft"; after Approve: "Approved version 1" with your stage name, still there after reload (closing the browser tab clears it in this preview, and the card says so); after Approve you see "Path approved and shared with parents of this batch." (if sharing fails: "Path approved and kept on this device… Tap Share with parents to try again."). Before it is shared: "Only you can see this for now. Parents do not see it yet." Empty box: "Describe how you teach, in a few sentences."; blank name: "Give every stage a name." | teaching-path |

<!-- feature:coach-plus-class-share -->
| 85 | Schedule → open **Fictional Clay Class** attendance (use a Fictional child such as **Fictional Ria**). First check: before saving, no "One-minute class close" box. Tap "Mark all present", then "Save attendance to class". Under "Notice today" tap **Joined in** and **Tried something new** for Fictional Ria, tap "Save notes". Tap "Draft update", then "Preview update", then "Share on WhatsApp". Failure/empty cases: clear the update box and Preview is disabled; type **Great work Fictional Ria today** and you are told it seems to name a child, with no share possible | Box appears only after save. "Saved 1 private note. Only you can see them." Draft reads like "Fictional Test Academy · Fictional Clay Class (date). 1 child joined today. See you next class!" with no child name. WhatsApp opens with that text and no phone number; you pick the group there. Typing a child's name or 501 characters blocks Preview/Share with a plain message |

<!-- feature:coach-plus-coach-page -->
| 80 | Coach Plus, Listing tab → "Open coach page for parents". Verified coach only (a coach without a verified profile sees "Get verified first"). Enter Activity **Clay modelling**, About **Weekend clay classes for young children, taught my way.**, Age group **4 to 7**, Area **Sample Area**, Price note **Sample 1500 per month**. Tap Save draft, Preview, then "Share page by link". Open the link on another browser tab while signed out. Then "Stop sharing" and reload that tab. Failure cases: Area **Flat 4B, MG Road** (or **560001**); About containing a child's name from your roster | Saved: "Draft saved. Nothing is shared yet." Preview says "Preview only. Nothing is public." After sharing, status "Shared by link" and a link ending in 64 letters/digits; the signed-out tab shows coach name, Clay modelling, about, age group, area, price note and nothing else (no phone, email or children). After Stop sharing the old link shows "This page is not available. Ask the coach for a new link." Bad area: "Use your area or city only, not a street address."; child's name: "Do not name children on this page." Empty case: before saving, status "Off", no link. Contact screening (added 29 Nov): in About type **Visit www.mysite.com** or **call 98,76,54,32,10** → "Do not put an address, phone number or email on this page. Web links are not allowed either…"; type **Fee from 1,500 a month, ages 4 to 7** → accepted | coach-plus-coach-page |

<!-- feature:coach-plus-week-fees-unwell -->
| 81 | Coach Plus: (a) Today → "My week" lists today's **Fictional Clay Class** with the academy name; (b) Today → "I am unwell": keep today's date, tap "Review classes and notices", read the notice, tap "Cancel classes and notify families"; (c) Fees → "Fee plan helper": Monthly **1500**, sibling discount **10**; then Per class **200** | (a) a line like "16:00 · Fictional Clay Class · Fictional Test Academy". (b) Review shows "1 class will be cancelled" and the exact message ("your coach is unwell … We will share a make-up date soon. Reply to this message if you need anything."), nothing is sent yet; after the button: "1 class cancelled and every affected family was notified" and the class shows cancelled in Schedule. Empty case: a date with no classes shows "No classes that day." and no cancel button. (c) "First child: ₹1,500" and "Second child onward: ₹1,350"; per class 200 with 8 classes: ₹1,600; amount **-5** shows "Enter an amount above 0…". The helper saves nothing. Not yet possible on the preview: My week across two academies (one academy per sign-in today) | coach-plus-week-fees-unwell |

<!-- feature:excused-attendance -->
| 33 | Schedule → open **Attendance for Fictional Clay Class**. Tap **Mark all present**, then tap **excused** for **Fictional Ria**. Tap **Save attendance to class**. Failure case: remove one child's mark and tap Save | Message "Attendance saved to your class. Present: … · Excused: 1." Ria shows excused in blue. With a child unmarked: "Mark each enrolled student before saving" and nothing is saved |

<!-- feature:attendance-correction -->
| 34 | On the class from row 33, tap **absent** for Fictional Ria. A box "Correct saved attendance" says "1 saved mark will be corrected." Type **Ab**, then **Parent called: fever**, tap **Save correction with reason**. Then tap **View attendance history**. Empty case: open a class never saved | "Correction saved: 1 mark changed." History lists "Fictional Ria: Excused → Absent · Parent called: fever" above "marked …" first-mark lines. With **Ab** the button stays off and says at least 3 characters. A never-saved class has no history button |

<!-- feature:restore-archived -->
| 35 | Students → **Archive Fictional Ria** → Confirm. Tap **Show archived students** → **Restore Fictional Ria**. Batches → **Archive batch Fictional Clay Class** (first cancel its future classes, or use a batch with none) → confirm → **Load all saved batches** → **Restore batch …** | "Fictional Ria is back in your active list… create a new invite if a parent needs one." Batch: "archived… restore it any time", then "is active again". If the batch still has a future class: "still has upcoming classes" and it stays active |

<!-- feature:leave-one-batch -->
| 36 | Students → **View profile for Fictional Ria** → **Leave Fictional Clay Class**. Tap Confirm with the date empty; then type **2020-01-01**; then a date 5 days from today | Empty: "Enter the last class date as YYYY-MM-DD." 2020: "cannot be before the student joined". Valid: "Fictional Ria will leave Fictional Clay Class after <date>. Other batches are not affected." A date before a class already marked: "already has attendance after it" and nothing changes |

<!-- feature:class-instructor -->
| 37 | Students → Batches → **Edit Fictional Clay Class** → Instructor **Coach Meera** → Save batch. Schedule → Edit a class → Instructor for this class **Guest Ravi** → Save class. Edit again and clear it | Batch card and classes show "Instructor: Coach Meera". After the override the class shows "Instructor: Guest Ravi". After clearing it returns to Coach Meera. Empty case: a batch with no instructor shows no instructor line |

<!-- feature:cancel-reason -->
| 38 | Schedule → pick a future class date → **Cancel class Fictional Clay Class …**. Read the line about families. Tap **Confirm cancel class** with the reason empty; then type **Coach unwell** and confirm. Then tap **Restore class** | Empty: "Give a reason of at least 3 characters". Then "Class cancelled." and the class shows "Cancelled: Coach unwell"; the batch's families get "Class update: … is cancelled. Reason: Coach unwell". After Restore the reason disappears. **Keep class** changes nothing |

Not tested by AI and needing you: real phone behaviour, real email delivery (parked), anything on the live database.
| 82 | (After row 32.) Sign in to the Parent website as a parent linked to a child enrolled in **Fictional Clay Class**; open that child's card. Failure/empty case: a child in a batch whose coach has not approved a path, or an unlinked parent | Card "How your coach teaches" with **Fictional first month** and the line "A guide to how classes grow over time, not a deadline for your child." Never a draft. The empty case shows no such card | teaching-path |
<!-- feature:child-card -->
| 83 | Students → View profile **Fictional Ria** → "Child card: monthly progress report" → this month's button. Type **Fictional pinch pots** in "What the class works on next". Empty case: choose last month when nothing was recorded | Text shows "Classes: attended …", dated lines like "• 12 Nov: …" (max 3), and "Next in class: Fictional pinch pots". With very little data: "Not much was recorded this month, so this is a short update." Empty month: "Nothing was recorded this month.", no Next line, no Share button | child-card |
<!-- feature:trial-requests -->
| 84 | Students → Batches → Open batch **Fictional Clay Class** → "Trial requests". Tap "Add a trial request": name **Fictional Trial Tara**, phone **+910000000001**. Then Waitlist her, add **Fictional Trial Ben** and Waitlist him; Accept Tara with message **Saturday 4 pm**. Failure/empty case: Save with a blank name | First view "No trial requests yet." Tara shows "New request", then "Waitlisted (number 1)", Ben "(number 2)"; after Accept: "No seat is held and nobody is enrolled automatically." and a "Reply … on WhatsApp" button whose text says a place is not held. Student count in the batch does not change. Blank name: "Enter the child's name." | trial-requests |
<!-- feature:trial-enrolment -->
| 85 | (After row 84.) In the same batch open "Trial requests". Add **Fictional Trial Tara** (phone **+910000000001**) and **Fictional Trial Ben**; Waitlist Ben. In Tara's row type **Saturday 4 pm** in "Proposed day and time for Fictional Trial Tara" and tap "Propose a time for Fictional Trial Tara". Tap "Send seat offer to Fictional Trial Ben", then "Family said yes for Fictional Trial Ben". In Ben's row type guardian **Fictional Parent** and tap "Enrol Fictional Trial Ben". Then Accept Tara and tap "Enrol Fictional Trial Tara". Failure/empty case: tap "Propose a time for Fictional Trial Ben" with its box empty (nothing from Tara's box is used) | "Proposed: Saturday 4 pm" and a WhatsApp button whose text says no place is held. After the seat offer: "Seat offered. Waiting for the family's reply." After Enrol: "Fictional Trial Ben is enrolled in Fictional Clay Class…", status "Enrolled", a "Send welcome … on WhatsApp" button, and Ben appears in the batch student list. A new (not accepted) request shows no Enrol button. Empty proposal: "Enter a day and time to propose." | trial-enrolment |
<!-- feature:repeating-classes -->
| 86 | Students → Batches → Open batch **Fictional Clay Class** → "Repeat a class weekly". First class date **2026-12-11**, start **16:00**, end **17:00**, weeks **3**. Tap "Preview repeating classes". Then tap "Create 2 classes". Failure/empty case: set end **15:00** and Preview; then set weeks **13** and Preview | Preview shows "2 classes will be created" (2026-12-11 and 2026-12-18) and "Skipped: 2026-12-25 (holiday, Christmas Day)"; nothing is created until Create. After Create: "2 classes created in Fictional Clay Class." and both appear in the Classes tab. Previewing the same dates again shows both as "already scheduled" and "No classes to create". End 15:00: "Class end must be after its start." Weeks 13: "Choose between 1 and 12 weeks." | repeating-classes |
<!-- feature:makeup-classes -->
| 87 | Classes tab: open a class of **Fictional Clay Class** that already happened this month and cancel it with reason **Rain** (or mark **Fictional Ria** Excused in a class). Then Students → Batches → Open batch **Fictional Clay Class** → "Make-up classes". For **Fictional Ria** tap "Offer make-up…" with the box empty; then type **Saturday 4 pm** and offer. Tap "Family said yes to make-up for Fictional Ria", then "Make-up done for Fictional Ria" | Empty box: "Enter a day and time for the make-up." After the offer: "Fictional Ria · Offered", "Saturday 4 pm", and a "Send make-up offer to Fictional Ria on WhatsApp" button (only if she has a phone). After yes: "Family said yes" and the Done button; after Done: "Done". The original class stays cancelled or her mark stays Excused. With no missed classes the card says "No missed classes to make up." | makeup-classes |
<!-- feature:venue-reschedule-history -->
| 88 | Students → Batches → Open batch **Fictional Clay Class** → "Venue and rent": Venue **Fictional Community Hall**, Rent or booking note **Rent due on the 5th**, tap "Save venue note". Then Classes tab: open an upcoming class of that batch and move its start from **16:00** to **17:00**, save. Return to the batch → "Rescheduled classes". Failure/empty case: type 201 letters in Venue and save; and open a batch whose classes were never moved | "Venue note saved." and the text is still there after you leave and reopen the batch. 201 letters: "Keep the venue to 200 characters or fewer." and nothing is saved. History shows one line "old date 16:00 → same date 17:00". A batch never moved says "No rescheduled classes." The venue and rent note never appear in the Parent website | venue-reschedule-history |
<!-- feature:followups -->
| 89 | Today tab → scroll to "Follow-ups". Tap "Add follow-up" with the title empty. Then title **Call Fictional Ria about the fee**, due date **2026-11-20**, Add; add a second **Ask Fictional Tara about Saturday** with no date. On the first, tap **Parent replied** | Empty title: "Enter what you need to follow up." Before any item: "No follow-ups." The dated item shows "· Overdue" and "Due 2026-11-20" and is listed first. There is no plain tick: each item has four outcome buttons (Paid, recorded / Parent replied / Done / No longer needed). After closing, "Closed: Parent replied" appears and the item leaves the open list | followups |
<!-- feature:parent-messages -->
| 90 | Needs a coach login and a parent login that are already connected for **Fictional Ria** (the connected test parent used in rows 27 and 29). Coach: Students → View profile **Fictional Ria** → "Messages with Fictional Ria's family". Tap "Send message" with the box empty. Then send **Hello from Fictional Studio: class is on Saturday**. Parent website: Home → "Messages with" the academy; reply **Thank you, we will be there**. Parent taps "Block conversation" then "Confirm block"; coach tries to send | Empty box: "Write a message first." After sending, the message appears with "You" and a date and time, and the parent sees it with the academy's name. Only a time is shown, never "delivered" or "read". After the parent blocks, the coach sees "This conversation is blocked." and no send box; the parent sees "You blocked this conversation." and an Unblock button. A child with no parent connected shows "…family is not connected yet." | parent-messages |
<!-- feature:checkins-reports-settings -->
| 91 | Needs a coach whose child **Fictional Ria** was marked Absent in her last 2 saved classes (mark Absent in two classes of the same batch, then open Today). Open Today → "Worth a kind check-in". Read the message, tap **Dismiss for Fictional Ria**. Reload | The card names Fictional Ria and the batch, shows "Hello, we missed Fictional Ria in the last two … classes. Hope all is well. No reply needed if you are busy." and says it does not guess why. Nothing opens until you tap "Open in WhatsApp for Fictional Ria" (or "Share message" when there is no phone). After Dismiss the card is gone, also after reload; marking her absent in a third class brings it back. With only 1 absence, or a Present mark in between, there is no card | checkins-reports-settings |
| 92 | More/Support tab → "Reports". Tap Attendance, Enrolment, Collection in turn, then "Share Attendance file". With a fresh academy that has no classes, open it too | Each report shows its one-line definition and "N records" equal to the rows listed; at most 40 rows are previewed ("Showing the first 40. The file has every row."). Excused marks show as excused. Collection shows rupees and never a negative balance. A new academy shows "No data" and no Share button. On the web the CSV downloads; a name that starts with = (try a child called **=HYPERLINK("x")**) appears in the file as '=HYPERLINK("x") so the spreadsheet does not run it | checkins-reports-settings |
| 93 | More/Support tab → "Your data". Tap "Download my data". Then "Request account closure", read the warning, tap Cancel; tap it again and tap "Confirm closure request"; reload | A JSON file named coach-plus-data-YYYY-MM-DD.json downloads with your students, enrolments, batches. Closure first shows "This starts a verified request. It does not delete anything yet." Cancel changes nothing. Confirm shows "Closure request received. Nothing is deleted yet." and afterwards "Account closure request: Received · awaiting verification" (also after reload); the button is gone. Your students and classes are all still there | checkins-reports-settings |
<!-- feature:support-cases -->
| 94 | More/Support tab → "Support and safety cases". Tap category **safety**, tap Urgency to make it urgent, type **Fictional Ria hurt her knee in class**, tap Add case. Add a second normal **fee** case "Fictional Dev fee query". Close the first as **Family informed**. Then try Add case with an empty box. Then under "Report a problem" type **call me on 98765 43210** and Share, then type **The fee screen froze after Save** and Share | The urgent case is listed first with "Urgent ·". After closing, it moves to Closed with "Closed: Family informed"; it can only close by picking an outcome. Empty box shows "Describe the case in a few words." The phone number text is refused with "Remove emails and phone numbers before sharing." The clean text downloads or opens the share sheet and says "Nothing was stored." (needs the support-cases migration applied; until then adding a case shows "Could not save the case") | support-cases |
<!-- feature:pilot-polish -->
| 95 | More/Support tab → "Your holidays". Add date **2026-12-12**, name **Fictional winter break**. Try date **2026-02-30**. Try the same date again. Then Schedule → pick a batch → "Repeat a class weekly", first class **2026-12-05**, Preview. Finally remove the holiday | The holiday shows as "2026-12-12 · Fictional winter break". 2026-02-30 shows "Enter the date as YYYY-MM-DD…"; the duplicate shows "That date may already be a holiday". The repeat preview says "7 classes will be created" and "Skipped: 2026-12-12 (holiday…)"; nothing is created until you tap Create. After Remove, the preview lists 8 classes. No class is cancelled by saving a holiday (needs migration 077 applied; until then adding shows "Could not save") | pilot-polish |
| 96 | Publish your coach page (More/Support → coach page), open its public link in a private window. Fill **Fictional Ria**, phone **98765 43210**, note **Saturday mornings**, tap Send request. Try again with phone **123**, and with note **mail me a@b.co**. Back in the app, open Support → "Trial requests from your page". Tap Call, then Mark Fictional Ria as seen | The public page shows "Thank you. The coach will contact you on the number you gave." The bad phone shows "Enter a phone number the coach can call…"; the email note shows "Remove emails, links and phone numbers from the note." The coach sees "New · Fictional Ria · 9876543210" with the note, Call and Reply on WhatsApp buttons (nothing opens until tapped); after Mark as seen the New label goes (needs migration 078 applied; until then the form says it could not be sent) | pilot-polish |
