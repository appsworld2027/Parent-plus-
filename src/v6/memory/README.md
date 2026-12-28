# The memory of class, activity, child and coach

Owner: lane E. **The only place that makes a sentence of 10-V6.6-CHANGES 4.5.** A screen asks here and shows what it gets; it never counts for itself. `tests/v66-memory-rules.test.ts` holds every edge.

Start with `const days = classDays(rows)`: the rows of `class_memory`, in any order, become class dates, oldest first. "Class" is a date with a saved review or a kept moment; ticks alone are none.

| Screen needs | Ask | Gets |
|---|---|---|
| Then and now (Student, after Save) | `thenAndNow(childNotes(days, id), skills?)` | `{ skill, then, now }` or null; each with `body`, `startsAt`, `value` |
| Skills with sentence and dots | `skillsOf(childNotes(days, id), t)`, `dotsOf(skill, days)` | `sentence`, `kind` (early, work, up, mixed); `up`, `work` or null for each of the last five classes |
| Next steps | `stillHard(skills)` | the skills whose newest note is "needs practice" |
| Remember for this class (Class, Plan) | `rememberFor(days of that class, t)` | `ideas` (at most 4), `children` (at most 3, with `skill`, `note`, `startsAt`) |
| Last time at an activity (Home) | `lastTime(days, activityKey, t, thisSession)` | "Last time: Rehan, unsure at first", or null |
| Covered in N classes (Roadmap) | `covered(days, { course, month, week })` | a number; 0 shows nothing |
| A line on a child's page | `forChildPage(note, children, id, t)` **always, before showing it** | the line with "a classmate" for every other child |
| A message to a parent from kept notes | `toParent(notes, children, id)` | without safety lines and lines that name another child |
| Where a line came from | `sourceOf(note, t)` | "You said · 0:42" |

`children` is everybody the academy has today, also those who left (`left: true`). Never show `quote` or `body` of a child's line on a child's page without `forChildPage`.
