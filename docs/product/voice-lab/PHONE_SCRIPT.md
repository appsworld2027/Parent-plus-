# Voice lab: phone test for the founder, 10 minutes

Status: READY TO RUN, 30 Dec 2026 (P485). Walked through by a robot with stand-in services; on a real phone: **NOT RUN**.
Before you start: our server part must be installed (the orchestrator tells you), Wi-Fi on, a quiet room, something that makes noise (a tap or a fan). **Only your own adult voice, only the invented names below.** Put PASS or FAIL in each box; on FAIL add a screenshot.

**Start**

| # | Do this | You should see | PASS / FAIL |
|---|---|---|---|
| 1 | Open the link you were sent; it ends in `/admin/voice.html`. Type **E-mail** and **Password**, tap **Sign in**. | “Voice lab” with six tabs. If it says “This account is not an admin.”, stop and tell us. | ☐ |
| 2 | In **My inputs** type Subject `Gymnastics` and Children’s names `Mira, Kabir, Zoya`. Tap **Done**. | The box closes and its line begins with “Gymnastics · 3 names”. | ☐ |

**a. Tab Recording**

| # | Do this | You should see | PASS / FAIL |
|---|---|---|---|
| 3 | Refuse the microphone: tap **Record** (below the three recorders) and answer the phone’s question with “Don’t allow”. | “The microphone is not allowed. Allow it in the browser settings.” | ☐ |
| 4 | Allow it again: tap the sign beside the web address, open the site’s permissions or settings, set Microphone to Allow, reload the page. Tap **Record**. | A clock runs (“0:02 of 3:00”), a bar moves, **Stop** and **Pause**. | ☐ |
| 5 | Talk for about 15 seconds, then **reload the page** without tapping Stop. | “This recording was cut off”, with its length; about 2 seconds may be missing at the end, never more than 3. | ☐ |
| 6 | Tap **Play** there and listen, then **Keep it**. | You hear yourself. It now stands under “My recordings”. | ☐ |
| 7 | The long one. Tap **Record** and say: “Mira was brave today. Kabir held his balance for ten seconds. Zoya did a flimble roll.” (*flimble* is an invented word, on purpose.) Go on talking about this class. After about 1 minute make noise for 20 seconds, then go on. Do not tap Stop. | The clock runs. In strong noise “Come closer. It is too noisy around you.” may appear. At 3:00 it stops by itself: “3 minutes are full, so the recording stopped by itself. All of it is kept.” | ☐ |
| 8 | On the top recording tap **Play**, listen to the start, drag to the end. | Both ends are there. “Quality report”: Length about 180 seconds, Seconds missing “None”. | ☐ |

**b. Tab Live transcript** (the first real cloud run)

| # | Do this | You should see | PASS / FAIL |
|---|---|---|---|
| 9 | Scroll down to “One recording, several engines”. In the box “Engines” under the field “Recording” leave only **Whisper on Cloudflare** and **Whisper large on Groq** ticked (each also says that the sound leaves this phone). Tap **Run all**, stay on the page, and note the seconds. | “Listening…” twice, then two texts, each with “Took … s”. Beginning, middle and end of what you said are there. | ☐ |
| 10 | Under Whisper on Cloudflare tap **Use this one** (it may say “✓ In use” already). | “✓ In use”. | ☐ |

**c. Tab Review**

| # | Do this | You should see | PASS / FAIL |
|---|---|---|---|
| 11 | Tap a word in the middle, listen, then correct it under “Write it as” and tap **Save**. | You hear that place (about right is fine). “You changed 1 word.” | ☐ |

**d. Tab Doubtful words**

| # | Do this | You should see | PASS / FAIL |
|---|---|---|---|
| 12 | Look for *flimble*, or any other word in the list. Tap **Hear**, then **Keep “…”** or **Take “…”**. | “… places to look at.” (or “1 place to look at.”), with what each engine heard and why. After **Take** the page may first ask “To which line do the words belong?”: choose under “Line 1 ends”, then tap **Put it so**. Then the list is one shorter. | ☐ |
| 13 | Read the whole text for wrong words that are **not** marked. Write them down: that is the most useful result of this test. | Number of wrong words not marked: ____ | ☐ |

**e. Tab AI feedback, then Results**

| # | Do this | You should see | PASS / FAIL |
|---|---|---|---|
| 14 | Tick **Use GPT-OSS 120B on Groq**, tap **Run**. | “For the coach”, “For parents” and “Each child”, with your own words under them. Nothing you did not say. | ☐ |
| 15 | Tap **See what was sent** and read “Complete request”. | “Child A” in place of the names. **If you find Mira, Kabir or Zoya there, that is a FAIL: tell us at once.** (Below, “Who the labels are” shows them on purpose, for example “Child A is Mira on this phone.”) | ☐ |
| 16 | Tap **Good**, **OK** or **Bad**. Open the tab **Results**. On the first card, “AI feedback”, tap **Into my choice**, then **Save as my choice**. | “Saved as my choice. Nothing changes for coaches.” | ☐ |

**Send us:** the boxes, the seconds of step 9, the words of step 13, your phone and browser (for example “iPhone 14, Safari”). When you are done, **Delete all** at the end of Results empties the phone.
