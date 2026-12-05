// Rule-based splitter: assigns transcript sentences to roster children by exact
// full-name or first-name match. No nickname guessing. Shared first names leave the
// sentence unassigned so the tutor chooses; so does a sentence naming several children. Pure; every output is a transcript substring.
export type RosterChild={id:string;name:string};
export type SplitItem={studentId:string|null;text:string};
const norm=(s:string)=>s.normalize('NFC').toLocaleLowerCase();
const esc=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const has=(sentence:string,name:string)=>new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${esc(norm(name.trim())).replace(/\s+/g,'\\s+')}(?![\\p{L}\\p{M}\\p{N}])`,'u').test(norm(sentence));
const first=(n:string)=>n.trim().split(/\s+/)[0]??'';
export function splitByChild(text:string,roster:RosterChild[]):{items:SplitItem[];unassigned:string}{
  const sentences=(text.match(/[^.!?।\n]+[.!?।]*/g)??[]).map(s=>s.trim()).filter(Boolean);
  const items:SplitItem[]=[];const loose:string[]=[];
  for(const sentence of sentences){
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
    if(ids.length===1&&!ambiguous)items.push({studentId:ids[0],text:sentence});
    else loose.push(sentence);
  }
  return{items,unassigned:loose.join(' ')};
}
