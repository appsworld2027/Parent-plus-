# Contract change: Post form and Fees overdue in locked acceptance files

Authorised by the founder in chat, 1 Dec 2026: "You can change the contract as per latest V3 model". This is the human-requested PR that AGENTS.md requires for `e2e/acceptance/**`. Only navigation, locator and V3-structure steps changed; no test skipped, focused or removed. Line numbers are in the file before this change (origin/MM/development c03beb8).

## Post (V3 Post, 8.1-F1 and 8.1-F2; BUILD_LIST 28, 29)
V3 `V.post` shows the form straight away (Batch select, "Who is this for?" chips Whole batch / One child, then child chips). No "Write feedback" gate and no student combobox.

| File:line | Old step | New step |
|---|---|---|
| login-signout-change-password.spec.ts:244 | click button "Write feedback" | removed (form already open) |
| login-signout-change-password.spec.ts:246 | combobox "Student for this feedback" selectOption(student id) | click "One child", click the child's chip by name |
| login-session-stability.spec.ts:115 | click button "Write feedback" | removed |
| login-session-stability.spec.ts:117 | combobox "Student for this feedback" selectOption | click "One child", click child chip |
| login-session-stability.spec.ts:151 | expect combobox "Student for this feedback" visible after renewal | expect the child chip visible and `aria-pressed=true` (selection kept; stronger) |
| login-session-stability.spec.ts:211 | expect button "Write feedback" visible | expect combobox "Feedback batch" visible (form open) |
| coach-needs-you.spec.ts:34 | click button "Write feedback" | removed |
| coach-needs-you.spec.ts:37 | combobox "Student for this feedback" selectOption(student) | click "One child", click the child's chip (name looked up from the fixture by id) |

## Fees (V3 10.2-F3; founder decision K3: V3 wins)
V3 `V.fees` has no always-visible "Overdue" section and no "Collected for this month" caption. Overdue is the "Overdue · all months" chip (and the "Review all overdue follow-ups" button), listing one row per invoice across all months.

| File:line | Old step | New step |
|---|---|---|
| coach-needs-you-fees-overdue.spec.ts:180-195 (AC-03) | heading "Overdue"; `fees-overdue-section` with one row per student (Zoya both months, summed ₹5,500; Kabir ₹2,500) above the text "Collected for this month" | click chip "Overdue · all months"; three `fee-row` rows: Zoya 2026-09 ₹2,000, Zoya 2026-10 ₹3,500, Kabir 2026-10 ₹2,500; `fees-overdue-section` absent. Meaning change, stated plainly: the per-student summed total (₹5,500) and the oldest-first order are NO LONGER asserted, because V3 lists one row per invoice and the data load orders by id. Still asserted: every student, amount (₹2,000, ₹3,500, ₹2,500), month, and the batch name on all three rows (Zoya's two and Kabir's). |
| coach-needs-you-fees-overdue.spec.ts:322 (AC-10) | heading "Overdue" visible | click chip "Overdue · all months"; one `fee-row` containing ₹2,000 |
| coach-needs-you-fees-overdue.spec.ts:202-205 (AC-16) | `fees-overdue-section` / `fees-overdue-row` count 1, text "Fictional Zoya", month Oct 2026 or 2026-10 | click chip "Overdue · all months"; one `fee-row` with "Fictional Zoya" and "2026-10" |

Source removed: the Overdue section and the "Collected for this month" caption in `src/fees/FeesScreen.tsx`.

## Not locked but updated for the same V3 flow
e2e/observations.spec.ts, parent-feedback, coach-priority, coach-workflows, parent-workspace (form open directly, child chips); observations.spec "Back to feedback history" became "Start a new update"; workspace-entry and parent-identity open the Menu ("Open support and diagnostics") before "Open Parent space".

## Item 34 (Coach space / Parent space toggle)
V3 has no workspace toggle on any coach screen. It was rendered under every coach screen in `App.tsx`; it now sits only in Menu > Settings and account (the `menuView === 'settings'` card, after #112), so the Parent app stays reachable. App.tsx edits: the bottom-of-page `<WorkspaceSwitcher>` removed; one `<WorkspaceSwitcher>` added in that card. Specs workspace-entry and parent-identity reach it via "Open support and diagnostics" then "Settings and account". No acceptance step changed for this.

