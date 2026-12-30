# P405: offline walk for release #966 (29 Dec 2026)

`node walk.js <address> [second]` saves a class review offline, closes the page, signs in again and looks that it arrives once. Invented accounts only; not between 23:50 and 00:05 IST.

| Where | Result |
|---|---|
| Build of f727a8ef3, served locally, shared development database | PASS, 5 of 5 points, two runs |
| Live address, `main` 6f96e060c, 14:24 and 14:48 UTC | **NOT RUN**: Vercel's robot check answered 403 (`x-vercel-mitigated: challenge`) to script files; the second time already on the first page |

Open: a script file cannot show Vercel's check, so a real visitor who is challenged would see "We couldn't load this". Whether that happens to real phones is not known.
