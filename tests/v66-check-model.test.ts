// V6.6-CHG-34: what Save asks for, and what it sends. Fictional names only.
import { describe, expect, it } from 'vitest';
import { shipped } from '../src/library';
import type { Around, CheckValues, Point, Taken } from '../src/v6/record/check/types';
import { choosePurpose, keepsSound, missing, nameOf, purposesFor, renewed, saveRequest, startValues, tapSkill, toggleNone, toggleWho, useSaid, visible } from '../src/v6/record/check/model';

const KIDS = [{ id: 'k1', name: 'Aarav', shown: 'Aarav' }, { id: 'k2', name: 'Mira S', shown: 'Mira S' }, { id: 'k3', name: 'Mira K', shown: 'Mira K' }];
const ROHAN = { id: 'k4', name: 'Rohan', shown: 'Rohan' };
const ACT = { key: 'lib:drawing:dr-one:0', name: 'Shapes to characters' };
const around = (more: Partial<Around> = {}): Around => ({ class: { sessionId: 's1', batchId: 'b1', name: 'Beginners', startsAt: '2026-12-21T10:30:00Z', reviewed: false }, kids: KIDS, activities: [ACT], skills: ['Colour use', 'Confidence'], pack: 'drawing', fromReview: false, ...more });
const blob = new Blob(['x']);
const taken = (mode: Taken['mode'], more: Partial<Taken> = {}): Taken => ({ id: 'c1', mode, blob: mode === 'text' ? null : blob, uri: mode === 'photo' || mode === 'video' ? 'blob:1' : null, sound: mode === 'photo' || mode === 'text' ? null : blob, seconds: mode === 'photo' || mode === 'text' ? null : 12, fromFile: false, ...more });
const values = (more: Partial<CheckValues> = {}): CheckValues => ({ ...startValues(taken('photo'), around(), {}), purpose: 'class', ...more });
const point = (more: Partial<Point> = {}): Point => ({ id: 'p1', body: 'The cone gave a clear place to stop', source: 'ai_saw', at: 6, quote: '', student: null, skills: [], on: true, edited: false, safety: null, ...more });
const agreed = () => 'yes' as const;
const why = (v: CheckValues, t: Taken, a = around(), more: Partial<Parameters<typeof missing>[3]> = {}) => missing(v, t, a, { writing: false, changing: false, agreement: agreed, share: null, ...more });
let n = 0; const ids = () => `id${++n}`;
const request = (v: CheckValues, t: Taken, a = around()) => { n = 0; return saveRequest(v, t, a, { academy: 'a1', t: shipped, everyone: [...KIDS, ROHAN], newId: ids }); };

