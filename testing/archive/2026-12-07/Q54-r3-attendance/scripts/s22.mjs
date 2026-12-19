import {openSched as openAtt} from './h6.mjs'; import {checked} from './h4.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach',[392,844]); await openAtt(p,'20:10'); await p.waitForTimeout(1500); log('device2 20:10: '+await checked(p)); await L.shot(p,'signal-attendance-X-006','03-device2-after-signin'); }
