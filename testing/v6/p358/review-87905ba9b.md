# #935 `v6.6/review`, commit 87905ba9b: CHANGES NEEDED

P358, 28 Dec 2026. Only the repair of the names was read and run (`probes/names.probe.txt`: twenty children, 154 sentences with a classmate in Hindi letters, no spelling saved).

## HIGH
- **H1, half gone** `src/v6/memory/names.ts` `inIndianLetters`. Between English words every such name is hidden now, in Gujarati, Tamil and Kannada letters too. In a sentence that is all Hindi or Marathi, 27 of the 154 still stand on Rehan's page **and pass `toParent`**: whenever no small word such as ने or को follows the name, or an ending is written onto it. "रेहान और नील खुश थे", "आज मायरा बहुत खुश था", "रेहान नीलला मदत केली". Names: Neil, Myra, Shaurya, Kyra, Ryan, Sam, Lakshya.
  Repair: the same consonants as a classmate's name are enough, without the small word behind it, and also before a written-on ending (the list `ENDINGS` is there). For `toParent` a word too many costs one line only.

## MEDIUM
- **M1, new** the same function: three Latin letters anywhere make every Indian word "a classmate". Coaches mix the two all the time. "रेहान ने balance अच्छा किया" on Rehan's own page becomes "रेहान a classmate balance a classmate a classmate". Repair: hide a word among English ones only when it has a classmate's consonants or stands where a person stands.
- **M2** an invited coach, Zoya not on the list: "Zoya pushed him" keeps the name on Rehan's page and passes `toParent`, because a stranger at the start of a line is taken for the child's nickname. Before a verb with "him" or "her" behind it, it is somebody else.

## LOW
- A surname that is a word: with Advik More on the list, "Asked for more paint" becomes "Asked for a classmate paint". "Shared paint with zoya" in small letters, Zoya not on the list, stays.

**Gone:** Will and "Next time I will…"; "Dev S" without the full stop; a stranger after with, helped, next to. **Ran:** the probe. **NOT RUN on this commit:** the lane's tests, typecheck.
