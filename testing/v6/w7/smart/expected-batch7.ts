// P296 round 4, seventh batch (v6/integration 2ca63775c). WRITTEN AND COMMITTED BEFORE THE RUN. From the expected results of the findings and 05-DECISIONS.md of this commit.
export const BATCH7 = {
  'QA-DEF-13513': 'A swimming coach reads "Your swimming course is still being checked..." on the page snapshot of set-up, Plan, Prepare, Try this, Ideas and course (V6-SCR-07, V6-R-10); a drawing coach reads it nowhere',
  'QA-DEF-13616': 'Idea added, course approved: the lesson of the plan is the one Today, Class and Feedback name while the class runs and after it, the added idea stays, and the next class has another lesson; craft and drawing; the class without an idea is unchanged',
  'QA-DEF-13616b': 'A plan that the coach saved after the approval, and one of a class held before the approval, stay as they are',
  'QA-DEF-13617': 'A class that already runs opens an approved course with a lesson of week 1 as parents read it: 2,400 groups, 0 others; in the browser drawing five times a week',
  'QA-DEF-13617b': 'The lessons of the classes held before an approval are the same before and after it; no lesson twice running except where week 1 has no other',
  'QA-DEF-13618': '"weeks in a row" and "structured, consistent" are not said to a coach who was away for 40 days and marked nothing',
  still: 'Asked again: 13603 (moving a class), 13606 (next month after week 4), 13610 (answers), 13612 (words of the page), 13614 (one-time class), 13615 (idea two days running); and from round 3: 13558, 13559, 13601 stay fixed',
} as const;
