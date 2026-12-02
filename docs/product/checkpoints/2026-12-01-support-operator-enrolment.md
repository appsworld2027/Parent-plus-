# Hosted data change record: enrol the first support operator (1 Dec 2026)
Written BEFORE applying. Target: parentplus-dev only. Founder decision (in chat, 1 Dec): option 1, the founder's team account ankit.mittal.mds02@gmail.com (auth user 36c2c821-6701-41fa-ac6d-80de8977a85e, email verified) is the independent support operator; the account spngmm@gmail.com is NOT enrolled (founder said skip).
Change: one row inserted into coach_private.parent_support_operators (private table, no client grants). No schema change, no function change. Effect: that user can call list_parent_support_reports and advance_parent_support_report (open -> in_review -> resolved) for parent-filed message reports of academies they do not own or assist. They cannot read message threads.
Rollback: delete from coach_private.parent_support_operators where user_id = '36c2c821-6701-41fa-ac6d-80de8977a85e';
No push or deployment is made for this record until the founder's Vercel signal (founder instruction: no Vercel deploys for 25 hours). Results are appended below after the apply.

## Applied and verified (1 Dec 2026)
Insert returned the user id. Read-back: 1 operator row, that user's email is verified, 0 family_thread_reports exist yet. NOT RUN: a real-login test that the operator can list a report (no report exists, and there is no operator screen yet).
Also add a row for this data change to docs/engineering/DATABASE_CHANGES.md when pushing is allowed again.
