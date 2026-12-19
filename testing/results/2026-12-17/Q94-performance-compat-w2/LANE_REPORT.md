# Q94 performance-compat-w2 lane report (17 Dec 2026)
Build cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0, preview dpl_2CTuvjZBKF6sTHaSFGkNpK1BaeCe, backend parentplus-dev. Fictional data only; own accounts qa-q94-big / qa-q94-small (@example.test). SQL writes limited to those accounts' rows.

## What ran (35 rows: 6 PASS, 20 FAIL, 3 BLOCKED, 5 NOT RUN, 1 NOT APPLICABLE)
- NF-09/10 Today: Playwright Chromium, 390 px, Slow 4G (1.6 Mbps/150 ms) + 4x CPU and unthrottled; two fixtures (500 students/20 batches/1,040 classes; 3 batches/12 students with a class running now).
- NF-11 bundle (curl). NF-12 roster, reports, search, export on the 500-student fixture. NF-13 15,040-class fixture (RPC and paged read). NF-14 public page /c/qa94-art-studio. NF-15 six viewports x five screens. NF-16 webkit/firefox launch. NF-17 dark/light and font-size/zoom proxies.
## Headline
Today is the weak spot: 87-110 requests per load, 12 s to settle at 500 students, CLS 0.4-0.5; the bundle is 2.53 MB (+44% on the 1.76 MB baseline); the public page takes 9-14 s on slow 4G and intermittently shows "could not load"; at 15,000 classes the overview RPC times out. Layout holds up well (no horizontal scroll, no off-screen controls at 320-1500 px). Students at 500, reports maths and the full export (23 s, all rows) pass.
## Not run and why
Flag-off Today (flag is a build-time env: BLOCKED); Today engine ms (needs in-app timing); owner-with-staff variant; fee-heavy scale (no invoice fixture); NF-12 at 1024 desktop; WebKit/Firefox (not installed). The Fees figures under NF-12 are zero because no invoices exist.
## Honest limits
Single run per timing except where stated; sandbox network and the shared dev backend add variance (one 57014 on a page save did not repeat). LCP under throttling was read from PerformanceObserver on the whole navigation including the sign-in screen. Accessibility was audited by DOM measurement, not axe. Fixture names contain digits, so the child-name screen rejected "6 to 12" and "child" on the page (fixture artifact, not filed). The big account now holds 15,040 classes for any retest.
## Known defects referenced, not re-filed
QA-DEF-1101 (bundle; now larger), QA-DEF-2904 (Today requests; now 110), QA-DEF-5211 (export; passes at 23 s).
