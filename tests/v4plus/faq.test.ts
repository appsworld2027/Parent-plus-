// W3.3 FAQ engine (requirements 10.04 default chips, 10.05 intent matcher, 10.06 answer composer, 10.07 missing information).
// Contract test: imports only src/faq/index.ts. Fictional data only. Reference: V4+ prototype Domain.faqFrom (review 9, "pure FAQ").
import { describe, expect, it } from 'vitest';
import {
  answer, ask, DEFAULT_CHIPS, FAQ_INTENTS, fromSharedPage, besides, matchIntent, NOT_PUBLISHED_TEXT, UNKNOWN_TEXT, type FaqFacts, type Intent,
} from '../../src/faq';

// A fully published page (every optional fact present) and an empty one (only name and subject).
const full: FaqFacts = {
  published: true, coachName: 'Ananya', subjects: ['Drawing'], learn: 'Lines, shapes and colour through play.',
  themes: ['Shapes around us', 'Warm and cool colours'], ageGroup: '5 to 9 years', area: 'Indiranagar, Bengaluru', mode: 'In person, small groups',
  feeNote: '₹1,500 a month', seats: '2 seats in the 5 PM batch', experience: 'Teaching children since 2019', qualifications: 'BFA (Painting)',
  durationMinutes: 60, days: ['Mon', 'Wed', 'Fri'], times: ['4:00 PM', '5:00 PM'], bring: 'A pencil, an eraser and an apron.',
  physical: false, answers: {},
};
const bare: FaqFacts = { published: true, coachName: 'Ravi', subjects: ['Chess'] };

