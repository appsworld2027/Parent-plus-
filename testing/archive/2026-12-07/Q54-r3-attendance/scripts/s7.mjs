import {openAtt} from './h5.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); await openAtt(p); log((await L.text(p,1200)).split('\n').slice(4,22).join(' | ')); log(JSON.stringify((await L.btns(p)).filter(x=>/Apply|Fill|signal|Mark all/i.test(x)))); await L.shot(p,'signal-attendance-SC-011','02-coach-sees-suggestion'); }
