# Coach Plus V6: the authorised product

Status: **APPROVED**. Founder directive, chat, 23 Dec 2026, 08:38 IST: V6 is the authorised prototype for building the product; every pixel guides the build (images, characters, themes, features, positions); the journeys show how different users see the app; earlier work is only pre-built modules; V6 replaces all earlier decisions.

**One rule: if V6 and any other document, screen or test disagree, V6 wins.** The only things above V6 are the platform limits in AGENTS.md section 2 item 1, child privacy (A8) and rules that need the founder's money or account.

**Now being built: V6.4**, approved and locked 25 Dec 2026. [07-V6.4-CHANGES.md](07-V6.4-CHANGES.md) says what changes on six screens, in the backend and in the database, with the order of work. The prototype and the pictures here are V6.4; the app follows. TRACE.csv says which parts are built.

**Next step, approved 26 Dec 2026: V6.5.** [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md): publish, celebrate and share the coaching page, buttons always in reach; front end, back end, database and order of work. The lock is V6.4 until its section 9 is done.

| Read | For |
|---|---|
| [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md) | **The current work:** everything changed so far, and V6.5 from screen to database |
| [07-V6.4-CHANGES.md](07-V6.4-CHANGES.md) | Built: V6.2 to V6.4, gaps against the app, backend and database, next steps, founder comments |
| [08-BACKLOG.md](08-BACKLOG.md) | **What is built, feature by feature, and the one list of open work** |
| [01-PRODUCT-SPEC.md](01-PRODUCT-SPEC.md) | What the product is, who it is for, the journeys, the rules |
| [02-DESIGN-SPEC.md](02-DESIGN-SPEC.md) | Colours, type, positions, components, characters, pictures, motion |
| [03-SCREENS.md](03-SCREENS.md) | All 54 screens: purpose, text, controls, picture to match |
| [04-BUILD-PLAN.md](04-BUILD-PLAN.md) | Waves, gates, branches, drift control, start prompt |
| [05-DECISIONS.md](05-DECISIONS.md) | What V6 replaces, what must be fixed while building, what the founder still decides |
| [06-CONTENT-LIBRARY.md](06-CONTENT-LIBRARY.md) | Words, looks and pictures: one library, where it is stored, how founders choose |
| [TRACE.csv](TRACE.csv) | One row per screen, action, stage, persona, theme, picture, rule, V6.4 change and fix, with build status |
| [prototype/coach-plus-v6.html](prototype/coach-plus-v6.html) | The prototype, locked by [prototype/LOCK.json](prototype/LOCK.json) |
| `reference/` | Pictures of every screen, stage and persona; [layout.json](reference/layout.json) with positions; [content.json](reference/content.json) with all copy, themes and palettes. Made by `node scripts/build-v6-reference.mjs`; with `--compare` it only checks them against the prototype |
| `assets/` | The characters and pictures taken out of the prototype |

**To change the product, change V6 first.** The founder approves the new prototype, the lock moves to it, the reference pack is regenerated, then the app changes. Never the other way round. `npm run check:v6` fails if the prototype, the list and the repository stop agreeing.
