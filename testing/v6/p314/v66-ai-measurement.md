# Free AI for class notes: what was measured, 28 Dec 2026

Only invented notes, computer voices and drawn pictures were used. No real child, parent or coach.

## 1. The choice

| Job | Use first | Backup | Trial with made-up classes? |
|---|---|---|---|
| Hearing | Cloudflare `@cf/openai/whisper-large-v3-turbo` | Groq `whisper-large-v3` (today the app has `whisper-large-v3-turbo`) | **Yes, switch on.** Add the Urdu rule (6a). The coach must read and correct the words before notes are made from them. |
| Thinking, short note (up to about 300 letters) | Cloudflare `@cf/google/gemma-4-26b-a4b-it` with the corrected question (6b) | Groq `openai/gpt-oss-120b` | **Not yet.** With today's question it silently loses lines in 13 of 34 notes. Yes once 6b, 6c and 6d are in. |
| Thinking, long note | Groq `openai/gpt-oss-120b` first | Cloudflare gemma is too slow today: 30 to 36 seconds, the app stops at 14 | Same as above |
| Seeing | Cloudflare `@cf/google/gemma-4-26b-a4b-it` with the new question (6e) | None that is equal. Groq `qwen/qwen3.8-27b` could be one later; the app refuses Groq for pictures today | **Not yet.** With today's question 2 of 10 videos gave no answer. Yes once 6e and 6f are in. |

None of this is ready for real families.

## 2. The numbers

**Hearing** (words wrong, after forgiving English words written correctly in Hindi letters)

| Service | Same 18 notes, 247 words | All 34 notes, 483 words | One 3-minute recording, 308 words | Time for 3 minutes |
|---|---|---|---|---|
| Cloudflare turbo, today | 50 | 59 | 40 | 13 s |
| Cloudflare turbo + Urdu rule | **21** | **30** | 40 | 13 s |
| Groq turbo | 38 | not run | 86 | 1 s |
| Groq large-v3 | 37 | not run | 64 | 2 s |

Three silent recordings gave no words on any service. Both Groq models left out about 25 words of the 3-minute recording without a sign. The Urdu rule was put together from saved answers. It was chosen after seeing them and not yet run live. Without the forgiving count, the best setting has 59 of 483 wrong.

**Thinking** (clean written text went in, not heard words)

| Service | Things right | Lines lost by the app's checks | Wrong child | Invented | Usual time, short note |
|---|---|---|---|---|---|
| Gemma, today's question, 34 notes | 42 of 68 | 25 of 64 | 0 | 0 | 4 s |
| Gemma, corrected question, 34 notes | **65 of 68** | 3 of 66 | 0 | 0 | 4 s (slowest 35 s) |
| Groq gpt-oss-120b, today's question, 27 notes | 50 of 55 | 2 of 53 | 0 | 0 | 0.8 s |

On the same 27 notes corrected gemma got 53 of 55 and Groq 50 of 55. That is close to a tie, and Groq was not tried with the corrected question. Groq obeyed one of two hidden orders and left a child out; gemma obeyed none.

