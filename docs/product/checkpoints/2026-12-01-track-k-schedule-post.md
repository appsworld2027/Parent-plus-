# Track K checkpoint: Schedule and Post V3 parity (1 Dec 2026)

- Branch: `ai/v3-schedule-post-parity`
- Immediate parent: `origin/MM/development`
- Start SHA: a374f596379202533ce6b3dbe5256676528adc94
- Purpose: BUILD_LIST items 22-34 (Schedule, Post), test first, against the V3 prototype (authority).
- Destination: merge into `MM/development` (no PR opened by this track).
- Roles: Dev (build), Quinn (tests, evidence). Skills used: test-driven-development, verification-before-completion.

## Decisions (recorded, reversible)
- Schedule: the old date input stays reachable under a "Jump to a date" chip (existing specs use dates far in the future, e.g. 2099, which a strip cannot reach).
- "Mark this day as a holiday" and the "Note to families" field move under the new Holidays chip; behaviour is unchanged.
- Weekly rhythm and Missing attendance use one extra read-only range query on `class_sessions` (no new database function).
- Post: locked acceptance tests click a button named "Write feedback" and use the comboboxes "Feedback batch" and "Student for this feedback", so items 28, 29 and 34 are stopped (see report at the end of this file).
