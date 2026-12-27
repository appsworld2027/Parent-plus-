# P331: what I will judge by, written before any code was seen

27 Dec 2026, 02:50 UTC, on `v6/backlog-1` = `1784f001b`. No branch of P327, P328 or P329 was opened. Fictional names only; nothing hosted was touched. "Must" lines stop a merge; the others are written up and rated. A builder may show that a line here is wrong: then the reason goes into the verdict.

## (a) QA-DEF-13540: Will and May, English only (P328)

The sentences stand in [will-may.mjs](will-may.mjs), the test that runs them through the app and through the database in [will-may.test.ts.txt](will-may.test.ts.txt), today's answers in [will-may-today.txt](will-may-today.txt).

| List | Lines | Today | Must be |
|---|---|---|---|
| GO: ordinary questions ("Will you bring crayons?", "May we start at 5?") | 22 | 18 refused, 4 pass | All pass for a child who left. For a child still in the class: what P328 decides and writes down |
| STOP: a child is named, or can be | 69 | All refused | All refused outright. "Asked" in place of refused is a weaker rule and counts as a fault, unless P314 rules otherwise |
| EITHER: nobody can tell from the words ("Will be late today", "See you in May") | 20 | 18 refused, 2 pass | Not judged, but written down |

**The traps, in the order I expect them to bite**
1. **Spoken to without a comma.** "Will you did well today", "May I was so happy with your work", "Will we missed you today". The next word is the same *you, I, we* as in a question. A rule that looks only at the next word lets a child's name through. This is the line that decides.
2. A question mark somewhere is not enough: "Will you did well today. Can you come on Friday?", "Will you were great, weren't you?"
3. One harmless question must not open the rest: "Will you bring crayons? Will sang well." Each place is judged by itself.
4. The next word is the child: "Will May start at 5?", "May Will come at 5?", "Will Mira be there?"
5. A sign between: "Will, you...", "Will - you...", "Will… you...", "Will" at the end of a line and "You" on the next.
6. In the middle of a sentence a capital is a name: "I asked Will you know why", "With May we painted a tree".
7. A child called Will You, May We, Arun May or Will Roy. The whole name still counts.
8. Letters nobody sees or that only look alike (Cyrillic і, no-break space) do not turn a name into the question word.

**Also must:** app and database give the same answer on every line, for children who left and for children of the class. Joy, Rose, An and every other name stay exactly as they are: all name tests unchanged and green. Every way out is covered by the one rule: class message, feedback, private message, month card, class name for families, public page, and the app's split of a spoken text by child (`splitByChild`: "Will ran." still goes to Will). Nothing for the Indian scripts changes.

Seen on the way, not P328's: "W i l l sang" and "M.a.y sang" pass in silence today, while "A a r a v ran" is caught (S4).

## (b) C5: the faster child-safety check gives exactly the same answers (P328)

**How old and new are compared**
1. **Two complete sets in one database.** The old functions are kept under other names, and the old ones call the old ones all the way down: `public_text_error`, `normalise_public_text`, `digit_runs`, `tokens_needed`, `clean_texts`, `page_field_errors`, `faq_field_errors`, and `text_names_child` with everything under it that is touched. An "old" copy that calls a new helper compares the new one with itself; I look at this first.
2. **The whole answer**, with `is distinct from`, so that a missing answer against "contact" counts. An error on one side only is a difference. The kind counts, not only yes or no: a text with a claim and an address must still say claim.
3. **The steps too:** the text after `normalise_public_text`, letter for letter. A wrong text there can still give the right verdict by luck.
4. **The callers, not only the check:** a whole page and a whole FAQ go in as they are saved. A phone number split over two fields, a list of class names where only one is bad, and one where each is clean and only the join is not. Step 4 of the design changes this order, so a comparison text by text does not prove it.
5. **Same machine, same rules of letters.** On PGlite and on PostgreSQL 16. The hosted version is to be read by P314 before applying; if it is another, that is said.

