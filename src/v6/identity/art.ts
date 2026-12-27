// The pictures a coach shares: the visiting card, the QR code, the poster, the WhatsApp picture and the group banner, drawn as the screens draw them (V6-SCR-33, 34, 35, 37), with the coach's character (V6-R-46).
// Drawn on the browser's canvas with the app's own font and pictures. What may be printed at all is decided before this (src/creative renderAsset and pageQr); here nothing is checked, only drawn.
import type { LookColours } from '../../ui/v6/look';

export type Art = {
  c: LookColours; font: string;
  /** The character's address, or null when none is drawn or no gender is chosen: then `avatar`, the drawing on the screen, stands in. */
  character: string | null; avatar: string;
  /** The page's code, only of the live page. */ qr: string;
  words: { coach: string; with: string; tag: string; facts: string[]; join: string; classes: string; scan: string; /** Beside the code of the story. */ see: string };
};
export type Picture = 'card' | 'poster' | 'dp' | 'group' | 'qr' | 'story';
export const SIZES = { page: 390, inside: 358, dots: 3 } as const;
const PAD = 16, EDGE = 1, IN = PAD + EDGE;

const load = (src: string) => new Promise<HTMLImageElement>((done, fail) => { const img = new Image(); img.onload = () => done(img); img.onerror = () => fail(new Error('picture')); img.src = src; });
/** A painted avatar is a file of the library; V6's small drawing, which stands in for it, is markup. */
const faceUrl = (avatar: string) => (avatar.startsWith('<') ? svgUrl(avatar) : avatar);
const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
type Ctx = CanvasRenderingContext2D;
type Line = { size: number; weight?: number; line?: number; track?: number; color: string };

/** Sets words as the screen does and gives their height. Without `at` nothing is drawn. A word wider than the room is made smaller, never cut.
 *  Measured and drawn in the picture's own dots: at the small sizes of the screen some browsers round each letter's width, and the words come out squeezed. */
function write(g: Ctx, font: string, text: string, s: Line, room: number, at?: { x: number; y: number }): number {
  const { a: dots, e, f } = g.getTransform(), wide = (t: string) => g.measureText(t).width / dots;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  let size = s.size; const set = () => { g.font = `${s.weight ?? 400} ${size * dots}px ${font}`; if ('letterSpacing' in g) g.letterSpacing = `${size * dots * (s.track ?? 0)}px`; };
  set(); while (size > 8 && text.split(/\s+/).some(w => wide(w) > room)) { size -= 0.5; set(); }
  const lines: string[] = []; let now = '';
  for (const w of text.split(/\s+/).filter(Boolean)) { const next = now ? `${now} ${w}` : w; if (now && wide(next) > room) { lines.push(now); now = w; } else now = next; }
  if (now) lines.push(now);
  const high = size * (s.line ?? 1.4);
  if (at) { g.fillStyle = s.color; g.textBaseline = 'alphabetic'; const m = g.measureText('Ag'), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent; lines.forEach((l, i) => g.fillText(l, at.x * dots + e, (at.y + i * high) * dots + f + (high * dots - up - down) / 2 + up)); }
  g.restore(); return high * lines.length;
}
/** How wide a short line of the usual weight is. */
function lineWidth(g: Ctx, font: string, text: string, s: Line): number { g.save(); g.font = `400 ${s.size}px ${font}`; const w = g.measureText(text).width; g.restore(); return w; }
/** The painted panel (V6's `.vc`) with the character at its right, fading out to the left. */
async function panel(g: Ctx, a: Art, x: number, y: number, w: number, h: number, share: number, solid: number, rounded: boolean) {
  const who = a.character ? await load(a.character) : null;
  g.save(); g.beginPath(); if (rounded) g.roundRect(x, y, w, h, 20); else g.rect(x, y, w, h); g.clip();
  // CSS 135°: the line's ends touch the corners.
  const half = (w + h) / 4, cx = x + w / 2, cy = y + h / 2, paint = g.createLinearGradient(cx - half, cy - half, cx + half, cy + half); paint.addColorStop(0, a.c.panelFrom); paint.addColorStop(1, a.c.panelTo); g.fillStyle = paint; g.fillRect(x, y, w, h);
  if (who) {
    const tall = (h - 2 * EDGE) * share, wide = tall * who.naturalWidth / who.naturalHeight, dots = SIZES.dots, part = document.createElement('canvas'); part.width = Math.ceil(wide * dots); part.height = Math.ceil(tall * dots);
    const p = part.getContext('2d')!; p.imageSmoothingQuality = 'high'; p.drawImage(who, 0, 0, wide * dots, tall * dots);
    const fade = p.createLinearGradient(wide * dots, 0, 0, 0); fade.addColorStop(0, a.c.white); fade.addColorStop(0.55, a.c.white); fade.addColorStop(1, `${a.c.white}00`); /* only how solid it is counts */ p.globalCompositeOperation = 'destination-in'; p.fillStyle = fade; p.fillRect(0, 0, part.width, part.height);
    g.globalAlpha = solid; g.drawImage(part, x + w - EDGE - wide, y + h - EDGE - tall, part.width / dots, part.height / dots); g.globalAlpha = 1;
  }
  g.restore();
  if (rounded) { g.strokeStyle = a.c.line; g.lineWidth = EDGE; g.beginPath(); g.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, 19.5); g.stroke(); }
}
/** The neutral avatar on its round accent ground, as beside the words on the screen. */
async function neutral(g: Ctx, a: Art, x: number, y: number, size: number) {
  const face = await load(faceUrl(a.avatar)); g.save(); g.beginPath(); g.arc(x + size / 2, y + size / 2, size / 2, 0, 2 * Math.PI); g.clip(); g.fillStyle = a.c.accent; g.fillRect(x, y, size, size); g.drawImage(face, x, y, size, size); g.restore();
}
/** V6's white square with the code, and its line. */
async function code(g: Ctx, a: Art, y: number) {
  const mark = await load(svgUrl(a.qr)); g.fillStyle = a.c.white; g.beginPath(); g.roundRect(PAD, y, 128, 128, 12); g.fill(); g.drawImage(mark, PAD + 7, y + 7, 114, 114);
  const s = { size: 13, color: a.c.muted }, x = PAD + 128 + 14, room = SIZES.page - PAD - x, high = write(g, a.font, a.words.scan, s, room); write(g, a.font, a.words.scan, s, room, { x, y: y + (128 - high) / 2 });
}
function sheet(w: number, h: number, dots: number = SIZES.dots) { const el = document.createElement('canvas'); el.width = Math.round(w * dots); el.height = Math.round(h * dots); const g = el.getContext('2d'); if (!g) throw new Error('canvas'); g.scale(dots, dots); g.imageSmoothingQuality = 'high'; return { el, g }; }

