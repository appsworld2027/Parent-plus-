# `v6.6/roster-photo` dc2ad23b9 (P354, QA-DEF-15050 and 15051): MERGE

P358, 29 Dec 2026. Two commits on ee9aa63e8.

- **15050, Your page: right.** At 320 x 568 and 360 x 560 Publish, Unpublish and Share stand free over the menu without scrolling, draft and live, with 270 to 290 points of the page to read above them. On still lower screens (320 x 480, a phone on its side) and with 200 percent text they begin below the menu and are reached by scrolling: nothing is out of reach.
- **15051, the photographs: right, by eye** (`roster-photo-dc2ad23b9.png`, old and new side by side, then Your page). Home shows the theme of the next class, Feedback its two parts. Invented names only, and the menu with Record's glow is no longer in the picture.
- **welcome.spec.ts, the point P354 asked about: not looser.** The limit stays. Only for slide 6 the photograph inside V6's slide is replaced, by V6.6's own Feedback screen, taken from the locked prototype in the same cut. So the app's photo is now held against V6.6 and not against a screen V6.6 has replaced. Frame, words and place of the slide are compared as before.
- `202612282000_library_welcome_photos_3.sql`: four addresses in a register the app does not read; can be run again; not applied. That step is P314's.
- LOW: an open tab with the app of before asks for the four old picture files, which are gone after the release. The same as at earlier changes of these pictures.

**Ran:** typecheck clean; unit tests of the library, pages and identity pass; browser 128 of 128 (welcome, page, v65-bars, small-phones) and 16 of my own for heights and large text. **NOT RUN:** the size of the first download (P354 measured it), the full suites, a real phone, Safari, the hosted database.
