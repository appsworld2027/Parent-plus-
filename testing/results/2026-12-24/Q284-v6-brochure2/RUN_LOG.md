# Q284 retest: the brochure file (session P284, 24 Dec 2026)

**Rows:** V6-SCR-36 **PASS**, V6-R-44 **PASS**. **Build:** `v6/w7-look` @ `0a08bcd83` (#855, P281). **Expected results:** `EXPECTED.md`, commit dea099116, before the run.
**Result:** 15 checks: 14 PASS, 1 FAIL. 13800, 13801, 13802 and 13803 are fixed. New: 13804 (S4).

- 13804 does not fail V6-SCR-36: V6 asks for no text layer, and every word is to be seen. What is not right is the sentence in 05-DECISIONS that the words are kept for search and screen readers.
- Twelve new coaches on the local services of `testing/v6/w7/stack/up.sh`; 187 of 187 browser checks and 70 of 70 unit tests of the touched files.
- The letters were drawn with the fonts of this machine (FreeSans, FreeSerif). A phone uses its own.
- A place over the page's limit of 80 letters is still refused with "Your area cannot be shown in public".
- **NOT RUN:** a real phone, its share sheet, Safari, Firefox, a real screen reader, the hosted database.
