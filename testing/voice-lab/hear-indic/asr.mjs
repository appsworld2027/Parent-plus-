// Trial of 30 Dec 2026, not shipped: IndicConformer Hindi in Chromium. Numbers and what is needed: ../hear-MEASURED.md
// Smallest IndicConformer-Hindi CTC front end + decoder. No dependencies.
export const DEF = { sr: 16000, nfft: 512, win: 400, hop: 160, mels: 80, pre: 0.97, guard: 2 ** -24, norm: 'per_feature' };
const h2m = f => f < 1000 ? f / (200 / 3) : 15 + Math.log(f / 1000) / (Math.log(6.4) / 27);
const m2h = m => m < 15 ? m * 200 / 3 : 1000 * Math.exp((Math.log(6.4) / 27) * (m - 15));
function filters({ sr, nfft, mels }) { // slaney scale + slaney area norm
  const top = h2m(sr / 2), e = Array.from({ length: mels + 2 }, (_, i) => m2h(top * i / (mels + 1))), out = [];
  for (let m = 0; m < mels; m++) { const w = []; let from = -1;
    for (let k = 0; k <= nfft / 2; k++) { const f = k * sr / nfft;
      const v = Math.max(0, Math.min((f - e[m]) / (e[m + 1] - e[m]), (e[m + 2] - f) / (e[m + 2] - e[m + 1])));
      if (v > 0) { if (from < 0) from = k; w.push(v * 2 / (e[m + 2] - e[m])); } }
    out.push([Math.max(from, 0), w]); }
  return out;
}
function fft(re, im) { const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, h = len >> 1;
    for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k);
      for (let i = k; i < n; i += len) { const q = i + h, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c;
        re[q] = re[i] - x; im[q] = im[i] - y; re[i] += x; im[i] += y; } } } }
/** pcm: Float32Array in [-1,1], 16 kHz mono -> {data: Float32Array(mels*T), T} */
export function features(pcm, opt = {}) {
  const o = { ...DEF, ...opt }, { nfft, win, hop, mels } = o, fb = filters(o), n = pcm.length, T = Math.max(1, Math.floor(n / hop));
  const x = new Float32Array(n); x[0] = pcm[0]; for (let i = 1; i < n; i++) x[i] = pcm[i] - o.pre * pcm[i - 1];
  const w = Float64Array.from({ length: win }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (win - 1)));
  const data = new Float32Array(mels * T), re = new Float64Array(nfft), im = new Float64Array(nfft), off = (nfft - win) >> 1;
  for (let t = 0; t < T; t++) { re.fill(0); im.fill(0);
    const s = t * hop - nfft / 2 + off; for (let i = 0; i < win; i++) { const j = s + i; if (j >= 0 && j < n) re[off + i] = x[j] * w[i]; }
    fft(re, im);
    for (let m = 0; m < mels; m++) { const [k, ws] = fb[m]; let e = 0; for (let i = 0; i < ws.length; i++) e += ws[i] * (re[k + i] ** 2 + im[k + i] ** 2); data[m * T + t] = Math.log(e + o.guard); } }
  const scale = (a, b) => { let mu = 0, v = 0; for (let i = a; i < b; i++) mu += data[i]; mu /= b - a; for (let i = a; i < b; i++) v += (data[i] - mu) ** 2;
    const sd = Math.sqrt(v / Math.max(1, b - a - 1)) + 1e-5; for (let i = a; i < b; i++) data[i] = (data[i] - mu) / sd; };
  if (o.norm === 'per_feature') for (let m = 0; m < mels; m++) scale(m * T, m * T + T); else if (o.norm === 'all') scale(0, data.length);
  return { data, T };
}
export const readTokens = txt => { const a = []; for (const l of txt.split('\n')) { const i = l.lastIndexOf(' '); if (i > 0) a[+l.slice(i + 1)] = l.slice(0, i); } return a; };
/** logprobs [1,T,V], blank = V-1 -> words with times (one output step = 40 ms) */
export function decode(lp, T, V, tokens, step = 0.04) {
  const words = []; let prev = V - 1;
  for (let t = 0; t < T; t++) { let b = 0; for (let v = 1; v < V; v++) if (lp[t * V + v] > lp[t * V + b]) b = v;
    if (b !== V - 1 && b !== prev) { const s = tokens[b], p = Math.exp(lp[t * V + b]);
      if (s[0] === '▁' || !words.length) words.push({ word: '', from: t * step, to: 0, p: 1 });
      const w = words.at(-1); w.word += s.replace('▁', ''); w.to = (t + 1) * step; w.p = Math.min(w.p, p); }
    prev = b; }
  return words.filter(w => w.word);
}
export function readWav(buf) { const d = new DataView(buf); let p = 12; while (d.getUint32(p, false) !== 0x64617461) p += 8 + d.getUint32(p + 4, true);
  const n = Math.min(d.getUint32(p + 4, true), buf.byteLength - p - 8) >> 1, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = d.getInt16(p + 8 + 2 * i, true) / 32768; return a; }
