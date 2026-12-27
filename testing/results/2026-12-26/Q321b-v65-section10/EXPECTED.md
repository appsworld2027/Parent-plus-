# V6.5, section 10: what is expected, written before the first run

P321, 26 Dec 2026. From `docs/product/coach-v6/09-V6.5-CHANGES.md` (at 0580401d) and the locked prototype V6.5, not from the builders' tests. Run on the commit P314 names, on real local services; subjects drawing, phonetics, gymnastics, football unless a row says otherwise. An expected result is not changed after a run; a wrong one is corrected in a dated line below.

Every check that looks for something absent has a control in which it is present (a lost answer that did publish, a guest visit that is counted, a code that does read).

## Line 1: publish to enquiry (needs a real phone; the machine walks the same way)

| Row | Expected | Who |
|---|---|---|
| L1-01 | Real services, 390 wide: Your page, Publish my page, Page published, Share it now, open the link signed out, Enquire now, send; the coach finds the enquiry in Enquiries with the parent's words | Machine |
| L1-02 | WhatsApp opens on the phone with one sentence and the page link, no chat chosen; the message arrives with title, sentence and the coach's character | Person with a phone |
| L1-03 | Instagram: the picture reaches the story editor through the phone's share sheet, whole at 9:16, and its QR code opens the page from another phone | Person with a phone |
| L1-04 | Facebook's own page opens with the link; the sentence can be pasted; the preview shows the character | Person with a phone |
| L1-05 | iPhone Safari and Android Chrome: the whole of L1-01 by hand, celebration included | Person with a phone |

## Line 2: one address that stays (V6-R-71)

| Row | Expected | Who |
|---|---|---|
| L2-01 | Publish: the page gets a readable address, first name and subject. The code on the QR screen, on Share your page and in the printed file read as that address | Machine |
| L2-02 | Unpublish: the address shows the closed page, for a guest and through the public functions; nothing of the coach is in the answer or in the head of the page | Machine |
| L2-03 | Publish again: the same address, letter for letter; the code saved in L2-01 opens the page | Machine |
| L2-04 | Ten times off and on, then the name in the app changed: still the first address | Machine |
| L2-05 | A page live before the change: its 64-character link works until its next publish; then it has a readable address (ruling, 09 section 5.1) | Machine |
| L2-06 | A child with the coach's first name joins: the address closes at once; the next publish gives another (ruling, 09 section 5.1) | Machine |
| L2-07 | A code printed on paper, read by a phone's camera before, during and after Unpublish | Person with a phone |

## Line 3: two coaches, names, safe addresses

| Row | Expected | Who |
|---|---|---|
| L3-01 | Two coaches called Ananya, both drawing, publish in the same moment, 20 rounds with real connections: both published, 40 different addresses, no error shown | Machine |
| L3-02 | Ten coaches of one name at once: ten addresses | Machine |
| L3-03 | Name only in Hindi letters: published, address in small Latin letters, 3 to 40 long, nothing typed by the coach in it | Machine |
| L3-04 | A child on the list has the coach's first name, also as a spelling and in another script: the address does not hold it | Machine |
| L3-05 | Reserved words, a name with digits, a phone number or an e-mail as name, a name of 60 letters: a safe address or none; publish is never refused for it | Machine |
| L3-06 | An address once given to a coach who deleted the account is never given to another | Machine |
| L3-07 | No signed-in or anonymous caller may run the address function or read the table of used addresses | Machine |

## Line 4: the celebration only after the server says live (V6-R-66)

| Row | Expected | Who |
|---|---|---|
| L4-01 | Live: Page published: card with character, name and subject, green tick, confetti, "Your page is published", "Well done, Coach (name). Your classes now have a home that parents can visit.", "Share it now". No menu, no Back | Machine |
| L4-02 | It moves on by itself 4 seconds after it is drawn, not from the tap; after "Share it now" it does not move a second time; Back then leads to Your page | Machine |
| L4-03 | Reduced motion: it waits for the tap and nothing moves. Screen reader: the title is read, it waits | Machine |
| L4-04 | Each time from draft to live: the second publish celebrates again; saving a correction on a live page does not | Machine |

## Section 4.1: publish and unpublish, row by row

