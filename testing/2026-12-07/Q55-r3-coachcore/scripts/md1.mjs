import {openMedia,consent,pickSubjects,upload,F} from './m.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coachb'); await openMedia(page);
 await consent(page,'Ria Test',{photos:true,videos:true,sharing:true}); log('N1: '+(await L.text(page,6000)).split('\n').filter(l=>/permission|error|could not/i.test(l)).slice(0,4).join(' | '));
 await consent(page,'Aarav Test',{photos:true}); log('N2: '+(await L.text(page,6000)).split('\n').filter(l=>/permission recorded|error|could not/i.test(l)).slice(0,3).join(' | '));
 await L.shot(page,'md1','consents');
 await pickSubjects(page,['Ria Test']); await upload(page,'photo',F+'clay1.jpg');
 log('N3: '+(await L.text(page,6000)).split('\n').filter(l=>/saved|error|could|Saved class media|photo ·/i.test(l)).slice(0,6).join(' | ')); await L.shot(page,'md1','after-upload');
}
