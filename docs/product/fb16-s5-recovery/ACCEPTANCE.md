# FB16 S5, group 2: Password recovery by email code (CP-A3)

Status: AI-drafted from the founder's FB16 review (16 Dec 2026, row CP-A3); **not separately approved**. Parent `v4plus/fb16-integration`; lane P214.

## Why
A coach or parent who forgot their password gets back in with a 6-digit code from the email they registered with, as well as the existing link (the link can open in the wrong browser).

## Decisions (AI, reversible, recorded)
- **Additive:** the link flow and its locked acceptance (RC-02..RC-09) are untouched. The screen after "Send recovery email" keeps M12 and adds "Enter the code from the email". No locked assertion has to change; new rows RC-11..RC-13 are proposed for the FB16 contract PR (P210).
- **Phone OTP is not built**: it needs paid SMS (no-budget directive). The email is the registered address the person types.
- **Neutral answers (C9):** wrong, expired, used or unknown-account codes all read "That code did not work." so the screen never says who has an account. A rate limit says wait. A failed request says try again. Nothing throws (fail closed). The code is never logged, stored or returned in a message.
- **Resend limit** (60 s between recovery emails) applies in production only (`recoveryResendWaitMs`); development and test have none; unknown fails closed to the limit.
- **Hosted need (P210, additive, no founder step):** the Supabase Auth "Reset password" email template must include the code (`{{ .Token }}`) beside the link. Until applied, the code field exists but emails carry only the link (feature flagged by content, not by code). Not applied by this lane.

## Criteria
| ID | Criterion | Test |
|---|---|---|
| S5-A3-01 | Send recovery email behaves as before (same M12 for any email); a code entry is offered only after it was sent. | `tests/component/AuthGate.recoveryCode.test.tsx` |
| S5-A3-02 | A code of exactly 6 digits (spaces and dashes ignored) is verified for the typed email with type `recovery`; success moves to the new-password screen through the service's recovery event (password minimum 6, unchanged). A malformed code never reaches the service. | `tests/auth-recovery-otp.test.ts`, component test |
| S5-A3-03 | A refused code shows one neutral message, keeps the entries and does not open the new-password screen; rate limit and network failure have their own messages. | same |
| S5-A3-04 | The 60-second wait between recovery emails applies in production only. | `tests/auth-recovery-otp.test.ts` |
| S5-A3-05 | The code never appears in a message, log or URL. | `tests/auth-recovery-otp.test.ts` (message check); no logging added |

## Proposed contract rows (for the FB16 contract PR, not edited here)
RC-11 a correct 6-digit code opens "Choose a new password."; RC-12 a wrong or expired code shows the neutral message and keeps entries; RC-13 the resend wait applies in production only.
