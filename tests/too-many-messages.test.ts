// The server lets ten messages an hour, and thirty a day, go to one class. The eleventh is refused, and the coach reads that, on V6's screens and on the earlier ones (QA-DEF-13791). Fictional.
import { expect, test, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/today/pushNotify', () => ({ notifyFamilies: async () => undefined }));
import { sayWhyNot } from '../src/shared/nameAnswers';
import { sendBatchAnnouncement } from '../src/messages/announcementService';
import { problem } from '../src/v6/classes/service';
import { shipped } from '../src/library';

const FULL = { code: '54000', message: 'Too many messages to this batch. Try again later.' }, to = { batch: 'b1', student: null }, client = (error: object) => ({ rpc: async () => ({ data: null, error }) });
const SAID = 'This class has had too many messages in a short time, so this one was not sent. Please try again later. If it cannot wait, call the parents.';
test('V6: the sheet says it, and not that something did not save', () => { expect(shipped(problem(FULL))).toBe(SAID); expect(problem({ code: '54000', message: 'Too many devices' })).toBe('classes.not-saved'); expect(problem({ code: 'P0001' })).toBe('classes.not-saved'); });
test('the earlier screens: every door asks sayWhyNot', async () => { expect(await sayWhyNot(client(FULL) as never, FULL, to, 'Please bring water')).toBe(SAID); expect(await sayWhyNot(client(FULL) as never, { code: '54000', message: 'Too many devices' }, to, 'x')).toBeNull(); });
test('the earlier card for a message to a class', async () => { expect(await sendBatchAnnouncement(client(FULL), 'b1', 'Please bring water', [], 'k1')).toEqual({ ok: false, reason: SAID }); });
