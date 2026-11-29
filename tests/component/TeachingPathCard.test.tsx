// Browserless render of the teaching path card views (TP-14, TP-15).
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
import { PathView, StageEditor } from '../../src/teachingpath/TeachingPathCard';
import { approvePath, emptyPath, saveDraft } from '../../src/teachingpath/path';
const text = (h: string) => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const st = [{ name: 'Making friends with clay', when: 'First 1–3 months', acts: ['Roll'], signs: ['Smiles'] }];
const noop = () => {};
describe('teaching path card', () => {
  it('TP-14 empty: invites the coach, and says parents cannot see it yet', () => {
    const t = text(renderToStaticMarkup(<PathView path={emptyPath('b')} onDescribe={noop} onEditDraft={noop} />));
    expect(t).toContain('No teaching path yet'); expect(t).toContain('Describe how you teach'); expect(t).toContain('Only you can see this for now. Parents do not see it yet.');
  });
  it('TP-14 approved version shows its stages and number; an unapproved draft is labelled as not approved', () => {
    const approved = approvePath(saveDraft(emptyPath('b'), st, 's'), new Date('2026-11-29T10:00:00Z'));
    expect(text(renderToStaticMarkup(<PathView path={approved} onDescribe={noop} onEditDraft={noop} />))).toContain('Approved version 1');
    const both = saveDraft(approved, [{ ...st[0], name: 'Newer idea' }], 's'); const t = text(renderToStaticMarkup(<PathView path={both} onDescribe={noop} onEditDraft={noop} />));
    expect(t).toContain('Draft (not approved)'); expect(t).toContain('Making friends with clay');
  });
  it('TP-15 editor shows each stage field, a template-draft notice, and an Approve button', () => {
    const h = renderToStaticMarkup(<StageEditor initial={st} source="Template draft (sample for clay)" busy={false} error="" onChange={noop} onApprove={noop} onCancel={noop} />);
    expect(h).toContain('Making friends with clay'); expect(text(h)).toContain('Template draft'); expect(text(h)).toContain('Approve path'); expect(h).toContain('Stage 1 name');
  });
  it('TP-16 editor offers Add stage and Remove stage; web view warns that closing the tab clears the path', () => {
    const h = renderToStaticMarkup(<StageEditor initial={[...st, ...st]} source="s" busy={false} error="" onChange={noop} onApprove={noop} onCancel={noop} />);
    expect(h).toContain('Add stage'); expect(h).toContain('Remove stage 1');
    expect(text(renderToStaticMarkup(<PathView path={emptyPath('b')} onDescribe={noop} onEditDraft={noop} />))).toContain('closing this browser tab clears it');
  });
});
