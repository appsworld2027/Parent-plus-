# Q267: expected results, written before the first run (session P267, 24 Dec 2026)

**Build:** `v6/integration` @ `df7ca29c8`. **Rule:** V6-R-33, "Every screen has loading, empty, offline and error states in the V6 look". P267 built none of it.
**Read for these:** 01-PRODUCT-SPEC.md, the locked prototype's state simulator (`S.sim` = loading, empty, offline, error), 05-DECISIONS.md sections 6 and the rows for 13367, 13507 and 13584. Not the builders' tests.

| Row | Expected |
|---|---|
| Q267-LOAD-in | Every screen inside the app whose content has to be read, opened for the first time while nothing answers: V6's grey blocks, one progress mark, no ring and no earlier look, and no "nothing here", zero or praise while it waits |
| Q267-LOAD-open | The same for the opening, sign-in and the parents' pages |
| Q267-ERR-in | The same screens while the server answers 500 and the phone is online: V6's card with Try again, no advice about the connection (13507), no offline line, no "nothing here". When the server is back, Try again brings the screen |
| Q267-ERR-save | A save that fails (set-up, invited steps, inside the app, the parents' forms): said in words on that screen, what was typed stays, the same button works afterwards |
| Q267-EMPTY | A coach with no class, child, fee or request: each screen says so in the V6 look and says what to do or when it fills. No invented number or child |
| Q267-OFF-line | On all 54 screens, connection cut while open: one line says so, in the V6 look and readable; it goes when the connection is back; nothing typed is lost. Create account is with P295 (13367a) and does not fail the row alone |
| Q267-OFF-cold | A screen first opened without a connection: the line, and the content the phone has or the card that advises to check the connection. Never "nothing here" |
| Q267-REC-names, -marks | "Let's reconnect" with names, and with attendance, waiting on the phone: it says that something waits; when the server answers it sends each once and opens by itself, with no tap |
| Q267-REC-quiet | Nothing waits: no such line; it opens by itself also when the phone never said it was offline (tries after about 5, 15, 30, then every 60 seconds) |
| Q267-REC-500 | The server answers 500 on opening: no advice about the connection |
| Q267-REC-still | While it tries by itself nothing on the page jumps, and Retry works |
| Q267-MORE | The screens V6 does not draw (Families connected, fee records, reminders, conversation, password, people): the same four states in the same look |

A row fails for an S1 to S3 defect; an S4 alone is noted and does not fail it (P125).
**NOT RUN, known before:** hosted database, live preview, real phones, a real screen reader.