const DRAW: Record<Picture, (a: Art) => Promise<HTMLCanvasElement>> = {
  async card(a) {
    const { g: ruler } = sheet(1, 1), w = SIZES.inside, room = w - 2 * IN, name = { size: 22, weight: 700, line: 1.2, track: -0.01, color: a.c.ink }, tag = { size: 13, color: a.c.muted }, fact = { size: 12, line: 1.9, color: a.c.ink };
    const words = [[a.words.coach, name, 0], [a.words.tag, tag, 0], ...a.words.facts.map((f, i) => [f, fact, i ? 0 : 12] as const)] as (readonly [string, Line, number])[];
    const need = words.reduce((n, [t, s, gap]) => n + gap + write(ruler, a.font, t, s, room), 2 * IN), h = Math.max(w / 1.7, need), { el, g } = sheet(SIZES.page, PAD + h + 14 + 128 + PAD); // grows as on the screen, so no word is lost
    g.fillStyle = a.c.base; g.fillRect(0, 0, SIZES.page, el.height); await panel(g, a, PAD, PAD, w, h, 1, 1, true);
    if (!a.character) await neutral(g, a, PAD + w - IN - 72, PAD + h - IN - 72, 72);
    let y = PAD + IN; for (const [t, s, gap] of words) y += gap + write(g, a.font, t, s, room, { x: PAD + IN, y: y + gap });
    await code(g, a, PAD + h + 14); return el;
  },
  async poster(a) {
    const w = SIZES.inside, h = w / 0.85, room = w - 2 * IN, { el, g } = sheet(SIZES.page, PAD + h + 14 + 128 + PAD), x = PAD + IN, big = { size: 32, weight: 700, line: 1, track: -0.03 };
    g.fillStyle = a.c.base; g.fillRect(0, 0, SIZES.page, el.height); await panel(g, a, PAD, PAD, w, h, 0.78, 0.95, true);
    // From the bottom up, as V6 sets it.
    const by = { size: 14, color: a.c.ink }; let y = PAD + h - IN - 6 - write(g, a.font, a.words.with, by, room); write(g, a.font, a.words.with, by, room, { x, y });
    const subject = { ...big, color: a.c.white }, join = { ...big, color: a.c.accent }; y -= 6 + write(g, a.font, a.words.classes, subject, room); write(g, a.font, a.words.classes, subject, room, { x, y });
    y -= write(g, a.font, a.words.join, join, room); write(g, a.font, a.words.join, join, room, { x, y });
    if (!a.character) await neutral(g, a, x, y - 14 - 96, 96);
    await code(g, a, PAD + h + 14); return el;
  },
  // For venues and flyers: V6's code panel at the 1.6 times of its screen, drawn finer than the others because it is printed large, and the poster's line: a parent reads it (QA-DEF-14200, P284).
  async qr(a) {
    const big = 1.6, side = 128 * big, line = { size: 13, color: a.c.muted }, { g: ruler } = sheet(1, 1), room = SIZES.page - 2 * PAD, h = 14 + 210 + 14 + write(ruler, a.font, a.words.scan, line, room) + PAD, { el, g } = sheet(SIZES.page, h, 6), x = (SIZES.page - side) / 2;
    g.fillStyle = a.c.base; g.fillRect(0, 0, SIZES.page, h); g.fillStyle = a.c.white; g.beginPath(); g.roundRect(x, 14, side, side, 12 * big); g.fill(); g.drawImage(await load(svgUrl(a.qr)), x + 7 * big, 14 + 7 * big, 114 * big, 114 * big);
    const wide = lineWidth(g, a.font, a.words.scan, line); write(g, a.font, a.words.scan, line, room, { x: Math.max(PAD, (SIZES.page - wide) / 2), y: 14 + 210 + 14 }); return el;
  },
  // An Instagram story, 1080 by 1920: V6.5's preview at full size. Its words and its code keep clear of the top and the bottom, where Instagram puts its own.
  async story(a) {
    const w = 360, h = 640, side = 24, room = w - 2 * side, { el, g } = sheet(w, h), who = a.character ? await load(a.character) : null, ground = g.createLinearGradient(0, 0, w, h); ground.addColorStop(0, a.c.panelFrom); ground.addColorStop(1, a.c.panelTo); g.fillStyle = ground; g.fillRect(0, 0, w, h);
    if (who) { const by = Math.max(w / who.naturalWidth, h / who.naturalHeight), dw = who.naturalWidth * by, dh = who.naturalHeight * by; g.drawImage(who, (w - dw) * 0.8, (h - dh) * 0.18, dw, dh); } else await neutral(g, a, (w - 200) / 2, 150, 200);
    const shade = g.createLinearGradient(0, 0, 0, h); for (const [at, solid] of [[0, '99'], [0.34, '00'], [0.4, '00'], [0.62, 'E0'], [1, 'F0']] as const) shade.addColorStop(at, a.c.base + solid); g.fillStyle = shade; g.fillRect(0, 0, w, h);
    const face = 34, top = 88, name = { size: 15, weight: 700, line: 1.2, color: a.c.white }; await neutral(g, a, side, top, face); { const high = write(g, a.font, a.words.coach, name, room - face - 10); write(g, a.font, a.words.coach, name, room - face - 10, { x: side + face + 10, y: top + (face - high) / 2 }); }
    const box = 112, foot = h - 88, big = { size: 34, weight: 800, line: 1.08, track: -0.02, color: a.c.white }, see = { size: 15, weight: 600, line: 1.3, color: a.c.white }, line = `${a.words.join} ${a.words.classes}`, y = foot - box;
    write(g, a.font, line, big, room, { x: side, y: y - 16 - write(g, a.font, line, big, room) });
    g.fillStyle = a.c.white; g.beginPath(); g.roundRect(side, y, box, box, 12); g.fill(); g.drawImage(await load(svgUrl(a.qr)), side + 5, y + 5, box - 10, box - 10); const high = write(g, a.font, a.words.see, see, room - box - 14); write(g, a.font, a.words.see, see, room - box - 14, { x: side + box + 14, y: y + (box - high) / 2 }); return el;
  },
  // WhatsApp cuts a profile picture to a circle, so the ground runs to the corners.
  async dp(a) { const { el, g } = sheet(90, 90, 8), face = await load(faceUrl(a.avatar)); g.fillStyle = a.c.accent; g.fillRect(0, 0, 90, 90); g.drawImage(face, 0, 0, 90, 90); return el; },
  // Full to its edge, without V6's thin line around it: WhatsApp and phones draw their own corners.
  async group(a) {
    const w = SIZES.inside, h = w / 2.4, room = w - 2 * IN, { el, g } = sheet(w - 2 * EDGE, h - 2 * EDGE), name = { size: 20, weight: 700, line: 1.2, track: -0.01, color: a.c.ink };
    g.translate(-EDGE, -EDGE); await panel(g, a, 0, 0, w, h, 1, 1, false); if (!a.character) await neutral(g, a, w - IN - 72, h - IN - 72, 72); const y = IN + write(g, a.font, a.words.coach, name, room, { x: IN, y: IN }); write(g, a.font, a.words.classes, { size: 13, color: a.c.muted }, room, { x: IN, y }); return el;
  },
};
/** The picture as a PNG, or null where this device cannot draw one or a part of it could not be loaded: never a picture with something missing. */
export async function drawPicture(kind: Picture, a: Art): Promise<Blob | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
  try {
    await Promise.all([400, 600, 700, 800].map(w => document.fonts?.load(`${w} 16px ${a.font}`)));
    const el = await DRAW[kind](a); return await new Promise<Blob | null>(done => el.toBlob(done, 'image/png'));
  } catch { return null; }
}
