# P357 (independent reviewer): #937, `v6.6/record`, 2e9cd16cf

**Verdict: MERGE**, on a green `ready-to-merge` of this commit (queued when this was written). **Not 1b3b08f92:** there "Your page" stands differently from V6.6 in all four subjects (8 of `page.spec.ts` red here); 2e9cd16cf repairs it. M1 and M2 sit in the shared pieces: repair them before a lane puts a live button or the camera on them.

## What was done
The attacks ran on 1b3b08f92; 2e9cd16cf changes one padding. On 2e9cd16cf: typecheck, `page`, `parent-view` and `record-bar` browser tests, 55 of 55. On 1b3b08f92: `check:v6`, `check:library`, `check:docs`, 30 component tests.

- **Compared side by side with V6.6 in the browser:** the bar, 4 subjects by 4 tabs at 390, 0 differences over 2 points in place, size, colour, weight or words; nine pages at 320, 390 and 430, start and end; the sheet's first page, 4 subjects at 390, drawing at 320 and 430. The shared pieces against V6.6's css.
- **Every screen with a bar, 36 of 36, and 8 screens that draw their own:** one Record, it opens the sheet, Back closes it, the coach stays, focus returns. Unsaved typing and "Leave without saving" survive the sheet.
- **Who:** owner, Admin, invited coach, a coach without a class. A session that ends takes the sheet away.
- **Failure:** the sheet's part dropped, 404, slow, offline: loading or an error with Try again; it closes.
- **Video, photo and sound pieces** in Chromium with a real video (own test page): no browser controls, picture-in-picture refused, no finger or mouse reaches the picture, right click stopped; hidden and paused when the coach looks away, not started again by itself; "played to its end" is told once, not by a jump to the end; the sound's address is given back; nothing sent.
- **First download** (web export of 1b3b08f92): coach 424 of 450 KB, parent 418 of 450, visitor 559 of 600. Coach has 26 KB left for all lanes. The sheets are parts of their own.

## Findings
**HIGH:** none.

**MEDIUM**
1. **A double click on Record opens the sheet and closes it again** (seen again on 2e9cd16cf, 4 of 4). `src/v6/record/parts.tsx:46,48`: the whole layer slides up, so the dark area that closes the sheet passes under the finger. By touch it opens, closes and opens. At 210 to 250 ms the second tap lands on "Write it instead", which will press it once it is live. Repair: the shield of `SECOND_TAP_MS` in `CaptureSheet`, as `src/ui/v6/Sheet.tsx:19`; better, let only the card slide, as V6.6 does.
2. **The ring around the photo button is off centre and too big.** `parts.tsx:58-59`: 82 wide, 5 right and 5 down; V6.6 72, centred (96 for 86 in the full sheet). The place counts from inside the 5 point border, the size from outside. Repair: `size={photo ? size - 10 : size}` for `RoundRing`. No screen shows it yet.

**LOW**
1. `src/ui/v6/toastPlace.ts:4`: `BAR_HEIGHT` is 76, the bar is 81.4 now; short messages stand 5.4 too low and touch the line of the main button.
2. `parts.tsx`, `SwitchRow`: the second line is never read aloud (`accessibilityHint` does nothing on the web). "Off: nothing is shared" lives there. Use `aria-describedby`.
3. `RecordSheet.tsx`: the four tiles look live but do nothing, only "Write it instead" is dimmed. Must not reach `main` like this. "Start this way next time" and the line under it are missing and not named as still to come.
4. `parts.tsx:57`: no room for the phone's home bar when the sheet has no foot (read, not seen).
5. `FilmBox` at 320: the time breaks into three lines; V6.6 has a rule for phones under 350.
6. A video in `FilmBox` and a sound in `SoundBar` play at the same time.
7. `SoundBar` line 8 thick, V6.6 6. The half sheet has corners of 28 at the top only; V6.6 as drawn 26 all round with a line.
8. "Today" is left in `app.en.json:288` ("The big picture on Today…"; also in `testing/v6/compare.ts`) and `more-b.en.json:3` ("Notices show on Today…").
9. `V6Shell.tsx`: over a screen of the earlier app no sheet is drawn, but it is remembered and would come up later. Nothing leads there today.
10. Words in the tiles break in the middle at 320 with 200 percent text.

## NOT RUN
Recording, camera, microphone, files, storage on the phone, Save, Discard and sign-out with a draft: not in this change. A real phone, Safari, a screen reader, the installed app. The whole suite of this commit (GitHub's).
