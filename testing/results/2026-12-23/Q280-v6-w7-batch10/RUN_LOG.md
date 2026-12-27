# Q280 round 23: tenth batch before its merge (session P280, 24 Dec 2026)

**Build:** #867 at `4716ad913` (lane RUD); names and speed at `3608e2d1d` and `dbec30bb5` (LEAD). New local databases, Postgres 16.16 with JIT on, fictional data.

- For lane RUD `jit = off` was set by hand on coach_private.name_check, because of 13750. `dbec30bb5` ships it.
- 13750 could not show in the builder's tests: PGlite has no JIT.
- 13751 is older than this batch (read in the code, the old build was not run).
- V6-R-33 NOT RUN as a whole; no fault of this session is left on it.
- `preview-walk.probe.ts` stopped late in the evening (it asked for a class at 11:15 pm); a copy with a 6 pm class did the journey.
