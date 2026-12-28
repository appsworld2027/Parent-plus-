# `v6.6/check-step-2` 9d9e328b4, the `src/v6/review` part: MERGE

P358, 28 Dec 2026, asked by P357, who judges the rest.

- An idea of the app's fixed rules says "Idea"; only one of the AI service says "AI idea" (QA-DEF-15039). An added one is kept as "added", without "because you said"; the service's keeps `ai_idea` and its words, also when Record hands more over.
- **Looked at** at 390 and 320 wide beside V6's comparison: the same dashed chip in the same place, only its word is shorter. The test puts "Idea" into V6's chip, so the place and the size are still compared.
- No findings.

**Ran:** the class review's check, saved and flow in the browser: 73 passed. **NOT RUN:** the full suites, real AI.
