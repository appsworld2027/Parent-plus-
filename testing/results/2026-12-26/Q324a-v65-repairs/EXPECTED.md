# Retest of the week, connection, brochure and visitor faults: expected before the first run

P324, 26 Dec 2026, on v6/v65-build 735ae034. From the defect table, not from the builders' tests.

| Fault | Expected when it is gone |
|---|---|
| 14985, 14993, 14998 | The fixed rules read each sentence of rules.mts as the classes written beside it. No class is named after a place or "Sorry". Control: a name that holds "Club", "at" or "sorry" words of its own stays |
| 14990 | A week the server always refuses is put aside with "I'll add this later": the next opening is Today, the week can be seen and opened from a screen of the app, and weekly classes made before are still renewed. Control: not put aside, the next opening is Your week |
| 14991 | "Add a class" on an empty day, refused after two weeks and left: the app says the class is not finished, and finishing it gives eight weeks, none twice |
| 14992 | Holidays on every date: nothing in the schedule, no count of a class made, the reason is said. Control: one free date gives one class |
| 14994 | Two classes of one name on one day: the number to check, the number made and the record are the same |
| 14995 | A class broken off, finished more than an hour later beside a new one: both stand in the set-up record |
| 14996 | First write arrives, answer lost: finished later it is in the set-up record; removed instead, no date stays in the schedule |
| 14997 | The recorder reports an error: the sound recorded so far is sent and read |
| 13531 | A refused connection says what to do on this sheet, without "saved status" |
| 13804 | Hindi, Tamil and other drawn words of the brochure are found by Poppler, PDFium and pdfminer, and are not seen twice on the page |
| 13854 | A visitor whose page does not load, or whose enquiry is offline or refused, never reads "Your work is safe" |
