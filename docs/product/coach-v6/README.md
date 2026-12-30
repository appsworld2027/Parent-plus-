# Coach Plus V6: the authorised product

Status: **APPROVED**. Founder directive, chat, 23 Dec 2026, 08:38 IST: V6 is the authorised prototype for building the product; every pixel guides the build (images, characters, themes, features, positions); the journeys show how different users see the app; earlier work is only pre-built modules; V6 replaces all earlier decisions.

**One rule: if V6 and any other document, screen or test disagree, V6 wins.** The only things above V6 are the platform limits in AGENTS.md section 2 item 1, child privacy (A8) and rules that need the founder's money or account.

> **NEXT, ON HOLD: V6.7, [11-V6.7-CHANGES.md](11-V6.7-CHANGES.md)** (Record asks first, tips before, during and after class, fold away). Build nothing from it before the founder says "start"; then begin with its section 0.
>
> **CURRENT WORK, 28 Dec 2026: V6.6, the final prototype (founder, chat, 28 Dec 2026, 03:15 IST).** Start with [10-V6.6-CHANGES.md](10-V6.6-CHANGES.md): it is the master for everything V6.6 adds, from screen to database, with the order of work and the orchestrator's prompt. **The lock is on V6.6** ([prototype/coach-plus-v6.html](prototype/coach-plus-v6.html), section 11 done on 28 Dec 2026), and the pictures in `reference/` show it. It is built on the separate parent branch `v6.6/development`; nothing of it goes to `main` before the founder says so. The avatars and characters of the app stay (05-DECISIONS section 25).
>
> **What the app does not have yet** is every row of TRACE.csv that says "To do" or "In progress": also the seven new screens, both sheets, and changes that do not alter a screen's look (Provide feedback on Classes, the message behind Sent). `testing/v6/not-yet-v66.json` holds only the part the comparison tests need: the ten earlier screens that look different in V6.6, and the bottom bar, each with its rows in TRACE.csv. Those are compared with V6.5 (`prototype/coach-plus-v6.5.html`), all others with V6.6. **V6.5 is not a second authority:** V6.6 decides everything; the older file only keeps a screen from changing while it waits. The list only gets shorter, nobody can add to it; when it is empty, `coach-plus-v6.5.html` is deleted in the same change. Rules: [04-BUILD-PLAN.md](04-BUILD-PLAN.md) section 2, lock 4.

**V6.5 is built** (#907, merged into `v6/integration` on 26 Dec 2026, 21:01 UTC, 3e3057af8). [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md) says what changed, from screen to database; TRACE.csv says which parts are built. Independent test of its section 10, 83 rows: 74 pass, 1 small one is repaired in the follow-up, 1 does not apply, 7 need a person with a real phone. What is open: [08-BACKLOG.md](08-BACKLOG.md). V6.2 to V6.4 are built: [07-V6.4-CHANGES.md](07-V6.4-CHANGES.md).

| Read | For |
|---|---|
| [11-V6.7-CHANGES.md](11-V6.7-CHANGES.md) | **On hold until the founder says "start":** every change and decision after V6.6, with its prototype in `prototype/next/` |
| [10-V6.6-CHANGES.md](10-V6.6-CHANGES.md) | **To build now:** V6.6: record anything, class review, memory of class, activity and child, my teaching, a picture for parents; backend and database; prompt |
| [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md) | **Built:** V6.5 from screen to database, with the rulings made on the way |
| [07-V6.4-CHANGES.md](07-V6.4-CHANGES.md) | Built: V6.2 to V6.4, gaps against the app, backend and database, next steps, founder comments |
| [08-BACKLOG.md](08-BACKLOG.md) | **What is built, feature by feature, and the one list of open work** |
| [01-PRODUCT-SPEC.md](01-PRODUCT-SPEC.md) | What the product is, who it is for, the journeys, the rules |
| [02-DESIGN-SPEC.md](02-DESIGN-SPEC.md) | Colours, type, positions, components, characters, pictures, motion |
| [03-SCREENS.md](03-SCREENS.md) | All 63 screens and both sheets of V6.6: purpose, text, controls, picture to match; for builders, how to reach each state |
| [04-BUILD-PLAN.md](04-BUILD-PLAN.md) | Waves, gates, branches, drift control, start prompt |
| [05-DECISIONS.md](05-DECISIONS.md) | What V6 replaces, what must be fixed while building, what the founder still decides |
| [06-CONTENT-LIBRARY.md](06-CONTENT-LIBRARY.md) | Words, looks and pictures: one library, where it is stored, how founders choose |
| [TRACE.csv](TRACE.csv) | One row per screen, action, stage, persona, theme, picture, rule, sheet state, change (V6.4 to V6.6), fix and gap, with build status |
| [prototype/coach-plus-v6.html](prototype/coach-plus-v6.html) | The prototype, locked by [prototype/LOCK.json](prototype/LOCK.json) |
| `reference/` | Pictures of every screen, stage and persona; [layout.json](reference/layout.json) with positions; [content.json](reference/content.json) with all copy, themes and palettes. Made by `node scripts/build-v6-reference.mjs`; with `--compare` it only checks them against the prototype |
| `assets/` | The characters and pictures taken out of the prototype |

**To change the product, change V6 first.** The founder approves the new prototype, the lock moves to it, the reference pack is regenerated, then the app changes. Never the other way round. `npm run check:v6` fails if the prototype, the list and the repository stop agreeing.