// 10.05: at least 30 phrasings per intent, English, Hinglish and small typos (edit distance 1 on words of 5+ letters).
const PHRASINGS: Record<Intent, string[]> = {
  time: ['When are the classes?', 'Class timings', 'What are the timings?', 'What time is the class?', 'Which days do you teach?', 'Class kab hai?', 'Timing kya hai?',
    'Kab se kab tak class hoti hai?', 'Is there a weekend batch?', 'Do you have a Saturday class?', 'What is the schedule?', 'Morning batch hai kya?', 'Evening timings please',
    'Which batch timings are open?', 'Weekday classes?', 'Sunday ko class hai?', 'What days are classes held?', 'Timmings?', 'Schedul please', 'When do you teach on Monday?',
    'Kitne baje class hai?', 'Class ka samay kya hai?', 'Afternoon batch?', 'Tuesday or Thursday classes?', 'What is the timetable?', 'Batch time?', 'When is the next batch?',
    'Do you have Friday classes?', 'Kis din class hoti hai?', 'Weekend timings?'],
  fees: ['What are the fees?', 'Fees kitni hai?', 'How much does it cost?', 'What is the price?', 'Monthly fee?', 'Kitni fees lagegi?', 'What do you charge?', 'Fee structure please',
    'How much per month?', 'Cost of classes?', 'Kitne paise lagte hain?', 'What is the fee for one month?', 'Charges kya hain?', 'Pricce?', 'Pricing details', 'How much do I pay?',
    'Payment kitna hai?', 'What is the rate?', 'Fee in rupees?', 'Is it expensive?', 'Kitna kharcha hoga?', 'Do I need to pay monthly?', 'What is the tuition fee?', 'Price per class?',
    'How much is the monthly amount?', 'Rates for the drawing class?', 'Fees batao', 'What is the cost per month?', 'Payment details please', 'Is the fee affordable?'],
  learn: ['What will my child learn?', 'What do you teach?', 'What is the syllabus?', 'Kya sikhayenge?', 'What will they learn in class?', 'Course details', 'What topics do you cover?',
    'What is the curriculum?', 'Bachcha kya sikhega?', 'What is taught?', 'Programme details?', 'What skills will my kid learn?', 'Syllabus kya hai?', 'Which activities are there?',
    'What lessons do you do?', 'What is in the course?', 'What do children learn here?', 'Curriculm?', 'What will my daughter learn?', 'Learning plan?', 'Kya padhate ho?',
    'What subjects do you teach?', 'Topics this month?', 'What does the program include?', 'What will my son learn?', 'Sikhenge kya?', 'Content of the classes?', 'What is covered?',
    'What do the lessons include?', 'What can my child explore?'],
  age: ['What age group?', 'Can my 5-year-old join?', 'Is it for 4 year olds?', 'Which ages do you take?', 'Umar kitni honi chahiye?', 'What is the age limit?', 'My son is 7 years old, can he come?',
    'Is there an age requirement?', '6 saal ka bachcha aa sakta hai?', 'Minimum age?', 'Age criteria?', 'For what ages?', 'Is it suitable for a 10 yr old?', 'Can older kids join?',
    'Is it okay for toddlers?', 'Umar limit?', 'How old should my child be?', 'Teens allowed?', 'Is 3 years too young?', 'What age do you start from?', 'Kis umar ke bachche?',
    'Maximum age?', 'Age range please', 'Is my 8 yrs daughter eligible by age?', 'Ages for the drawing class?', 'Is there an age bracket?', 'Can a 12-year-old come?', 'Younger kids allowed?',
    'What is the right age?', 'Umr kya chahiye?'],
  seats: ['Seats available?', 'Are seats available?', 'Is there a seat?', 'Any vacancy?', 'Is the batch full?', 'Jagah hai kya?', 'Seat khali hai?', 'Any slots open?', 'Is there space for one more?',
    'Availability?', 'Are there openings?', 'Do you have vacancies?', 'Kya seat hai?', 'Is there room in the class?', 'Seats left?', 'Seat milegi?', 'Any availability next month?',
    'Is it full already?', 'Space hai?', 'Slots available?', 'Vacancy hai kya?', 'Availible?', 'Can I get a slot?', 'Any opening in the batch?', 'Is a seat free?', 'How many seats are there?',
    'Seats khali hain?', 'Is there availability on weekends?', 'Any free slots?', 'Do you have space?'],
  join: ['How do I join?', 'How to join?', 'Is there a trial?', 'Can we try a class first?', 'Demo class milegi?', 'How do I enrol?', 'Admission process?', 'How to register?', 'Can I book a trial?',
    'How do we start?', 'Registration details', 'I want to enroll my child', 'How do I sign up?', 'Dakhila kaise le?', 'Joining process?', 'Can she try once?', 'Is a demo possible?',
    'How to get admission?', 'Admisson?', 'I am interested, what next?', 'How can my son join?', 'Enrolment steps?', 'Trial class?', 'Can we apply?', 'How do I book?', 'Join kaise kare?',
    'Registeration?', 'Want to join', 'Can I enroll today?', 'How can we get started?'],
  where: ['Where are the classes?', 'Where is the venue?', 'Location?', 'Class kahan hai?', 'Which area?', 'Where do you teach?', 'What is the address?', 'Kahan pe hai?', 'Where is it located?',
    'Which place?', 'Venue details', 'Kidhar hai class?', 'Which locality?', 'Which city?', 'Locaton?', 'Where should we come?', 'Where is the centre?', 'Where exactly?', 'Area kaunsa hai?',
    'Is it near Indiranagar?', 'Which part of town?', 'Where is the class held?', 'Center location?', 'Address please', 'Venue kya hai?', 'Where will my child go?', 'What area do you cover?',
    'Pata kya hai?', 'Where is the studio?', 'Where are you based?'],
  bring: ['What to bring?', 'What should we bring?', 'What materials are needed?', 'Kya laana hai?', 'Do we need to carry anything?', 'What supplies?', 'Material list?', 'Kya lana padega?',
    'What equipment is required?', 'Does my child need a kit?', 'Saman kya chahiye?', 'What things to carry?', 'Materals?', 'What should she carry?', 'Any requirements for class?',
    'Do I need to buy anything?', 'What stationery?', 'Kya lao?', 'Things to bring?', 'What does he need for class?', 'Supplies list please', 'Equipment needed?', 'Which materials do we buy?',
    'Do we bring colours?', 'Samaan list?', 'What to carry for the first class?', 'Kit required?', 'Do kids need their own materials?', 'Bring anything?', 'What must we carry?'],
  duration: ['How long is each class?', 'Class duration?', 'How many minutes?', 'Kitni der ki class hai?', 'How long does a session last?', 'Length of class?', 'Is it one hour?', 'How many hours?',
    'Kitne ghante?', 'Duration please', 'How long are the classes?', 'Session length?', 'Is it 45 minutes?', 'How long?', 'Durration?', 'Class kitni der chalti hai?', 'Minutes per class?',
    'Is the class an hour long?', 'Ek ghanta?', 'Total minutes?', 'How long does it take?', 'Length of each session?', 'How many mins?', 'Is it a long class?', 'Ghante kitne?',
    'Duration of each lesson?', 'How long will my child be there?', 'One hour or two hours?', 'Class length?', 'How long is one session?'],
  contact: ['How can I contact you?', 'Phone number?', 'Can I call you?', 'WhatsApp number please', 'Email?', 'How to reach the coach?', 'Contact details', 'Mobile number?', 'Can I message you?',
    'How do I get in touch?', 'Baat kaise kare?', 'Can I speak to the coach?', 'Your number?', 'Mail id?', 'Can we talk?', 'Contct?', 'Call kar sakte hain?', 'How to connect with you?',
    'Number dijiye', 'Phone pe baat?', 'WhatsApp?', 'Can I email?', 'Message kaise kare?', 'Contact number?', 'How to reach you?', 'Can I talk to you?', 'Reach out how?', 'Mobile?',
    'Phone karu?', 'Way to contact?'],
  experience: ['How much experience do you have?', 'Experience?', 'How long have you been teaching?', 'Kitne saal se padha rahe ho?', 'Teaching since when?', 'What is your background?',
    'Are you experienced?', 'Experiance?', 'Years of teaching?', 'Background please', 'How many years teaching?', 'Since when do you teach?', 'Kab se sikha rahe hain?', 'Your experience with kids?',
    'Anubhav kitna hai?', 'Coaching experience?', 'Experience in years?', 'How experienced is the coach?', 'Teaching experience please', 'Prior experience?', 'Kitne saal ka experience?',
    'Coach background?', 'Experienced teacher?', 'Work experience?', 'How many years have you taught?', 'Teaching background?', 'Years teaching drawing?', 'Experience level?',
    'Any experience with young kids?', 'Since which year teaching?'],
  qualification: ['What are your qualifications?', 'Qualification?', 'Are you qualified?', 'Do you have a certificate?', 'What degree do you have?', 'Are you trained?', 'Certification?',
    'Any diploma?', 'Qualifications please', 'Qualifcation?', 'What is your education?', 'Degree?', 'Trained coach?', 'Coach qualification?', 'Certificates?', 'Educational background?',
    'Formal training certificate?', 'Is the coach certified with a certificate?', 'What certifications?', 'Qualified teacher?', 'Diploma in art?', 'Any degree in drawing?',
    'Coach ka qualification?', 'Your qualification?', 'Education details?', 'Teacher qualified?', 'Certificate course?', 'Highest degree?', 'Professional qualification?', 'Any qualifications?'],
  safety: ['Is it safe?', 'Safety measures?', 'What about injuries?', 'Will my child get hurt?', 'Are classes supervised?', 'Supervision?', 'Is it safe for kids?', 'Safety rules?', 'Chot lag sakti hai?',
    'Is there any risk?', 'Is it dangerous?', 'First aid available?', 'Safty?', 'Accident ho to?', 'Is my daughter safe?', 'How do you keep kids safe?', 'Injury risk?', 'Is it risky?',
    'Who supervises?', 'Safe environment?', 'Surakshit hai?', 'Any danger?', 'Are kids supervised?', 'Safety first?', 'Is the place safe?', 'Hurt hone ka dar?', 'Precautions for safety?',
    'Is gymnastics safe?', 'Injuries happen?', 'Secure for children?'],
  mode: ['Do you teach at home?', 'Home tuition?', 'Ghar pe aate ho?', 'Online classes?', 'Is it offline?', 'Do you visit homes?', 'Online or offline?', 'Teaching mode?', 'Ghar aake padhate ho?',
    'Is it on Zoom?', 'Home visits?', 'Online available?', 'Offline only?', 'Video class?', 'Can you come home?', 'Onlin?', 'Mode of class?', 'Virtual classes?', 'Is there an online option?',
    'At home possible?', 'Ghar par class?', 'Home classes?', 'Offline batch?', 'Do you come to our home?', 'In person or online?', 'Class online hai?', 'Home coaching?', 'Visit our home?',
    'Mode kya hai?', 'Is online okay?'],
  change: ['Can I change the batch?', 'Can we switch batches?', 'Batch change possible?', 'Can I shift timing?', 'Batch badal sakte hain?', 'Transfer to another batch?', 'Can we move to the evening batch?',
    'Switch timing?', 'Change of batch?', 'Badalna hai batch', 'Can she shift to Saturday?', 'Change my slot?', 'Can I swap batches?', 'Reschedule to another batch?', 'Move batch?', 'Chang batch?',
    'Batch shift?', 'Can we change timings?', 'Switch to weekend?', 'Transfer batch?', 'Timing badle?', 'Change the class time?', 'Can I move my son to another timing?', 'Batch switch?',
    'Shift to morning?', 'Can we transfer?', 'Change slot please', 'Swap timing?', 'Move to another day?', 'Badle batch?'],
  size: ['How many students in a batch?', 'Batch size?', 'How many kids per class?', 'Kitne bachche hote hain?', 'Group size?', 'Class size?', 'Number of students?', 'How many children in each group?',
    'Strength of the batch?', 'How many learners?', 'Kitne students hain?', 'How many kids are there?', 'Batch strength?', 'Number of kids per batch?', 'How many children per class?',
    'Kitne bacche ek batch mein?', 'Group size please', 'How many students do you take?', 'Size of the class?', 'Number of children?', 'How many learners per batch?', 'Class strength?',
    'How many kids in one batch?', 'Batch me kitne bachche?', 'How many students at once?', 'Number of learners?', 'How many children at a time?', 'Students per batch?', 'Kids per batch how many students?',
    'How many students per group?'],
};

