// Walks the coded picture of a baseline (sequential Huffman) JPEG scan block by block, without decoding pixels, so the photo
// strip keeps exactly the coded data and nothing after it (QA #489: bytes hidden before EOI look like picture data).
// JPEG spec (ITU T.81) F.2.2.3 decode tables, F.2.2 block coding; restart intervals honoured. Pure, no library.

export type Huff = { maxcode: Int32Array; valptr: Int32Array; mincode: Int32Array; vals: Uint8Array };
export type FrameComp = { id: number; h: number; v: number };
export type Frame = { width: number; height: number; comps: FrameComp[] };

export function buildHuff(counts: Uint8Array, vals: Uint8Array): Huff {
  const maxcode = new Int32Array(18).fill(-1), valptr = new Int32Array(17), mincode = new Int32Array(17);
  let code = 0, k = 0;
  for (let l = 1; l <= 16; l++) {
    valptr[l] = k; mincode[l] = code; code += counts[l - 1]; k += counts[l - 1];
    maxcode[l] = counts[l - 1] ? code - 1 : -1; code <<= 1;
  }
  return { maxcode, valptr, mincode, vals };
}

// Returns the index just after the last coded byte of the scan, or null when the data does not decode (corrupt / cut short).
export function walkScan(b: Uint8Array, start: number, frame: Frame, scan: { id: number; dc: Huff; ac: Huff }[], restart: number): number | null {
  let pos = start, buf = 0, cnt = 0, bad = false;
  const bit = (): number => {
    if (cnt === 0) {
      if (pos >= b.length) { bad = true; return 0; }
      let v = b[pos];
      if (v === 0xff) { if (b[pos + 1] !== 0x00) { bad = true; return 0; } pos += 2; } else pos++;
      buf = v; cnt = 8;
    }
    cnt--; return (buf >> cnt) & 1;
  };
  const bits = (n: number) => { for (let i = 0; i < n; i++) bit(); };
  const decode = (h: Huff) => {
    let code = bit(), l = 1;
    while (l <= 16 && code > h.maxcode[l]) { code = (code << 1) | bit(); l++; }
    if (l > 16 || bad) { bad = true; return 0; }
    return h.vals[h.valptr[l] + code - h.mincode[l]];
  };
  const block = (c: { dc: Huff; ac: Huff }) => {
    bits(decode(c.dc));
    for (let k = 1; k < 64 && !bad;) { const rs = decode(c.ac), r = rs >> 4, s = rs & 15; if (s === 0) { if (r !== 15) break; k += 16; } else { k += r; bits(s); k++; } }
  };
  const hmax = Math.max(...frame.comps.map(c => c.h)), vmax = Math.max(...frame.comps.map(c => c.v));
  const parts = scan.map(s => ({ ...s, f: frame.comps.find(c => c.id === s.id)! }));
  if (parts.some(p => !p.f)) return null;
  // Non-interleaved (one component): its own block grid. Interleaved: MCUs of h × v blocks per component.
  const single = parts.length === 1;
  const total = single
    ? Math.ceil(Math.ceil((frame.width * parts[0].f.h) / hmax) / 8) * Math.ceil(Math.ceil((frame.height * parts[0].f.v) / vmax) / 8)
    : Math.ceil(frame.width / (8 * hmax)) * Math.ceil(frame.height / (8 * vmax));
  for (let m = 0; m < total; m++) {
    if (restart && m > 0 && m % restart === 0) { // byte-align, then RSTn
      cnt = 0;
      if (b[pos] !== 0xff || b[pos + 1] < 0xd0 || b[pos + 1] > 0xd7) return null;
      pos += 2;
    }
    if (single) block(parts[0]); else for (const p of parts) for (let i = 0; i < p.f.h * p.f.v; i++) block(p);
    if (bad) return null;
  }
  return pos;
}