describe('where it starts', () => {
  it('a class is chosen already; a voice recording or words of a class without a review start as its review', () => {
    expect(startValues(taken('photo'), around(), {}).purpose).toBe('class'); expect(startValues(taken('audio'), around(), {}).purpose).toBe('review'); expect(startValues(taken('text'), around(), {}).purpose).toBe('class');
    expect(startValues(taken('audio'), around({ class: { ...around().class!, reviewed: true } }), {}).purpose).toBe('class'); expect(startValues(taken('audio'), around({ fromReview: true }), {}).purpose).toBe('class');
  });
  it('without a class it is for Others, and only what is possible is offered', () => {
    expect(startValues(taken('audio'), around({ class: null }), {}).purpose).toBe('keep'); expect(purposesFor(around({ class: null, kids: [] }))).toEqual(['me', 'keep']); expect(purposesFor(around())).toEqual(['class', 'me', 'student', 'keep']); expect(purposesFor(around({ fromReview: true }))).toEqual(['class', 'student']);
  });
  it('what the screen that opened it knew is filled in, and the browser’s words', () => {
    const v = startValues(taken('video', { said: 'Arms out', words: 'mine' }), around(), { activity: ACT, studentIds: ['k2', 'gone'], purpose: 'student' }); expect(v).toMatchObject({ purpose: 'student', activity: ACT, who: ['k2'], said: 'Arms out', words: 'mine', share: null, keep: null, agreed: false });
  });
  it('choosing Class for a voice recording means its review, and coming back to it keeps the coach’s switch', () => {
    expect(choosePurpose(values({ purpose: 'me' }), 'class', taken('audio'), around()).purpose).toBe('review'); expect(choosePurpose(values({ purpose: 'class' }), 'class', taken('audio'), around()).purpose).toBe('class');
    expect(choosePurpose(values({ purpose: 'class', none: true }), 'student', taken('photo'), around()).none).toBe(true); expect(choosePurpose(values({ purpose: 'class', none: true }), 'student', taken('audio'), around()).none).toBe(false);
  });
  it('a child or no child, never both; another child takes the skills away', () => {
    const v = toggleWho(values({ none: true, skills: [{ skill: 'Confidence', value: 'up' }] }), 'k1'); expect(v).toMatchObject({ who: ['k1'], none: false, skills: [] }); expect(toggleNone(v)).toMatchObject({ who: [], none: true }); expect(toggleWho(v, 'k1').who).toEqual([]);
    expect(toggleWho({ ...v, share: { caption: 'x' } }, 'k2').share).toBeNull();
  });
  it('a skill: going well, needs practice, nothing', () => { const one = tapSkill([], 'Confidence'), two = tapSkill(one, 'Confidence'); expect(one).toEqual([{ skill: 'Confidence', value: 'up' }]); expect(two).toEqual([{ skill: 'Confidence', value: 'work' }]); expect(tapSkill(two, 'Confidence')).toEqual([]); });
});

describe('Save says what is missing', () => {
  it('asks for one thing at a time, in V6’s order', () => {
    const t = taken('photo'); expect(why(values({ purpose: '' }), t)).toBe('check.why-purpose'); expect(why(values({ purpose: 'student' }), t)).toBe('check.why-student'); expect(why(values(), t)).toBe('check.why-seen');
    expect(why(values({ who: ['k1'] }), t)).toBe('check.why-words'); expect(why(values({ who: ['k1'], words: ' ' }), t)).toBe('check.why-words'); expect(why(values({ who: ['k1'], words: 'Balanced' }), t)).toBeNull(); expect(why(values({ none: true, words: 'Balanced' }), t)).toBeNull();
  });
  it('a child whose parent has not agreed, or whose answer is not known: never with this child, whatever it is for', () => {
    for (const purpose of ['class', 'student', 'me', 'keep'] as const) for (const answer of ['no', 'unknown'] as const) for (const mode of ['photo', 'video'] as const)
      expect(why(values({ purpose, who: ['k1', 'k2'], words: 'Balanced', agreed: true }), taken(mode), around(), { agreement: id => (id === 'k2' ? answer : 'yes') })).toBe('check.why-not-agreed');
    expect(why(values({ purpose: 'student', who: ['k2'], words: 'Balanced' }), taken('text'), around(), { agreement: () => 'no' })).toBeNull(); // the coach writes instead
  });
  it('a ticked key point or a skill of the one child is enough; an idea nobody added is not', () => {
    const v = values({ none: true, keep: false }); expect(why({ ...v, points: [point()] }, taken('video'))).toBeNull(); expect(why({ ...v, points: [point({ on: false })] }, taken('video'))).toBe('check.why-words'); expect(why({ ...v, points: [point({ body: ' ' })] }, taken('video'))).toBe('check.why-words');
    expect(why(values({ who: ['k1'], skills: [{ skill: 'Confidence', value: 'up' }] }), taken('photo'))).toBeNull(); expect(why(values({ purpose: 'me', who: ['k1'], skills: [{ skill: 'Confidence', value: 'up' }] }), taken('photo'))).toBe('check.why-words');
  });
  it('a sound that stays is enough by itself, after the agreement was confirmed; a video without a child needs none', () => {
    const v = values({ purpose: 'keep' }); expect(keepsSound(v, taken('audio'))).toBe(true); expect(why(v, taken('audio'))).toBe('check.why-heard'); expect(why({ ...v, agreed: true }, taken('audio'))).toBeNull(); expect(why({ ...v, keep: false }, taken('audio'))).toBe('check.why-words-or-original');
    expect(why(values({ purpose: 'class', none: true }), taken('video'))).toBeNull(); expect(why(values({ purpose: 'class', who: ['k1'], words: 'x' }), taken('video'))).toBe('check.why-heard');
  });
  it('waits for AI and for a point that is being changed; lane G adds its own', () => {
    const v = values({ none: true, words: 'x' }), t = taken('photo'); expect(why(v, t, around(), { writing: true, changing: true })).toBe('check.why-writing'); expect(why(v, t, around(), { changing: true })).toBe('check.why-changing'); expect(why(v, t, around(), { share: 'check.why-purpose' })).toBe('check.why-purpose');
  });
  it('a class review can be prepared from the sound alone, or from words', () => { const v = values({ purpose: 'review' }); expect(why(v, taken('audio'))).toBeNull(); expect(why(v, taken('text'))).toBe('check.why-your-words'); expect(why(v, taken('audio', { sound: null, blob: null, lost: true }))).toBe('check.why-your-words'); });
  it('a lost original is not there: no child is asked for, and no sound can stay', () => { const t = taken('video', { blob: null, uri: null, sound: null, lost: true }); expect(visible(t)).toBe(false); expect(keepsSound(values({ keep: true }), t)).toBe(false); expect(why(values({ words: 'x' }), t)).toBeNull(); });
});

