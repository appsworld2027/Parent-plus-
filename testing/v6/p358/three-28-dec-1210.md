# Three commits, 28 Dec 2026, P358: all MERGE

| Commit | Verdict |
|---|---|
| #945 `v6.6/join-next` d914c4f0a | **MERGE** on a green `ready-to-merge` |
| `v6.6/history` 214b0788f (P349) | **MERGE**, after #945 |
| `v6.6/screens-class` ba5695be8 (P354) | **MERGE**, after #945 |

## d914c4f0a, new since b0fc7a2e0
- `jpeg.ts`: the picture is written at once and has the same checks (JPEG start, size limit). A video without a picture yet gives no black still; the coach reads "Pause the video first, then try again".
- `AuthProvider.tsx`: P357 has it. What the link's account had read is forgotten when the tab goes over: right, by reading.
- The two 20 second waits in `check-step.spec.ts` are for "Notes filled in" only; what is asked is the same.
- **Ran:** typecheck; 174 component tests; 75 browser tests (class review flow and saved, check step, picture) PASS.

## 214b0788f
- "Warm-up · 8 minutes" with Home's own four words; the four parts are the only ones a lesson can have. V6's part name is replaced by Home's word in the test, for the reason given; the rest is still compared. **Ran:** typecheck; `actm` 16 of 16.

## ba5695be8
- "Parents asked about timings 3 times. On your page" is true of what the page counts, and shown to its own coach only (row rule of the table). The day is the server's, India. Nobody asked, refused or lost: no line.
- Tried by me: a count that never answers. Home still shows, without the line; asked once for the visit.
- LOW: the 1.5 seconds begin after everything else of Home is there, so a coach back from a break waits that much longer on a bad line. Asking beside the other reads would hide most of it.
- **Ran:** typecheck; 207 unit tests of Today; browser 136 of 136 (today, par_update, seen-offline); my two cases.

**NOT RUN:** the full suites, a real phone, Safari, the hosted database.
