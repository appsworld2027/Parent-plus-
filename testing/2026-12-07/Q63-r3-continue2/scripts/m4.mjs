import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page,tc=S.tok.coach;
 const aar='bf757674-fb70-4fe6-97a3-69db899eef2b', kia='6cb01ef3-f05b-4bb9-a99c-77b6685df725', dev='b3825ff9-1789-4e25-ab0e-81ff22b3e909', ria='b68f8022-e1f1-485c-91e8-9f4759d96253', ses='e2cb2b6e-ab84-4552-a410-d6634eb72edd', can='0b43f268-121e-49b4-b127-de1787aa8b0b', ses10='f2898950-0057-49e7-bdde-639bb4789df8';
 await H.openBatch(page,'Sunrise Under-10');
 // SC-002 UI: blank time
 await page.getByRole('button',{name:'Offer make-up to Kiara Test for 2026-12-07'}).click(); await page.waitForTimeout(800);
 let t=await L.text(page,6000); log('BLANK: '+t.split('\n').filter(l=>/Enter a day/.test(l)).join('|'));
 const inp=page.getByLabel('Make-up time for Kiara Test on 2026-12-07'); await inp.fill('x'.repeat(130)); log('typed 130 -> kept '+(await inp.inputValue()).length);
 await inp.scrollIntoViewIfNeeded(); await page.getByRole('button',{name:'Offer make-up to Kiara Test for 2026-12-07'}).click(); await page.waitForTimeout(3500);
 t=await L.text(page,9000); log('120 chars result: '+t.split('\n').filter(l=>/offered|Could not|Keep the time/.test(l)).join('|'));
 // RPC negatives
 log('present Aarav on excused session: '+await A.call(page,tc,'offer_makeup',{target_session:ses,target_student:aar,proposed_in:'Sat 4 pm'}));
 log('absent Kiara on session: '+await A.call(page,tc,'offer_makeup',{target_session:ses,target_student:kia,proposed_in:'Sat 4 pm'}));
 log('held class 10:00 (no attendance): '+await A.call(page,tc,'offer_makeup',{target_session:ses10,target_student:aar,proposed_in:'Sat 4 pm'}));
 log('Dev (other batch) on cancelled: '+await A.call(page,tc,'offer_makeup',{target_session:can,target_student:dev,proposed_in:'Sat 4 pm'}));
 log('121 chars: '+await A.call(page,tc,'offer_makeup',{target_session:can,target_student:aar,proposed_in:'y'.repeat(121)}));
 log('blank: '+await A.call(page,tc,'offer_makeup',{target_session:can,target_student:aar,proposed_in:'   '}));
 log('dup Kiara same class: '+await A.call(page,tc,'offer_makeup',{target_session:can,target_student:kia,proposed_in:'again'}));
 await H.openBatch(page,'Sunrise Under-10'); t=await L.text(page,9000); const i=t.indexOf('Make-up classes'); log('LIST: '+t.slice(i,i+700).split('\n').join(' | '));
 await page.getByText('Make-up classes',{exact:true}).first().scrollIntoViewIfNeeded(); await H.shots(page,['makeup-classes-SC-002'],'01-offer-refusals');
}
