// Class listener, track 1: the proxy of the emulator misses no request, whether it gets an answer or not.
import { createServer } from 'node:http';
import { connect, type AddressInfo } from 'node:net';
import { expect, it } from 'vitest';
import { startProxy } from '../../../scripts/listener/emulator/proxy.mjs';

it('SHELL-36 writes down host and size of a tunnel, a plain request and one that reaches nobody', async () => {
  const far = createServer((q, a) => { q.resume(); q.on('end', () => a.end('ok')); }); await new Promise<void>(r => { far.listen(0, '127.0.0.1', r); });
  const to = (far.address() as AddressInfo).port, proxy = await startProxy(0);
  const say = (text: string) => new Promise<string>(done => { let got = ''; const s = connect(proxy.port, '127.0.0.1', () => s.write(text)); s.on('data', d => { got += d; if (/Established\r\n\r\n$/.test(got)) s.write(`POST / HTTP/1.1\r\nHost: x\r\nConnection: close\r\nContent-Length: 5000\r\n\r\n${'a'.repeat(5000)}`); }); s.on('close', () => done(got)); s.on('error', () => done(got)); });
  expect(await say(`CONNECT 127.0.0.1:${to} HTTP/1.1\r\nHost: x\r\n\r\n`)).toContain('ok');
  expect(await say(`POST http://127.0.0.1:${to}/ HTTP/1.1\r\nHost: x\r\nConnection: close\r\nContent-Length: 4\r\n\r\nabcd`)).toContain('ok');
  await say('CONNECT nobody.invalid:443 HTTP/1.1\r\nHost: x\r\n\r\n');
  expect(proxy.seen.map(r => r.host)).toEqual(['127.0.0.1', '127.0.0.1', 'nobody.invalid']);
  expect(proxy.seen[0]!.up).toBeGreaterThan(5000); expect(proxy.seen[1]!.up).toBe(4);
  proxy.close(); far.close();
});
