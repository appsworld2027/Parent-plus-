# Repairs after 6aac27212, P358, 28 Dec 2026

## `v6.6/screens-class` 82fd6850a: MERGE
One commit on 6aac27212. The red test `crec.spec.ts:97` asks for the sentence the app says now; that was all that stopped train 2 in my part. Home's two buttons under the character take the narrow layout when their words are wider than the column. `looks` and `parts`: no limit changed. What is taken out of a comparison is the value of a sample theme (compared in `today.spec`) and the length of the sample bar of My teaching; its look, height and colours stay compared.
**Ran:** typecheck; `parts`, `looks`, `access.big-text`, `crec` 212 PASS. 16 of them failed first because they have port 18082 written in and I ran on another; with `V6_PORT` they pass. **NOT RUN:** a phone's own text size.

## `v6.6/history` e8c8b8c78: MERGE
Both MEDIUM and the three LOW of b2ae96919 are gone. A sound the phone refuses to delete leaves everything standing, to be tried again; offline stops before anything; a recording whose picture is with a parent asks the server first. Curriculum covered has no card while no course was ever confirmed. Originals says nothing when the phone's store cannot be read, and speaks of both sounds when one is elsewhere. My teaching waits for the recordings.
Left, and accepted by me: when the server fails after the phone deleted, the sound is gone and the row stays, to be deleted again.
**Ran:** typecheck; 120 unit tests; `chist`, `crec`, `teach` in the browser 83 PASS. **NOT RUN:** "Keep only my words" when the phone refuses, a real database, a real phone.
