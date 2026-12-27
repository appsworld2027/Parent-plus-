// A note the database refuses because it names another child says so, also on the earlier screen (QA-DEF-13770). Fictional names only.
import { expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { observationFailure } from '../src/observations/service';

it('a note that names another child: the true reason, and the text stays', () => {
  const says = (message: string) => observationFailure({ code: '22023', message }, 'x');
  expect(says('This note names another child. Take that name out. Nicknames are not detected, so please check.')).toMatch(/names another child.*Your text remains available\./i); expect(says('A message to a class cannot name a child. Take the name out.')).toMatch(/names another child/i);
  expect(says('Recipients changed')).toMatch(/^Review the selected students and class\./);
});
