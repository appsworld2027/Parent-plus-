// The contract of "How do you write it in your language?": when it is asked, and which children a message was not checked for.
import { describe, expect, it } from 'vitest';
import { NOTHING_KNOWN, fitsScript, loadSpellings, notChecked, saveSpelling, scriptToAsk, type Spellings } from '../src/shared/ownSpelling';

const hindi: Spellings = { scripts: ['latin', 'devanagari'], said: [{ student: 'k1', script: 'devanagari', written: 'रिया' }, { student: 'k2', script: 'devanagari', written: null }] };
describe('when it is asked', () => {
  it('only for another script than the name stands in, once, and never where the coach writes in none', () => {
    expect([scriptToAsk('Riya', null, hindi), scriptToAsk('Riya', 'k1', hindi), scriptToAsk('Kabir', 'k2', hindi), scriptToAsk('Tara', 'k3', hindi)]).toEqual(['devanagari', null, null, 'devanagari']);
    expect([scriptToAsk('Riya', 'k3', NOTHING_KNOWN), scriptToAsk('Riya', 'k3', { ...hindi, scripts: ['latin'] }), scriptToAsk('123', 'k3', hindi), scriptToAsk('तारा', 'k3', hindi)]).toEqual([null, null, null, 'latin']);
  });
  it('an answer is in that script and no other', () => { expect([fitsScript('रिया', 'devanagari'), fitsScript('Riya', 'devanagari'), fitsScript('रिया R', 'devanagari'), fitsScript(' ', 'devanagari')]).toEqual([true, false, false, false]); });
});
describe('what a message was not checked for', () => {
  const kids = [{ id: 'k1', name: 'Riya' }, { id: 'k2', name: 'Kabir' }, { id: 'k3', name: 'तारा' }];
  it('a child nobody answered for, in the script of the message; left out counts as no answer', () => { expect(notChecked('आज सबने अच्छा काम किया', kids, hindi)).toEqual(['k2']); expect(notChecked('Good work today', kids, hindi)).toEqual(['k3']); expect(notChecked('आज', kids, { scripts: [], said: [] })).toEqual(['k1', 'k2']); });
});
describe('the server', () => {
  const says = (data: unknown, error: unknown = null) => ({ rpc: async () => ({ data, error }) });
  it('one without it asks nothing; odd rows are left out; another fault is told', async () => {
    expect(await loadSpellings(says(null, { code: 'PGRST202' }), 'a')).toEqual(NOTHING_KNOWN); expect(await loadSpellings(says({ scripts: ['klingon', 'tamil'], said: [null, { student: 'k', script: 'tamil', written: 5 }] }), 'a')).toEqual({ scripts: ['tamil'], said: [{ student: 'k', script: 'tamil', written: null }] });
    await expect(loadSpellings(says(null, { code: '500' }), 'a')).rejects.toBeTruthy(); await expect(saveSpelling(says(null, { code: '42501' }), { student: 'k', name: 'Riya', script: 'tamil', written: 'ரியா' })).rejects.toBeTruthy();
  });
});
