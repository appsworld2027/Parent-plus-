# Q81 red-team 4: access, AI text, rate limits (build 2182887143, preview dpl_8fayTJtbtb8mS2tEBYs4an9CEMvJ, parentplus-dev)
Target is V4+ through #575, not v4plus/development head 37ce9a34. Own accounts: qa-q81-{parenta,parentb,ownera,ownerb,coachstaff}@example.test plus run-scoped weak-password/enum accounts. Founder seed accounts untouched.
Scaffolding done with SQL (own rows only): provider_profiles.status set to verified for ownera/ownerb (no admin review path available to the lane). Fictional data left in place.

## What ran (52 rows: 32 PASS, 11 FAIL, 2 BLOCKED, 7 NOT RUN)
- ADV-44 weak passwords (REST): service accepts 6-char/common passwords (min 6), expected by design; app UI enforces 15 chars.
- ADV-27 brute force: 45 wrong passwords x2, no throttle; uniform "Invalid login credentials" for known/unknown (FAIL on throttle, S3, platform limit; sandbox IP caveat).
- ADV-26 enumeration: REST and UI differ for new vs existing e-mail (auto-confirm, DEBT-21); recovery UI neutral.
- ADV-25: 100 random refs uniform; published vs unknown timing equal; no throttling on parallel burst.
- ADV-28 guest FAQ: engine PASS (bundled source run in node); guest FAQ UI BLOCKED (slug/V4+ page not served, flag off on preview).
- ADV-29 voice draft: real edge function typed-text path, injection not followed, drafts unapproved; spoken injection BLOCKED (fake transcriber).
- ADV-30/32 page text: URLs, e-mail, all phone forms (spaces, ideographic, keycap, Devanagari, zero-width, spelled-out) refused at save/publish; HTML/template/js-link text stored but rendered inert on /c/<token> (browser proof).
- ADV-31 unicode: learner names in page text blocked incl. homoglyph/ZWJ (PASS); but roster names and persona display names accept hidden/bidi characters, no duplicate detection (FAIL).
- ADV-33/34: engine-level age/equipment gate PASS; reviewRequired is the documented B5 gap.
- ADV-50: tampered/garbage/no token refused; revoked-session access token still writes (FAIL, S3, reproduced on 2 accounts); refresh revoked.

## Not run / limits
UI drive of plan studio (flag-on), mid-flow expiry in app for attendance/feedback/payment/publish, batch-name/FAQ-answer/persona-intro injection, unpublished-slug oracle, child-name-as-instruction, roster search dedupe UI, owner+coach-staff and cross-family access cases (coachstaff and parentB/ownerB accounts created but unused for cross-tenant probes; those belong to other lanes). Spoken-audio injection impossible (fake transcriber, DEBT-17/20).
Egress goes through a shared proxy: per-IP rate limits may not be representative. No known QA-DEF re-reported as new; D5 relates to QA-DEF-1909/2110/2801 and DEBT-21.
Scripts in scripts/, logs in evidence/, screenshots in shots/. Engine bundles built under scratchpad q81tools (esbuild from worktree src, read-only).