| Row | Expected | Who |
|---|---|---|
| F1-01 | Tap Publish twice: button busy, one request | Machine |
| F1-02 | A phone number, an e-mail, a link or a child's name in a public field: no celebration; the message names the detail and opens its correction; after the correction Publish works | Machine |
| F1-03 | Old words left out: celebration, then on Your page the note about what was left out | Machine |
| F1-04 | E-mail not confirmed: no celebration, the message says what to do | Machine |
| F1-05 | Offline before the tap: "not changed, try again"; no celebration | Machine |
| F1-06 | The request arrives, its answer is lost: the page is read again, live, celebration | Machine |
| F1-07 | The request never arrives: "not changed, try again"; no celebration | Machine |
| F1-08 | The answer is lost and the page cannot be read either: it says that it does not know; no celebration | Machine |
| F1-09 | Server answers 500: as F1-07 or F1-08, by what the page then says | Machine |
| F1-10 | The coach goes to Today or Classes while it works: no celebration there, also not when the answer comes 10 seconds later | Machine |
| F1-11 | Unpublish: closed for guests, bar back to "Happy with it? Only you can see it until you publish.", the message; the address is kept | Machine |
| F1-12 | Unpublish, answer lost: the page is read again and the bar says what is true | Machine |
| F1-13 | Invited coach and administrator: "Your academy looks after this"; no publish button; the server refuses the call too | Machine |

## Section 4.2: share, row by row

| Row | Expected | Who |
|---|---|---|
| F2-01 | WhatsApp opens https://wa.me/?text= with one sentence and the readable address, no phone number | Machine |
| F2-02 | WhatsApp cannot open (window blocked): share sheet; without one the link is copied and said so | Machine |
| F2-03 | Instagram: a PNG of 1080 x 1920 with character, "Join (subject) classes" and a code that reads as the address goes to the share sheet | Machine |
| F2-04 | No sharing of files: picture saved, link copied, "Picture saved. Add it to your story in Instagram." | Machine |
| F2-05 | Facebook opens facebook.com/sharer/sharer.php with u = the address only; the sentence is on the clipboard | Machine |
| F2-06 | Facebook cannot open: share sheet, then copy | Machine |
| F2-07 | Copy page link: "Link copied", the clipboard holds the address; clipboard refused: the existing message. It never says that only people it is shared with see it | Machine |
| F2-08 | Open QR code and More ways to share open the existing screens, Back returns; Back from Share your page leads to Your page; Back to Today leads to Today | Machine |
| F2-09 | The coach closes the share sheet: nothing is called sent or shared | Machine |
| F2-10 | The three previews show the coach's own name, subject, look and link and are read as "Share on WhatsApp", "Share on Instagram", "Share on Facebook" | Machine |
| F2-11 | Page not live (closed on another phone meanwhile): no share button gives a closed address without a word | Machine |

## Line 5: the preview counts nothing, the guest sees no coach things

| Row | Expected | Who |
|---|---|---|
| L5-01 | Coach opens Your page, all tabs, Parent view, Ask, Enquire and presses Send: no call of record_page_event_by_ref or submit_page_enquiry; the visit and enquiry tables stay as they were; Send says it is a preview | Machine |
| L5-02 | Guest at the readable address and at a 64-character link, in all three screens: no coach bar, no menu, no bottom bar, not in the picture, the text or the accessibility tree; also in a browser where the coach is signed in the public page counts as a visitor | Machine |
| L5-03 | Coach: the parent page has "Parent view" and "Parents don't see this bar or the menu"; the other two keep their titles; the menu stays on all three | Machine |
| L5-04 | Your page, Your page is ready and the public page show the same words, tabs, facts and classes for one coach (V6-R-68) | Machine |

## Line 6: the picture of the link

| Row | Expected | Who |
|---|---|---|
| L6-01 | api/coach-head for every subject with a character, woman and man: og:image is the file of that subject and gender, exists, 1200 x 630, under 300 KB; the title has the coach's name | Machine |
| L6-02 | Unknown subject, closed page, unknown address, database slow, refused or answering nonsense: the present picture is written, no name of a closed page, answer within the time limit | Machine |
| L6-03 | A page without area or age: a sentence without holes | Machine |
| L6-04 | How long an answer may be kept: none without a page, brief with one | Machine |
| L6-05 | WhatsApp and Facebook show the character for a new link | Person with a phone |

## Line 7: nothing private gets out (V6-R-74)

| Row | Expected | Who |
|---|---|---|
| L7-01 | Coach whose classes, page words and children carry a child's name, a phone number and an e-mail: none of them in the address, the three sentences, the story picture (read by eye and by its text), the previews, the head of the page | Machine |
| L7-02 | The story picture has no "admissions open" (GAP-19) and passes the gates of poster and card: not live, no picture | Machine |
| L7-03 | Class named after a child: the public page and the count of batches (13546, CHG-25) | Machine |

## Line 8: the main button (V6-R-73)

| Row | Expected | Who |
|---|---|---|
| L8-01 | All 56 screens, four subjects, 320, 360, 390 and 430 by 640 and 812: where a screen has one main button it is whole in sight before any scrolling and nothing lies over it | Machine |
| L8-02 | The same at 200 percent text: button in sight and pressable, no text cut or on other text, titles readable (a second line from about 130 percent) | Machine |
| L8-03 | Keyboard open (viewport 300 lower) on every screen with a field: the bar stands above the keyboard, the field being typed in is in sight | Machine |
| L8-04 | Keyboard and roles: every button has a name, the fixed bar comes in a sensible order, focus is never under the bar | Machine |
| L8-05 | Welcome and buttons inside cards stay where they were | Machine |
| L8-06 | Title bars one height on all screens, title 20, subtitle 12, one line each, smaller down to 15 and 10.5 for the longest name (CHG-28) | Machine |
| L8-07 | A real keyboard, a real screen reader (TalkBack, VoiceOver), the phone's own text size | Person with a phone |

