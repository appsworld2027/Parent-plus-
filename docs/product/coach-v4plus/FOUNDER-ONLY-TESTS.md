# V4+ checks only the founder can do (plain English)

Status: AI-drafted 16 Dec 2026 by lane P205 (QA-E2E author), not separately approved. Everything an AI can run in a browser is already in `testing/v4plus/e2e` and recorded in the founder test script. These four items need a human, a real phone or a real browser. Use the Vercel preview of `v4plus/development` (flag on) and fictional data only. Write PASS or FAIL next to each step; send a screenshot of any FAIL.

Fictional data used below: coach **Ananya Rao** (drawing), class **Little Strokes**, child **Fictional Ria**. Never use a real child's name or photo.

## 1. Requirement 1.09: native Hindi review (register row 1.09; script row 197-109)
Why it needs you: the screens work in Hindi, but only a native speaker can say the words are right.
1. Open Menu, Settings and account, Your personal style, Make it yours. Tap **Hindi (हिन्दी)**.
2. Expect: the Language row reads "Hindi (हिन्दी)" with "Your choice". Say if this label is right.
3. Go back to Today. Expect: the greeting "नमस्ते Ananya" and the status line in Devanagari. Say if the wording is natural.
4. Open Settings, Made for you to share. Look at the WhatsApp Status and Card images. Expect: the scan prompt, welcome line and class words in Devanagari; coach name, activity, area and timings unchanged.
5. Review each string in `docs/product/coach-v4plus/04-EXPERTISE-PACKS.md` section 6B (the checklist there). Tick each one that is right; write the correction for each that is not.
6. Tap Reset to suggested on the Language row. Expect: English again.
Pass means: every listed Hindi string is confirmed or corrected by a native speaker.

## 2. Requirement 15.07: real push in a real browser (script row 197-15.07P)
Why it needs you: a computer test cannot receive a real browser notification.
1. In Chrome on a phone or laptop, sign in as Ananya on the preview. Open Menu, Settings and account, Reminders. Turn on **30 minutes before class**. Allow notifications when the browser asks.
2. Open Schedule and create a fictional class for Little Strokes starting in 35 minutes. Close the app tab. Wait.
3. Expect: about 5 minutes before the class a notification reads "Little Strokes starts at <time>." It must contain no child or family name. Tapping it opens the coach app.
4. Turn all three toggles Off. Create another class 35 minutes ahead. Expect: nothing arrives.
5. Also check: with 30 minutes before class on, and a class about 20 minutes away, open Today. Expect a card with the batch name and time and the buttons Open schedule and Dismiss. Known defect P205-D1: today this card does not appear; if it still does not appear, write FAIL (it is a code fault, not your setup).
Pass means: step 3 and step 4 behave exactly as written.

## 3. Requirement 16.02: sport-pack sign-off (register row 16.02)
Why it needs you: packs are AI-drafted; a qualified person must confirm movement safety and subject accuracy before real coaches get them. Source: `04-EXPERTISE-PACKS.md` section 6, items 7 and 8.
1. Movement packs (football, dance, gymnastics, yoga, skating, martial arts): ask a qualified coach of each discipline to read the pack's activities and session plans in the app (Today, Try this today, Peek at your plan; for gymnastics choose a young age group and no equipment, then a wider one).
2. Expect: with age group and equipment unknown, only ground-level, all-ages activities show. Nothing that needs a bar, beam, ramp, jump, sparring or throw appears early.
3. The reviewer confirms every activity is safely supervised, correctly age-banded and lists the right equipment. Write the reviewer's name and date against each pack.
4. Subject packs (music, chess, maths, storytelling, handwriting, tuition, drawing, phonetics): a subject expert reads the plans and ideas for accuracy; record name and date.
Pass means: a named reviewer and date for every pack; the AI then updates each pack's `review` field.

## 4. Requirement 16.06: phone photo check (script rows 197-LPE1, 197-P163a)
Why it needs you: a computer test builds a synthetic photo; real phone photos (portrait, progressive JPEG) differ.
1. On a phone, sign in as Ananya on the preview. Open Profile, My Class Page. Under "Your photo (optional)" tap Choose photo and pick a picture of an object, a drawing or yourself, taken in portrait. No children in it.
2. Tick "There are no children in this photo" and tap Save photo.
3. Expect: the preview shows your photo in place of the illustration; the Save button was greyed out until you ticked the box.
4. Tap Remove photo. Expect: the illustration returns.
5. Failure check: choose a photo larger than 2 MB. Expect: "This photo is larger than 2 MB. Choose a smaller one." and nothing saved.
6. Publish the page, open its link on the phone. Expect: the photo shows once, the page fits the screen, no sideways scroll, no location data shown.
Pass means: steps 3, 4, 5 and 6 behave exactly as written.
