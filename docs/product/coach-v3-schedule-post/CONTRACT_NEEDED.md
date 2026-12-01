# Contract change needed: Post items 28 and 29 (Schedule and Post V3, Track K)

Items 28 (Post shows the form straight away, no "Write feedback" button) and 29 (One child shows a child chip picker, not the "Student for this feedback" combobox) cannot be built without changing locked acceptance tests. Build PRs may not edit `e2e/acceptance/**`; this needs a human-requested PR on a contract branch. Until then the existing "Write feedback" button and comboboxes stay, and only the chip labels were renamed (Whole batch / One child).

Item 34 (remove the Coach space / Parent space toggle from Post) is NOT blocked by these tests. It is a global control (AuthGate, src/ui) used by the non-locked specs workspace-entry and parent-identity, so it belongs to the owner of those files, not to a contract change.

| Locked step | Today | Would change to (V3) |
|---|---|---|
| login-signout-change-password.spec.ts:244 | click button "Write feedback" | remove the click; the form is already open on Post |
| login-signout-change-password.spec.ts:246 | pick the child with combobox "Student for this feedback" (selectOption) | click "One child", then tap the child's chip by name |
| login-session-stability.spec.ts:115 | click button "Write feedback" | remove the click |
| login-session-stability.spec.ts:117 | combobox "Student for this feedback" selectOption | tap the child chip |
| login-session-stability.spec.ts:151 | expect combobox "Student for this feedback" visible after token renewal | expect the child chip still selected |
| login-session-stability.spec.ts:211 | expect button "Write feedback" visible on Post | expect the Post form visible (for example the "Observation text" field) |
| coach-needs-you.spec.ts:33 | click "Write feedback for parents" (opens Post) | unchanged |
| coach-needs-you.spec.ts:34 | click button "Write feedback" | remove the click |
| coach-needs-you.spec.ts:37 | combobox "Student for this feedback" selectOption(student) | tap the child chip |

Label for the audience chips, already shipped: "Whole batch" and "One child" (was "Batch students" / "Individual student"); `e2e/observations.spec.ts` was updated with the same assertions.
