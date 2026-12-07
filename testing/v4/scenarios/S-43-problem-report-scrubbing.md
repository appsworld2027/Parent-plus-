# S-43 Problem report: personal data scrubbed, coach checks before sending

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-43; `06-feature-list.md` CP-M4 (report a problem with personal data scrubbed); `09-ai-privacy-safeguarding.md` section 4 (no child content in logs, analytics or error reports). Features: CP-M5 per the register (the pack feature list names it CP-M4). Level: U. Phase: V8. Owner of the open parts: P28 (V8 hardening).

> Pack text: Problem report: emails, numbers, child and parent names, tokens are scrubbed; coach checks before sending

## Given / When / Then
- **Given** a coach writes "Ria Sen could not save. Her mother Meera Sen called aarav@x.com on 9876543210. Key sb_secret_Zk3pQ9wX2mLr7TnV5bYcQ8dE failed." (all fictional).
- **When** the coach taps "Prepare report".
- **Then** a read-only preview shows "[name] could not save. Her mother [name] called [email] on [number]. Key [token] failed." with the note "(Check it yourself: other personal details may remain.)"; nothing is delivered until the coach then taps the share button; what is delivered is the previewed text.

## Fixtures (fictional only)
Names known to the app: "Ria Sen" (child), "Meera Sen" (parent), "Aarav Test". Strings: `aarav@x.com`, `9876543210`, `+91 98765 43210`, `98765-43210`, `sb_secret_Zk3pQ9wX2mLr7TnV5bYcQ8dE`, JWT `eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.abcDEF123`, hex id `0123456789abcdef0123456789abcdef`, Devanagari name `आरव` (and `आरवी`, which must not match), "Material" and "Maria" (must not match "Ria"), dates `2026-11-30`, time `10:30`, amount `₹2,000` (must stay).
Contract proposed by the test author: `src/support/rules.ts` exports `scrubProblemText(text: string, names: string[]): string` using the placeholders `[email]`, `[number]`, `[name]`, `[token]`; the form has a button labelled "Prepare report" and a read-only field labelled "Report preview" (prototype `V.problem`, `A.prep`).

## Expected screens (prototype v4)
View `problem`. Exact copy: title "Report a problem", sub "Technical details only. No student names, contacts or tokens.", field "What went wrong? Do not include names or numbers.", button "Prepare report", preview "Report preview", preview text "App: Coach prototype / Online: <true|false> / Description: <scrubbed> / (Check it yourself: other personal details may remain.)". Existing app copy: "Remove emails and phone numbers before sharing.", "Remove keys and tokens before sharing.", "Describe what went wrong.", "Keep it to 500 characters or fewer.", success "Report ready to share. Nothing was stored." Offline: sharing is local, so offline does not matter; an unavailable share sheet says "Could not open sharing. Nothing was sent."

## Negative and boundary cases
- N1 Indian script names, whole-word only -> S-43 T10.
- N2 token-like strings: sb_secret keys, JWTs, long hex -> S-43 T11 and, for the existing refusal, T5.
- N3 nothing leaves before the coach confirms: refusal of raw personal data, preview before delivery -> S-43 T1, T14, T17, T18.
- N4 names inside longer words are left alone ("Ria" in "Material") -> S-43 T9.
- N5 dates, times and amounts are not phone numbers -> S-43 T7.
- N6 length boundary 500 / 501 and empty -> S-43 T3, T16.
- N7 scrubbing is idempotent and leaves clean text unchanged -> S-43 T12; scrubbed text passes the refusal check -> S-43 T13, T2.
- N8 double tap on share delivers once -> S-43 T15.

## X1 to X10
- X1 Input: T3 and T16 empty, 500 and 501; T9 and T10 Latin look-alikes and Indian scripts; T7 formats of numbers.
- X5 Access: T1 and T14 personal data cannot leave through the report; T11 secrets never leave.
- Not applicable: X2 (no list or load state; the form is local), X3 (T15 covers the only repeat risk), X4, X6, X7, X8, X9, X10 because the report is text only, stored nowhere and works offline.

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-43 T1 | unit | testing/v4/unit/hardening/S-43-problem-report-scrubbing.test.ts | e-mail and 10-digit number are refused as typed | PASS |
| S-43 T2 | unit | same | placeholders are acceptable text | PASS |
| S-43 T3 | unit | same | empty, 500 and 501 characters | PASS |
| S-43 T4 | unit | same | report body is build line and text | PASS |
| S-43 T5 | unit | same | sb_secret_ key refused as a token | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-43 T6 to T13 | unit | same | scrubProblemText: email, number, name, whole word, Indian script, token, idempotent, passes refusal check | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-43 T14 | component | testing/v4/unit/hardening/S-43-problem-report-preview.test.tsx | e-mail text refused, nothing delivered | PASS |
| S-43 T15 | component | same | clean text delivered once on double tap | PASS |
| S-43 T16 | component | same | empty text refused, nothing delivered | PASS |
| S-43 T17 | component | same | Prepare report shows scrubbed read-only preview, nothing delivered | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-43 T18 | component | same | only the confirmed preview is delivered | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-43 fail closed | component | tests/component/SupportCasesCard.share-scrub.test.tsx SC-13 to SC-16, tests/support-cases.test.ts SC-17, SC-18 | names unreadable: Prepare refuses, no preview, Share delivers nothing; stale preview discarded; capped-name warning; NFKC and dotless-i matching (G8 review finding, fixed by P96 in #300) | PASS (on branch; MM after #300 merges) |
| S-43 browser leg | browser | none | Prepare and Share in a real browser | NOT RUN: accepted gap (G8 P96). The card, delivery and name reads are covered browserlessly above; a browser leg adds only the share sheet, which differs per device. |
