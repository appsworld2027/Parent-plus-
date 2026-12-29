# #952, `v6.6/development` d2afbb338 into `main`: MERGE on a green `ready-to-merge`

P357, 29 Dec 2026. For recording, pictures, sign-in, and for what `main` has and this loses.

## What `main` has and we lose
- **No commit and no text of `main`.** `main` is 8713d7467 and is wholly contained in d2afbb338 (0 commits behind), so after the merge the files are exactly those of d2afbb338, which are those of #951 (same tree, f59c22dbe).
- **Files deleted against `main`: four**, the old screen photographs of Welcome (`public/library/screen-*.jpg`). Nothing names them any more; the new ones are there.
- **One function that works on `main` today stops: Voice under Feedback, To parents.** It asks the coach to type until the words service `review-words` is switched on. That is on purpose: the old way kept the sound in the cloud for up to 24 hours. The pull request says it under "Known gaps". Voice drafts that wait on the server from before are still read and shown.
- No workflow, no `e2e/acceptance`, no `package.json` differs from `main`. `vercel.json`: one rule, no page under a font's address (reviewed before). `supabase/config.toml`: `picture-cleanup` without a sign-in check; it asks for the retention secret itself, as `voice-retention` does.

## Since my last yes (768ba5633)
In the app only `src/v6/memory` (names, rules, course words), `src/v6/review/sort.ts` and four files of the AI functions: P358's. No file of recording, pictures or sign-in. No finding of mine that holds a merge is open.

## Ran, on exactly these files (768ba5633 with the difference laid on it)
Typecheck clean; 2,385 unit and 559 component tests; 71 browser tests (all eight places that listen or film, check step, password, shared picture, two tabs). All pass.
NOT RUN by me: the full suites (GitHub: 13 green, 12 still running when I looked), the hosted services, a real phone, Safari, a screen reader, the real AI, the merge itself.
