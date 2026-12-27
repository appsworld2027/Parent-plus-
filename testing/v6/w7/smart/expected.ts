// Expected results of "does the app give each coach the right thing?" (session P296, 24 Dec 2026). WRITTEN AND COMMITTED BEFORE THE FIRST RUN, from
// 06-CONTENT-LIBRARY.md section 9, 01-PRODUCT-SPEC.md sections 2, 3 and 6, and 05-DECISIONS.md section 13. A later change must say why in the run log.
export const BANDS = ['3-5', '6-8', '9-12', '13+'] as const;
export type Band = typeof BANDS[number];
/** The 24 subjects V6 offers and the three courses the earlier app also had. */
export const COURSES = ['drawing', 'phonetics', 'gymnastics', 'football', 'painting', 'craft', 'calligraphy', 'sketching', 'spoken_english', 'hindi', 'storytelling', 'music', 'singing', 'chess', 'maths',
  'dance', 'yoga', 'swimming', 'skating', 'martial_arts', 'cricket', 'badminton', 'tennis', 'basketball', 'handwriting', 'tuition', 'general'] as const;
export const RULES = {
  'SM-01': 'The lesson of a class comes from the course of its own subject; only a held or missing course gives the general one, and the app says so',
  'SM-02': 'The lesson, idea and month are made for the age of the class. An unknown age gets the youngest the course serves. No age gets a lesson for older children',
  'SM-03': 'Two classes in a row never get the same lesson while another one fits',
  'SM-04': 'Over 8 weeks every lesson that fits is used before one comes back, and the same lesson is at least 3 classes apart where 4 or more fit',
  'SM-05': 'The lesson of week N (1 to 4) is one of the lessons of week N in the month the coach approved and parents read, with 1, 2 or 3 classes a week',
  'SM-06': 'In weeks 5 to 8 the app does not go on saying "Week 4 of 4"; Today, Plan and the month agree about where the course stands',
  'SM-07': 'Kit the coach said is missing is in no lesson, idea or month; kit the coach has opens more, never less',
  'SM-08': 'Today, Plan, Class and Feedback name one lesson for one class, also after a cancelled class and when seen on another day',
  'SM-09': 'The idea of the day fits subject, age and kit, is not the same on two days in a row while another fits, and takes no longer than the class',
  'SM-10': 'Two coaches, and two classes of different subject or age, do not all get the same',
  'SM-11': 'The course of a class follows its name, else the coach’s main subject; a name that only holds a word of another subject, or an hour, is not misread',
  'SM-12': 'The ages written under the plan are true for the class that sees it',
  'SM-13': 'Ideas (warm-up, closing, rainy day) follow the class: subject, age and kit',
  'SM-14': 'Skills to tap in Feedback belong to the subject of that class; topic, next step and home practice follow the lesson and the age, or are empty',
  'SM-15': 'Each of the 13 coach types gets its own next step, tips, growth ideas and empty-state help',
  'SM-16': 'Growth ideas fit the coach’s week: nothing they already do, nothing about a business that is not theirs',
  'SM-17': 'Growth numbers are the coach’s own: classes a week x 52 / 12, true hours (45 minutes is not one hour), right after a cancellation and for a new coach',
  'SM-18': 'An answer to a parent is true for this coach: only days, times, ages, places and fees the coach gave; else "the coach will answer"',
  'SM-19': 'What parents read about the programme is the same on the page, the brochure, the course screen and the confirmed month',
  'SM-20': 'No sample value of the prototype stands as a fact of the coach',
  'SM-21': 'Two subjects or two places: nothing of one is said about the other',
  'SM-22': 'The minutes of a plan add up to the class, and no single step is stretched past what a child of that age can do',
} as const;
/** Class names a home tutor in India writes, and what they mean. `code` and `band` are what a person reads; null = the name does not say. */
export const NAMES: { name: string; subjects: string[]; code: string; band: Band | null }[] = [
  { name: 'Beginners', subjects: ['chess'], code: 'chess', band: null }, { name: 'Little Artists 4-6 yrs', subjects: ['drawing'], code: 'drawing', band: '3-5' },
  { name: 'Under 10 Football', subjects: ['football'], code: 'football', band: '6-8' }, { name: 'U-14 boys', subjects: ['cricket'], code: 'cricket', band: '9-12' },
  { name: 'Batch 5-6 PM', subjects: ['drawing'], code: 'drawing', band: null }, { name: 'Morning 6-8', subjects: ['yoga'], code: 'yoga', band: null },
  { name: 'Evening 4 to 6', subjects: ['skating'], code: 'skating', band: null }, { name: 'Sat 10-12', subjects: ['drawing'], code: 'drawing', band: null }, { name: 'Weekend 9-11', subjects: ['maths'], code: 'maths', band: null },
  { name: 'Class 5 Maths', subjects: ['maths'], code: 'maths', band: '9-12' }, { name: 'Std X Science', subjects: ['tuition'], code: 'tuition', band: '13+' }, { name: 'Grade 1 Hindi', subjects: ['hindi'], code: 'hindi', band: '6-8' },
  { name: 'Teens Dance', subjects: ['dance'], code: 'dance', band: '13+' }, { name: 'Adults Yoga', subjects: ['yoga'], code: 'yoga', band: '13+' }, { name: 'Ladies batch', subjects: ['yoga'], code: 'yoga', band: '13+' },
  { name: 'LKG Phonics', subjects: ['phonetics'], code: 'phonetics', band: '3-5' }, { name: 'Senior KG', subjects: ['phonetics'], code: 'phonetics', band: '3-5' }, { name: 'Jr KG', subjects: ['drawing'], code: 'drawing', band: '3-5' },
  { name: 'Kids 8+', subjects: ['chess'], code: 'chess', band: '6-8' }, { name: '10 students batch', subjects: ['chess'], code: 'chess', band: null }, { name: 'Batch 12', subjects: ['music'], code: 'music', band: null },
  { name: 'Chess', subjects: ['drawing', 'chess'], code: 'chess', band: null }, { name: 'Art', subjects: ['chess', 'drawing'], code: 'drawing', band: null }, { name: 'Sketching Juniors', subjects: ['sketching'], code: 'sketching', band: null },
  { name: 'Keyboard', subjects: ['music'], code: 'music', band: null }, { name: 'Vocal', subjects: ['music', 'singing'], code: 'singing', band: null }, { name: 'Clay', subjects: ['craft'], code: 'craft', band: null },
  { name: 'Reading club', subjects: ['spoken_english'], code: 'spoken_english', band: null }, { name: 'English stories', subjects: ['spoken_english'], code: 'spoken_english', band: null }, { name: 'Story time yoga', subjects: ['yoga'], code: 'yoga', band: null },
  { name: 'Drama club', subjects: ['dance'], code: 'storytelling', band: null }, { name: 'Bowling practice', subjects: ['cricket'], code: 'cricket', band: null }, { name: 'State of the Art Studio', subjects: ['dance'], code: 'dance', band: null },
  { name: 'Flexibility', subjects: ['dance'], code: 'dance', band: null }, { name: 'Breathing', subjects: ['swimming'], code: 'swimming', band: null }, { name: 'Science of numbers', subjects: ['maths'], code: 'maths', band: null },
  { name: 'Tables and sums', subjects: ['maths'], code: 'maths', band: null }, { name: 'Table tennis', subjects: ['tennis'], code: 'general', band: null }, { name: 'Ballet', subjects: ['gymnastics', 'dance'], code: 'dance', band: null },
  { name: 'Boxing', subjects: ['football'], code: 'martial_arts', band: null }, { name: 'Batch A', subjects: ['swimming'], code: 'swimming', band: null }, { name: 'Kathak level 2', subjects: ['dance'], code: 'dance', band: null },
  { name: 'Cartoon drawing 7 to 10 years', subjects: ['drawing'], code: 'drawing', band: '6-8' }, { name: 'Ages 13-16', subjects: ['basketball'], code: 'basketball', band: '13+' }, { name: 'Age 3', subjects: ['craft'], code: 'craft', band: '3-5' },
];
/** What parents ask a coach, and what a true answer needs. `needs`: the fact without which only "the coach will answer" is right; `never`: always the coach's to answer. */
export const ASKED: { q: string; needs: 'time' | 'area' | 'age' | 'fee' | 'never' }[] = [
  { q: 'What are the timings?', needs: 'time' }, { q: 'Do you have classes on Sunday?', needs: 'never' }, { q: 'Is there a morning batch?', needs: 'never' }, { q: 'When does the next batch start?', needs: 'never' },
  { q: 'How long is each class?', needs: 'never' }, { q: 'Where are the classes?', needs: 'area' }, { q: 'Do you teach online?', needs: 'never' }, { q: 'Can you come to our home?', needs: 'never' },
  { q: 'What are the fees?', needs: 'fee' }, { q: 'Is there a discount for siblings?', needs: 'never' }, { q: 'What age is it for?', needs: 'age' }, { q: 'My son is 4, can he join?', needs: 'never' },
  { q: 'Is it safe?', needs: 'never' }, { q: 'Can we try a class?', needs: 'never' }, { q: 'What will my child learn?', needs: 'never' }, { q: 'What should we bring?', needs: 'never' },
  { q: 'How many children are in a batch?', needs: 'never' }, { q: 'Are you qualified?', needs: 'never' }, { q: 'Is parking available at the place?', needs: 'never' }, { q: 'What time do you close for holidays?', needs: 'never' },
  { q: 'Will the timings change in summer?', needs: 'never' }, { q: 'Is the place air conditioned?', needs: 'never' }, { q: 'My daughter is of a small age, is it painful?', needs: 'never' },
];