describe('10.05 intent matcher', () => {
  it('knows every intent the composer answers', () => {
    expect([...FAQ_INTENTS].sort()).toEqual(Object.keys(PHRASINGS).sort());
  });
  for (const intent of Object.keys(PHRASINGS) as Intent[]) {
    it(`matches at least 30 distinct phrasings for "${intent}" (English, Hinglish, typos)`, () => {
      const qs = PHRASINGS[intent];
      expect(new Set(qs.map(q => q.toLowerCase())).size).toBeGreaterThanOrEqual(30);
      const wrong = qs.map(q => [q, matchIntent(q)] as const).filter(([, m]) => m !== intent);
      expect(wrong).toEqual([]);
    });
  }
  it('typo tolerance is edit distance 1 on words of 5+ letters only: "change" never reads as "charge", short words need an exact match', () => {
    expect(matchIntent('Can I change the batch?')).toBe('change');
    expect(matchIntent('What do you charge?')).toBe('fees');
    expect(matchIntent('Timmings?')).toBe('time');
    expect(matchIntent('Tymmings?')).toBeNull();          // distance 2
    expect(matchIntent('fee')).toBe('fees');
    expect(matchIntent('fe')).toBeNull();                   // short words are never fuzzy
  });
  it('whole words only: "schedule" inside another word does not count, and stop words alone match nothing', () => {
    expect(matchIntent('rescheduling')).toBeNull();
    expect(matchIntent('what is your')).toBeNull();
    expect(matchIntent('')).toBeNull();
    expect(matchIntent('   ')).toBeNull();
  });
  it('off-topic and questions about the coach as a person are unknown (no guess)', () => {
    for (const q of ['Is there parking?', 'Do you give a refund?', 'Is lunch provided?', 'How old is the coach?', 'What is your age?', 'Is there a school bus pickup?', 'Uniform needed?'])
      expect([q, matchIntent(q)]).toEqual([q, null]);
  });
  it('a fee question that mentions changing is still about fees unless it names a batch or timing', () => {
    expect(matchIntent('Will the fees change next year?')).toBe('fees');
    expect(matchIntent('Can I change batch, is the fee the same?')).toBe('change');
  });
  it('Devanagari input does not throw and unknown script words match nothing', () => {
    expect(matchIntent('कक्षा कब है?')).toBeNull();
  });
});