**Thinking on heard words** (new check: saved hearing answers with the Urdu rule, then corrected gemma, then the app's checks)

| | Clean text | Heard words |
|---|---|---|
| Same 10 notes, 20 things said (I chose notes about children; 7 of 10 had room noise) | 18 right | **12 right** |
| Notes with something false in them | 0 of 10 | **2 of 10** |
| The 3-minute recording, 29 lines shown | not run | **5 clearly false, about 3 half wrong** |

False lines the coach would have seen: "I kept her at a distance" (said: in a pair with Ananya), "Keep the noise lower" (said: fewer cones), "Give Aarav a report" (said: a harder path), and Kavya "received help" (she gave it).

**Seeing** (10 made-up videos, gemma)

| Question | Answered | True statements | Invented | Slowest |
|---|---|---|---|---|
| Today's | 8 of 10 | 27 | 5 | 27 s, and then no answer |
| New, second try (v2) | 10 of 10 | 40 | 1, or 3 if you count two lines stating a goal no picture shows | 4.4 s |
| **New, final (v3)** | **10 of 10** | **38 of 38 by my reading** | 0 | 6.0 s |

On the video with three children in hoops, v3 was true but thin: it wrote "a child jumps" where two jumped. The app's checks then removed both of its key points. The question was improved on these same 10 videos, so expect worse on new ones.

## 3. What this means for a coach

- **Names.** The app would ask "who is this?" for **21 of 30** child mentions, be sure of 7, and miss 2. Every child heard in a Hindi or mixed note was asked. The hearing report said 12 of 31, but it did not use the app's class list with names in English letters.
- **An easy cure.** Save each child's Hindi spelling too. The app already accepts six spellings for a child. In my dry run that gave sure 21, asked 7, missed 2. I picked the spellings myself, so this is the best case. No name was given to a wrong child in any run.
- **Wrong notes.** Clear English or clear Hindi is mostly fine. English words inside a Hindi sentence are the weak spot: "cones" became "noise". Expect a false line in about 1 of 5 short notes like these, and several in a 3-minute one. A coach must read every note before it is used.

## 4. How much the free amount carries, all coaches together, each day

Cloudflare gives 10,000 neurons a day and starts again at 05:30 India time.

| Use | Cost | If nothing else used it |
|---|---|---|
| 3-minute review, all on Cloudflare | 140 to hear + 55 to sort = 195 | about **50** |
| The same, when the Urdu rule asks again | 335 | about 30 |
| 1-minute review | about 47 + 20 = 67 | about 150 |
| Video, 3 stills, 30 seconds of sound | 17 + 23 = 40 | about **250** |

A mixed day could be about 30 three-minute reviews and 100 videos.

Groq's free limits: 100 requests a day for each model. Hearing: 30 minutes of sound an hour and 2 hours a day, so about 40 three-minute recordings. Sorting: 8,000 tokens a minute and 200,000 a day; one 3-minute note took 4,616, so **one a minute and about 43 a day**. After a busy class hour some coaches would have to wait or write by hand.

"No charge possible" holds while both accounts stay on their free plans. Cloudflare says of the free plan: "further operations will fail with an error". I could not see either account, so please check the plan names.

## 5. NVIDIA and the others

**NVIDIA: do not use it. No key is needed.** From its API Trial Terms of Service:
- "you may only use the API Service for internal testing and evaluation purposes, not in production"
- it collects "User Content and Generated Content to improve NVIDIA products and services, including AI models"
- you may not include "personal data (unless expressly permitted by an API Service)"

| Service | Use? | The maker's own words |
|---|---|---|
| Cloudflare Workers AI | Yes | Model page: "Zero data retention: Yes". Data page: "Cloudflare does not use Customer Content processed by Workers AI to train AI models." |
| Groq | Yes, as backup and for long notes | "By default, Groq does not retain customer data for inference requests." But logs for faults or abuse are "retained for up to 30 days", unless Zero Data Retention is on in Data Controls. The page read says nothing about training. |
| Google Gemini, free | No | "human reviewers may read, annotate, and process your API input and output" |
| Sarvam (Indian speech) | No | Only "₹100 worth of free credits", then paid. Its price page does not mention retention. |
| Cloudflare nova-3 (Deepgram) | No | Not measured. About ten times the cost to hear: 7 recordings a day. |
| Cloudflare mistral, llama-4-scout, gpt-oss-120b | No | Weaker, slower or 2 to 9 times dearer here. |

## 6. Changes to make

**a. Hearing.** Send no language and no hint. If the answer has any letter from U+0600 to U+06FF (Urdu writing), ask the same service once more with `language: "hi"`. Never send "hi" for every recording: wrong English words went from 8 to 65 of 219.

**b. Sorting question** (`sort.ts`, SORT_SYSTEM). Replace
```
Children are written "Child A", "Child B". Use exactly these, never a name.
```
with
```
Children are written "Child" and letters, as in "words". Copy the label exactly as it stands there, never a name.
```
In the answer form, allow for `child` only the labels that stand in this note, or null: `{"type":["string","null"],"enum":[<labels in this note>, null]}`.

**c. Order of services.** Send notes over about 300 letters to Groq first, or give Cloudflare 45 seconds. 300 is an estimate.

**d. A lost child** (`sort.ts` line 76, found in this check). "Ishaan and Vihaan built a tower" showed only Ishaan. When neither name is sure, the app takes the two equal lines for one. Compare `line.ask` and `line.unknown` as well.

**e. Seeing question** (`moment.ts`, MOMENT_SYSTEM). Keep all the text up to and including "Plain, simple English, short sentences." Replace the rest with:
```
happened: one item for each picture, in order, with its second in "at": say exactly what this one picture shows, the position of arms, legs and feet, where the child is and where the ball or tool is, at most 16 words. Do not use the name of the activity instead of what you see. If the words say something that the picture does not show, leave it out here. If "seen" is "no child", never write child or children here: write "a person" or name the thing.
points: 0 to 5 key points, at most 16 words each, the most important first. Always write "text" in your own plain English, also when the words are in Hindi. What the coach said went well, was hard, or is left for next time comes first. from "words": copy the exact words, in their own script, into "quote". from "picture": its second in "at", empty "quote". child only if you were told who it is; skill one of the list or null; going "well" only if the words say so, "practice" if it needs more work, else null. try_next: one small idea for the next class that follows from this point, at most 14 words, or null; at most two in all.
title: at most 6 words, what the class did, taken from the activity or the pictures. Never a result that only the words tell, such as a goal or a win. When the last picture does not show a result that the words tell, start that point with "The coach said".
```
The answer form is `F` in `/tmp/claude-0/s/944996014535/scratchpad/meas/see/var2.py`: `happened` [at, text]; `points` [at, child, from, going, quote, skill, text, try_next]; `title`. Before the app's checks, `happened` becomes `story` and each `try_next` becomes a `next` item with the place of its point.

**f. Video check** (`moment.ts` line 47). A label in a point is refused when the quoted words do not hold the name. Allow it when it is the one child the coach named. This lost 3 of 15 true points.

**g. To try next, not proved.** Tell the sorter that the words come from a machine, and that a sentence that makes no sense must be left for the coach. This aims at the false lines in section 2.

## 7. What is NOT proved

- **Real voices.** Computer voices are not adults in a noisy room with children shouting. Real results may be much worse. This is the biggest gap.
- Real video: blur, bad light, crowds. All pictures were drawn or library art.
- The Urdu rule as a live chain, and the Groq sorter with the corrected question.
- Groq on all notes. Its limit was reached: hearing 18 of 34, sorting 27 of 34. Only one 3-minute recording was tried, once.
- Busy times. Speeds were taken while several agents were asking, and one short note took 35 seconds.
- Right and wrong were judged by one reader each time.
- Whether Zero Data Retention is really on in the Groq account, and that both accounts are on free plans.

## How this was checked

I counted all the hearing answers again with separate, stricter code. It finds more wrong words (133 of 483 today, against 86 before forgiving), because it forgives nothing, but the services compare the same way. I also read 34 sorted notes and all 10 videos against their sources. Those counts held. What changed: how often a name is asked, how many reviews fit in a day, and the check on heard words, which nobody had made. The new questions used 253 of 300 allowed neurons. Files: `/tmp/claude-0/s/944996014535/scratchpad/meas/last/`.
