// The proxy all traffic of the emulator goes through. It writes down when, where to and how much; what is inside stays encrypted.
import { createServer, request } from 'node:http';
import { connect } from 'node:net';

/** up: every byte the app sent, address and headers too. plain: it was not encrypted, or no request at all.
 * @typedef {{ at: number, host: string, up: number, down: number, plain?: boolean }} Request */
/** What a request took before its body. @param {import('node:http').IncomingMessage} ask */
const head = ask => { let n = Buffer.byteLength(`${ask.method} ${ask.url} HTTP/${ask.httpVersion}\r\n\r\n`); ask.rawHeaders.forEach(h => { n += Buffer.byteLength(h, 'latin1') + 2; }); return n; }; // ": " after a name, the end of the line after a value
/** @returns {Promise<{ port: number, seen: Request[], alive: () => boolean, close: () => void }>} alive: it still listens */
export function startProxy(port = 8899) {
  /** @type {Request[]} */
  const seen = [];
  /** Connections of which a request is on the list. */
  const known = new WeakSet();
  const note = (/** @type {string} */ host, /** @type {number} */ up, plain = false) => { const r = { at: Date.now(), host, up, down: 0, ...(plain && { plain }) }; seen.push(r); return r; };
  const server = createServer((ask, answer) => {
    known.add(ask.socket); const to = new URL(ask.url ?? '', 'http://none.invalid'), r = note(to.hostname, head(ask), true);
    ask.on('data', d => { r.up += d.length; });
    const onward = request(to, { method: ask.method, headers: ask.headers }, got => { got.on('data', d => { r.down += d.length; }); answer.writeHead(got.statusCode ?? 502, got.headers); got.pipe(answer); });
    onward.on('error', () => { answer.writeHead(502); answer.end(); });
    ask.pipe(onward);
  });
  // What came and was no request that can be read (other words, half a request, headers of more than 16 kB) is still something the app sent.
  server.on('connection', s => { s.on('close', () => { if (s.bytesRead && !known.has(s)) note('no request that can be read', s.bytesRead, true); }); });
  server.on('connect', (ask, client, first) => {
    known.add(client); const [host = '', to = '443'] = (ask.url ?? '').split(':'), r = note(host, head(ask) + first.length);
    const onward = connect(Number(to), host, () => { client.write('HTTP/1.1 200 Connection Established\r\n\r\n'); onward.write(first); onward.pipe(client); client.pipe(onward); });
    client.on('data', d => { r.up += d.length; }); onward.on('data', d => { r.down += d.length; });
    for (const [one, other] of [[client, onward], [onward, client]]) { one.on('error', () => other.destroy()); one.on('close', () => other.destroy()); }
  });
  return new Promise((done, fail) => { server.on('error', fail); server.listen(port, '127.0.0.1', () => { const a = server.address(); done({ port: typeof a === 'object' && a ? a.port : port, seen, alive: () => server.listening, close: () => { server.close(); server.closeAllConnections(); } }); }); });
}