describe('10.04 default chips', () => {
  it('cover when, fees, what is taught, age, seats and how to join, in that order, each matching its own intent', () => {
    expect(DEFAULT_CHIPS.map(c => c.intent)).toEqual(['time', 'fees', 'learn', 'age', 'seats', 'join']);
    for (const c of DEFAULT_CHIPS) expect(matchIntent(c.label)).toBe(c.intent);
  });
});

describe('10.06 answer composer: templates filled only from published fields', () => {
  it('fills each intent from the published facts', () => {
    expect(answer('time', full).text).toBe('Days: Mon, Wed, Fri. Times: 4:00 PM, 5:00 PM.');
    expect(answer('fees', full).text).toBe('Published fee: ₹1,500 a month.');
    expect(answer('learn', full).text).toBe('Drawing: Lines, shapes and colour through play. This month: Shapes around us, Warm and cool colours.');
    expect(answer('age', full).text).toBe('Age group: 5 to 9 years.');
    expect(answer('seats', full).text).toBe('Ananya says: 2 seats in the 5 PM batch.');
    expect(answer('where', full).text).toBe('Area: Indiranagar, Bengaluru. Mode: In person, small groups.');
    expect(answer('bring', full).text).toBe('A pencil, an eraser and an apron.');
    expect(answer('duration', full).text).toBe('Each class is 60 minutes.');
    expect(answer('experience', full).text).toBe('Experience: Teaching children since 2019.');
    expect(answer('qualification', full).text).toBe('Qualifications: BFA (Painting).');
    expect(answer('mode', full).text).toBe('Teaching mode: In person, small groups.');
    expect(answer('size', full).text).toBe('Ananya says: 2 seats in the 5 PM batch. Batch size isn’t published.');
  });
  it('routes enquiry-type answers to "Express interest" and never shows a contact detail', () => {
    expect(answer('contact', full)).toEqual({ text: 'Contact Ananya with the “Express interest” button on this page. Your details reach Ananya only.', route: 'expressInterest', missing: false });
    expect(answer('join', full)).toEqual({ text: 'Use “Express interest” and mention a trial. Ananya decides and replies.', route: 'expressInterest', missing: false });
    expect(answer('change', full).route).toBe('expressInterest');
  });
  it('a published custom answer (fees, seats, what to bring) replaces the template', () => {
    const f = { ...full, answers: { fees: 'Fees are shared after a short call.', seats: 'Ask me about the 5 PM batch.', bring: 'Just bring a smile.' } };
    expect(answer('fees', f).text).toBe('Fees are shared after a short call.');
    expect(answer('seats', f).text).toBe('Ask me about the 5 PM batch.');
    expect(answer('bring', f).text).toBe('Just bring a smile.');
  });
  it('custom answers for other intents are ignored (contact always routes in-app)', () => {
    const f = { ...full, answers: { contact: 'Call 98450 12345' } as FaqFacts['answers'] };
    expect(answer('contact', f).text).not.toContain('98450');
  });
  it('safety: non-physical subjects say the coach supervises; physical ones follow the safety gate', () => {
    expect(answer('safety', full).text).toBe('Ananya supervises every class. Ask Ananya about anything your child needs.');
    expect(answer('safety', { ...full, physical: true, safetyPassed: false }).text).toContain('safe, ground-level activities');
    expect(answer('safety', { ...full, physical: true, safetyPassed: true }).text).toContain('age and equipment safety rules');
  });
  it('the composer reads nothing but the facts it is given (no draft, no live state): same facts, same answer', () => {
    const a = FAQ_INTENTS.map(i => answer(i, full).text);
    const b = FAQ_INTENTS.map(i => answer(i, JSON.parse(JSON.stringify(full))).text);
    expect(a).toEqual(b);
  });
  it('ask() is matchIntent then answer', () => {
    expect(ask('Fees kitni hai?', full)).toEqual(answer('fees', full));
    expect(ask('Is there parking?', full)).toEqual(answer(null, full));
  });
});

