export default async function({getPage,L,log}){ const page=await getPage('coachb');
 const t=await L.text(page,7000); log('before retry: '+t.split('\n').filter(l=>/saved privately|could not|Choose a|Upload not/.test(l)).join(' | '));
 const dis=async n=>page.getByRole('button',{name:n,exact:true}).first().isDisabled().catch(e=>'n/a');
 log('Close class media disabled='+await dis('Close class media')+'; Choose photo disabled='+await dis('Choose consented class photo')+'; Choose video disabled='+await dis('Choose consented class video'));
 await page.getByRole('button',{name:'Retry same class media upload'}).click(); await page.waitForTimeout(2500);
 log('after retry: '+(await L.text(page,7000)).split('\n').filter(l=>/saved privately|could not|Choose a|Upload not/.test(l)).join(' | '));
 await L.shot(page,'md5','after-retry');
}
