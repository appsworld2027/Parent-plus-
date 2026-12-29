# Voice to notes, whole way: first dry run (P374, 29 Dec 2026)

Status: IN PROGRESS. 50 recordings, invented names, computer voices. Local copy of `review-words`; whisper-large-v3-turbo asked at Groq (the live function asks the same model at Cloudflare, with other settings), one question each. Sorted by the phone's fixed rules. **Live function: NOT RUN. `review-sort` on heard words: NOT RUN. Real voices, real phone: NOT RUN.**

| Speech | Notes | Wrong words | Children named | On the right child (marked) | Right child asked | Not offered | Wrong child |
|---|---|---|---|---|---|---|---|
| English | 17 | 12 of 266 | 19 | 10 (5) | 3 | 6 | 0 |
| Hindi | 11 | 15 of 152 | 10 | 5 (5) | 4 | 1 | 0 |
| Mixed | 11 | 53 of 139 | 10 | 3 (3) | 1 | 6 | 1, marked |
| Gujarati | 8 | 31 of 64 | 6 | 1 (1) | 0 | 5 | 1, marked |
| All | 47 | 111 of 621 | 45 | 19 (14) | 8 | 18 | 2, both marked; 0 without a mark |

Usual time for the words 0.4 s, slowest 0.7 s (Groq; Cloudflare was 1.7 s on 28 Dec). "Not offered" is mostly "Who is this?" without a name; sometimes the name is gone and the line stands under the class.

## What was found
1. **Wrong child, twice, marked:** "રએયો" (a misheard verb, gu01) became Diya Rao; "जोई" (Zoya misheard, mx03) became Joy Mathew. Both are loose matches of a word in Indian letters (`_shared/review/names.ts`, P372).
2. **Gujarati endings:** "કબીરે", "आरवे" (the doer's -એ) are not known as Kabir and Aarav: "Who is this?" (`names.ts` / `words.ts`, P372).
3. **Invented words:** no02 (gym noise, nobody speaks) gave "This is the first time I was going to go to the next." Its noise holds voices played backwards, so it is a hard case. Not cured.
4. **The service's sureness does not help:** useless mx08 -0.13 and gu08 -0.14 against nearly right en02 -0.32 (average log probability); no02 has -0.49 and "nobody speaks" 0. A stricter limit in `sound.ts` would drop good notes and keep bad ones.
5. English words in a Hindi sentence are badly heard; part of it is the computer voice's Hindi mouth.
6. Hindi "मैंने ..." and "अगली बार ..." stand under the class with the fixed rules, not under You and Next class (`src/v6/review/sort.ts`, P372).

## Next
- Run the same recordings through the live function when the orchestrator says the switch is on.
- `PATH_SORT=yes PATH_MOST=20` on the words already heard, then read the lines for false ones: only then can it be said whether review-sort is safer than the fixed rules. No recommendation yet.
- To try, idea not proved: ask again with `gu` when Gujarati is heard in Hindi letters, as is done with Urdu letters.

# Two listeners (P380, 29 Dec 2026)

Status: built and tested with recorded answers. Recordings as above; two listeners at Groq, one answer each. **Live function, Cloudflare's own answers, real voices: NOT RUN.** 19 recordings have answers of both.

| Recording | Words both heard, of the longer answer |
|---|---|
| English, 10 notes | 88 to 100 of 100 |
| Gujarati and mixed, 6 notes | 37 to 80 of 100 |
| Nobody speaks, 3 rooms | 0 to 50; the 50 is "Thank you" against "you", which was dropped before too |

- Until P399 the three rooms without a speaker gave no note; now each gives an unticked line (next chapter). The limit is a third; the nearest real note has 37, so few recordings stand behind it.
- Both listeners can make the same mistake ("Kabir" as Kavya, "Vihaan" as Birhan): then no mark comes, only "Who is this?".
- **Asked in Gujarati, Gujarati becomes readable**: "કબીરે આજે બોહું સરસ પકડ્યો", before "कब्बीरे आजे बोल सरस पकड़ेओ". gu08 is not recognised as Gujarati and stays bad.
- **To try next, for mixed speech:** a neutral example sentence without names. Seen once: "आज की class बहुत अच्छी थी, लेकिन warm up थोड़ा लंग हो गया", before "वाम अब"; "she was very focused", before "शीवुस जईफुकस्ट". In noise it invents fluent English, so only behind the comparison.
- **Next steps, in order:** (1) let the second listener have the neutral sentence and, for mixed speech, take its words when the two agree enough; measure with the same recordings, first listener against that. (2) Live function, about 50 questions. (3) `PATH_SORT=yes`, at most 20. Each listener had about 65 and 20 questions left on 29 Dec, 10:00 UTC; the day fills up again by one every 15 minutes.
- **Deployment, by the orchestrator only, not run:** deploy `review-words` (its folder now holds `ears.ts`) with `_shared/review`. No database step and no new setting. Both services must be confirmed (`CLOUDFLARE_ZDR_CONFIRMED`, `GROQ_ZDR_CONFIRMED`): with only one, lines start unticked unless that one is Groq. The switch `REVIEW_WORDS_AI` must not be on with the version before this one: it has no comparison.

# Nothing is dropped: what it costs (P399, 29 Dec 2026)

22 recorded answers of both listeners (P395; 11 short invented notes, computer voices, two loudnesses of gym noise), through the app's own code with the fixed rules. Before is 829ebd924.

| Gym noise below the voice | | Notes lost | Lines | Waiting for a tick | "Who is this?" | Ticked, with a mark |
|---|---|---|---|---|---|---|
| 10 dB, 11 notes | before | 0 | 12 | 1 | 7 | 2 |
| | now | 0 | 11 | 2 | 6 | 1 |
| 2 dB, 11 notes | before | **5** | 6 | 0 | 3 | 3 |
| | now | **0** | 11 | 7 | 3 | 1 |

- In ordinary noise the coach ticks one line more in 11 notes. In loud noise 7 of 11 lines wait for a tick, and no note is lost; most of those lines are badly heard and will be rewritten or left.
- **A room where nobody speaks now gives an unticked line with invented words**, where it said "no words heard" before. That is the price of dropping nothing.
- Not measured: long notes, Hindi or Gujarati in noise, people's voices, Cloudflare's own answers.
