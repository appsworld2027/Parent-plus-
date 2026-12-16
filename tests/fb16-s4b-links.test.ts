import { describe, expect, it } from 'vitest';
import { buildCoachInviteLink, checkInviteProfile, parseCoachInviteToken, inviteService } from '../src/spaces/links';

const TOKEN = 'a'.repeat(64);
const rpcOk = (data: unknown) => ({ rpc: async () => ({ data, error: null }) });
const rpcFail = { rpc: async () => ({ data: null, error: { message: 'boom' } }) };
describe('FB16-S4b invite link and profile rules', () => {
  it('reads only a 64-hex token from ?coach_invite=', () => {
    expect(parseCoachInviteToken(`?coach_invite=${TOKEN}`)).toBe(TOKEN);
    expect(parseCoachInviteToken(`?x=1&coach_invite=${TOKEN}`)).toBe(TOKEN);
    for (const bad of ['', '?coach_invite=', '?coach_invite=abc', `?coach_invite=${'G'.repeat(64)}`, `?assistant_invite=${TOKEN}`]) expect(parseCoachInviteToken(bad)).toBeNull();
  });
  it('builds a link that never carries the profile', () => {
    expect(buildCoachInviteLink('https://app.example.test', TOKEN)).toBe(`https://app.example.test/?coach_invite=${TOKEN}`);
  });
  it('mirrors the database profile rules (name, gender M or F, up to 10 expertise, phone)', () => {
    expect(checkInviteProfile({ name: 'Fictional Meera', gender: 'F', expertise: ['Drawing'], phone: '+910000000009' })).toBeNull();
    expect(checkInviteProfile({ name: 'A' })).toBeNull();
    for (const bad of [{ name: '' }, { name: 'A', gender: 'X' }, { name: 'A', expertise: Array(11).fill('a') }, { name: 'A', flat: '4B' }, { name: 'A', phone: 'x'.repeat(31) }]) expect(checkInviteProfile(bad as never)).not.toBeNull();
  });
});
describe('FB16-S4b invite service (fail closed, friendly messages)', () => {
  it('create returns id, token and a link; a database error is one safe message', async () => {
    const ok = await inviteService.create(rpcOk({ id: 'i1', token: TOKEN, expires_at: '2026-12-30T00:00:00Z' }), { academy: 'a', classId: null, profile: null, email: '' });
    expect(ok).toMatchObject({ ok: true, id: 'i1', token: TOKEN });
    expect(await inviteService.create(rpcFail, { academy: 'a', classId: null, profile: { name: '' }, email: '' })).toMatchObject({ ok: false });
    expect(await inviteService.create(null, { academy: 'a', classId: null, profile: null, email: '' })).toMatchObject({ ok: false });
  });
  it('preview and accept return only the fields the screen needs and reject malformed data', async () => {
    expect(await inviteService.preview(rpcOk({ academy_name: 'Fictional Academy', class_name: null, profile: { name: 'M' }, expires_at: 'x' }), TOKEN)).toMatchObject({ ok: true, academyName: 'Fictional Academy', className: null });
    expect(await inviteService.preview(rpcOk({ nope: 1 }), TOKEN)).toMatchObject({ ok: false });
    expect(await inviteService.preview(rpcOk({}), 'short')).toMatchObject({ ok: false });
    expect(await inviteService.accept(rpcOk({ academy_id: 'a', academy_name: 'X', class_id: null, profile: null }), TOKEN)).toMatchObject({ ok: true, academyId: 'a' });
    expect(await inviteService.accept(rpcFail, TOKEN)).toMatchObject({ ok: false });
  });
  it('myLinks drops malformed rows', async () => {
    expect((await inviteService.myLinks(rpcOk([{ id: 'l', academy_name: 'X', status: 'active', show_academy_on_page: false }, { id: '' }, null]))).length).toBe(1);
    expect(await inviteService.myLinks(rpcFail)).toEqual([]);
  });
});
