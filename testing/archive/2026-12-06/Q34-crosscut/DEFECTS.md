# Q34 Cross-cutting defect retests

## QA-DEF-502 · S2 · Parent · Add Child dialog lower controls inaccessible at 1280×800

| Field | Result |
|---|---|
| Seen on | `b92bfa8fbfdbcd7546d090139a5d98556232e2e6`, deployed `MM/development`, Actions run [47607962735](https://github.com/appsworld2027/Parent-plus-/actions/runs/47607962735). The verified branch alias and read-only fictional fixture transport are recorded in the archive. |
| Steps | Open Parent at 1280×800, sign in with the fictional fixture, create a family workspace, open Add my first child, fill the Child name and attempt to select Save child. |
| Expected | Parent can reach Save child and continue to Parent Home on desktop. PRD §§4 and 9 require responsive web and readable, keyboard-accessible controls. |
| Actual | Automated run recorded Parent Home unreachable at 1280×800 and produced a screenshot showing the child-details sheet ending at the window edge beneath the colour header, above Save child. The 390×844 control reached Parent Home and showed the child. |
| Evidence | [Desktop failure state](screenshots/QA-DEF-502--hosted-1280x800.png) · [390×844 control](screenshots/QA-DEF-502--hosted-390x844-control.png). These images are unmodified copies of `QA-X5-P03--1280x800-unreachable.png` and `QA-X5-P03--390x844.png` from `qa/reports:testing/archive/2026-12-06/HEADLESS-47607962735-1/screenshots/`. |
| Suspected files | `src/parent/ParentApp.tsx` child sheet and the web phone frame in `App.tsx`. |
| Retest state | Reproduced on the exact deployed bundle with fixture transport. Real Dev backend and physical device retests remain open. Existing fixture pin `e2e/qa-hosted/q11-cross-cutting.spec.ts` covers this defect. |

## QA-DEF-1703 · S3 · Coach · Schedule reminder control extends beyond the card and screen

| Field | Result |
|---|---|
| Seen on | `b92bfa8fbfdbcd7546d090139a5d98556232e2e6`, deployed `MM/development`, Actions run [47607962735](https://github.com/appsworld2027/Parent-plus-/actions/runs/47607962735), read-only fictional fixture transport. |
| Steps | Open Coach at 390×844 with a scheduled class, open Schedule and inspect the class actions. |
| Expected | The complete reminder action fits its card and viewport. `coach-v3-schedule-post-Q7-010` requires no cut-off controls, with PRD §9 compatibility support. |
| Actual | The reminder button extends beyond the card and past the viewport's right edge. A responsive requirement is already contradicted at 390×844. |
| Evidence | [390×844 failure](screenshots/coach-v3-schedule-post-Q7-010--hosted-390x844.png), unmodified from `qa/reports:testing/archive/2026-12-06/HEADLESS-47607962735-1/screenshots/QA-X5-C04--390x844.png`. |
| Suspected file | `src/classes/ClassesScreen.tsx`, class-card action sizing. |
| Retest state | Reproduced on the exact deployed bundle with fixture transport. Real Dev backend retest remains open. |
