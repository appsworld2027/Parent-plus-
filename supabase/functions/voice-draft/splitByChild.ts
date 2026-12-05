// Rule-based splitter: assigns transcript sentences to roster children by exact
// full-name or first-name match. No nickname guessing. Shared first names leave the
// sentence unassigned so the tutor chooses; so does a sentence naming several children. Pure; every output is a transcript substring.
export type RosterChild={id:string;name:string};
export type SplitItem={studentId:string|null;text:string;flag?:string};
// Safety categories are never sent to parents (tutor decides the follow-up). Wording categories only warn the tutor while reviewing.
export const SAFETY_FLAGS=['injury','distress','harm','disclosure'] as const;
export const WORDING_FLAGS=['ranking','label-word'] as const;
export type SplitResult={items:SplitItem[];unassigned:string;unassignedFlag?:string;batch:string;flags:string[]};
const W='(?<![\\p{L}\\p{M}\\p{N}])',E='(?![\\p{L}\\p{M}\\p{N}])';
const rule=(src:string)=>new RegExp(`${W}(?:${src})${E}`,'iu');
// Order = severity (first match wins for a single label; every match is still reported in `flags`).
const FLAG_RULES:[string,RegExp][]=[
  ['disclosure',rule("(?:hurts?|hits?|touch(?:es|ing)?|scares?|beats?|shouts?|yells?|threatens?)\\s+(?:at\\s+)?(?:her|him|them)|(?:dad|mom|mum|father|mother|uncle|aunt|brother|sister|parents?|someone|somebody|stranger)\\s+(?:\\w+\\s+)?(?:shouts?|yells?|hits?|beats?|hurts?|touch(?:es|ing)?|scares?|locks?)|(?:at home|someone at home)[^.!?]*(?:hurts?|hits?|scares?|shouts?|yells?)|afraid to go home|(?:doesn['’]?t|does not|do not|don['’]?t) feel safe|not safe|unsafe|secret|touched by|abus\\w*|locks? (?:him|her|them)|peet\\w*|nobody talks to|disappear|मारता|पीटते")],
  ['harm',rule("(?:was |got |been |gets? |being )hit|hits? (?:him|her|them|another|a|the|his|me|others?)|hitting|bully|bullies|bullied|bullying|teas(?:e|es|ed|ing)|picked on|punch(?:ed|es)?|kick(?:ed|s)?|slap(?:ped|s)?|beaten|beat (?:him|her|them|up)|bite|bitten|(?:was |got |been )pushed|pushed (?:him|her|them|another|a|the|his)|pushes (?:him|her|them)|shoved|threat(?:en|ened)|maara|maar\\s+(?:diya|di)|मारा")],
  ['injury',rule("fell(?! in love| behind| short| asleep| for)|fall|fallen|hurts?|injur\\w*|bleed\\w*|nosebleed|bruis\\w*|sprain\\w*|twist(?:ed)?|ankle|limp(?:ing|ed|s)?|black eye|swollen|dizzy|faint(?:ed|ing)?|vomit\\w*|throw(?:ing|n)? up|sick(?! of)|ill|pale|allerg\\w*|fever|burn(?:t|ed)?(?! through)|choke[ds]?|fracture\\w*|broke(?:n)? (?:his|her|their|a)|stitches|wound\\w*|cut (?:his|her|their|a)|bandage|seizure|headache|stomach ?ache|chest pain|pain|asthma|shaking|trembling|(?:looks?|looked|very|too|so) thin|chot|dard|bukhar|ulti|khoon|चोट|दर्द|बुखार|उल्टी|खून")],
  ['distress',rule("cried(?! with laughter)|crying|cries|sobbing|in tears|roya|royi|rone|ro (?:raha|rahi)|रोया|रोई|upset|scared|panic\\w*|afraid|frightened|anxious|withdrawn|screamed|lonely|sad|nobody likes|no one likes|(?:doesn['’]?t|does not|don['’]?t) want to come")],
  ['ranking',rule("best in (?:the )?class|top of the class|worst in (?:the )?class|rank(?:ed|ing)?|better than|worse than|number one|first in class|last in class")],
  ['label-word',rule("lazy|slow|stupid|dumb|weak|naughty|bad child|useless|backward|dull")],
];
const GROUP=rule("every(?:one|body)(?!\\s+else)|every child|all the children|all of them|all (?:the )?kids|whole (?:group|class|batch)|the (?:class|group|batch|kids|children)|class|क्लास|कक्षा|सब बच्चे|सभी बच्चे|सारे बच्चे");
export const flagsOf=(sentence:string):string[]=>FLAG_RULES.filter(([,re])=>re.test(sentence)).map(([k])=>k);
const norm=(s:string)=>s.normalize('NFC').toLocaleLowerCase();
const esc=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const has=(sentence:string,name:string)=>new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${esc(norm(name.trim())).replace(/\s+/g,'\\s+')}(?![\\p{L}\\p{M}\\p{N}])`,'u').test(norm(sentence));
const first=(n:string)=>n.trim().split(/\s+/)[0]??'';
// One parent note per child (G2 fix 6): sentences about the same child are joined in the order spoken. A safety sentence is never
// joined into that note (it would hold back or leak the rest): it stays one separate coach-only item per child and category.
function oneNotePerChild(items:SplitItem[]):SplitItem[]{
  const out:SplitItem[]=[];const slot=new Map<string,SplitItem>();
  for(const item of items){
    const safety=!!item.flag&&(SAFETY_FLAGS as readonly string[]).includes(item.flag);
    const key=`${item.studentId}|${safety?item.flag:'note'}`;const at=slot.get(key);
    if(!at){const copy={...item};slot.set(key,copy);out.push(copy);continue;}
    at.text=`${at.text} ${item.text}`;if(!at.flag&&item.flag)at.flag=item.flag;
  }
  return out;
}
export function splitByChild(text:string,roster:RosterChild[]):SplitResult{
  const sentences=(text.match(/[^.!?।\n]+[.!?।]*/g)??[]).map(s=>s.trim()).filter(Boolean);
  const items:SplitItem[]=[];const loose:string[]=[];const batch:string[]=[];const flags=new Set<string>();const looseFlags:string[]=[];
  for(const sentence of sentences){
    const found=flagsOf(sentence);found.forEach(f=>flags.add(f));
    const ids:string[]=[];const unclear=new Set<string>();const named=new Set<string>();
    for(const child of roster){
      if(has(sentence,child.name)){ids.push(child.id);named.add(norm(first(child.name)));continue;}
      const given=first(child.name);if(!given||!has(sentence,given))continue;
      if(roster.filter(o=>norm(first(o.name))===norm(given)).length>1)unclear.add(norm(given));else ids.push(child.id);
    }
    // A full name settles its shared first name, but only if the sentence does not also use the bare first name again.
    const count=(re:RegExp)=>(norm(sentence).match(re)??[]).length;
    const groupBroken=(g:string)=>count(new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${esc(g)}(?![\\p{L}\\p{M}\\p{N}])`,'gu'))>roster.filter(o=>norm(first(o.name))===g&&has(sentence,o.name)).length;
    const ambiguous=[...unclear].some(g=>!named.has(g))||[...named].some(g=>roster.filter(o=>norm(first(o.name))===g).length>1&&groupBroken(g));
    // A sentence naming two or more children is never copied to each parent: the tutor decides (privacy, A8).
    if(ids.length===1&&!ambiguous)items.push({studentId:ids[0],text:sentence,...(found.length?{flag:found[0]}:{})});
    else if(ids.length===0&&!unclear.size&&GROUP.test(sentence)&&!found.some(f=>(SAFETY_FLAGS as readonly string[]).includes(f)))batch.push(sentence);
    else{loose.push(sentence);if(found.length)looseFlags.push(found[0]);}
  }
  const unassignedFlag=FLAG_RULES.map(([k])=>k).find(k=>looseFlags.includes(k));
  return{items:oneNotePerChild(items),unassigned:loose.join(' '),...(unassignedFlag?{unassignedFlag}:{}),batch:batch.join(' '),flags:[...flags]};
}
