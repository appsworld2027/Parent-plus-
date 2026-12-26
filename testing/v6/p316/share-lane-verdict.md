# P316: publish, share, parent page (P320) and P322's portion, 26 Dec 2026

Read and run on the joined version `23a9788c7`, which holds P320's `f9faa6c1` and P322's `5f1c0d27`; P322's newer `703c3695` where named.

## P320: right to stay in `v6/v65-build`; N1 to N4 closed before the final version

**Can anything but the coach's own page go through the new WhatsApp use?** In the app as it is: no. The only caller is `src/v6/identity/channels.ts`, with one library sentence and the live page's address, and a test holds that. **The function itself does not hold it.** It takes any sentence, and lets through what names no listed child: "My child notes: scared of water", "Fees due: Rs 1500", "see bit.ly/abc" went into the link (run). The comment above it says "Only a library sentence ... can go in".

| # | Sev. | What | Correction |
|---|---|---|---|
| N1 | S3 | The fourth use is open to any sentence (above). The same way in stands open through `openPageIn`, whose words nobody checks | The function takes no sentence: it reads the one library line itself. If a founder's new wording holds a link, only the page's address goes |
| N2 | S3 | After Unpublish the coach reads "Your page is off. **The old link no longer works.**" With V6-R-71 the same address opens again at the next publish, and a coach who wants to shake somebody off is told something untrue | For example: "Your page is off. Your link opens again when you publish." P314 decides the words |
| N3 | S3 | L1 is still open: the page overwrites its own link text when it opens | P325, as named by P314 |
| N4 | S3 | `src/space/mount/service.ts:90` still makes the 64-character link, against 5.1 | Use the address |
| N5 | S3 | 4.1 row "E-mail not confirmed: the existing message on what to do". On Your page there is none: the coach reads "not changed, try again" or an error card | Show the existing `auth.verify-email`. It cannot happen while sign-up needs no confirmation (DEBT-21), so before launch at the latest |
| N6 | S4 | Two browser tests hold old behaviour and fail: `identity-rules.spec.ts:49` waits for "Only people you share it with see it", which V6.5 forbids; `share-files.spec.ts:106` looks for the Hindi words in the old place of the PDF, and the new place is right | Correct the tests |

Failure rows, code read and tests run

| Rows of 4.1 and 4.2 | Result |
|---|---|
| Double tap; refused detail and its correction; words left out; lost answer (live, not live, not known); coach leaves; Unpublish; staff | PASS |
| Offline or refused WhatsApp and Facebook: share sheet, then copied, then "could not" | PASS, tests only |
| Story picture: 1080 by 1920, code read by a machine, link copied, no "admissions open", no child's name | PASS; four pictures looked at |
| E-mail not confirmed | FAIL (N5) |
| V6-R-66 to R-70, R-74 | PASS. The preview counts and sends nothing; the public page has no bar and no menu |
| Celebration: 4 seconds, stops at a tap or on leaving, waits with reduced motion | PASS. In a browser a screen reader cannot be detected; there it does not wait |

## P322, `5f1c0d27`, sign-in first: MERGE
- **A11:** the key of a sign-in says how it was made; one made with a typed password is no longer asked for a new one. A sign-in from the reset link still is, because its key does not say "password". An unreadable key is judged as before. AuthProvider tests pass.
- The academy that was open is opened again only after the server lists it for this person; the note holds ids only and goes at sign-out.
- W1 is closed: `week-aside.spec.ts` of `703c3695` walks it through the real screens and passes here.
- 15001 (`today/load.ts`, `703c3695`): right. A group without a date and a child is no class for Today; if that cannot be read, it stays.

## SQL, new blobs
| File | Blob | Verdict |
|---|---|---|
| `202612254310_v6_admin_key_ends.sql` | `a5d8a99429c158a7d52f6f0df381787937be8dcf` | **PASS** (never apply c606c413b) |
| `202612254320_v6_coach_without_class.sql` | `d7666db8bea2df8dac02bf7f440a84c8367a8c95` | **PASS** (replaces 65859c94a) |

On PostgreSQL 16: 4310 stops with "Nothing applied" when row security binds the role, when the right is missing and when the function belongs to another role; it applies for the owner and for a role that is exempt. 4320 refuses a missing list. After 4310, P314 opens an Admin page with a real sign-in first.

## What ran
Component tests of the changed screens 293 pass; unit tests of the changed files 1,241 pass; browser tests of seven files 158 of 164 pass. The six: two are N6; four are the picture comparison of Share your page (small differences inside the coach picture; here with another browser version than the project's, so **not judged**: GitHub's run decides). Today on `703c3695`: 56 pass, 2 fail: stage 11, gymnastics and football, where cards stand 4 points off. That is not the browser's doing as far as I can see; its owner should look.

NOT RUN: a real phone, real WhatsApp, Instagram and Facebook; the whole `test:v6`; the full suites on 23a9788c7. GitHub shows no test run for 23a9788c7.
