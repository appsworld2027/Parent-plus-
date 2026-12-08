import {api} from './lib5.mjs';
export default async function({coach:page,pages,L,log}){
  const c2=pages.coach2; const LINK='ca85a98e-2a77-4c35-bff5-3163bc09dcaf',H='aadf4f76-e6ca-4ddf-a3c8-7e0bd06662d3',ACA='561163d0-2a7d-4d0e-91ca-7899e106dc55',CH='ce029a6f-b724-427f-b53c-a35a0446f69b';
  const Q=async(l,pg,m,p,b,o)=>{ const r=await api(pg,m,p,b,o); log(l+': '+r.status+' '+r.body.slice(0,130).replace(/\s+/g,' ')); };
  await Q('coach2 reads Ria academy students',c2,'GET',`/rest/v1/students?select=id,name&academy_id=eq.${ACA}`);
  await Q('coach2 reads observations of Ria academy',c2,'GET',`/rest/v1/observations?select=id,note&academy_id=eq.${ACA}`);
  await Q('coach2 reads handoffs',c2,'GET',`/rest/v1/parent_feedback_handoffs?select=id,snapshot&academy_id=eq.${ACA}`);
  await Q('coach2 reads family_messages',c2,'GET',`/rest/v1/family_messages?select=id,body&link_id=eq.${LINK}`);
  await Q('coach2 sends into Ria thread',c2,'POST','/rest/v1/rpc/send_family_message',{target_link:LINK,body_in:'cross academy probe'});
  await Q('coach2 reads attendance',c2,'GET',`/rest/v1/attendance?select=id&academy_id=eq.${ACA}`);
  await Q('coach2 reads parent_signals',c2,'GET','/rest/v1/parent_signals?select=*');
  await Q('control: coach1 reads own students (count shown)',page,'GET',`/rest/v1/students?select=id&academy_id=eq.${ACA}`);
  // CP9.1-F load failure on list
  await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Students'}).waitFor({timeout:40000});
  await page.route('**/rest/v1/observations**',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1200); await page.getByRole('button',{name:'Child cards',exact:true}).click(); await page.waitForTimeout(9000);
  const t=await L.text(page,4000); log('LIST with observations 500: '+t.replace(/\n+/g,' / ').slice(100,520)+' | retryBtn='+(await page.getByRole('button',{name:/Retry|Try again/i}).count())); await L.shot(page,'child-card-CP9.1-F','01-load-fails'); await page.unroute('**/rest/v1/observations**');
}
