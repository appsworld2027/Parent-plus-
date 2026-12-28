# `v6.6/screens-class` 6c29e3836 (P354, QA-DEF-15036, connecting a parent): MERGE

P358, 28 Dec 2026. One commit on 5c7f15c7f (MERGE) with #946 joined in.

- **Invite in Families** makes a new page of the child at Next steps with the invitation open, for another child and for the same one. **"A parent asks to connect"** opens the request itself.
- The guards stay: the coach must tick "I checked that this is Mira S's parent" before Yes works; nothing is sent by opening the sheet; only the owner gets it, never for a connected family, and only when the family's state is known or could not be read.
- The sheet opens once for each way in: not again on Back. No email or code of one child can stand on another's sheet, because the page is a new one.
- A request that cannot be read is said now, and an invitation is still possible.
- **LOW:** the invitation appears only when the requests have answered. On a bad line "Loading" stands there as long as that read may take; before, the field was there at once.

**Ran:** typecheck; 38 component tests (families, more about a student); browser 115 of 115 (more-student, student, notif, student-doors). **NOT RUN:** the full suites, a real phone, Safari, the hosted database.
