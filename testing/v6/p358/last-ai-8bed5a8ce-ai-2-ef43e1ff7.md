# `v6.6/ai-2` ef43e1ff7 (P364) and `v6.6/last-ai` 8bed5a8ce (P359, #948): both MERGE, with one MEDIUM

P358, 28 Dec 2026.

## ai-2 ef43e1ff7
- "uncle ne ..." stays "uncle ne ...": right, on the phone and on the server.
- **No new leak.** 352 sentences with another child's name in 44 spellings. More odd spellings now stand in the kept text, but the child's page and the filter for parents take them out: the same 17 pass there before and now ("Aarv", "Aaru", "Bihaan", "Zubin" who is on no list). Known and older.
- Safety lines: `cut` 10,584 and `owner` 12,250, none lost, none away from its child.
- **MEDIUM, new: the child's own name becomes "a classmate".** Two Miras, and the AI service's answer "Mira helped Rehan and Aarav finish." The coach is asked "Which Mira?" and picks Mira Shah. Her page then says "A classmate helped classmates finish"; on d35eff736 it said "Helped classmates finish". Needs two children of one name and two more children in the same sentence. No other child is named, and the coach's own words stay behind the line. Cause: `fromAnswer` gives every such question `whose`, which knows nothing of the children asked about.
  - Repair, two places in `src/v6/review/sort.ts`, tried here, not pushed: in `whoseOf`, `refs.flatMap(r => (r.child ? [r.child.id] : r.ask).map(id => [id, onPage(bare, r.label, refs, names)]))`; in `fromAnswer`, `refs.filter(r => r.child && meant.includes(r.child.id)).length > 1`. With it: "Helped classmates finish", 1,502 of 1,502 unit tests, typecheck clean. Probe: `probes/mate.probe.txt`.

## last-ai 8bed5a8ce
The difference to 87f1f9d60: ef43e1ff7 unchanged, a longer wait in `identity-rules.spec.ts`, the rules workbook, P363's results. No other code of the app.

**Ran on 8bed5a8ce:** typecheck clean; unit 1,599 of 1,599 (v66-ai, v66-review, v66-check); browser 79 of 79 (check-step, class-review-check, class-review-saved). GitHub was still running, nothing red. **NOT RUN:** a real AI, a real phone, Safari, the hosted service.
