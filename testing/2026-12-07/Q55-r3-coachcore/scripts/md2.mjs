import {openMedia,consent,F} from './m.mjs'; import {trace} from './t.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coachb'); const ev=[]; trace(page,ev);
 await consent(page,'Ria Test',{photos:true,videos:true,sharing:true}); log(ev.join('\n'));
}