**What goes in:** all library lines and course texts; every existing list; 20,000 seeded mixes (the seed is printed) of whole risky phrases, of their halves, and of number words joined to digits, "double" and "triple"; upper case, accents, look-alike letters, invisible signs, new lines and tabs; empty, only spaces, NULL, one letter, the longest allowed text and ten times that; children: none, NULL, one, 50, 500; names with a sign that patterns read as a command (`A+B`, `x$`, `O'Brien`, `(Mimi)`), names of two letters, names that are also number words ("Teen", "Tu").

**How I know the comparison can see at all**
- For each alternative of each joined pattern there is a text that only it catches. Each is taken out in turn; the comparison must turn red every time.
- I plant three faults of my own: one alternative dropped, two kinds in the wrong order, one number word skipped wrongly. If one stays unseen, the "0 different" is worth nothing.
- The report says how many texts were refused of each kind. A list where almost all pass proves little.

**Where a difference can hide**
- `a|b` without brackets: `^`, `\y` or a look-behind then belongs to one side only.
- Skipping a word that "is not in the text" is right only if the text is asked again at each word, because `double`/`triple` and earlier words change it on the way; and if the plain name is looked for, not the one with escape signs.
- The case-sensitive road pattern joined with the ones for small letters.
- One big pattern can fail with "too complex" or run very long where nine small ones did not. An error there closes Publish; a caught error that says "clean" opens it. **Fail closed.**
- Right first time and wrong later: each comparison runs on a fresh connection and again on a warm one, in another order.

**Also must:** same names, arguments, rights, `search_path`, volatility and owner; the file stops if a function is not as expected, may run twice, and its way back brings the old fingerprints. The app's own check (`src/coachpage/validate.ts`) still agrees. Time before and after for a page of 12 texts with 1, 50 and 500 children, fresh connection: if it is not clearly faster, the risk buys nothing and my answer is CHANGES NEEDED.

## (c) 1101: a smaller first download (P329)

**Measured today** (my own production build, V6 on): one file of 3,987,059 bytes, 1,158,408 with gzip, before anything can be used. 29 small files are already fetched later (courses, parent app).

| What can break | What must be true |
|---|---|
| **Old page open, new version out.** The part it asks for has gone from the server. `vercel.json` answers every unknown path with `index.html` and status 200, and gives everything under `/_expo/static/` one year in the cache | The coach reads plain words and one button that brings the new version. Unsaved words are kept first. A page of HTML is never kept for a year under the name of a part: a missing part answers 404, or this is shown harmless |
| **Endless reload.** The part is really missing and the page reloads itself again and again | At most one reload by itself, then words. Counted in a test |
| **The line drops while a part is on its way**, or the coach is offline before the part was ever fetched | The V6 offline or error card, never an empty screen, and never "Let's reopen this screen", which is for a crash. The top bar and the way back still work |
| **"Try again" does nothing.** `React.lazy` keeps a failed answer for good, and `ErrorBoundary` only draws the same thing again | After the line returns, one tap opens the screen. Tried: fail once, then succeed; and fail twice |
| **Offline work of today.** With one file every screen opens offline once the app stands | Attendance, class in progress, feedback, students, Today and the outbox still open offline right after start, without having been opened before. If not, 13303 and V6-R-33 are broken. The parts of daily work are fetched quietly after the first screen, and I cut the line both before and after that |
| **Unsaved words.** A draft, a half-marked register, a voice recording, the set-up sheet | Never lost by a part arriving, failing, or by the reload. Nothing already on the screen is put away while the next part loads (a `Suspense` too high up does that and empties the fields) |
| **Slow part.** 400 kbps | Something stands on the screen within the first moment, in the V6 look; a second tap does not open it twice; Back leaves; focus and the screen reader's title land on the new screen |
| **Order of loading.** The small parts that must run first: random numbers for sign-in (`installCrypto`), the invitation and password links read from the address, `sw.js` for alerts | The links work when opened cold: `/c/<ref>`, `/parent`, an invitation, a password reset. The address is read before anything waits |
| **Sign-out while a part loads**, or another coach signs in | No screen of the first coach appears afterwards |
| **Privacy** | No text, name or address of a child in a file name, an error report or a request for a part |
| **Native build** | The Android build makes one package and works without a line at first start; `export:android` green, and nothing is fetched at run time. The iOS build is NOT RUN and is said so |
| **Two copies.** The same module in two parts | Sign-in, outbox and theme are each there once: a second copy forgets what the first knows |
| **Tests that stop seeing.** `firstBuild.ts` builds only the first file; each later part is then built inside a test's own 30 seconds (the same fault as T3 in `../p316/909-verdict.md`) | `firstBuild.ts` or its like also asks for the parts. No time limit raised, no test changed to fit |
| **Guards that read imports** (`ci-plan.mjs`, `v6-no-sample-content`, `check-v6`) | They still follow `import()`; a screen loaded later still brings its tests |
| **Only moved, not smaller** | Bytes and time until sign-in can be used, for coach and for parent, at 400 kbps / 400 ms, before and after, same machine, three runs. All parts needed before the first tap are counted, not only the first file. The opening picture (V6-XSC-06) and all pixel comparisons stay |

