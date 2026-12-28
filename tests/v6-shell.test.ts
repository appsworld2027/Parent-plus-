// The V6 shell contract: the route list is the prototype's own, and moving between screens follows the prototype's rules.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EARLIER_ROUTE, LANES, ROUTES, ROUTE_NAMES, TABS } from '../src/v6/shell/routes';
import { START, current, step } from '../src/v6/shell/nav';

const html = readFileSync('docs/product/coach-v6/prototype/coach-plus-v6.html', 'utf8');
const one = (re: RegExp) => { const m = re.exec(html); if (!m) throw new Error(`not in the prototype: ${re}`); return m[1]; };

describe('V6 routes', () => {
  // While V6.6 is built: a screen the app does not have yet has a row that says "To do" in TRACE.csv. A new screen gets its route and "In progress" in the same change; then nothing is "To do" and the two lists are the same again.
  const notBuilt = [...readFileSync('docs/product/coach-v6/TRACE.csv', 'utf8').matchAll(/^V6-SCR-\d+,screen,"?(\w+):.*?,V6\.6,To do,/gm)].map(m => m[1]);
  it('are exactly the screens of the locked prototype, without those still "To do"', () => {
    const drawn = [...new Set([...html.matchAll(/\bSC\.(\w+)\s*=/g)].map(m => m[1]))]; expect(drawn).toHaveLength(63);
    expect([...ROUTE_NAMES, ...notBuilt].sort()).toEqual(drawn.sort());
  });
  it('hide the bottom bar and mark a tab exactly where the prototype does (V6-R-01)', () => {
    const keeps = new RegExp(one(/NOTAB\.includes\(r\)&&!\/(.*?)\/\.test\(r\)/)); // V6.5: the coach's own look at the parent screens has the menu
    const none = [...one(/const NOTAB=\[(.*?)\]/).matchAll(/'(\w+)'/g)].map(m => m[1]).filter(r => !keeps.test(r)).sort();
    expect(ROUTE_NAMES.filter(r => !ROUTES[r].bottomBar).sort()).toEqual(none);
    const tabs = Object.fromEntries([...one(/const TAB=\{(.*?)\}/).matchAll(/(\w+):'(\w+)'/g)].map(m => [m[1], m[2]]).filter(([r]) => !notBuilt.includes(r)));
    expect(Object.fromEntries(ROUTE_NAMES.filter(r => ROUTES[r].tab).map(r => [r, ROUTES[r].tab]))).toEqual(tabs);
    expect(TABS).toEqual([...one(/const NAV=\[(.*?)\];/).matchAll(/\['(\w+)'/g)].map(m => m[1]));
  });
  it('show the top bar on the four tabs only (V6-R-02)', () => { expect(ROUTE_NAMES.filter(r => ROUTES[r].top === 'bar').sort()).toEqual([...TABS].sort()); });
  it('each lane has a folder with an index file, and App.tsx never names a lane', () => {
    for (const l of LANES) expect(readdirSync(`src/v6/${l}`)).toContain('index.ts');
    expect(readFileSync('App.tsx', 'utf8')).not.toMatch(/v6\/(look|week|invited|today|classes|students|identity|growth|parent)/);
  });
  it('every earlier screen that V6 replaces points at a V6 route', () => { for (const r of Object.values(EARLIER_ROUTE)) if (r) expect(ROUTE_NAMES).toContain(r); });
});
describe('V6 moves', () => {
  it('go remembers where the coach was, back returns there, and back from the start opens Today', () => {
    let s = step(START, { type: 'go', route: 'classes' }); s = step(s, { type: 'go', route: 'class', params: { id: 'c1' } });
    expect(current(s)).toEqual({ route: 'class', params: { id: 'c1' } });
    s = step(s, { type: 'back' }); expect(current(s).route).toBe('classes');
    s = step(step(s, { type: 'back' }), { type: 'back' }); expect(current(s).route).toBe('today');
  });
  it('going to the screen already open adds no step, and only refreshes what it was given', () => {
    const s = step(step(START, { type: 'go', route: 'student', params: { id: 'a' } }), { type: 'go', route: 'student', params: { id: 'b' } });
    expect(current(s).params).toEqual({ id: 'b' }); expect(current(step(s, { type: 'back' })).route).toBe('today');
  });
  it('going to Your page is ready from the look screens leaves none of them behind, so Back never returns to them (V6.5, the prototype\'s toprof)', () => {
    let s = step(step(START, { type: 'go', route: 'personalise' }), { type: 'go', route: 'library' });
    s = step(s, { type: 'to', route: 'profprev' }); expect(current(s).route).toBe('profprev'); expect(current(step(s, { type: 'back' })).route).toBe('today');
  });
  it('a tab starts again with no steps behind it', () => {
    const s = step(step(START, { type: 'go', route: 'plan' }), { type: 'tab', route: 'students' });
    expect(s.behind).toEqual([]); expect(current(s).route).toBe('students');
  });
  it('replace leaves no step behind, so a finished form cannot be reopened with Back', () => {
    const s = step(step(START, { type: 'go', route: 'b_schedule' }), { type: 'replace', route: 'b_review' });
    expect(current(step(s, { type: 'back' })).route).toBe('today');
  });
  it('an earlier screen can be opened and Back returns to the V6 screen', () => {
    const s = step(step(START, { type: 'go', route: 'settings' }), { type: 'earlier', screen: 'Support' });
    expect(current(s)).toEqual({ route: null, earlier: 'Support', params: {} }); expect(current(step(s, { type: 'back' })).route).toBe('settings');
  });
});
