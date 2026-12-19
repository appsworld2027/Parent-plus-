export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now());
 const page=S.coach2dev.page; await H.openBatch(page,'Sunrise Under-10'); const t=(await L.text(page,20000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); log(t.slice(i,i+14).join(' | '));
 await page.getByText('Teaching path',{exact:true}).first().scrollIntoViewIfNeeded(); await H.shots(page,['teaching-path-SC-012','teaching-path-X-030'],'02-after-reload-second-device');
 const pp=S.parent.page; await pp.reload({waitUntil:'networkidle'}); await pp.waitForTimeout(3000); log('PARENT teaching: '+(await L.lines(pp,/path|Path|Stage|stage|clay|script|Robert|Getting|version/i,9000)).slice(0,8).join(' | ')); 
}
