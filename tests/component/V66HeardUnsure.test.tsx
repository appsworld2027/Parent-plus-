// @vitest-environment happy-dom
// Words that only one of two listeners heard stand on their line, for the coach (P380).
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { LookPreview } from '../../src/ui/v6/look';
import { CheckLines } from '../../src/v6/review/CheckLines';
import { newDraft, plainLine, type DraftFacts } from '../../src/v6/review/draft';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const facts = { children: [], everyone: [], activities: [], done: [], skills: [], pack: 'x', topic: null, course: null, month: null, week: null, lesson: null } as unknown as DraftFacts;
const shown = async (o: object) => {
  const host = document.body.appendChild(document.createElement('div')), root = createRoot(host), d = { ...newDraft({ session: 's', batch: 'b', name: 'Saplings', startsAt: '2026-12-21T10:30:00Z', endsAt: '2026-12-21T11:30:00Z' }), step: 'review' as const, words: 'Good beam walk', lines: [plainLine({ section: 'class', source: 'said', text: 'Good beam walk', quote: 'Good beam walk', from: 0, ...o })] };
  await act(async () => { root.render(<LookPreview><CheckLines draft={d} facts={facts} away={new Set()} editing="" onEditing={() => undefined} onChange={() => undefined} onSortAgain={() => undefined} /></LookPreview>); }); const text = host.textContent ?? ''; await act(async () => { root.unmount(); }); host.remove(); return text;
};
it('says which words were heard unclearly', async () => { expect(await shown({ unsure: ['beam', 'walk'] })).toContain('Heard unclearly: beam, walk. Please check this line.'); });
it('says why a line waits for a tick', async () => { expect(await shown({ unsure: ['Good', 'beam', 'walk'], on: false })).toContain('Tick it only if it is right.'); });
it('says nothing when both heard it, or the coach has changed the line', async () => { expect(await shown({})).not.toContain('unclearly'); expect(await shown({ unsure: ['beam'], edited: true })).not.toContain('unclearly'); });
