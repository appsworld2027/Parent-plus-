# Q135 — Coach auth, home, daily (Lane A)

- **Date:** 2026-12-20
- **Build SHA:** `13467f52c2cf6a40fb2f58e471a7e775390c68d2` (`MM/development`)
- **Preview:** `https://parent-plus-varcel-v0gwfsy31-appsworld2027.vercel.app` (`dpl_BgQQbb5UNAbcjZ4DWxTrzMDYtP2x`)
- **Backend:** `parentplus-dev` (`zcgcnycnanqkbdlwojln`, fictional data only)
- **Tool:** Gemini `browser` subagent + headless Chrome (macOS); `node`/`npm`/`playwright` NOT installed on host (`npm run check`, `check:docs`, `qa:ai:gate`, axe-core CLI, Playwright traces NOT RUN).
- **Fictional accounts created:** `qa-q135-shortpw-1220@example.test`, `qa-q135-coach-1220@example.test` (kept per founder rule).

## Summary
- **Fixed / PASS:** `QA-DEF-12902` (`Your personal style` renders full `Make it yours` editor), `QA-DEF-12906` (wrong password shows plain `Wrong email or password`, no `Reference: PP-*`), `QA-DEF-12903` (`Music` persisted; note `Display name` truncated to `QA` and `Coach type` showed `Not added`), `Q135-LAND-01`, `Q135-PW-01` (6-char policy matches DEBT-21 launch-relaxed setting).
- **Still FAIL:** `QA-DEF-1902` (`Today -> Speak feedback -> Type instead` exits to Today), `QA-DEF-12905` (`Schedule` repeating class list does not auto-refresh).