describe('10.07 missing information', () => {
  it('an empty published field says it is missing and offers "Ask the coach"; it never invents a value', () => {
    const cases: [Intent, string][] = [['time', 'class timings'], ['fees', 'fees'], ['age', 'an age group'], ['seats', 'seat information'], ['where', 'a teaching area'],
      ['experience', 'experience'], ['mode', 'a teaching mode'], ['size', 'batch size or seats'], ['duration', 'a class length']];
    for (const [i, what] of cases) expect([i, answer(i, bare)]).toEqual([i, { text: `Ravi hasn’t added ${what} yet. You can ask Ravi using “Ask the coach”.`, route: 'askCoach', missing: true }]);
    expect(answer('qualification', bare)).toEqual({ text: 'Ravi hasn’t listed qualifications. You can ask Ravi using “Ask the coach”.', route: 'askCoach', missing: true });
    expect(answer('learn', bare).text).toBe('Ravi hasn’t added what learners explore yet. You can ask Ravi using “Ask the coach”.');
    expect(answer('bring', bare).missing).toBe(true);
  });
  it('blank strings count as missing', () => {
    expect(answer('fees', { ...bare, feeNote: '   ', answers: { fees: '' } }).missing).toBe(true);
    expect(answer('time', { ...bare, days: [], times: [] }).missing).toBe(true);
  });
  it('an unknown question gets the fixed reply and "Ask the coach"', () => {
    expect(answer(null, full)).toEqual({ text: UNKNOWN_TEXT, route: 'askCoach', missing: true });
    expect(UNKNOWN_TEXT).toBe('I don’t have that information – ask the coach using “Ask the coach” below.');
  });
  it('an unpublished page answers nothing (fail closed)', () => {
    for (const i of [...FAQ_INTENTS, null]) expect(answer(i, { ...full, published: false })).toEqual({ text: NOT_PUBLISHED_TEXT, missing: true });
  });
});

