# Feature Contract: Coach Wave 3 / V5, money (fee plans, UPI link, one receipt, credit notes, reconciliation)

AI-drafted under the founder's 5 Dec 2026 directive; **not separately approved**. Plan: `docs/product/coach-build/wave-3-money.md` and `V4-ROADMAP-WITH-GATES.md` (V5, gate G5). Scenarios: `testing/v4/scenarios/S-29..S-32`. Prototype: v4 views `upi`, `inv`, `reverse`, `followups`. Slug: `coach-w3-money`. No card or bank data is stored; the app never moves money.

## Options and recommendation (reversible; recorded, not asked)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Credit note on an invoice | (a) lower the invoice amount; (b) separate credit note that lowers the balance | (b): the invoice stays exactly as issued; history keeps both |
| Closed follow-up when a receipt is later reversed | (a) reopen it; (b) leave it closed and show the balance on the invoice | (b) (PROVISIONAL, S-32 asks to record the decision) |
| Fee plan change date | (a) allow backdating; (b) today or later only | (b): issued invoices never change, so a backdated change would mislead |
| Fee reminder channel | (a) WhatsApp only; (b) in-app default, message link allowed by R-G2 with no child progress | (b); the reminder log records level and channel only |
| Who sees the UPI link | (a) anyone with the invoice id; (b) the owning coach and the approved linked parent, amount always from the server balance | (b) |

## Criteria
| ID | Then |
|---|---|
| MN-01 | `upiLink` builds `upi://pay?pa&pn&am&cu=INR&tn` with two-decimal rupees and encoded fields; a bad VPA, empty payee, zero, negative or fractional-paise amount gives null; the note is cut to 50 characters and carries class and month, never a child name |
| MN-02 | The amount in the link is the server balance; a tampered amount anywhere else is ignored |
| MN-03 | A linked parent taps "I have paid"; a second tap is the same claim; an unlinked user cannot claim or read the target |
| MN-04 | The coach confirms; confirming twice (same or different request id) creates exactly one receipt; a dismissed claim cannot be confirmed |
| MN-05 | Part payment lowers the balance; a payment above the balance is refused |
| MN-06 | A receipt reversal needs a reason, keeps the original, restores the balance, cannot be repeated, and records who and when |
| MN-07 | A dispute needs a reason; a credit note may equal the balance and never exceed it; it needs a reason; a retry with the same request id returns the same note |
| MN-08 | Void is refused while any live receipt remains and allowed after every receipt is reversed |
| MN-09 | A fee follow-up cannot close as "Paid, recorded" while a balance remains; other outcomes close; it closes when the balance is zero (payment or credit note) |
| MN-10 | A fee plan change creates a new version from today or later; issued invoices never change (database trigger refuses edits and deletes); the next invoice uses the new fee |
| MN-11 | One reminder per invoice per day to one family; none for paid, voided or not-yet-due invoices; text carries no child progress |
| MN-12 | Reconciliation shows expected, credit notes, received and still to collect (they add up) and lists awaiting-confirmation, reversed and disputed items separately |
| MN-03b | (QA-DEF-2001, P117, not separately approved.) Parent app Home shows a "Fees" section for the selected child: only that child's open invoices (active coach link; voided and paid left out), month, amount, studio and due date; "Pay ₹X by UPI" opens the coach's plain UPI link (server amount) and "I have paid"; a claim never marks the invoice paid ("Waiting for the coach to confirm"); a retry is the same claim; a load failure shows "Retry fees"; nothing due says so. Database read `list_parent_fee_invoices()` (candidate 202612070400, NOT applied) |
| MN-13 | No card, account, IFSC or CVV column exists; only the public UPI id and display name are stored |

## Not in this contract (NOT RUN or later)
Real phone UPI app test; Vercel preview screenshots against v4; parent-side screen on the hosted build (built in MN-03b; needs candidate 202612070400 applied on dev); payment settings form; plan-version screen; reminder and reconciliation screens (functions and pure rules exist, screens follow).
