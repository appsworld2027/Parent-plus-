// P289 (06-CONTENT-LIBRARY section 9, rule 4): each sport's own safety rules. An unsafe item is refused, whatever words it uses
// around the skill; the safe version passes only when age and kit are both known. Fictional data only.
import { describe, expect, it } from 'vitest';
import { gateActivity, packSafetyErrors } from '../../src/curriculum/packs/safety';
import { swimmingWithPool } from '../../src/curriculum/packs/swimming';
import { type AnyPack, type AnyPackCode } from '../../src/curriculum/registry';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses';

const EVERYTHING = ['mats', 'spotter (second adult)', 'open floor space', 'soft ball', 'light bat', 'batting helmet', 'batting pads', 'batting gloves', 'abdominal guard', 'practice net',
  'shallow pool', 'qualified adult at the water', 'racket', 'shuttles', 'soft tennis balls', 'basketball', 'hoop', 'cones', 'small goal', 'mouth guard', 'protective pads', 'headguard'];
const gate = (code: string, text: string, youngestAge?: number, equipment?: string[]) => gateActivity(code, text, { youngestAge, equipment });
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

describe('never offered to any child, whatever the age and kit', () => {
  it.each([
    ['swimming', 'Tread water in the deep end'], ['swimming', 'Swim out of their depth to the rope'], ['swimming', 'Hold your breath and count to twenty'],
    ['swimming', 'Breath-holding contest'], ['swimming', 'Swim one width underwater'], ['swimming', 'Dive from the side'], ['swimming', 'Jump into the pool'], ['swimming', 'Holding the breath for ten counts'],
    ['cricket', 'Practise bouncers at the batter'], ['cricket', 'Short-pitched bowling'], ['cricket', 'Bowl at the body'], ['cricket', 'Bat without a helmet in the nets'],
    ['basketball', 'Dunk on a low hoop'], ['basketball', 'Hang from the rim'],
    ['yoga', 'Hold the breath for eight counts'], ['yoga', 'Kapalbhati rounds'], ['yoga', 'Breath retention'],
    ['martial_arts', 'Practise a choke hold'], ['martial_arts', 'Arm bar on the mats'], ['martial_arts', 'Break a wooden board'], ['martial_arts', 'Nunchaku basics'],
  ])('%s: "%s"', (code, text) => {
    const g = gate(code, text, 17, EVERYTHING);
    expect(g.allowed).toBe(false); expect(g.minAge).toBe(99); expect(g.reason).toMatch(/^Supervise: /); expect(g.alternative).toBeTruthy();
  });
});

describe('the skill waits for age and kit', () => {
  it.each([
    ['cricket', 'Face a hard ball in the nets', 13, ['batting helmet', 'batting pads', 'batting gloves', 'abdominal guard', 'practice net']],
    ['cricket', 'Diving stop in the field', 13, ['mats', 'soft ball']], ['cricket', 'Fast bowling spell', 13, ['soft ball']], ['cricket', 'High catch under a tall throw', 9, ['soft ball']],
    ['cricket', 'Batting off a cone', 6, ['light bat', 'soft ball']],
    ['swimming', 'Star float with a helper', 6, ['shallow pool', 'qualified adult at the water']], ['swimming', 'Backstroke lengths', 6, ['shallow pool', 'qualified adult at the water']],
    ['swimming', 'Blow bubbles', 6, ['shallow pool', 'qualified adult at the water']], ['swimming', 'Race to the rope', 9, ['shallow pool', 'qualified adult at the water']],
    ['badminton', 'Smash to the back line', 9, ['racket', 'shuttles']], ['badminton', 'Jump smash', 13, ['racket', 'shuttles']], ['badminton', 'Net kill', 9, ['racket', 'shuttles']],
    ['tennis', 'Rally with standard balls', 13, ['racket']], ['tennis', 'Overhead serve', 9, ['racket', 'soft tennis balls']],
    ['basketball', 'Lay-up from the right', 9, ['basketball', 'hoop']], ['basketball', 'Full-court game', 13, ['basketball', 'hoop']], ['basketball', 'Boxing out for the ball', 13, ['basketball', 'hoop']],
    ['yoga', 'Shoulder stand', 13, ['mats', 'spotter (second adult)']], ['yoga', 'Crow pose', 13, ['mats', 'spotter (second adult)']],
  ])('%s: "%s" is %i+', (code, text, age, kit) => {
    expect(gate(code, text).allowed).toBe(false);
    expect(gate(code, text, age - 1, kit).allowed).toBe(false);
    for (const item of kit) expect(gate(code, text, age, kit.filter(k => k !== item)).allowed, `without ${item}`).toBe(false);
    expect(gate(code, text, age, kit)).toMatchObject({ allowed: true, minAge: age });
  });
});

describe('everyday words are not mistaken for a risky skill', () => {
  it.each([['swimming', 'Water break, then slow stretches on land'], ['swimming', 'Stretch like a star on the mat'], ['cricket', 'Step and throw underarm to a partner'], ['basketball', 'Bounce the ball and keep your eyes up'],
    ['badminton', 'Drop the shuttle and catch it on the hand'], ['yoga', 'Breathe in and out gently'], ['tennis', 'Split step and side-shuffle on the line']])('%s: "%s"', (code, text) => {
    expect(gate(code, text)).toMatchObject({ allowed: true, minAge: 0 });
  });
});

describe('an unsafe item stops the whole course from loading', () => {
  const load = async (code: AnyPackCode) => clone(code === 'swimming' ? swimmingWithPool : await PACK_LOADERS[code]!()) as AnyPack;
  it('swimming: a pool item without a qualified adult at the water is refused, even when its words sound harmless', async () => {
    const p = await load('swimming'); const a = p.activities.find(x => x.equipment.includes('shallow pool'))!;
    a.title = 'Follow the leader'; a.objective = 'Move together.'; a.preparation = ['Coach watches.']; a.steps = ['Follow the coach.']; a.easier = 'Go slowly.'; a.harder = 'Go on.';
    a.equipment = ['shallow pool'];
    expect(packSafetyErrors(p).join(' ')).toMatch(/shallow pool needs qualified adult at the water/);
  });
  it('swimming: deep water in a harder version is refused', async () => {
    const p = await load('swimming'); p.activities[0].harder = 'Try it in deep water.';
    expect(packSafetyErrors(p).join(' ')).toMatch(/Deep water/);
  });
  it('cricket: a hard ball for 9 to 12 is refused', async () => {
    const p = await load('cricket'); p.activities[0].steps = ['Throw a hard ball to a partner.'];
    expect(packSafetyErrors(p).join(' ')).toMatch(/Hard ball.*age 13/);
  });
  it('a hoop, a racket or a bat never appears in words without being listed as kit', async () => {
    const p = await load('badminton'); const a = p.activities.find(x => !x.equipment.includes('racket'))!; a.steps = [...a.steps, 'Now use a racket.'];
    expect(packSafetyErrors(p).join(' ')).toMatch(/racket/);
  });
});
