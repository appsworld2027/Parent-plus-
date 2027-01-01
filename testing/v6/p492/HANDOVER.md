# P492 handover: install of `voice-lab` on parentplus-dev (30 Dec 2026)

Status: BLOCKED. No evidence of an install; treat as NOT INSTALLED until the functions are listed.

- Bundle from the brief's command: PASS, 212,957 bytes, sha256 ee90929876e9759ad1dfc3e5ca2b884e5965944e53d2f1bf6654b96fc5943c6d.
- Function list before the install step: PASS, 11 functions, `voice-lab` absent.
- Cause: the connector needs the whole source in one call; the turn hit the output limit. Then the token hook stopped the session (394,849 measured, maximum 350,000).
- NOT RUN: install, read-back, byte comparison, verify_jwt as read back, unsigned request (401).
- Quality gate, round 1: NOT PASSED. "NOT CHECKED: the packages are not installed. Run: npm ci. This is no failed test." Then `npm run check:gate`. This session is too long to run them.
- No other hosted change; no secret read or written. Only this file was added.

Next, for P490: list the functions first (read-only). If `voice-lab` is there, compare it before anything else. If absent, do not repeat the same method; recommended: a smaller bundle, reviewed again.
