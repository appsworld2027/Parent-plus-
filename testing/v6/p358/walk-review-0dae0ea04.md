# `v6.6/walk-review` 0dae0ea04 (P356, 15047, "Not saved yet"): MERGE

P358, 28 Dec 2026. One commit on 18dc1d2a1 (MERGE).

- After Save without a connection the page says "Not saved yet", the hourglass and "As soon as it is saved: 1 note"; it becomes "Saved" by itself. Every title of the page was recorded: "Check your review", "Not saved yet", "Saved"; no "Saved" flashes up in between. Refused later: it says why and never "Saved". Looked at at 390.
- **LOW, P356's question:** "Write to a parent" while it waits. Tapped without a connection it led here to "We couldn't load this", and the message would stand on notes the server may still refuse. Better to show the button only when the review is saved. Nothing is lost by it.

**Ran:** typecheck; 69 component tests; browser 115 of 115 (class review) and my 2 cases. **NOT RUN:** the full suites, a real phone, Safari.
