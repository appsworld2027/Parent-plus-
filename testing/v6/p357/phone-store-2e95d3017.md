# P357 (independent reviewer): `v6.6/phone-store`, 2e95d3017

**Verdict: MERGE.** Read in full: `src/v6/record/store/`, `prefs.ts`, `outbox/signOut.ts`, the lines in `AuthProvider`, `SignOutButton`, `V6Shell`. Run joined with capture 2bf8eb20b and check-step c06c73966.

- Builder's browser tests of the store, settings, menu and sign-out: 55 of 56, unit tests of store and sign-out pass. The one red is a seam, below.
- **Mine, in the browser, looking into IndexedDB, localStorage, sessionStorage and object addresses:** a video put aside and then signed out: the question names it, afterwards store and memory are empty; the session refused by the server while filming, and with a video on the check: camera and microphone off, memory and store empty; a video never gets into the store, only its words; no words in localStorage or sessionStorage.
- By reading: a video, photo or file hidden in a draft is refused; one coach never reads another's; a save that comes after sign-out is refused in this and other windows; 24 hours and 30 days are really deleted.

**HIGH, MEDIUM:** none.
**LOW 1, a seam for the train:** `testing/v6/menu.spec.ts:39` is red once check-step's Recordings is joined: its pretend server does not answer `my_captures`, so the error card stands there without Back. The test needs an empty answer.
**LOW 2:** a video put aside with "Finish later" stays in memory past 24 hours in a page left open, until Record is opened again or the coach signs out (`capture/unfinished.ts`, `here`). A timer would end it.

**NOT RUN:** a real phone, Safari, a private window of a real browser, `V6_SHARED_SIGN_IN=1`.
