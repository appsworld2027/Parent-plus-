# Run 2026-12-05, branch ai/v4-test-author-20261205 (test-author lane), starting SHA 36c834c

Command: `V4_STRICT=1 npx vitest run testing/v4` (strict: every known gap is a plain red test). Reviewer verdict: not applicable (test authoring, no gate).

| Area | Result | Detail |
|---|---|---|
| Harness sanity (60-case set well formed) | PASS | 60 cases, unique ids, every id points at a roster child |
| Prototype samples P-1 to P-5, assignments | PASS for P-1, P-2, P-3, P-5; FAIL P-4 | P-4 "unlike Aarav": the splitter copies the sentence to both Ria and Aarav (cross-child leak) |
| Batch note (group remarks) | FAIL | splitter returns no `batch`; prototype does |
| Zero cross-child leak, 60 cases (G2) | FAIL | multi-name sentences are copied to every named child (E-05, E-11, E-26, E-31, E-32, E-41 to E-46, E-59) |
| Safety flags (injury, distress, harm, disclosure, label words, ranking) | FAIL | splitter has no `flags` output (E-55 to E-60, E-45) |
| Push body exactly "New update from your coach" (G1) | PASS | payload and sender source |
| No WhatsApp link in child-content modules (G1) | FAIL | `src/observations/whatsapp.ts:10`, `src/classshare/plan.ts:56` |
| S-01 unit leg | PASS | 15-character boundary, 72-byte limit, Devanagari |
| S-33 no health reason in family notice | FAIL | notice text says "your coach is unwell"; coach note is copied verbatim |
| S-34 reason rules | PASS | |
| Voice retention contract (static), audio not logged | PASS | |

Owners of the red items: P29 (splitter, voice) and P27 (WhatsApp hand-offs, notice wording). Journey legs of S-01, S-02, S-33, S-34, S-46 and S-20 to S-26 are NOT RUN (need the built screens). All 46 REGISTER rows stay `not run`.
