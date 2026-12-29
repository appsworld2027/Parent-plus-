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
