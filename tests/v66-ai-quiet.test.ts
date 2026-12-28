// QA-DEF-15046: a service that said "off", or that cannot be reached, is not asked again and again in one visit. No service is asked here.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';
const invoke = vi.hoisted(() => vi.fn());
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('../src/auth/client', () => ({ supabase: { functions: { invoke } } }));
vi.mock('../src/ui/useOnline', () => ({ isOnline: () => true }));
vi.mock('../src/voice/service', () => ({ normalizeVoiceMime: (x: string) => x }));
import type { SortRequest } from '../src/contracts/reviewAi';
import { reviewServices } from '../src/v6/review/services';
import { notesIO } from '../src/v6/record/check/ai';
import { OFF_MS, UNREACHED_MS, wakeServices } from '../src/v6/review/quiet';

const code = (c: string, status = 503) => ({ data: null, error: new FunctionsHttpError(new Response(JSON.stringify({ code: c }), { status })) });
const blocked = () => ({ data: null, error: new FunctionsFetchError(new TypeError('Failed to fetch')) }), stopped = () => ({ data: null, error: new FunctionsFetchError(new DOMException('stopped', 'AbortError')) });
const words = () => reviewServices.words('a', new Blob(['x'], { type: 'audio/webm' })).then(() => 'answer', e => e.code), sort = () => reviewServices.sort({} as SortRequest).then(() => 'answer', e => e.code);
const moment = () => notesIO.notes({ request: {} as never, pictures: [] }, new AbortController().signal).then(() => 'answer', e => e.code), said = () => notesIO.words({ academy: 'a', sound: new Blob(['x']), moment: { visible: [], none: true } }, new AbortController().signal).then(() => 'answer', e => e.code);
beforeEach(() => { vi.useFakeTimers(); invoke.mockReset(); wakeServices(); }); afterEach(() => { vi.useRealTimers(); });

describe('a service that is off or away', () => {
  it.each([['review-words', words], ['review-sort', sort], ['moment-notes', moment]] as const)('%s said OFF or SETUP: asked once, and the same answer each time', async (_name, ask) => {
    for (const c of ['OFF', 'SETUP']) { wakeServices(); invoke.mockReset(); invoke.mockImplementation(async () => code(c)); expect([await ask(), await ask(), await ask(), await ask()]).toEqual([c, c, c, c]); expect(invoke).toHaveBeenCalledTimes(1); }
  });
  it('the review and a short video share the words service: off for one is off for the other, and the other services are still asked', async () => {
    invoke.mockImplementation(async () => code('OFF')); await words(); expect(await said()).toBe('OFF'); expect(invoke).toHaveBeenCalledTimes(1); await sort(); expect(invoke).toHaveBeenCalledTimes(2);
  });
  it('no way to it: one more try, then no more; the coach hears the same as before', async () => {
    invoke.mockResolvedValue(blocked()); expect([await sort(), await sort(), await sort(), await sort()]).toEqual(['', '', '', '']); expect(invoke).toHaveBeenCalledTimes(2);
    invoke.mockClear(); expect([await moment(), await moment(), await moment()]).toEqual(['BUSY', 'BUSY', 'BUSY']); expect(invoke).toHaveBeenCalledTimes(2);
  });
  it('it is asked again later, and at once when it answers in between', async () => {
    invoke.mockResolvedValue(blocked()); await sort(); await sort(); vi.advanceTimersByTime(UNREACHED_MS + 1); await sort(); expect(invoke).toHaveBeenCalledTimes(3);
    wakeServices(); invoke.mockReset(); invoke.mockResolvedValueOnce(blocked()).mockResolvedValueOnce({ data: {}, error: null }).mockResolvedValueOnce(blocked()).mockResolvedValue({ data: {}, error: null }); await sort(); await sort(); await sort(); expect(await sort()).toBe('answer');
    wakeServices(); invoke.mockReset(); invoke.mockImplementation(async () => code('OFF')); await sort(); await sort(); vi.advanceTimersByTime(OFF_MS + 1); await sort(); expect(invoke).toHaveBeenCalledTimes(2);
  });
  it('two lost tries, then the coach taps Try again: it is asked, and answers', async () => {
    invoke.mockResolvedValue(blocked()); await sort(); await sort(); invoke.mockResolvedValue({ data: {}, error: null }); expect(await sort()).toBe(''); wakeServices(); expect(await sort()).toBe('answer'); expect(invoke).toHaveBeenCalledTimes(3);
  });
  it('full, slow, refused or left by the coach: the next tap asks', async () => {
    for (const answer of [() => code('BUSY'), () => code('LIMIT', 429), () => code('NO_AGREEMENT', 403), () => code('PROVIDER', 502), stopped]) { wakeServices(); invoke.mockReset(); invoke.mockImplementation(async () => answer()); await moment(); await moment(); await moment(); expect(invoke).toHaveBeenCalledTimes(3); }
  });
});
