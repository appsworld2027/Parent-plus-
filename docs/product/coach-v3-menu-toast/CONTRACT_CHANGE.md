# Contract change: menu navigation steps in locked acceptance files

Authorised by the founder, 1 Dec 2026 ("You can change the contract as per latest V3 model"). V3 section: prototype `V.more` (Menu list: "Profile and verification", "Settings and account"; no Sign out on the Menu root). Only navigation steps change; no assertion is weakened; no test.skip/only/fixme added. Where a step is "menu icon" it is the existing `Open support and diagnostics` button.

| File | Old step | New step |
|---|---|---|
| e2e/acceptance/login-recovery.spec.ts (signOut, ~l.209) | menu icon, then click `Sign out` | menu icon, click `Settings and account`, then click `Sign out` (added line) |
| e2e/acceptance/login-session-stability.spec.ts (openSignOutDialog, ~l.134) | menu icon, then click `Sign out` | menu icon, click `Settings and account`, then `Sign out` (added line) |
| e2e/acceptance/login-signout-change-password.spec.ts (openSettings, l.211) | menu icon, then click Settings entry | menu icon, click `Settings and account`, then click Settings entry |
| e2e/acceptance/login-signout-change-password.spec.ts (signOutHere, ~l.238) | menu icon, then look for `Sign out` | menu icon, click `Settings and account`, then look for `Sign out` (added line) |
| e2e/acceptance/provider-profile-verification.spec.ts l.27, 73, 121, 146, 156 | menu icon, click button `Profile` | menu icon, click button `Profile and verification` (V3 row title) |

Unchanged: provider-listing-publish (row is still named `Listing`).
Non-acceptance specs also updated for the new menu path: auth, classes, observations, foundation, provider-revoke, coach-v3-nav, coach-v3-topbar-today, ui-parity-capture.
