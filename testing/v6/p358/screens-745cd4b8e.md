# #936 `v6.6/screens`, commit 745cd4b8e: CHANGES NEEDED (small)

P358, 28 Dec 2026. Only that commit; the database and AI commits under it are P344's. Nothing HIGH. No topic and no next step that nobody took goes out by any way tried: old drafts, cleared fields, blanks, group and single child; preview and sent text are one string, for an invited coach too (that last part read, not run).

## MEDIUM
- **M1** `src/v6/students/model.ts`, `offersOf`: tap a skill (the grey next step is the course's own line), then take the grey topic: the offer turns into "Practise (topic)". In all 701 pairs of lesson and skill tried. 05-DECISIONS: "The next step is the course's own line for the skill tapped last… The coach's own topic wins"; taking the app's topic is not writing one. Repair: use `suggested.next` when `form.topic` is undefined **or equals** `suggested.topic`; a test that takes the topic first.
- **M2** `src/v6/outbox/Host.tsx:14`: once the tick has a sender, a tick sent later says "0 students added" (read, not seen on screen). Say nothing for it.

## LOW
- `src/v6/classes/activities.ts:14`: a corrected stage title in a newly published course changes the key of a saved plan's activity, so its tick no longer shows. Keep course, lesson and place when only the library changed.
- `activities.ts:16`: a name is not cut to 160 letters; the database is said to refuse a longer one (read).
- `testing/v6/w7/content-matrix.check.ts:75`: reads `fieldsOf(emptyForm())`, now always empty, so topics are no longer checked. Use `offersOf`.
- `testing/v6/feedback.spec.ts`: "the message keeps the plain name" now expects a sentence without a name. Take the topic in that test.

**Held:** keys over 300 real plans, repeated "Warm up", other scripts; quick ticks end on the last; a refused tick blocks nothing. **Ran:** typecheck PASS, ten touched test files 230 PASS. **NOT RUN:** its browser tests, a real phone, ticks on the real database through the app.
