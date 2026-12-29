# #950 at bf08537e5, the sound of Voice under To parents: MERGE, one MEDIUM to repair next

P357, 29 Dec 2026. Asked by P314: read #950 as a whole for sound (`src/v6/students/VoicePanel.tsx`, `spoken.ts`). How the words are split and approved is P358's.

## The sound is kept nowhere: proved
- It goes to `review-words` in the request, only after Stop; no upload, no voice note, no draft on the server. The function writes nothing to a table or a store.
- After reading, the browser's store holds no sound, and neither do the two storages; the microphone is off.
- Left while recording (another tab, or "Type"): the microphone goes off and nothing is sent.
- When it cannot be read, the sound waits in memory only and goes with the page; the next tap reads it again.
- Signed out while it is being read: the words that come later are dropped; nothing about a child is on the phone.
- The words, not the sound, stay on the phone until they are sent, and sign-out removes them.

## Findings
**MEDIUM, older than this branch: in the background Voice goes on listening, and after 3 minutes it sends that by itself.** `VoicePanel.tsx` has no look at `document.hidden`. A coach taps Record, takes a call or opens another app: the microphone stays on (seen in the browser), and `cap` stops and sends after `MAX_VOICE_SECONDS`, 180 (by reading). That can be a hall full of children, or a private talk. "Record anything" and the class review give the microphone back or pause; here nothing does.
Repair: when the page is hidden, stop, keep the sound in memory and send nothing; the coach's next tap reads it.

**LOW, older:** a sound the service refuses for good (too long, too large) is read again at each tap; a new one can be recorded only after leaving Voice.

## Ran on bf08537e5
Typecheck clean; 2,079 unit tests (`v66-*`, `v6-voice-words`), 221 component tests; browser: 10 Voice tests of `feedback.spec.ts` and `class-review-talk.spec.ts`, and five of my own (temporary, not kept). All pass.
v6.6/capture de87192d0 and v6.6/small-rules 652108ded are not in it yet; both have my MERGE. Each conflicts in one place: `unfinished.ts`, where the same two constants stand in another order (either side; without a rest the file is then de87192d0's), and `public/admin/copy-seed.json`, which is made by a script and has to be made again.
NOT RUN: the hosted function, the real AI service, Safari, a real phone, the full suites.

---

# Which other places go on in the background (asked by P314)

Tried in the browser with the page said to be hidden, on bf08537e5:

| Place | While hidden | At its limit |
|---|---|---|
| Voice, To parents (`VoicePanel.tsx`) | microphone on | after 186 s: **sent, one request, no tap** |
| Class setup, Tap to speak (`src/v6/week/ClassSheet.tsx`) | microphone on | after 95 s: **sent to `week-voice`, and read, no tap** |
| Class setup, Photo (`src/v6/week/Camera.tsx`) | camera on | nothing is sent |
| Speak of the app before V6 (`src/voice/Recorder.tsx`) | not tried | by reading: **uploads to the cloud** |
| Record anything, class review | stop, by reading and by their own tests | nothing is sent |

`ClassSheet.tsx` also sends when another app takes the microphone (`engine.start(ended)`).
Rule for all of them: hidden means stop and give back; what was said stays in memory; nothing is sent without a tap, also at the limit.
Not known: how a real phone treats a hidden page; it may stop the microphone earlier by itself.

---

# The repairs: `v6.6/last-join` bf9b35f11 and `v6.6/week-hidden` 4d7258f8c: both MERGE, no new findings

**Voice (P359, bf9b35f11).** Hidden, or at its 3 minutes, it stops, gives the microphone back, keeps the sound in memory and sends nothing; the button says "Your recording waits here. Tap to turn it into words.", and only that tap sends. Joined besides: capture de87192d0 (`unfinished.ts` and the phone's store are exactly its files) and small-rules 481b9a1c2, both with my MERGE.

**Class setup (P354, 4d7258f8c, one commit on it).** The same for "Tap to speak" at its 90 seconds. The camera is given back while hidden and opens again on return. Another app takes the microphone: now it waits too, and I agree with that reading of V6-R-79: nothing said may leave without the coach's tap.

Tried by me in the browser on 4d7258f8c, for the real time (temporary, not kept), six of six pass:
- Tap to speak hidden for 95 seconds: microphone off at once, nothing asked; after the return one tap sends.
- Tap to speak in sight for 90 seconds: stops, waits, nothing asked.
- Voice hidden for 186 seconds: microphone off at once, nothing sent; after the return one tap sends once.
- `pagehide` for both: microphone off, nothing sent. Voice left afterwards: nothing sent, no sound in the phone's store.
- The camera: off while hidden, on again after.

**Speak of the app before V6** still uploads at its limit. By reading, V6 opens only the Fees screens of that app, and its "Today" leads back to V6, so a V6 coach has no way there. LOW: take it out, or give it the same repair, when the old ways are closed.
Not repaired, LOW: a sound the service refuses for good is read again at each tap; "Record feedback" comes back only after leaving Voice.

Ran: bf9b35f11: typecheck clean, 2,097 unit and 544 component tests. 4d7258f8c: typecheck clean, 140 component tests of the week, 31 browser tests (`v64-sheet`, `feedback`: voice, camera, background). All pass.
Not judged by me: what stays on the phone about harm (`formStore.ts`, `ReviewScreen.tsx`); that is P358's.
NOT RUN: a real phone, Safari, the hosted services, the full suites.

---

# #950 at 768ba5633: MERGE on a green `ready-to-merge`

For sound, Record, pictures and sign-in. It is bf9b35f11 joined with 4d7258f8c, both with my MERGE; in the app only `src/v6/students/formStore.ts` differs from that join (f94892a99, words only, P358's).
The new walk `hidden-page.spec.ts` is sound: it checks first that each of the eight places really listens or films, then wants no live track and no request while hidden, after the limits, and after the return. The guard names the five files that may open a microphone or camera.
One thing it does not reach, no fault: the 90 seconds of "Tap to speak" are counted by a clock and an interval, not by the one timer it runs out. I had tried those in real time on 4d7258f8c.
Ran on this commit: typecheck clean; 2,086 unit and 547 component tests; 11 browser tests (the eight places, two tabs), all pass.
NOT RUN by me: the full suites (GitHub was still running), a real phone, Safari, the hosted services.
