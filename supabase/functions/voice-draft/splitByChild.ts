// Rule-based splitter: assigns transcript sentences to roster children by any whole part of the name with 2 letters or more ("S. Anand" is
// Anand; an accent makes no difference). No nickname guessing. A part two children share leaves the sentence unassigned so the tutor
// chooses; so does a sentence naming several children. Pure; every output is a transcript substring.
// It only sorts. What may be sent is decided by src/shared/childNames.ts and the same rule in the database, which are stricter.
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
const norm=(s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').toLocaleLowerCase();
// Names that are also everyday words: they are the child only with a capital ("Joy sang", not "a joy to teach").
const EVERYDAY=new Set('an am as art autumn basil bill bob brook can dawn do drew faith fern frank gene go grace grant guy hazel he heather hi hope iris is it ivy jack jade jay jewel joy june lily mark may me melody mercy miles my no noble on or patience pat pearl penny poppy ray rich river rob robin rose ruby sandy sky so sterling storm summer sunny true to up us violet we will winter'.split(' '));
type Word={key:string;capital:boolean;start:number;end:number;used:boolean};
// "Anand's" is the word Anand; its s is no part of a name.
const wordsOf=(s:string):Word[]=>[...s.matchAll(/[\p{L}\p{M}\p{N}]+/gu)].filter(m=>!(/^s$/i.test(m[0])&&/['\u2019]/.test(s[m.index-1]??''))).map(m=>({key:norm(m[0]),capital:m[0][0]!==m[0][0].toLocaleLowerCase(),start:m.index,end:m.index+m[0].length,used:false}));
const isName=(w:Word)=>w.capital||!EVERYDAY.has(w.key);
type Known={id:string;all:string[];parts:Set<string>};
const knownOf=(roster:RosterChild[]):Known[]=>roster.map(c=>{const all=wordsOf(c.name).map(w=>w.key);return{id:c.id,all,parts:new Set(all.filter(p=>[...p].length>1))};}).filter(k=>k.all.length>0);
// Whole names first, longest first; then the parts that are left. Words side by side ("Aarav Rao") are read together.
function namedIn(sentence:string,kids:Known[]):{ids:string[];unclear:boolean}{
  const words=wordsOf(sentence),ids=new Set<string>();let unclear=false;
  const take=(owners:Known[])=>{if(owners.length===1)ids.add(owners[0].id);else if(owners.length)unclear=true;};
  const beside=(i:number)=>/^[\s.'\u2019-]*$/.test(sentence.slice(words[i-1].end,words[i].start));
  for(const n of [...new Set(kids.filter(k=>k.all.length>1).map(k=>k.all.join(' ')))].sort((a,b)=>b.split(' ').length-a.split(' ').length)){
    const all=n.split(' ');
    for(let i=0;i+all.length<=words.length;i++){
      const run=words.slice(i,i+all.length);
      if(run.some((w,j)=>w.used||w.key!==all[j]||(j>0&&!beside(i+j))))continue;
      run.forEach(w=>{w.used=true;});take(kids.filter(k=>k.all.join(' ')===n));
    }
  }
  const ownersOf=(w:Word)=>w.used||!isName(w)?[]:kids.filter(k=>k.parts.has(w.key)||(k.all.length===1&&k.all[0]===w.key));
  for(let i=0;i<words.length;i++){
    let owners=ownersOf(words[i]);if(!owners.length)continue;
    while(i+1<words.length&&beside(i+1)){const both=ownersOf(words[i+1]).filter(k=>owners.includes(k));if(!both.length)break;owners=both;i++;}
    take(owners);
  }
  return{ids:[...ids],unclear};
}
// A dot after a single letter ends a sentence, unless that letter is an initial in some child's name ("S. Anand").
function sentencesOf(text:string,kids:Known[]):string[]{
  const initials=new Set(kids.flatMap(k=>k.all.filter(p=>[...p].length===1)));
  const out:{start:number;end:number}[]=[];
  for(const m of text.matchAll(/[^.!?।\n]+[.!?।]*/g)){
    const last=out[out.length-1],tail=last&&/(?:^|[^\p{L}\p{M}\p{N}])([\p{L}]\p{M}*)\.$/u.exec(text.slice(last.start,last.end));
    if(last&&tail&&initials.has(norm(tail[1]))&&last.end===m.index)last.end=m.index+m[0].length;else out.push({start:m.index,end:m.index+m[0].length});
  }
  return out.map(r=>text.slice(r.start,r.end).trim()).filter(Boolean);
}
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
// flagged: V6.6 on the phone knows more words for harm than this live list (spoken.ts); the function itself asks as before.
export function splitByChild(text:string,roster:RosterChild[],flagged:(sentence:string)=>string[]=flagsOf):SplitResult{
  const kids=knownOf(roster),sentences=sentencesOf(text,kids);
  const items:SplitItem[]=[];const loose:string[]=[];const batch:string[]=[];const flags=new Set<string>();const looseFlags:string[]=[];
  for(const sentence of sentences){
    const found=flagged(sentence);found.forEach(f=>flags.add(f));
    const {ids,unclear}=namedIn(sentence,kids);
    // A sentence naming two or more children is never copied to each parent: the tutor decides (privacy, A8).
    if(ids.length===1&&!unclear)items.push({studentId:ids[0],text:sentence,...(found.length?{flag:found[0]}:{})});
    else if(ids.length===0&&!unclear&&GROUP.test(sentence)&&!found.some(f=>(SAFETY_FLAGS as readonly string[]).includes(f)))batch.push(sentence);
    else{loose.push(sentence);if(found.length)looseFlags.push(found[0]);}
  }
  const unassignedFlag=FLAG_RULES.map(([k])=>k).find(k=>looseFlags.includes(k));
  return{items:oneNotePerChild(items),unassigned:loose.join(' '),...(unassignedFlag?{unassignedFlag}:{}),batch:batch.join(' '),flags:[...flags]};
}
