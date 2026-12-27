// P296 round 3 (v6/integration 897343553): the 13 coach types, 13415, 13557 to 13562, 13570 to 13574. From 01-PRODUCT-SPEC.md sections 2, 3 and 6 and the expected results of the first findings.
// WRITTEN AND COMMITTED BEFORE THE RUN. Every type is made from facts only; nobody is asked (V6-R-36).
export const TYPES = [
  // id, facts, first value (spec section 2), what its Today must lead to, what must not be there
  ['V6-PER-01', 'Mon Wed Fri 4 PM, one class, 3 students, course', 'Weekly schedule becomes classes, plan and page', 'the plan of the next class', 'staff, another type’s words'],
  ['V6-PER-02', 'joined by an academy’s invitation, one class given', 'Assigned classes already on Today', 'the given class', 'setup, fees, page, growth, Add Students, Add a Batch'],
  ['V6-PER-03', 'week brought in as text', 'Photo or text becomes the week', 'check the week, or bring the students the same way', 'typing it again'],
  ['V6-PER-04', 'classes, no student, no course', 'Plan, roadmap and page draft', 'prepare, or share the page to find the first student', 'attendance or fees as next step'],
  ['V6-PER-05', 'five classes a week in five groups', 'One clear next class', 'one next class, by name', 'a list of all classes'],
  ['V6-PER-06', 'teaches at home, two afternoons, four children', 'Simple, personal Today', 'the small group; calm words', 'business language on Today'],
  ['V6-PER-07', 'Saturday and Sunday', 'Only my teaching days', 'the next teaching day', 'praise or blame for free weekdays; "Add a weekend batch"'],
  ['V6-PER-08', '20 hours a week', 'Operate and grow', 'the day’s work, then the business', 'beginner help'],
  ['V6-PER-09', 'an academy with another coach in it', 'Academy overview', 'what the whole academy needs', 'only the own classes'],
  ['V6-PER-10', 'administrator in somebody’s academy', 'Attendance and fees', 'attendance or fees that are open; nothing the database refuses', 'lesson planning, Add Students'],
  ['V6-PER-11', 'assistant with one class', 'Assigned class and attendance', 'the class and its attendance', 'fees, growth, page'],
  ['V6-PER-12', 'classes in two places', 'Venue-aware schedule', 'the next class with its place', 'a class without its place'],
  ['V6-PER-13', 'last visit 40 days ago', 'Welcome back and what changed', 'pick up; nothing was lost', 'counts of missed weeks'],
] as const;
export const DEFECTS = {
  'QA-DEF-13415': 'Each of the 13 types has its own next step, tips, growth ideas and empty-state help on the screens; those that may not see growth get none',
  'QA-DEF-13557': 'After "Course confirmed" the next class teaches week 1, also when an idea had been added to its plan before',
  'QA-DEF-13558': 'The first class after confirming is the first lesson of the month, also when it is 7 days or more away',
  'QA-DEF-13559': 'No lesson twice running while another fits: 27 courses, all ages and unknown, 1 to 7 classes a week, 12 weeks',
  'QA-DEF-13560': 'The second class of a new course is no closing lesson, show or concert, and nothing that needs pieces from earlier classes',
  'QA-DEF-13561': 'Yoga, nobody asked about mats: no hop, jump or frog',
  'QA-DEF-13562': 'After "no mats" yoga and gymnastics have more than one lesson, or the app says that there is only one',
  'QA-DEF-13570': 'A refused answer about mats is not blamed on the connection',
  'QA-DEF-13571': '"Not sent" goes away once a later request was sent',
  'QA-DEF-13572': 'Ideas says that there is nothing yet and what to do, where the course has nothing for the age',
  'QA-DEF-13573': 'After "no mats" no idea with frogs, jumps or hops in any sport; the same while nobody was asked',
  'QA-DEF-13574': 'Saving another idea does not change the idea of the day',
} as const;
