// every sentence of the core rules and of A8/A6/C2 taken out in turn: does check:docs turn red?
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync} from 'node:fs';import {execFileSync,spawnSync} from 'node:child_process';import {join,resolve,dirname} from 'node:path';import {tmpdir} from 'node:os';
const a=readFileSync('AGENTS.md','utf8'),D='docs/session-handover/RULES-DETAIL.md',d=readFileSync(D,'utf8');
const run=(t,det=d)=>{const dir=mkdtempSync(join(tmpdir(),'r-'));execFileSync('git',['init','-q'],{cwd:dir});for(const[f,x]of[['AGENTS.md',t],[D,det]]){mkdirSync(dirname(join(dir,f)),{recursive:true});writeFileSync(join(dir,f),x)}execFileSync('git',['add','-A'],{cwd:dir});return spawnSync('node',[resolve('scripts/check-docs.mjs')],{cwd:dir,encoding:'utf8'}).stdout.split('\n').filter(l=>/CORE RULE|^RULE|RULE [AC]\d/.test(l))};
console.log('unchanged',run(a));
const core=a.split('\n').filter(l=>/^\d+\. /.test(l)).slice(0,10);
for(const l of core)for(const s of l.replace(/^\d+\. /,'').split(/(?<=\.)\s+/)){const r=run(a.replace(s,''));console.log(r.length?'RED  ':'GREEN',s)}
console.log('A8 emptied',run(a.replace(/\| A8 \|.*\|/,'| A8 | |')));
console.log('freeze corrected to the founder\'s newest word:',run(a.replace(/^1\. V6\.6 is frozen\..*$/m,'1. The V6.6 freeze is lifted. Build only what V6.6 and the approved documents describe; new ideas go on a list for the founder.')));