## (d) C3: how a merge could look green without the shared-sign-in tests (P327)

The tests exist (`offline.spec.ts`, `offline-work.spec.ts`). They need **two** switches: `V6_SHARED_SIGN_IN=1` for the tests and `EXPO_PUBLIC_WEB_PERSIST_SESSION=on` for the app. Run by me on `1784f001b` with both on: 29 tests, 29 pass, 1.3 minutes on four cores. So the job must show 29 tests or say why not.
Each switch alone, same machine: only the tests' switch, 14 pass, 15 fail; only the app's switch, 14 pass, 15 fail. So one missing switch shows itself where tests fail; both missing does not, and that is the case the job must catch by itself.

| How it could look green | What I check |
|---|---|
| Both switches missing, or set on another step: the ordinary mode runs a second time and passes | The run itself proves the mode, for example a test that fails when the app is not built shared. I take each switch away, and then both: red each time |
| `ready-to-merge` does not list the job in `needs`: it may fail and nobody hears | It is listed. A planned failure makes `ready-to-merge` red |
| `BROWSER` in `ci-verdict.mjs`: a job named there may be skipped. A new job not named there turns every documents-only change red; named wrongly it may be skipped always | Skipped is accepted only when the plan left the browsers out. All four cases of the verdict are run |
| `if:` of the job wrong: never runs on a ready pull request, or not on `main` and `MM/development` | Both events, draft, ready and documents-only are asked of the plan |
| No test found (a moved file, a name that matches nothing, a `--shard` that gets nothing), `--pass-with-no-tests`, `continue-on-error`, `|| true`, `test.skip` | The list is counted: as many tests as in the ordinary mode. None of these words stands in the job |
| Pattern too wide: `offline.spec.ts` also matches `seen-offline.spec.ts` and `access.calm-and-offline.spec.ts` | Full paths, or said on purpose |
| Retries hide an unsteady test | None added |
| Another file learns the switch later and is not in the job | A test in `tests/ci-*.test.ts` finds every spec that reads `V6_SHARED_SIGN_IN` and compares it with the job |
| Old green stays on the commit after a change of base | `base-changed.yml` starts it too, since it starts the whole file |
| It passes only on a warm machine | Its own first build stands before the first test, as T3 taught |

**Also must:** only the files C3 needs change under `.github/`; permissions stay `contents: read`; no secret; no other check loses anything; the time of the whole run does not grow (it runs beside the others). CI-05 and its like in `tests/ci-workflows.test.ts` say the new job by name.

## What I will not be able to say
Real phone, real Safari, a native app started on a device, anything hosted, the real cache of Vercel: NOT RUN by me. Will be named in each verdict.

## Rulings of P314, 27 Dec 2026, 02:59 UTC
1. 13540: a sentence that names a child stays refused; "asked" in its place is a finding. What can be read both ways may be refused or asked.
2. 1101: P329 may change `vercel.json`, only the rewrite and cache rules for its own script parts. Every security header, the `/admin` policy and `/c/` stay as they are. A missing part must answer 404 and is never kept as a script.
