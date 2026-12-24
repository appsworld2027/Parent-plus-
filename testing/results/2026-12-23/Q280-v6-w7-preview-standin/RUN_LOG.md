# Q280: the coach's first journey as on the preview (session P280, 24 Dec 2026)

**Asked for:** a walk on the preview built from `bdde83648`. **Done instead:** the same commit in a local browser with a new local database that lacks the SQL files listed as not applied in `docs/product/SESSION_STATE.md` (202612231610, 1830, 1910, 1940, 1950, 1960, 1970, 1990, 1991, 202612232000, 2010, 2150, 2160, 2170, 2180, 3000, 3010, 202612240900). Whether the hosted database really stands like this was not checked.
**Why:** auto mode refused the walk on the preview itself, because it creates an account and writes to the hosted development database. It was not tried in another way. Only the start page of the preview was fetched, without signing in.
Voice, photo and push cannot be tested here.