## Other changes on screen (section 3)

| Row | Expected | Who |
|---|---|---|
| C-20 | Your page: draft and live bar with the words of CHG-20; "Open as a parent sees it" and "Share it" gone; "Correct what parents read" still reachable (GAP-20) | Machine |
| C-21 | Public page: tabs About, Programme, Batches, FAQ; "Interested in Coach (name)'s classes?" with both buttons fixed at the bottom; "No account needed. Your details go only to the coach." | Machine |
| C-23 | Your page is ready: title, Back, Help, Skip on top; preview scrolls inside; both cards and both buttons in sight at 320 to 430 | Machine |
| C-24 | Tabs of the preview turn by themselves until the first touch, then stay; Back skips Building | Machine |
| C-25 | "1 batch", "3 batches", "Weekly"; Batches shows days and time only, never an age | Machine |
| C-26 | No Text size in Make it yours; a coach with Large saved gets the one size; the app neither reads nor writes size_id | Machine |
| C-29 | Manual and Your week with 1, 3, 8 and 15 classes: list scrolls inside, Remove on each, the class just added is in sight, the button stays | Machine |
| C-30 | Building: "1 class and 1 weekly session", "3 classes and 9 weekly sessions"; one per name and time | Machine |

## Line 9: the suites

| Row | Expected | Who |
|---|---|---|
| L9-01 | npm run check, check:v6, check:docs and test:v6 on the exact commit, four subjects: green | Machine |

## Line 10: the app's corrections stay (GAP-18)

| Row | Expected | Who |
|---|---|---|
| L10-03 | V6-FIX-03: course set, children there: the band says "course confirmed", never "choose a course" | Machine |
| L10-07 | V6-FIX-07: the parent page from a link shows no drawn browser address bar | Machine |
| L10-08 | V6-FIX-08: Prepare: the words of the help card keep their distance from its edge at 320 and 390 | Machine |
| L10-09 | V6-FIX-09: one way of writing times, "4 – 5 PM", on Today, Classes, class, page and card | Machine |
| L10-11 | V6-FIX-11: next class, rhythm, dates, fees and days are the coach's own: a coach who teaches Tue and Sat never reads Mon, Wed or Fri | Machine |
| L10-12 | V6-FIX-12: feedback, broadcast, cancel and reschedule each change or send something real | Machine |
| L10-14 | V6-FIX-14: Football, Purple: main button text at least 4.5 to 1, on the new fixed bar and on Page published too | Machine |
| L10-15 | V6-FIX-15: a long message at 320 wide and at 200 percent never runs off the right edge | Machine |

83 rows: 76 by machine, 7 only by a person with a real phone.

## Corrections, dated (P324)

- 26 Dec 2026, before the run on 23a9788c7, ruling of P314 on **F1-13**: every coach has an academy of their own and may join others, so an invited coach or administrator may publish a page of their own. Expected now: the page of the academy they only work in cannot be published, changed or closed by them; "Your academy looks after this" stands where that page is meant.
- 26 Dec 2026, same ruling, **L3-04**: only the same spelling is meant. Another spelling or script is a known limit (vernacular is parked): noted, no FAIL.
- Not tried on 23a9788c7, being repaired (P314): the look of Share your page against V6.5, the head of the public page, the sentence after Unpublish, 13509, the last set-up screens of P319.

## Corrections, dated (P326), written before the final run on fc9aa201

- 26 Dec 2026, rulings of P314. **F1-05**: the app's own words are right. **L5-03**: no way from the coach's app to the separate Parent view is wanted: NOT APPLICABLE. **15006** (L8-06): a title, a long name or a subtitle may end in "…" where V6.5 itself cuts it (320 and 360); "Scan QR code" may not (C-23). **504**: backlog, not V6.5.
- 26 Dec 2026, P314 with the final commit. **L2-06**: in this version a child with the coach's first name closes the address; the founder has decided that an address made from the coach's own name stays open, which comes afterwards as a change of its own. This version's behaviour is tested and noted.
- Added by P314: **F2-07** also under Safari's rule: the clipboard and the share sheet work only in the tap itself (P316's test); a closed page says "Publish your page to get a link to share."
- After the run on fc9aa201a, ruling of P314 on **L7-02, F2-11** (a page closed on another phone while Share your page stands open): the link and a picture may already have gone out in the tap, because Safari allows no waiting. Required: the coach is told the truth and never reads "Link copied" or "sent". A page the app knows to be off gives out nothing.
