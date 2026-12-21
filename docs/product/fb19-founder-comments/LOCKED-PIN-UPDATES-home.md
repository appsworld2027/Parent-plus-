# FB19 home lane: locked pins that need a contract PR (label ai:contract)

No file under `e2e/acceptance/**` was edited. One decision needs the integrator and the founder.

## C24: centre tab renamed "Collect Feedback" (visible), accessible name still "Post"
The tab shows "Collect Feedback" but keeps `aria-label="Post"` so these locked specs stay green. A contract PR would rename the accessible name to "Collect Feedback" and then the aria-label in `src/ui/CoachBottomNav.tsx` (`accessibilityLabel={tab}`) can follow `VISIBLE[tab]`.

| File:line | Old pin | New pin after the contract PR |
|---|---|---|
| e2e/acceptance/login-signout-change-password.spec.ts:244 | `getByRole('tab', { name: 'Post', exact: true })` | `getByRole('tab', { name: 'Collect Feedback', exact: true })` |
| e2e/acceptance/login-signout-change-password.spec.ts:457 | same | same |
| e2e/acceptance/login-session-stability.spec.ts:114 | same | same |
| e2e/acceptance/login-session-stability.spec.ts:195 | same | same |
| e2e/acceptance/login-session-stability.spec.ts:209 | same | same |

Trade-off: until then a screen-reader or voice-control user hears "Post" while sighted users read "Collect Feedback" (WCAG 2.5.3 label in name). The visible label is hidden from assistive tech so the mismatch is not reported twice.

## C25 sign-out wording and the other lane items
No locked spec pins the old sign-out strings or any other string changed in this lane.
