// Whether a line of an AI says more than its passage: every word that carries something must have been said there, in English or in Hindi (docs/product/class-listener/CONTRACT.md, decisions 6 to 8).
import type { Line } from '../core/types';
import { same } from './words';

/** Small words and words of telling. They add nothing about a child or a class. */
const FREE = `a an the and of to in on at with for from as by into while during is are was were be been being am has have had having do does did done doing her his hers their its it this that these those she he they them him which there then also too very really so quite much today class session lesson coach said says told tell asked ask praised praise called reminded remind worked work working practised practise practiced practice practicing practising showed show showed shown showing kept keep keeping made make making got get getting went go going gave give given can needs need needed still time part way own way s`;
/** Beside them, in a line about nobody alone. */
const OF_CLASS = 'class classes child children kid kids everyone everybody students group whole all together team we our us you your some many activity activities exercise exercises skill skills started start began begin finished learning learned learnt spent used';
const OF_NEXT = 'next will could plan planned continue again more try bring you your we us our let lets start help home';
const PRAISE = 'good great nice nicely well excellent excellently perfect perfectly super superb lovely wonderful wonderfully fantastic amazing awesome brilliant brilliantly beautiful beautifully';
const TROUBLE = 'hard difficult difficulty tricky tough challenging found find struggled struggling trouble';
/** What is one thing in several words or in two languages. A Hindi word may stand in more than one row. */
const ALIKE = `knee ghutna|hand haath|arm haath|foot feet paer|leg paer tang|back peeth kamar|waist hip kamar|head sar|neck gardan|stomach tummy belly core pet|shoulder kandhe|elbow kohni|finger ungli|eye aankh|breath breathe breathing saans|heel edi|toe panje|face chehra|ear kaan|mouth muh|thigh jaangh
|straight straighten seedha seedhe seedhi|bend bent modo modna|raise lift up higher uthao uthana upar|up upar|high upar|lower down neeche|forward ahead front aage saamne|back behind backward peeche|look see watch saw seen dekho dekha dekhte dekhenge|open kholo khula|close band|jump kudo kudna kuda kudenge|run ran bhago bhagna daudo daudna daudenge|slow slowly gentle gently dheere aaram|fast quick quickly tez jaldi|again repeat phir dobara|more zyada aur|catch caught pakdo pakadna|throw threw thrown phenko|hold held pakdo tikao sambhalo|dance dancing naach naacho naachenge|sing sang song gao gaana|play game khel khelo khela khelenge|listen suno suna|focus attention concentrate dhyan|careful carefully dhyan sambhalo sambhal|help madad|share sharing|turn ghumo ghumao|stretch kheencho failao|lean jhuko jhukao
|effort hard mehnat|effort try tried trying koshish|brave bravely bravery courage himmat bahadur|improve improvement improving better progress sudhar behtar|enjoy fun maza maze|tired thak thaka|practise practice abhyas|bring lana laye lao|home ghar homework|tomorrow kal|week hafte|next agla|rope rassi|ball gend|mat chatai matta|story kahani|together milkar saath|first pehla pehle|time baar|finally aakhirkar|own alone herself himself khud akele independently|strong strength strongly taakat|stand stood khade utho|sit sat baitho|walk chalna chalte|start begin began shuru|learn learned learnt learning seekho seekhna seekhenge seekha sikhaya|all everyone everybody whole children class sab sabne sabko bachche|both dono|new naya|correct correctly right sahi theek|not no never nahi mat dont didnt cannot cant without bina|water paani|happy khush|confident confidently confidence|patient patiently patience|steady steadily|smooth smoothly|energy energetic|balance balanced balancing|leave left right idhar udhar`;

const stem = (w: string): string => {
  let s = w; if (s.length > 4 && s.endsWith('ies')) s = `${s.slice(0, -3)}y`; else if (s.length > 3 && /[^sui]s$/.test(s)) s = s.slice(0, -1); else if (s.length > 5 && s.endsWith('ing')) s = s.slice(0, -3); else if (s.length > 4 && s.endsWith('ed')) s = s.slice(0, -2);
  if (/([bdgmnprt])\1$/.test(s) && s !== w) s = s.slice(0, -1); return s.length > 3 && s.endsWith('e') ? s.slice(0, -1) : s;
};
const words = (t: string) => new Set(t.split(/\s+/).map(stem));
const FREE_IN = words(FREE), CLASS_IN = words(OF_CLASS), NEXT_IN = words(OF_NEXT), PRAISE_IN = words(PRAISE), TROUBLE_IN = words(TROUBLE), ROWS = new Map<string, number[]>();
for (const [i, row] of ALIKE.split('|').entries()) for (const w of row.trim().split(/\s+/)) { const k = stem(w); if (!ROWS.get(k)?.includes(i)) ROWS.set(k, [...(ROWS.get(k) ?? []), i]); }

const tokens = (t: string) => (t.match(/[\p{L}\p{M}\p{N}'’]+/gu) ?? []).map(w => same(w.replace(/['’]s$/u, '')));
const NOT = /^(?:not|no|never|nahi|mat|dont|didnt|doesnt|isnt|wasnt|cannot|cant|couldnt|wont|without|bina|nobody|arent|werent)$/;
/** Told as a request and not as done. */
const ASKED = /(?<![a-z])(?:ask|remind|need|practi[sc]|told|work(?:ed|ing)? on|help|could|should|next|again|try)/i;
/** The first word of the line that its passage does not hold, or null. `line` has its labels taken out; `said`: the passage in the spelling of the rules. */
export function strangeWord(line: string, said: string[], part: Line['part'], praised: boolean, hard: boolean): string | null {
  const own = new Set(said.map(stem)), rows = new Set(said.flatMap(w => ROWS.get(stem(w)) ?? []));
  for (const w of tokens(line)) {
    const k = stem(w); if (!k || own.has(k) || FREE_IN.has(k)) continue; if (praised && PRAISE_IN.has(k)) continue;
    if (part !== 'child' && part !== 'parent' && CLASS_IN.has(k)) continue; if (part === 'next' && NEXT_IN.has(k)) continue; if (hard && TROUBLE_IN.has(k)) continue;
    if (ROWS.get(k)?.some(i => rows.has(i))) continue; return w;
  }
  return null;
}
/** "Did not bend" told as "bent". */
export const turned = (line: string, said: string[], part: Line['part']): boolean => part !== 'hard' && part !== 'next' && said.some(w => NOT.test(w)) && !tokens(line).some(w => NOT.test(w)) && !ASKED.test(line);
