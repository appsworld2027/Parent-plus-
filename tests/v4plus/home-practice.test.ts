// W4 (requirements 14.05 Home practice suggestions, 14.08 Parent experience preview). src/learning/homePractice.ts is
// pure and engine-only (no parent UI). Privacy (AGENTS.md A8): per child, approved content only, in the app only, never
// public or WhatsApp. Safety (D-V4P-06): no unsupervised movement at home. Fictional data only.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { addActivityToPlan, buildPlan } from '../../src/teaching';
import { homePractice, homePracticeDraft, parentPreview, type PreviewItem } from '../../src/learning/homePractice';

const drawing = getPack('drawing'); const gym = getPack('gymnastics');
const base = buildPlan({ pack: drawing, minutes: 45, ageBand: '6-8' });
const idea = drawing.activities.find(a => !a.equipment.length) ?? drawing.activities[0];
const withIdea = addActivityToPlan(base, idea, drawing);

describe('homePractice (14.05)', () => {
  it('suggests the easier version of the plan\'s Try This idea, labelled optional', () => {
    expect(homePractice(withIdea, drawing)).toBe(`Optional home practice: ${idea.easier}`);
  });
  it('without an idea in the plan there is no suggestion (nothing invented)', () => {
    expect(homePractice(base, drawing)).toBeNull();
  });
  it('movement packs never suggest home practice (no unsupervised exercise, D-V4P-06)', () => {
    // Every gymnastics template needs open floor space and mats (G+1 gate, lane L4): a mats-only kit gets no plan.
    const g = buildPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: ['open floor space', 'mats'] });
    const sup = gym.activities.find(a => a.supervised)!;
    expect(homePractice(addActivityToPlan(g, sup, gym), gym)).toBeNull();
  });
  it('a plan from another pack gives nothing', () => {
    expect(homePractice(withIdea, getPack('phonetics'))).toBeNull();
  });
});

describe('homePracticeDraft (14.05): a per-child, in-app draft that needs approval', () => {
  it('is addressed to one child, in the app, unapproved', () => {
    expect(homePracticeDraft('child-ria', withIdea, drawing)).toEqual({ childId: 'child-ria', kind: 'homePractice', channel: 'in_app', approved: false, text: `Optional home practice: ${idea.easier}` });
    expect(homePracticeDraft('child-ria', base, drawing)).toBeNull();
    expect(homePracticeDraft('', withIdea, drawing)).toBeNull();
  });
});

describe('parentPreview (14.08): what this parent sees', () => {
  const items: PreviewItem[] = [
    { childId: 'ria', kind: 'feedback', channel: 'in_app', approved: true, text: 'Drew with steady lines.' },
    { childId: 'ria', kind: 'feedback', channel: 'in_app', approved: false, text: 'Draft not approved yet.' },
    { childId: 'kabir', kind: 'feedback', channel: 'in_app', approved: true, text: 'Another child.' },
    { childId: 'ria', kind: 'homePractice', channel: 'in_app', approved: true, text: 'Optional home practice: three circles.' },
    { childId: 'ria', kind: 'feedback', channel: 'whatsapp' as never, approved: true, text: 'Must never show.' },
    { childId: 'ria', kind: 'theme', channel: 'public' as never, approved: true, text: 'Public text.' },
  ];
  it('shows only this child\'s approved, in-app items, in order, under a preview label', () => {
    expect(parentPreview('ria', items, 'connected')).toEqual({ label: 'Preview: what this parent sees', childId: 'ria', connected: true, items: [items[0], items[3]], empty: false });
  });
  it('never includes another child, a draft, WhatsApp or public content', () => {
    const texts = parentPreview('ria', items, 'connected').items.map(i => i.text).join(' ');
    expect(texts).not.toMatch(/Another child|not approved|never show|Public/);
  });
  it('empty state when nothing is approved yet', () => {
    expect(parentPreview('kabir', items.filter(i => i.childId !== 'kabir'), 'connected')).toEqual({ label: 'Preview: what this parent sees', childId: 'kabir', connected: true, items: [], empty: true });
  });
});

describe('parentPreview hardening (P126 LOW on #456)', () => {
  const ok: PreviewItem = { childId: 'ria', kind: 'feedback', channel: 'in_app', approved: true, text: 'Drew with steady lines.' };
  it('a family that is not connected sees nothing (same rule as the V4 families preview)', () => {
    for (const status of ['not_invited', 'invited', 'requested', 'left'] as const) {
      expect(parentPreview('ria', [ok], status)).toEqual({ label: 'Preview: what this parent sees', childId: 'ria', connected: false, items: [], empty: true, message: 'This family is not connected, so they see nothing.' });
    }
  });
  it('null or malformed list entries are skipped, never thrown on', () => {
    const list = [null, undefined, 7, { childId: 'ria' }, ok] as unknown as PreviewItem[];
    expect(() => parentPreview('ria', list, 'connected')).not.toThrow();
    expect(parentPreview('ria', list, 'connected').items).toEqual([ok]);
    expect(parentPreview('ria', null as unknown as PreviewItem[], 'connected').items).toEqual([]);
  });
});

