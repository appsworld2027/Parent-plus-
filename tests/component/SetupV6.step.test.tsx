// V6-SCR-12: the invited coach reuses Your profile as step 3 (the prototype's `profile(next, 3)`), so the step can be set from outside.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SetupV6 } from '../../src/onboarding/SetupV6';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';

vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaInsetsContext: R.createContext(null) }; });
const render = (at?: number) => renderToStaticMarkup(<FeedbackProvider><SetupV6 step="profile" at={at} v={{ role: 'teacher', owner: 'Ananya', callName: '', gender: '', expertise: ['drawing'], otherSubject: '', iso: 'IN', phone: '', academy: '', finish: '' }}
  set={() => {}} errors={{}} touch={() => {}} busy={false} onPickSubject={() => true} suggestions={[]} link={{ client: null, linkedName: null, onLinked: () => {} }} onBack={() => {}} onNext={() => {}} /></FeedbackProvider>);
describe('the progress bar of Your profile', () => {
  it('is step 1 of the coach’s own setup unless told otherwise', () => { expect(render()).toContain('Step 1 of 3'); });
  it('shows the step it is given', () => { expect(render(3)).toContain('Step 3 of 3'); });
});
