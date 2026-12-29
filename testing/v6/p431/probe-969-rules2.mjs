// P431, round two of #969: each core sentence taken out in turn, does check:docs turn red? Run from a checkout of the pull request.
import {tmpdir} from 'node:os';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync} from 'node:fs';import {execFileSync,spawnSync} from 'node:child_process';import {join,resolve,dirname} from 'node:path';
const a=readFileSync('AGENTS.md','utf8'),D='docs/session-handover/RULES-DETAIL.md',d=readFileSync(D,'utf8');
const run=t=>{const dir=mkdtempSync(join(tmpdir(),'m-'));execFileSync('git',['init','-q'],{cwd:dir});for(const[f,x]of[['AGENTS.md',t],[D,d]]){mkdirSync(dirname(join(dir,f)),{recursive:true});writeFileSync(join(dir,f),x)}execFileSync('git',['add','-A'],{cwd:dir});return spawnSync('node',[resolve('scripts/check-docs.mjs')],{cwd:dir,encoding:'utf8'}).stdout.split('\n').filter(l=>/CORE RULE|^RULE/.test(l))};
console.log('unchanged',run(a).length);
for(const l of a.split('\n').filter(l=>/^\d+\. /.test(l)).slice(0,10))for(const s of l.replace(/^\d+\. /,'').split(/(?<=\.)\s+|(?<=;)\s+/))console.log(run(a.replace(s,'')).length?'RED  ':'GREEN',s);
console.log('A8 emptied',run(a.replace(/\| A8 \|.*\|/,'| A8 | |')).length,'| A8 without push',run(a.replace(' or a push text','')).length,'| old freeze put in rule 1',run(a.replace(/^1\. .*$/m,'1. V6.6 is frozen.')).length);