describe('fromSharedPage: facts from the guest RPC (get_shared_coach_page) only', () => {
  it('maps the published snapshot fields; null means not published', () => {
    const f = fromSharedPage({ coach_name: 'Ananya', activity: 'Drawing', about: 'Fun art', age_group: '5-9', area: 'Indiranagar', price_note: '₹1,500 a month' });
    expect(f).toEqual({ published: true, coachName: 'Ananya', subjects: ['Drawing'], ageGroup: '5-9', area: 'Indiranagar', feeNote: '₹1,500 a month', answers: {} });
    expect(fromSharedPage(null).published).toBe(false);
  });
  it('10.08: takes the published custom answers from get_shared_coach_faq (editable intents only, blanks dropped)', () => {
    const row = { coach_name: 'Ananya', activity: 'Drawing', about: '', age_group: '', area: '', price_note: '₹1,500 a month' };
    const f = fromSharedPage(row, { fees: 'Fees after a short call.', seats: '  ', contact: 'Call 98450 12345' } as never);
    expect(f.answers).toEqual({ fees: 'Fees after a short call.' });
    expect(answer('fees', f).text).toBe('Fees after a short call.');
    expect(fromSharedPage(row, null).answers).toEqual({});
  });
  it('ignores any field the guest RPC does not whitelist', () => {
    const f = fromSharedPage({ coach_name: 'Ananya', activity: 'Drawing', about: '', age_group: '', area: '', price_note: '', phone: '9845012345', draft_about: 'x' } as never);
    expect(JSON.stringify(f)).not.toContain('9845012345');
    expect(JSON.stringify(f)).not.toContain('draft');
  });
});

