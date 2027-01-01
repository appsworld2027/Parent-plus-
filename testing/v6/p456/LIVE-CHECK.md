# Live check after release #979 (P456, 30 Dec 2026, 10:25 to 10:40 IST)

**Robot-tested only.** Phone-tested: NOT RUN. Coach-tested: NOT RUN.
https://parent-plus-varcel.vercel.app, main 86123818d, bundle `index-645dbe2f58bc9772c9175aec9a5c5591.js` (confirmed). Database `parentplus-dev`. Chromium 390 x 844, Asia/Kolkata, pretend microphone. Invented people only. Vercel's robot check never refused.

**Verdict: no work lost, no sign-in fault, nothing sent twice. One privacy gap: a classmate's name with "y" for "i" ("Mylo" for Milo) is not held.**

| Step | Seen | Result |
|---|---|---|
| 1. Sign up, academy, class, three children, Home | All there, no error on Home | PASS |
| 1. Feedback, Voice | After a recording: "Voice isn't available right now. Type it instead."; the recording stays until Voice is left. Before the first recording the page says nothing about being off (P456-3) | PASS |
| 2. Class review, "Kabeer" for Kabir | "You said Kabeer. We took it as Kabir Testwood", with "Not Kabir", before Save | PASS |
| 2. A name not on the list | "Zoya was shy ...": asked who it is, button "Answer 1 question to save". "Zoya clapped for everyone": NOT asked, a ticked class line (P456-2) | PASS / FAIL by wording |
| 3. Write to a parent from the review | Only Kabir's words in Kabir's box; the boxes of Milo and Zuri and the whole group empty | PASS |
| 3. Classmate in another spelling | Kabeer, Meelo, Zoori, Zury: asked, Approve off. **Mylo: no question, Approve sends** (P456-1) | FAIL |
| 4. Saved offline, browser closed, opened online | "Not saved yet" on sheet and Home, nothing sent; then one `save_class_review`, 200, by itself; no second after a reload; each line there once | PASS |
| 5. Message typed, page reloaded | The words are there, under the right child | PASS |
| 5. Sent to a connected invented parent | Approve tapped twice at once: one send; the parent reads it once and no other child's name | PASS |
| 6. Closed and opened again | Still signed in, 2 of 2 browser restarts and 1 of 1 page closing | PASS |
| 6. Sign out in one tab | The other goes to the sign-in form, no name in page or storage | PASS |
| 6. Second coach signs up in the second tab | The first tab opens again as the second coach; five screens and the storage hold nothing of the first; the first coach later finds all children and both reviews | PASS |

## Findings
1. **P456-1, privacy, my guess S2.** Class with Kabir, Milo, Zuri; message to Kabir's parent: "Kabir drew a bold zebra. Mylo clapped for him." No question, and Approve goes through (`save_observation` and `queue_parent_feedback` 200, so the server does not stop it either). It was queued for a family that is not connected; nobody read it. Not the test: `mayNameAChild` (`src/shared/childNames.ts` of this build), run alone, also passes Kabyr, Dya, Prya, Vyhaan, Nysha, Kyara, Rya, Kaber and Mailo; it holds Meelo, Millo, Dia, Pria, Neesha, Rhea.
2. **P456-2, S3.** An unlisted name is asked about after "was shy", not after "clapped". The line stayed a private class note.
3. **P456-3, S4.** Voice off is told only after the coach has spoken; the line "The recording is sent once to be turned into words" stays below it.
4. **P456-4, S3.** A half-typed message to a parent outlives a reload, not the closing of the page (seen once; also gone after one browser restart), though the coach stays signed in.

**Console and requests.** `review-sort` answers 404 (not installed, as recorded), seen as a CORS error at each online Prepare; the fixed rules sorted. `review-words` 503 (switched off). No other error or failed request but those while offline.

## NOT RUN
A real phone, Safari, a real coach or parent; typing the second coach's sign-IN (a sign-UP was used, as that account was new); the harm line; pictures and files; Hindi and Gujarati letters.

Left on the test database: p456-coach-a-6478853, p456-coach-b-6478853, p456-parent-zuri-6478853 (all @example.test), two academies, two classes, four children, one update waiting for Kabir's family (30 days).
