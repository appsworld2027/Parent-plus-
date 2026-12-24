// V6-R-48: a founder's published wording is what a coach reads from the first screen on: Welcome, Create account, the password pages and setup.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaInsetsContext: R.createContext(null) }; });
import { readFileSync } from 'node:fs';
import { AccountForm } from '../../src/auth/AccountForm';
import { PasswordForm } from '../../src/auth/PasswordForm';
import { SetupV6 } from '../../src/onboarding/SetupV6';
import { Welcome } from '../../src/onboarding/Welcome';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { LookProvider, NOBODY } from '../../src/ui/v6/look';

const no = () => undefined;
const shown = (screen: React.ReactNode, copy?: Record<string, string>) => renderToStaticMarkup(<FeedbackProvider><LookProvider coach={NOBODY} saved={{}} change={no} release={copy ? { version: 7, copy } : null}>{screen}</LookProvider></FeedbackProvider>);
const account = { mode: 'signup', email: '', password: '', confirm: '', onEmail: no, onPassword: no, onConfirm: no, errors: {}, failure: '', message: '', busy: false, google: false, reveal: false, onReveal: no, onRevealPressIn: no, onFieldBlur: no, onSubmit: no, onGoogle: no, onSwitch: no, onForgot: no, onParent: no } as const;
const setup = { v: { role: 'teacher', owner: '', callName: '', gender: '', expertise: ['drawing'], otherSubject: '', iso: 'IN', phone: '', academy: '' } as never, set: no, errors: {}, touch: no, busy: false, onPickSubject: () => true, suggestions: [], link: { client: null, linkedName: null, onLinked: no }, onBack: no, onNext: no };
const SCREENS: [string, string, string, React.ReactNode][] = [
  ['Welcome', 'common.get-started', 'Get started', <Welcome onStart={no} onSignIn={no} />],
  ['Create account', 'auth.create-your-account', 'Create your account', <AccountForm {...account} />],
  ['Reset password', 'auth.send-recovery-email', 'Send recovery email', <PasswordForm page="recover" email="" onEmail={no} onSend={no} onBack={no} canEnterCode={false} codeOpen={false} onOpenCode={no} code="" onCode={no} onVerify={no} failure="" message="" busy={false} />],
  ['Your profile', 'common.your-profile', 'Your profile', <SetupV6 step="profile" {...setup} />],
  ['Name your academy', 'b_academy.name-your-academy', 'Name your academy', <SetupV6 step="academy" {...setup} />],
];
describe('wording the founders published', () => {
  for (const [name, key, ours, screen] of SCREENS) it(`is read on ${name}; without any, the shipped line stays`, () => {
    expect(shown(screen)).toContain(ours);
    const now = shown(screen, { [`app|${key}`]: 'Words of the founders' }); expect(now).toContain('Words of the founders');
  });
  it('the Admin page no longer says that the app does not read it', () => { expect(readFileSync('public/admin/copy.js', 'utf8')).toMatch(/CONNECTED = true;/); });
});
