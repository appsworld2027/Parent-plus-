// Class listener, track 1: the proxy of the emulator misses no request, whether it gets an answer or not.
import { createServer } from 'node:http';
import { connect, type AddressInfo } from 'node:net';
import { expect, it } from 'vitest';
import { judgeTraffic } from '../../../scripts/listener/emulator/judge.mjs';
import { startProxy } from '../../../scripts/listener/emulator/proxy.mjs';

it('SHELL-36 writes down host and size of a tunnel, a plain request and one that reaches nobody', async () => {
  const far = createServer((q, a) => { q.resume(); q.on('end', () => a.end('ok')); }); await new Promise<void>(r => { far.listen(0, '127.0.0.1', r); });
  const to = (far.address() as AddressInfo).port, proxy = await startProxy(0);
  const say = (text: string) => new Promise<string>(done => { let got = ''; const s = connect(proxy.port, '127.0.0.1', () => s.write(text)); s.on('data', d => { got += d; if (/Established\r\n\r\n$/.test(got)) s.write(`POST / HTTP/1.1\r\nHost: x\r\nConnection: close\r\nContent-Length: 5000\r\n\r\n${'a'.repeat(5000)}`); }); s.on('close', () => done(got)); s.on('error', () => done(got)); });
  expect(await say(`CONNECT 127.0.0.1:${to} HTTP/1.1\r\nHost: x\r\n\r\n`)).toContain('ok');
  expect(await say(`POST http://127.0.0.1:${to}/ HTTP/1.1\r\nHost: x\r\nConnection: close\r\nContent-Length: 4\r\n\r\nabcd`)).toContain('ok');
  await say('CONNECT nobody.invalid:443 HTTP/1.1\r\nHost: x\r\n\r\n');
  expect(proxy.seen.map(r => r.host)).toEqual(['127.0.0.1', '127.0.0.1', 'nobody.invalid']);
  expect(proxy.seen[0]!.up).toBeGreaterThan(5000); expect(proxy.seen[1]!.up).toBe(`POST http://127.0.0.1:${to}/ HTTP/1.1\r\nHost: x\r\nConnection: close\r\nContent-Length: 4\r\n\r\nabcd`.length);
  proxy.close(); far.close();
});

/** Writes `text`, waits a moment, looks, and leaves. */
const after = async (port: number, text: string, ms = 150) => { const s = connect(port, '127.0.0.1', () => s.write(text)); s.on('error', () => {}); s.resume(); await new Promise(r => { setTimeout(r, ms); }); return () => new Promise<void>(r => { if (s.closed) r(); else { s.on('close', () => r()); s.destroy(); } }); };
it('SHELL-52 a request without encryption is counted with its address and headers and is always a fault; so is what is no request at all, or one whose headers are too long to read', async () => {
  const proxy = await startProxy(0);
  await (await after(proxy.port, `GET http://127.0.0.1:9/${'a'.repeat(3000)} HTTP/1.1\r\nHost: x\r\nX-Words: ${'b'.repeat(11_000)}\r\n\r\n`))();
  expect(proxy.seen).toHaveLength(1); expect(proxy.seen[0]!.up).toBeGreaterThan(14_000);
  expect(judgeTraffic({ past: 0, proxy: proxy.alive(), requests: proxy.seen })).toEqual([expect.stringContaining('without encryption')]);
  for (const text of ['words of a class, just like that\r\n\r\n', `GET http://127.0.0.1:9/ HTTP/1.1\r\nX-Words: ${'b'.repeat(40_000)}\r\n\r\n`, 'GET http://127.0.0.1:9/half']) {
    proxy.seen.length = 0; await (await after(proxy.port, text))(); await new Promise(r => { setTimeout(r, 50); });
    expect(proxy.seen, text.slice(0, 40)).toHaveLength(1); expect(proxy.seen[0]!.up).toBeGreaterThan(20); expect(judgeTraffic({ past: 0, proxy: proxy.alive(), requests: proxy.seen })).toHaveLength(1);
  }
  proxy.close();
});
it('SHELL-53 what comes together with CONNECT is counted at once, headers too, also when the far side never answers', async () => {
  // An address of a net for documents: nobody answers there, or it is refused; both must count.
  const proxy = await startProxy(0), leave = await after(proxy.port, `CONNECT 192.0.2.1:443 HTTP/1.1\r\nHost: x\r\nX-Words: ${'c'.repeat(3000)}\r\n\r\n${'d'.repeat(9000)}`, 100);
  expect(proxy.seen).toHaveLength(1); expect(proxy.seen[0]!.up).toBeGreaterThan(12_000);
  await leave(); expect(proxy.alive()).toBe(true); proxy.close(); expect(proxy.alive()).toBe(false);
});