describe('what the sound does', () => {
  it('off for a class recording until the coach says so, on for a video and for Others, never for a photo or words', () => {
    expect(keepsSound(values(), taken('audio'))).toBe(false); expect(keepsSound(values({ keep: true }), taken('audio'))).toBe(true); expect(keepsSound(values(), taken('video'))).toBe(true); expect(keepsSound(values({ purpose: 'keep' }), taken('file'))).toBe(true);
    expect(keepsSound(values({ keep: true }), taken('photo'))).toBe(false); expect(keepsSound(values({ keep: true }), taken('text'))).toBe(false); expect(keepsSound(values({ keep: true }), taken('video', { sound: null }))).toBe(false); expect(keepsSound(values({ keep: true, purpose: 'review' }), taken('audio'))).toBe(false);
  });
});

describe('what is saved', () => {
  it('a name when the coach gives none: the activity with the child, or the kind of recording', () => {
    expect(nameOf(values({ activity: ACT, who: ['k2'] }), taken('photo'), around(), shipped)).toBe('Shapes to characters with Mira S'); expect(nameOf(values({ activity: ACT, who: ['k1', 'k2'] }), taken('photo'), around(), shipped)).toBe('Shapes to characters'); expect(nameOf(values(), taken('video'), around(), shipped)).toBe('Video, Beginners');
    expect(nameOf(values({ purpose: 'student', who: ['k1'] }), taken('text'), around(), shipped)).toBe('Note about Aarav'); expect(nameOf(values({ purpose: 'keep', activity: ACT }), taken('audio'), around(), shipped)).toBe('Audio'); expect(nameOf(values({ title: ' First try ' }), taken('audio'), around(), shipped)).toBe('First try');
    expect(nameOf(values({ activity: { key: 'own:x', name: 'x'.repeat(120) } }), taken('photo'), around(), shipped)).toHaveLength(80);
  });
  it('words about the class are one line of the class, with the activity', () => {
    const r = request(values({ none: true, activity: ACT, words: 'the circle worked at once' }), taken('photo'));
    expect(r.capture).toEqual({ id: 'c1', academy: 'a1', session: 's1', students: [], mode: 'photo', purpose: 'class', title: 'Shapes to characters', words: 'the circle worked at once', points: [], seconds: null, activity_key: ACT.key, activity_name: ACT.name, has_sound: false, from_file: false, with_ai: false });
    expect(r.lines).toEqual([{ id: 'id1', section: 'class', student: null, activity_key: ACT.key, activity_name: ACT.name, worked: null, body: 'The circle worked at once', source: 'moment', quote: 'the circle worked at once', at_seconds: null, edited: false, safety: null }]); expect(r.skills).toEqual([]); expect(r.reflections).toEqual([]);
  });
  it('words about two children are a line for each, and never the other one’s name; what was said stays as said', () => {
    const r = request(values({ purpose: 'student', who: ['k1', 'k4'], words: 'Aarav helped Rohan up' }), taken('photo'), around({ kids: [...KIDS, ROHAN] })); expect(r.capture.students).toEqual(['k1', 'k4']);
    expect(r.lines.map(l => [l.section, l.student, l.body, l.quote])).toEqual([['student', 'k1', 'Aarav helped a classmate up', 'Aarav helped Rohan up'], ['student', 'k4', 'A classmate helped Rohan up', 'Aarav helped Rohan up']]);
  });
  it('the coach’s tap on a skill goes with the child’s line, or makes one', () => {
    const tapped = [{ skill: 'Confidence', value: 'up' as const }, { skill: 'Colour use', value: 'work' as const }], one = request(values({ who: ['k1'], activity: ACT, skills: tapped }), taken('photo'));
    expect(one.lines.map(l => [l.section, l.student, l.body, l.source])).toEqual([['student', 'k1', 'Shapes to characters: confidence going well, colour use needs practice', 'tapped']]); expect(one.skills).toEqual(tapped.map(s => ({ note: 'id1', pack: 'drawing', ...s })));
    const two = request(values({ purpose: 'student', who: ['k1'], words: 'Drew it alone', skills: tapped }), taken('photo')); expect(two.lines).toHaveLength(1); expect(two.skills.map(s => s.note)).toEqual(['id1', 'id1']);
    const three = request(values({ who: ['k1'], words: 'We all drew', skills: tapped }), taken('photo')); expect(three.lines.map(l => l.section)).toEqual(['student', 'class']);
  });
  it('ticked key points become lines with their source, second and words; ideas go to the next class; the rest is left out', () => {
    const v = values({ who: ['k2'], activity: ACT, words: '0:02 The easel is set up.', aiWords: '0:02 The easel is set up.', progress: true, points: [point({ student: 'k2', body: 'She stopped at the cone', skills: [{ skill: 'Confidence', value: 'up' }] }), point({ id: 'p2', source: 'ai_heard', at: null, quote: 'One step, then stop', body: 'You gave short cues' }), point({ id: 'p3', source: 'ai_idea', at: null, quote: 'She stopped at the cone', body: 'Use the cone again' }), point({ id: 'p4', on: false }), point({ id: 'p5', body: '  ' })] });
    const r = request(v, taken('video')); expect(r.capture.points).toEqual([{ body: 'She stopped at the cone', source: 'ai_saw', quote: null, at_seconds: 6 }, { body: 'You gave short cues', source: 'ai_heard', quote: 'One step, then stop', at_seconds: null }, { body: 'Use the cone again', source: 'ai_idea', quote: 'She stopped at the cone', at_seconds: null }]);
    expect(r.lines.map(l => [l.section, l.student, l.source, l.at_seconds, l.quote, l.activity_key])).toEqual([['student', 'k2', 'ai_saw', 6, null, ACT.key], ['class', null, 'ai_heard', null, 'One step, then stop', ACT.key], ['next', null, 'ai_idea', null, 'She stopped at the cone', null]]); expect(r.skills).toEqual([{ note: 'id1', pack: 'drawing', skill: 'Confidence', value: 'up' }]);
    expect(request({ ...v, progress: false }, taken('video')).skills).toEqual([]);
  });
  it('what AI wrote is never saved as the coach’s own words', () => {
    const ai = '0:02 The easel is set up.\n0:06 The shapes meet.', r = request(values({ none: true, words: `Good start\n${ai}`, aiWords: ai }), taken('video')); expect(r.capture.with_ai).toBe(true); expect(r.lines.map(l => [l.source, l.body, l.quote, l.edited])).toEqual([['moment', 'Good start', 'Good start', false], ['ai_saw', 'The easel is set up. The shapes meet.', null, false]]);
    expect(request(values({ none: true, words: '0:02 The easel is up.', aiWords: ai }), taken('video')).lines.map(l => [l.source, l.edited])).toEqual([['ai_saw', true]]);
  });
  it('words taken over from "What was said" are marked said, the coach’s own beside them stay their own (15161)', () => {
    const said = 'Three shapes, one picture. Good, now add the ground.', of = (v: Partial<CheckValues>) => useSaid(values({ none: true, said, ...v })), marks = (v: CheckValues) => request(v, taken('video')).lines.map(l => [l.source, l.body, l.edited]);
    expect(of({ words: 'My own thought' }).words).toBe(`My own thought\n${said}`); expect(marks(of({ words: 'My own thought' }))).toEqual([['moment', 'My own thought', false], ['said', said, false]]);
    const typed = of({}); expect(marks({ ...typed, words: `${typed.words} They all smiled` })).toEqual([['moment', 'They all smiled', false], ['said', said, false]]);
    // Changed after it was taken over: still not the coach's own observation.
    expect(marks({ ...typed, words: 'Three shapes, one big picture. They all smiled' })).toEqual([['said', 'Three shapes, one big picture.', true], ['moment', 'They all smiled', false]]);
    const ai = '0:02 The easel is set up.'; expect(marks({ ...of({ words: ai, aiWords: ai }) }).map(m => m[0])).toEqual(['said', 'ai_saw']);
    expect(request({ ...of({}), purpose: 'me' }, taken('video')).reflections.map(r => r.source)).toEqual(['said']); expect(request({ ...of({ who: ['k1'], none: false }), purpose: 'student' }, taken('video')).lines.map(l => l.source)).toEqual(['said']);
  });
  it('what was said in the video is not sent, in no field', () => { const r = request(values({ none: true, words: 'Good', said: 'a secret sentence of the video' }), taken('video')); expect(JSON.stringify(r)).not.toContain('secret'); });
  it('My teaching: only the coach’s own lines, no child, and an idea waits for the next class only where there is one', () => {
    const v = values({ purpose: 'me', who: ['k1'], activity: ACT, words: 'I explained for too long', skills: [{ skill: 'Confidence', value: 'up' }] }), r = request(v, taken('photo')); expect(r.capture).toMatchObject({ purpose: 'me', session: 's1', students: [], activity_key: null, activity_name: null }); expect(r.lines).toEqual([]); expect(r.skills).toEqual([]);
    expect(r.reflections).toEqual([{ id: 'id1', body: 'I explained for too long', theme: 'Explaining for too long', source: 'moment', quote: 'I explained for too long', at_seconds: null }]);
    const p = { ...v, points: [point(), point({ id: 'p2', source: 'ai_idea', quote: 'x' })] }; expect(request(p, taken('video')).lines.map(l => l.section)).toEqual(['next']); expect(request(p, taken('video'), around({ class: null })).lines).toEqual([]); expect(request(p, taken('video'), around({ class: null })).capture.session).toBeNull();
  });
  it('Others is linked to nothing', () => { const r = request(values({ purpose: 'keep', who: ['k1'], activity: ACT, words: 'A thought' }), taken('photo')); expect(r.capture).toMatchObject({ purpose: 'keep', session: null, students: [], activity_key: null }); expect([r.lines, r.skills, r.reflections]).toEqual([[], [], []]); });
  it('about a child without a class: the recording knows the child, and there is no line', () => { const r = request(values({ purpose: 'student', who: ['k1'], words: 'Drew at home' }), taken('text'), around({ class: null })); expect(r.capture).toMatchObject({ purpose: 'student', session: null, students: ['k1'] }); expect(r.lines).toEqual([]); });
  it('long words are cut between sentences into lines the database takes; nothing is lost', () => {
    const words = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} about the class.`).join(' '), r = request(values({ none: true, words }), taken('text')); expect(r.lines.length).toBeGreaterThan(3); expect(r.lines.every(l => [...l.body].length <= 500 && [...(l.quote ?? '')].length <= 500)).toBe(true); expect(r.lines.map(l => l.quote).join(' ')).toBe(words); expect(r.capture.words).toBe(words);
  });
  it('a sentence with a safety word is marked, for the coach only', () => { const r = request(values({ none: true, words: 'He was crying at the end' }), taken('text')); expect(r.lines[0].safety).toBe('distress'); const kick = (words: string) => request(values({ none: true, words }), taken('text')).lines[0].safety; expect(kick('We kicked the ball into the goal')).toBeNull(); expect(kick('Rohan kicked the ball at him')).toBe('harm'); });
  it('a kept sound is only a mark; seconds are whole; a lost video is a note', () => {
    expect(request(values({ purpose: 'keep', agreed: true }), taken('audio', { seconds: 12.7 })).capture).toMatchObject({ has_sound: true, seconds: 12 }); expect(request(values({ words: 'x', who: ['k1'], purpose: 'student' }), taken('video', { blob: null, uri: null, sound: null, lost: true })).capture).toMatchObject({ mode: 'text', has_sound: false, seconds: null });
  });
});

describe('the server’s answer comes after the page was opened with what Home knows', () => {
  const v0 = startValues(taken('audio'), around(), {}), was = JSON.stringify(v0), again = (v: CheckValues, a: Around, t = taken('audio'), started: string | null = was, remembered = true) => renewed(v, started, t, a, {}, { session: 's1', remembered });
  it('nothing touched yet: as if it had been known from the start', () => { expect(again(v0, around({ class: { ...around().class!, reviewed: true } })).purpose).toBe('class'); expect(again(v0, around({ class: null })).purpose).toBe('keep'); });
  it('nothing changed for what the coach chose: the very same answers', () => { const v = { ...v0, words: 'Mine', who: ['k1'], activity: ACT }; expect(again(v, around({ activities: [] }))).toBe(v); expect(again(v, around({ class: { ...around().class!, reviewed: true } }))).toBe(v); });
  it('the memory says only now that the class has its review: a recording that began as one, by itself, is about the class; a review the coach asked for later stays', () => { const v = { ...v0, words: 'Mine' }, done = around({ class: { ...around().class!, reviewed: true } }); expect(v.purpose).toBe('review'); expect(again(v, done, taken('audio'), was, false)).toEqual({ ...v, purpose: 'class' }); expect(again(v, done)).toBe(v); expect(again(v, around(), taken('audio'), was, false)).toBe(v); });
  it('a child on a break is taken off, with what was said of that child alone; the words stay', () => {
    const v = { ...v0, purpose: 'student' as const, words: 'Mine', who: ['k1'], skills: [{ skill: 'Confidence', value: 'up' as const }], share: { on: 1 }, points: [point({ student: 'k1', skills: [{ skill: 'Confidence', value: 'up' }] })] }, next = again(v, around({ kids: KIDS.slice(1) }));
    expect(next).toMatchObject({ purpose: 'student', words: 'Mine', who: [], skills: [], share: null, points: [{ student: null, skills: [] }] }); expect(why(next, taken('text'), around({ kids: KIDS.slice(1) }))).toBe('check.why-student'); expect(again({ ...v, who: ['k1', 'k2'] }, around({ kids: KIDS.slice(1) })).who).toEqual(['k2']);
  });
  it('the class is another one, or none: its activity, skills and children go, the words and the title stay', () => {
    const v = { ...v0, purpose: 'class' as const, words: 'Mine', title: 'T', activity: ACT, who: ['k1', 'k2'], skills: [{ skill: 'Confidence', value: 'up' as const }] }; expect(again(v, around({ class: { ...around().class!, sessionId: 's2' }, kids: [ROHAN], activities: [], skills: [] }))).toMatchObject({ purpose: 'class', words: 'Mine', title: 'T', activity: null, who: [], skills: [] });
    expect(again(v, around({ class: null, activities: [], skills: [] }))).toMatchObject({ purpose: 'keep', words: 'Mine', activity: null });
  });
  it('a parent’s answer that is still on its way is neither yes nor no: Save waits for it last', () => { const more = { agreement: () => 'asking' as const }; expect(why(values({ who: ['k1'] }), taken('photo'), around(), more)).toBe('check.why-words'); expect(why(values({ who: ['k1'], words: 'x' }), taken('photo'), around(), more)).toBe('check.finding-class'); });
});
