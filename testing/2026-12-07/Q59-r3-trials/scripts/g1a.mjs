export default async function({page,L,log}){
  const T=await import('./tl.mjs?v='+Date.now()); await T.toBatch(page);
  const A='a'; const sh=(id,s)=>L.shot(page,id,s);
  const run=async(id,tag,inp,step)=>{ const r=await T.tryAdd(page,inp); log(`${id} ${tag} saved=${r.saved} alerts=${JSON.stringify(r.alerts)}`); if(step) await sh(id,step); if(!r.saved) await T.cancelForm(page); return r; };
  // X-004 child name boundary
  await run('trial-requests-X-004','name1',{name:'a'},'01-name-1char');
  await run('trial-requests-X-004','name80',{name:A.repeat(80)},null);
  let r=await run('trial-requests-X-004','name100',{name:'b'.repeat(100)},'02-name-100chars-result');
  r=await run('trial-requests-X-004','name101',{name:'c'.repeat(101)},'03-name-101chars-result');
  // X-005 valid names
  for(const [i,n] of [' Test Child  ','आरव शर्मा',"Zoë O'Neil-D’Souza",'q59 Test Child'].entries()) await run('trial-requests-X-005','valid'+i,{name:n},i==3?'01-valid-names':null);
  // X-008 phone boundary
  for(const p of ['+10000000','+100000000000000','+1000000','+1000000000000000']) await run('trial-requests-X-008','ph '+p,{name:'q59 Phone '+p.length,phone:p},null);
  await sh('trial-requests-X-008','01-after-phone-boundaries');
  // X-009 valid phones
  for(const p of ['+910000000001',' +91 90000 59001 ','9000059002']) await run('trial-requests-X-009','ph '+p,{name:'q59 Valid phone '+p.trim().slice(-4),phone:p},null);
  // X-012/013 notes
  await run('trial-requests-X-012','note1',{name:'q59 Note1',note:'a'},null);
  await run('trial-requests-X-012','note300',{name:'q59 Note300',note:'a'.repeat(300)},null);
  await run('trial-requests-X-012','note301',{name:'q59 Note301',note:'a'.repeat(301)},'01-note-301');
  await run('trial-requests-X-012','note500',{name:'q59 Note500',note:'a'.repeat(500)},null);
  await run('trial-requests-X-012','note501',{name:'q59 Note501',note:'a'.repeat(501)},null);
  for(const [i,n] of ['आरव शर्मा',"Zoë O'Neil-D’Souza",'Test announcement: bring an apron'].entries()) await run('trial-requests-X-013','note '+n.slice(0,12),{name:'q59 NoteV'+i,note:n},i==2?'01-valid-notes':null);
  // X-011 invalid notes: empty (optional field), spaces
  await run('trial-requests-X-011','empty note',{name:'q59 EmptyNote',note:''},'01-empty-note');
  await run('trial-requests-X-011','5 spaces note',{name:'q59 SpacesNote',note:'     '},'02-spaces-note');
  log('CARD '+(await T.card(page)).replace(/\n+/g,' | ').slice(0,2500));
}
