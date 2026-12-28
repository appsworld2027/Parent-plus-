# P344 on #928 `v6.6/ai`, second look, at 10ab148e7: MERGE when its checks are green; one MEDIUM before the switch of review-sort or moment-notes goes on

28 Dec 2026. The diff d24e50f37..13e931bb0..10ab148e7 read; 369 tests of `tests/v66-*` pass here. No AI service was called.

| First finding | Now |
|---|---|
| HIGH, names from the phone | Closed. The academy's list is read on the server (`ai_child_names`, only for the service key); 13 sentences about children of other classes: none goes out with the name. When the list cannot be read nothing is sent or counted |
| MEDIUM, listed names in small letters, Urdu | Closed for all my examples. Sentences in letters it cannot read are kept back |
| MEDIUM, verdicts in words, health, family | Closed for all I sent. LOW, still pass: "A+ for effort", "Is an expert now", "Fully learned the roll", "Level 3 now", "Wore a pink dress", "Bhai helped" |
| LOW, safety in the answer; orders in labels | Closed |
| MEDIUM, `picture-cleanup` missing | There. Read: only the secret or the service key gets in; a path leaves the list only when storage says the file is gone; the answer holds numbers only. `voice-retention` unchanged |

| Severity | New finding |
|---|---|
| MEDIUM | `_shared/review/names.ts` ownersOf: a child ON the list whose name is also a word goes out unless it stands before a "doing" word or large in mid-sentence, also when spelled exactly as on the list. 19 of 29 sentences: "Diya can hop", "Tara can hop now", "Grace can hop", "Khushi Diya and Tara ran", "aaj khushi aayi", "i helped khushi", "रोशनी दौड़ी", "मुस्कान कूदी", "आज दिशा बहुत खुश थी". Khushi, Diya, Tara, Roshni, Muskan, Disha are frequent names. The file's own rule is "in doubt a word is hidden": hide the exact spelling of a listed child always, leave out only the smallest words (am, is, do, so, to, me, my) |

NOT RUN: real AI, real database behind the functions, real storage. When I looked, not all checks of 13e931bb0 had finished.
