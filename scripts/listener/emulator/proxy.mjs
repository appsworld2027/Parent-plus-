// The proxy all traffic of the emulator goes through. It writes down when, where to and how much; what is inside stays encrypted.
import { createServer, request } from 'node:http';
import { connect } from 'node:net';

/** @typedef {{ at: number, host: string, up: number, down: number }} Request */
/** @returns {Promise<{ port: number, seen: Request[], close: () => void }>} */
export function startProxy(port = 8899) {
  /** @type {Request[]} */
  const seen = [];
  const note = (/** @type {string} */ host) => { const r = { at: Date.now(), host, up: 0, down: 0 }; seen.push(r); return r; };
  const server = createServer((ask, answer) => {
    const to = new URL(ask.url ?? '', 'http://none.invalid'), r = note(to.hostname);
    ask.on('data', d => { r.up += d.length; });
    const onward = request(to, { method: ask.method, headers: ask.headers }, got => { got.on('data', d => { r.down += d.length; }); answer.writeHead(got.statusCode ?? 502, got.headers); got.pipe(answer); });
    onward.on('error', () => { answer.writeHead(502); answer.end(); });
    ask.pipe(onward);
  });
  server.on('connect', (ask, client, head) => {
    const [host = '', to = '443'] = (ask.url ?? '').split(':'), r = note(host);
    const onward = connect(Number(to), host, () => { client.write('HTTP/1.1 200 Connection Established\r\n\r\n'); r.up += head.length; onward.write(head); onward.pipe(client); client.pipe(onward); });
    client.on('data', d => { r.up += d.length; }); onward.on('data', d => { r.down += d.length; });
    for (const [one, other] of [[client, onward], [onward, client]]) { one.on('error', () => other.destroy()); one.on('close', () => other.destroy()); }
  });
  return new Promise((done, fail) => { server.on('error', fail); server.listen(port, '127.0.0.1', () => { const a = server.address(); done({ port: typeof a === 'object' && a ? a.port : port, seen, close: () => { server.close(); server.closeAllConnections(); } }); }); });
}
