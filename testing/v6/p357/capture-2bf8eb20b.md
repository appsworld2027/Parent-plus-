# P357 (independent reviewer): `v6.6/capture`, 2bf8eb20b

**Verdict: CHANGES NEEDED**, two MEDIUM, both small and both in `src/v6/record/parts.tsx`. No HIGH. Privacy held in every attack. Run joined with check-step c06c73966 and phone-store 2e95d3017.

## What was done
- Builder's browser tests 55 of 55, `v66-record-capture`, `-store`, `-signout` 45 of 45, typecheck, `check:v6`, `check:library`.
- **Compared with V6.6** side by side by looking at the pictures: choosing, audio ready and recording (Football), video ready, recording, paused, photo ready (Drawing): the same. 320 with 200 percent text looked at; a wide low window (812 by 390) can be used.
- **Camera and microphone really off:** after Stop, Discard, Close, Back while the browser still asks, four quick taps on Flip (one camera left, not four), the app hidden (also under the question), a session that ends.
- **What stays:** a video or photo is never in the phone's store; its address is given back at Discard, Close, sign-out and the end of a session. Nothing sent while capturing.
- **Failure:** Back three times while recording asks and goes on, loses nothing; the page loaded again keeps sound and words; a broken sound file is told; a picture that opens late after the coach went another way changes nothing.
- **The five repairs without a test:** `opening` that got stuck, and words that come back after Finish later: tried, right. A late save on another recording, the last written-down phrase, a draft of another class: by reading only, right. "Keep only my words" then Close: not tried.

## Findings
**MEDIUM**
1. **A second quick tap on Record does something else** (`parts.tsx:42`, the slide). At 90 ms the sheet closes again; at 200, 230 and 260 ms **"Write it instead" is pressed and the writing page opens**. This is M1 of #937, now live. Repair: nothing in `CaptureSheet` answers for `SECOND_TAP_MS` (`ui/v6/Sheet.tsx:13`), and only the card slides.
2. **With 200 percent text a video cannot be played** (`parts.tsx`, `FilmBox`). At 320 and 390 the time breaks into three lines and the bar with Discard and Record again covers Play. Fill in the notes waits for the end of the video, so it is out of reach too. Repair: `pointerEvents="box-none"` on the bar, the time on one line, and let the bar wrap.

**LOW:** a video put aside stays in memory past 24 hours in an open page (see phone-store).

The photo ring of #937 is repaired.

**For all lanes:** a coach's first download is **435 of 450 KB** with these three joined (424 at #937). 15 KB are left.

## NOT RUN
A real phone, Safari, a real call, a real speech service, "Keep only my words" then Close.
