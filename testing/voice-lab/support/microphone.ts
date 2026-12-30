// The pretend microphone. Chromium itself plays our invented sound (playwright.voice-lab.config.ts); this stands before the browser's own question, notes what was asked for and lets a test refuse, pull or silence it.
import type { Page } from '@playwright/test';
export type Asked = { audio: Record<string, unknown> | true };
declare global { interface Window { pretendMic: { asked: any[]; tracks: MediaStreamTrack[]; refuse: string[]; wait: number } } }

export async function pretendMicrophone(page: Page) {
  await page.addInitScript(() => {
    const m = navigator.mediaDevices; if (!m) return; const ask = m.getUserMedia.bind(m); window.pretendMic = { asked: [], tracks: [], refuse: [], wait: 0 };
    m.getUserMedia = async want => { const me = window.pretendMic; me.asked.push(JSON.parse(JSON.stringify(want))); if (me.wait) await new Promise(done => setTimeout(done, me.wait)); const no = me.refuse.shift(); if (no) throw new DOMException('refused by the test', no); const s = await ask(want); me.tracks.push(...s.getTracks()); return s; };
  });
  const last = (run: 'end' | 'mute' | 'unmute') => page.evaluate(what => { const t = window.pretendMic.tracks.at(-1)!; if (what === 'end') { t.stop(); t.dispatchEvent(new Event('ended')); } else { Object.defineProperty(t, 'muted', { value: what === 'mute', configurable: true }); t.dispatchEvent(new Event(what)); } }, run);
  return {
    /** What the page asked for, each time. */ asked: (): Promise<Asked[]> => page.evaluate(() => window.pretendMic.asked),
    /** The next questions are refused, one name each: 'NotAllowedError', 'NotFoundError'. */ refuse: (...names: string[]) => page.evaluate(n => { window.pretendMic.refuse.push(...n); }, names),
    /** The browser takes this long to answer. */ wait: (ms: number) => page.evaluate(n => { window.pretendMic.wait = n; }, ms),
    /** How many microphones are still on. */ open: (): Promise<number> => page.evaluate(() => window.pretendMic.tracks.filter(t => t.readyState === 'live').length),
    /** The headset is pulled. */ pull: () => last('end'), /** A call takes it: phones only silence it. */ call: () => last('mute'), /** The call is over. */ back: () => last('unmute'),
  };
}
export type Microphone = Awaited<ReturnType<typeof pretendMicrophone>>;
