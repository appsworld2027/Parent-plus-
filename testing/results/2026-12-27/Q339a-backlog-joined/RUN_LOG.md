P339, run log, 27 Dec 2026

Build under test 9d3492917 (#919), compared with 8297eec2a. Fictional data only; nothing hosted was contacted.
Services: testing/v6/w7/stack/up.sh, 312 SQL files; testing/v6/p336/mkdb.sh for the database qa. public.ecr.aws refused gotrue or postgrest ("Data limit exceeded"), so the images came from Docker Hub by the two digests P314 allowed.
Probes, testing/v6/p339: run.sh <port> <probe> <folder> [pattern] [workers]. parts.probe (WEB=<work folder of up.sh>; also wants real-old, an export of 8297eec2a, and real-next, an export with one word changed, both made with up.sh's settings), screens.probe at 18090, walk.probe and honest.probe at 18092; 504 with p336/all.probe. guess.py with PYTHONPATH=testing/v6/p321; week.vitest.mts and places.vitest.mts with P330_OUT=<folder>, also run on 8297eec2a.
Lines "BAD" in the evidence that are no faults: parts.txt "V6 off visitor" (my check looked for the coach's name; the page of before V6 shows none there), "hang: all parts come" (I waited 60 s; the later check gave it time: 136 s); walk.txt "snapshot 320" (titles that end in dots at 320 are V6.5's own drawing, 05-DECISIONS), "page is published" (my check wanted "published", the database says "shared").
First tries that were mine to repair: `onboard` of w7/real.ts is older than V6.5; one 502 of the local gateway under load (404 row, run again); screen 11, verify, was not reached.
Slow line: one after the other with nothing else running; the values of the first run agree to 0.1 s for the coach.
