# P357 (independent reviewer): #940, `v6.6/check-step`, c06c73966

**Verdict: CHANGES NEEDED** for M1, M3 and M4: the coach is told something that is not so. M2 before AI is switched on. No HIGH: no picture, sound, transcript or name was found to leave the phone when it should not. Run joined with capture 2bf8eb20b and phone-store 2e95d3017.

## What was done
Builder's 77 tests pass; 29 browser cases of my own; one against `save_capture` on a test database.
- **Requests:** nothing before the tap. Save is one request, also at a double tap, without file, address, file name or what was said in the video.
- **Fill in the notes** (pretend server): only after the end of the video; none asked when nobody was chosen or a parent said no to AI; pictures 1080 at most; changing the children or closing stops it and the late answer is ignored. The text says what is sent, once, not kept.
- **Agreement** no or unknown: Save off, "Keep only my words" offered. **Save:** Escape, Back and a second tap do nothing while it runs; offline goes once; a full phone is said and nothing is sent. Safety words stay with the coach. **Recordings:** 450 of them, delete refused while a picture is shared, no download of a video's sound.
- **Look:** Recordings 0 differences (Drawing). Photo, video and AI measured in four subjects against V6.6; not all looked at. 320 and 430: nothing cut.

## Findings
**MEDIUM**
1. **Refused at Save for an agreement: the advice cannot be followed.** `check/save.ts:17`, `CheckView.tsx` `save()`. Photo, Aarav, Save, the server answers `agreement`: "Keep only your words, or choose again", but there is no such button, the message goes after 6 seconds and Save is on again. The easy way out is to say "No child". Repair: on this hint read the agreements again and treat those children as not agreed; then the existing warning and button appear.
2. **"Keep only my words" keeps AI's words about the picture** (V6-R-80, 81). In the sheet (`wordsOnly`) the AI text and points stay; after a later refusal (`outbox/capture.ts`, `onlyWords`) `capture.words` keeps the AI text with `with_ai: false`, so it reads as the coach's own. The prototype leaves them in the sheet too; the button's promise is then untrue. Repair: take the AI text, title and points out in both places.
3. **Saved offline, then "See in Recordings": "We couldn't load this".** `recordings/screens.tsx`, `Promise.all`: a failed read hides the recording that waits. Repair: show what waits, with a line that the rest could not be loaded.
4. **"On Aarav's page" when nothing goes there.** `SavedView.tsx:16`, `check/model.ts:109`. Without a class (new coach, holidays) "A student" saves no line, and the child's page reads only lines. Repair: do not offer "A student" without a class (`purposesFor`), or say "In Recordings".

**LOW**
1. The AI card has no coloured ring (`check/parts.tsx:40`, `background-clip`).
2. "Keep only my words" after a refusal makes a new id at each tap: after a lost answer the second is refused though the words are saved. Make the id once.
3. Refused later for a child: only "Try again" and "Delete"; the words cannot be kept.
4. On another phone "The sound is on the phone you recorded with" stands over "Sound kept on this device".
5. The visible child changed after AI has finished: its points still go to the first child (the prototype too).
6. After Delete or Remove the sound, focus falls to the page.

## NOT RUN
Sign-out during Save, the outbox without localStorage, 200 percent text after the video page (Play is covered, see capture M2), a real phone, Safari, a screen reader, a real AI service, the hosted server.
