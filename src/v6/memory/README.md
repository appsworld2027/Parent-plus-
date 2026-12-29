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
| A message to a parent from kept notes | `toParent(notes, children, id)` | without safety lines, lines that name another child, and lines where a word may be somebody's name (`maybeSomebody`: a proof is asked, not a match) |
| Who your notes mention (My teaching) | `mentions(days, children of the last five classes, everybody)` | a count of classes for each child: lines kept about them, and lines about the class or a child that name them in their words; not ideas for next time. A first name two of them share counts for nobody |
| Where a line came from | `sourceOf(note, t)` | "You said · 0:42" |

`children` is everybody the academy has today, also those who left (`left: true`). Never show `quote` or `body` of a child's line on a child's page without `forChildPage`.

Drawn once, in `parts.tsx`, for every screen: `NoteLine`, `SourceTag`, `SkillTag`, `Quote`, `Dots`, `ThenNowCard`, `MomentList` (with `momentsOf(days)`), `ReviewRow`, `ReviewCard`, `DraftCard`, `TalkButton`; `dayName` and `dayShort` for a date.

`useMemory(batch)` reads: one class, `null` for all, `undefined` while it is not known. It shows at once what was read before; whoever saves by it asks `useMemory(batch, true)` and gets only the server's answer. What waits on the phone without a connection is in it, and its row says how many notes wait (`waits`): a screen that shows them as kept says "Not saved yet", never "saved". After saving a moment, a tick or a deletion call `memoryChanged()`. A server without the functions of V6.6 answers with nothing kept.

Decided here, provisional: "worked" said twice on one date counts once; one date reviewed by two coaches is one class; a line with a safety word is not shown under Then and now, Remember for this class or Last time; "Your last classes" of My teaching are the classes the coach reviewed or recorded in.

Known limit: an invited coach's phone knows only the children of their own classes, so the name of a child of another class in the exact words is not replaced on their screen.

A review is saved with the month and week of `courseOf` for that class's own start: `course_month` is `block` + 1, `course_week` is `week` (1 to 4); a course nobody approved is month 1 and the week its lessons stand in.
