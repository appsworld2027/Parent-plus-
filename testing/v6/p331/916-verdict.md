# P331: #916 (P333): a child's name in the place of a class, 15017 and 15018

Reviewed 27 Dec 2026: **`afceb0f12`**, against `7f14ab72e`. A verdict counts only for this commit. Fictional names only; nothing hosted was touched.

## **CHANGES NEEDED**, one line

**H1 (must, S3, new).** `src/v6/week/week.ts`, `placed`: what follows the home becomes the class's name, and it is cut at the **first** of *home, house, flat, place*, not at the one that was recognised.
- "Monday 4 pm at Flat 3, Riya home": the class is now called **"3 Riya home"**. Before it was "My class". So the child's name moves into the class's name, which families read.
- Repair, not tried: cut where the match of `SOMEONES_HOME` ends, or at the last of these words.

**H2 (should, S4, same place).** The same cut makes a class out of the rest of a hall's name: "Monday 4 pm at Happy Home School" was "Happy Home School" and is now a class **"School" at "Home"**; "at Grand Home Theatre" gives "Theatre"; "at Riya's home, Kothrud" gives a class "Kothrud". Taking the rest as a name only when it holds a word of a class (as "Beginners") would do.

**H3 (should, S4, older, same kind).** "at Riya's grandparents' house in Baner" keeps the name: the apostrophe at the end of a word is taken off before the rule looks. Also "the house of Riya", "Riya's apartment", "Riya's residence", "Riya and Om's home". Take what is cheap; the rest belongs in the backlog.

## The rest is right
- All lines of 15017 and 15018 are "Home" now, also with accents written as signs of their own.
- 46 places in 2 sentences each, old beside new: apart from H1 no child's name stands anywhere it did not stand before.
- The sentences of `v64/sentences.json`: 69 of 69 read as before. App and `week-read` hold the same rule, letter for letter.
- Price, by the ruling "rather leave out than keep": "City Club near my home" and "Grand Home Theatre" are "Home". The coach sees it before saving.
- Long texts built to be slow: at most 24 ms for 10,000 letters.

## Ran by me on `afceb0f12`
Type check clean; 751 unit tests of week and `week-read` pass.

## When does it become a YES?
Send me the new commit; I read that difference.

## NOT RUN
Browser tests and whole suites (GitHub was still running); `week-read` with this rule is not deployed; anything hosted.
