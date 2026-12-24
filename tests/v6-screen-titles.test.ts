// A page title says what kind of screen it is and never a name: the browser's history keeps titles after sign-out (review P267 of #788, AGENTS.md A8).
import { expect, it } from 'vitest';
import { createLibrary } from '../src/library';
import { SCREEN_TITLES } from '../src/ui/v6/titles';
import { ROUTES, ROUTE_NAMES } from '../src/v6/shell/routes';

const lib = createLibrary({ subject: 'drawing', subjectName: 'SUBJECT' });
it('no title has a place for a name, or any other blank', () => {
  for (const [screen, key] of Object.entries(SCREEN_TITLES)) { const words = lib.text(key); expect(words, screen).not.toMatch(/[{}]|SUBJECT/); expect(words, screen).toMatch(/\S/); expect(lib.text(key, { name: 'NAME', student: 'NAME', className: 'NAME', academy: 'NAME' }), screen).toBe(words); }
});
it('every screen the shell draws has one, except the parent’s page, which names itself', () => {
  expect(ROUTE_NAMES.filter(r => ROUTES[r].lane !== 'setup' && !SCREEN_TITLES[`v6-${r}`])).toEqual(['par_open', 'par_faq', 'par_enq']);
});
