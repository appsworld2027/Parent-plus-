# V6 screens vs prototype v4 (P41, 5 Dec 2026). Author-side evidence; G6 needs a fresh independent reviewer.
Capture: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome node testing/v4/runs/2026-12-05-v6/screens/capture.mjs` (412x915, scale 2). The REAL components (`StaffRolesCard`, `RentalEndField`, `WeekView` plus `rentalWarningLines`) are bundled with react-native-web and a fake in-memory client; fictional data only. Nothing hosted. This is NOT the full app shell: the shell mounts are L1/L4 work (see PR).
Prototype shots use a throwaway copy of `coach-plus-prototype-v4.html` that exposes its state; the original file is untouched.

| App screen | Prototype screen | Same | Different (reason) |
|---|---|---|---|
| `app-staff-owner.png` | `prototype-staff-owner.png` | Dark Aurora skin, white primary button, pill/chip controls, "Role · batches" row text, owner sees add and remove | App adds people directly by verified email (no Pending/Expired invite state; database `grant_staff_role` is immediate). The owner's own row is not listed (the owner is not in `academy_staff`). Role matrix is no longer "open (D-04)": decided in ACCEPTANCE D-roles |
| `app-staff-admin.png` | `prototype-staff-admin.png` | Admin sees the screen and can add Coaches | Prototype says "Only the owner manages staff" (D-04 open). App follows ACCEPTANCE BR-05: admin grants and removes Coaches only, no Admin role chip, no Remove on Admin rows |
| `app-staff-coach-hidden.png` (blank on purpose) | `prototype-staff-coach.png` | Coach cannot manage staff | Prototype shows a note; the app renders nothing (the menu row is hidden by the shell) |
| `app-rental-end.png` | no rental field in v4 | n/a | New field for S-36; follows the venue card styling in `src/classes/VenueCards.tsx` |
| `app-my-week-warnings.png` | `prototype-my-week.png` | Clash and travel notes sit inside the week list as plain notes; no child or fee text | Prototype puts warnings between items; the provider returns lines, and where they render is the shell registry's choice (pending P31) |