// QA #461 (P137): H1 and the LOW findings. Defence in depth: the engine re-checks every fact with the page validator
// (src/coachpage/validate.ts, W3.0) and refuses a fact that trips it, whatever path built the facts.
describe('QA #461 H1: every fact passes the shared public-text validator before it is said', () => {
  const base: FaqFacts = { published: true, coachName: 'Ananya', subjects: ['Drawing'] };
  it.each([
    ['fees', { feeNote: '९८४५०१२३४५' }], ['fees', { feeNote: 'Call 98450 12345' }], ['fees', { answers: { fees: 'mail me at a@b.in' } }],
    ['seats', { seats: 'DM @ananya.art for seats' }], ['seats', { answers: { seats: 'see www.example.com' } }], ['where', { area: '12 Park Road, near the Metro station' }],
    ['experience', { experience: 'Rated number 1 coach, 5 stars' }], ['qualification', { qualifications: 'Toppers guaranteed' }], ['age', { ageGroup: 'Call 98450 12345' }],
    ['mode', { mode: 'whatsapp me' }], ['bring', { bring: 'Pay at #12, 3rd cross' }], ['bring', { answers: { bring: 'Instagram: ananya_art' } }],
    ['learn', { learn: 'Visit https://example.com' }], ['size', { seats: 'Call 98450 12345' }],
  ] as [Intent, Partial<FaqFacts>][])('%s refuses an unsafe fact %j and offers "Ask the coach"', (intent, extra) => {
    const a = answer(intent, { ...base, ...extra });
    expect(a.missing).toBe(true); expect(a.route).toBe('askCoach');
    for (const v of Object.values(extra).flatMap(x => typeof x === 'string' ? [x] : Object.values(x as object))) expect(a.text).not.toContain(v);
  });
  it('an unsafe roadmap theme or timing is dropped; safe ones stay', () => {
    const f = { ...base, learn: 'Shapes and colour.', themes: ['Shapes around us', 'Call 98450 12345'], days: ['Mon', 'ping @me'], times: ['4:00 PM'] };
    expect(answer('learn', f).text).toBe('Drawing: Shapes and colour. This month: Shapes around us.');
    expect(answer('time', f).text).toBe('Days: Mon. Times: 4:00 PM.');
  });
  it('an unsafe coach name or subject is never echoed', () => {
    const a = answer('fees', { ...base, coachName: 'Call 98450 12345', subjects: ['www.example.com'] });
    expect(a.text).toBe('The coach hasn’t added fees yet. You can ask the coach using “Ask the coach”.');
  });
  it('fromSharedPage drops unsafe fields too', () => {
    const f = fromSharedPage({ coach_name: 'Ananya', activity: 'Drawing', about: '', age_group: 'Call 98450 12345', area: 'Indiranagar', price_note: 'mail a@b.in' }, { fees: '98450 12345' });
    expect(f).toEqual({ published: true, coachName: 'Ananya', subjects: ['Drawing'], area: 'Indiranagar', answers: {} });
  });
});

describe('QA #461 LOW findings', () => {
  it('a very long question is cut to 300 characters before matching (bounded time)', () => {
    const t = performance.now(); expect(matchIntent('fees ' + 'x'.repeat(10000))).toBe('fees'); expect(performance.now() - t).toBeLessThan(20);
    expect(matchIntent('x '.repeat(200) + 'fees')).toBeNull();
  });
  it('a blank coach name reads "The coach … ask the coach"', () => {
    expect(answer('age', { published: true, coachName: '  ', subjects: [] }).text).toBe('The coach hasn’t added an age group yet. You can ask the coach using “Ask the coach”.');
  });
  it('class length outside 5 to 300 minutes or not a whole number is treated as missing', () => {
    for (const m of [1e9, 0, -5, 4, 301, 45.5, Number.NaN]) expect([m, answer('duration', { ...full, durationMinutes: m }).missing]).toEqual([m, true]);
    expect(answer('duration', { ...full, durationMinutes: 300 }).text).toBe('Each class is 300 minutes.');
  });
});

describe('P125 (14 Dec, #450 merged): the FAQ uses THE shared validator only through src/coachpage/index.ts', () => {
  it('no src/faq file imports a private coachpage file (validate.ts, unicodeData.ts) or keeps a local copy', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const bad = readdirSync('src/faq').filter(f => /\.tsx?$/.test(f)).filter(f => /coachpage\/(validate|unicodeData|page)['"]/.test(readFileSync(`src/faq/${f}`, 'utf8')));
    expect(bad).toEqual([]);
  });
});

// QA-DEF-13610: the parent page says a fact only when the question is about nothing else. That must not cost the ordinary ways of asking, Hinglish included.
describe('besides', () => {
  it('an ordinary question about one fact speaks of nothing else', () => {
    for (const k of ['time', 'where', 'age', 'fees', 'seats', 'mode', 'bring', 'duration'] as const) { const asked = PHRASINGS[k].filter(q => matchIntent(q) === k), lost = asked.filter(q => besides(q, k, 'Drawing, Indiranagar').length); expect(lost.length, `${k}: ${lost.join(' | ')}`).toBeLessThanOrEqual(2); }
  });
  it('names what else is asked', () => { expect(besides('Is the studio air conditioned?', 'where')).toEqual(['air', 'conditioned']); expect(besides('What time do you close for holidays?', 'time')).toEqual(['close', 'holidays']); });
});
