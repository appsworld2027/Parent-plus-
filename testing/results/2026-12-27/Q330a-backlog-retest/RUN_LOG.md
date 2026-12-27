P330, run log, round one, 27 Dec 2026

Build under test: 1784f001b. Fictional data only; nothing hosted was contacted.
Local services: testing/v6/w7/stack/up.sh, 308 SQL files. Images from public.ecr.aws, refused at first (download quota), served later: gotrue v2.180.0 sha256:1f378d415f670d59c7c2e52e244da6f0d486321998c6a6485e109efaeaba51ac, postgrest v13.0.7 sha256:0a46780309a604cdc8b56c776c6e5e15788ce58174d709e40459ab5a2d44d228. P314 had allowed Docker Hub; it was not needed.
Probes: testing/v6/p330 (first lines say how to run). screens.probe.ts at 18090; real.probe.ts at 18092 (its last test uses 18093, V6 off); rules.py, quiet.py and fulldb.py in a plain database `qa` with every SQL file and a table auth.sessions; gate.vitest.mts and course.vitest.mts for the course files; twokeys.py on the real login service.
PASS = the old fault is gone. FAIL = half or still there.
Not faults: the check "4b" of testing/v6/w7/courses-gate.check.ts stops with an error of its own (a course without a month for an unknown age); its small database lacks the later "do not tell" file, so there one line differs, with every SQL file none does. The fixture of w6-support.ts cannot answer the coach type; read on real services. On the web the sign-in itself ends with the tab, so "closed and opened again" is not a case of 13496.
Not tried: a real phone, a screen reader, file storage, anything hosted, Indian-language lines (parked).
