# `v6.6/review-offline` a9346f28e (P356, QA-DEF-15042): MERGE

P358, 28 Dec 2026. Only P356's own commit, `src/v6/review/useReview.ts`; what lies under it (`check-step-2` fa3b3e421, P350) is not judged here.

- Connection lost on Home, then "Review Beginners": the sheet opens with the class and its children. Also tried: lost on another page and back to Home; Taps shows the activities of the lesson and all children.
- **The connection returns while the coach records:** the recording goes on, Stop, Prepare and one save. While the lines are checked: nothing moves (the builder's test).
- **The server's answer takes over.** The class is there: nothing changes. The server no longer has the class: "This class can't be opened any more, so its draft can't be finished", as it was before with a connection. "Not among the classes Home knows" is said as "could not be loaded", not as gone.
- **LOW, older, more likely now:** in that last case the words the coach has just written can only be discarded, not read or copied. Showing them once would be kinder.
- A review that is there already is not known offline; the server refuses the second one, as P356 says. NOT RUN by me with the real answer of the server.

**Ran:** typecheck; 66 component tests of the review; browser 115 of 115 (class review, two tabs) and my 4 cases. **NOT RUN:** the full suites, a real phone, Safari, hosted database.
