// The V6 colours that never change with the theme (02-DESIGN-SPEC.md section 1; the prototype's own CSS). Theme colours come from src/library.
export const INK = {
  ink: '#eaf3fa', muted: '#9fb4c6', soft: '#d5e3ee', date: '#cfe0ee', placeholder: '#7f95a8', white: '#ffffff', shade: '#08121c', frame: '#20364b',
  onMain: '#04202e', onAccent: '#10202b', onGood: '#06210f',
  good: '#7fd8a5', warn: '#f2c26b', bad: '#f28b8b', dot: '#ff6b6b', pillInk: '#2a1a24',
  line: 'rgba(255,255,255,0.09)', card: 'rgba(255,255,255,0.065)', hoverLine: 'rgba(255,255,255,0.28)', soft4: 'rgba(255,255,255,0.045)', tile: 'rgba(8,18,28,0.82)', overTile: 'rgba(8,18,28,0.75)', tileIcon: 'rgba(255,255,255,0.14)', raised: 'rgba(255,255,255,0.09)', field: 'rgba(255,255,255,0.06)',
  chip: 'rgba(255,255,255,0.07)', track: 'rgba(255,255,255,0.12)', bar: 'rgba(255,255,255,0.09)', ringTrack: 'rgba(255,255,255,0.1)', ringHole: '#0d1b29', segments: 'rgba(255,255,255,0.05)', pill: 'rgba(255,255,255,0.04)',
  nav: 'rgba(7,15,23,0.92)', heroFrom: 'rgba(8,18,28,0.38)', heroTo: 'rgba(8,18,28,0.18)', heroButton: 'rgba(255,255,255,0.12)', heroLine: 'rgba(255,255,255,0.14)', bandLine: 'rgba(255,255,255,0.18)', timer: 'rgba(16,32,43,0.14)',
  nextGlow: 'rgba(58,190,255,0.12)', number: 'rgba(58,190,255,0.16)', goodSoft: 'rgba(127,216,165,0.16)', warnSoft: 'rgba(242,194,107,0.14)', goodBanner: 'rgba(127,216,165,0.12)', chosenGlow: 'rgba(58,190,255,0.2)', sheet: 'rgba(0,0,0,0.6)', window: 'rgba(5,12,19,0.72)', windowShade: 'rgba(0,0,0,0.55)', list: '#12283b', finder: '#05090d', finderLine: 'rgba(255,255,255,0.75)', stop: '#2b0b0b', warnBox: 'rgba(242,194,107,0.12)', shineLow: 'rgba(255,255,255,0.04)', shineHigh: 'rgba(255,255,255,0.1)',
  // V6.6: where a line came from, how a skill is going, then and now.
  aim: 'rgba(255,255,255,0.08)', aimPart: 'rgba(242,194,107,0.2)', dotUp: 'rgba(127,216,165,0.2)', dotWork: 'rgba(242,194,107,0.18)', thenLine: 'rgba(127,216,165,0.35)', thenFrom: 'rgba(58,190,255,0.2)', thenTo: 'rgba(127,216,165,0.16)',
  paper: '#f7f3ee', paperInk: '#251d16', paperMuted: '#6d6257', paperLine: '#e4dccf', paperLabel: '#9a5b1e', browser: '#1a2735', browserField: '#0f1a25', toastBack: '#eaf3fa', toastInk: '#0b1b29', whatsapp: '#25d366', whatsappCard: '#0f2a24', whatsappBubble: '#1f6b4f', qr: '#0b1b29',
  // Welcome: the shadows behind the words on a picture, and under the phone.
  leadShade: 'rgba(0,0,0,0.55)', lineShade: 'rgba(0,0,0,0.6)', phoneShade: '0 18px 50px rgba(0,0,0,0.6), 0 0 90px rgba(143,227,196,0.18)',
  // The Record button and what belongs to it (V6.6-CHG-32).
  recordFace: '#f8fafd', recordInk: '#111217', recordShade: 'rgba(0,0,0,0.45)', tabOn: 'rgba(255,255,255,0.12)', ringMask: 'radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px))', ring: ['#4285f4', '#7b6cf6', '#c46be0', '#f0627e', '#fbab4a', '#4fcf8f', '#35b8f5', '#4285f4'],
  // The two sheets, Record anything and Class review (V6.6-CHG-33 to 36).
  halfWindow: 'rgba(5,12,19,0.18)', halfShade: 'rgba(0,0,0,0.5)', said: 'rgba(58,190,255,0.16)', saidInk: '#a9dcff', source: 'rgba(255,255,255,0.1)', film: '#000000', filmButton: 'rgba(0,0,0,0.2)', filmPressed: 'rgba(0,0,0,0.36)', filmShade: '0 0 3px rgba(0,0,0,0.95), 0 1px 6px rgba(0,0,0,0.8)', filmBad: '#ffb3ad', filmTrack: 'rgba(255,255,255,0.35)', cover: '#0b0c0f', filmBar: 'rgba(16,18,22,0.86)', filmPlain: 'rgba(255,255,255,0.2)', filmRecord: '#ff453a', switchOff: 'rgba(255,255,255,0.18)',
  // A picture for a parent, as the parent's card shows it (V6-SCR-63).
  pictureInk: '#1d2733', pictureQuiet: '#5b6875', pictureBack: '#0b0c0f',
  // Fill in the notes (V6.6-CHG-35).
  aiCard: '#17404a', aiShade: '0 4px 16px rgba(0,0,0,0.45)', fileBox: 'rgba(255,255,255,0.08)',
  // Class history (V6.6-CHG-37): a class or week with nothing said yet.
  weekWaits: 'rgba(255,255,255,0.08)',
  // The three previews on Share your page (V6-SCR-56), each in its own app's colours.
  instagram: '#d62976', facebook: '#1877f2', postInk: '#1c1e21', postQuiet: '#5f6368', postLink: '#eef0f3', chatBack: '#e9dfd3', chatDots: 'radial-gradient(#d8cbbb 1.2px, transparent 1.4px)', chatBubble: '#d9fdd3', chatLink: '#c9f0c2', chatQuiet: '#52705a', chatTick: '#0a7fb8', cardShadow: '0 18px 40px rgba(0,0,0,0.4)', chatShadow: '0 1px 2px rgba(0,0,0,0.2)', storyBar: 'rgba(255,255,255,0.45)',
  storyShade: 'linear-gradient(180deg, rgba(8,12,20,0.6) 0, transparent 34%, transparent 44%, rgba(8,12,20,0.88) 82%)',
} as const;
export type Ink = typeof INK;
