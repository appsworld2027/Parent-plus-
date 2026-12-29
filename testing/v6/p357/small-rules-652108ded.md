# `v6.6/small-rules` at 652108ded (one commit on ee9aa63e8): MERGE, one LOW

P357, 29 Dec 2026. QA-DEF-15052 (the picture of a shared link without a gender) and 15053 (Welcome and sign-in hold no colour or name of their own).

## Right
- **15052.** Without a gender the link shows the avatar the coach picked, else the neutral one (n1); with a gender the character, as before. An unknown avatar, a wrong value or `__proto__` cannot choose a file: only names in the list are found. A subject nobody drew, a closed page and a slow database keep the general picture.
- **`read` in `src/v6/parent/page.ts`.** It is set only when the coach's details came. Without them the page keeps the picture the server wrote, though it knows the subject from the page itself.
- **The files.** In `public/library` 18 are new and none is changed or removed. I looked at all 18: the whole face in its circle, nothing cut, no words, no person's name.
- **15053.** The three shadows have the same values in `ink.ts`; the support mail names the screens from the word files. The guard now covers these three files and the `screen` prop. "Settings" instead of "settings" in the mail is right.

## Finding
**LOW, older in kind:** when the coach's details came but hold no subject, and the page has one (`page.pack`), the server writes the general picture and the opened page then puts the character or avatar in its place (`page.ts:34`, `subject: extra?.subject || page.pack`). WhatsApp reads only the server, so nobody sees it there. Repair: give `linkPicture` the subject of the details alone. By reading.

## Ran
Typecheck clean; 192 unit and component tests together (`link-picture`, `v6-own-nothing`, `server-head-handler`, `V6PublicHead`, `AuthGate*`), all pass.
NOT RUN by me: browser tests, the first-download limit on an export, the real preview of a link in WhatsApp, the hosted service, the full suites.

---

# Second reading, 481b9a1c2: MERGE, no findings

`linkPicture` gets the coach's details as they came, so the page's own subject no longer counts. Ran: typecheck clean; 62 unit and component tests (`link-picture`, `v6-own-nothing`, `V6PublicHead`) pass.
