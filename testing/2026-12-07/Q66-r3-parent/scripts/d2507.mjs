export default async function({page,L,log}){
  const ID='QA-DEF-2507'; const ev=[]; L.trace(page,ev,/open_support_case/);
  await page.getByRole('button',{name:'Menu',exact:true}).click(); await page.waitForTimeout(500); await page.getByText('Support and safety',{exact:true}).first().click(); await page.waitForTimeout(3000);
  await page.getByLabel('Case summary').fill('Call 9876543210 about pickup');
  await L.shot(page,ID,'01-phone-summary-typed');
  await page.getByRole('button',{name:'Open a case',exact:true}).click(); await page.waitForTimeout(4500);
  await L.shot(page,ID,'02-after-open-a-case');
  log('after: '+(await L.lines(page,/case|phone|9876|SC-|refused|could not/i,3000)).slice(0,10).join(' | '));
  log('RPC: '+ev.join('\n'));
  // urgent path (open_support_case_v2) with a +91 phone
  await page.getByText(/Urgency: normal/).first().click(); await page.waitForTimeout(400);
  await page.getByLabel('Case summary').fill('Urgent: ring +91 98765 43210 now');
  await page.getByRole('button',{name:'Open a case',exact:true}).click(); await page.waitForTimeout(4500);
  await L.shot(page,ID,'02b-urgent-phone');
  log('urgent: '+(await L.lines(page,/case|phone|9876|SC-|refused|could not|Urgen/i,3000)).slice(0,8).join(' | '));
  log('RPC2: '+ev.slice(2).join('\n'));
  const u2=page.getByText(/Urgency: urgent/); if(await u2.count()) await u2.first().click();
  // control: a summary with small numbers must still open
  await page.getByLabel('Case summary').fill('Fell at 4:30 pm near gate 2');
  await page.getByRole('button',{name:'Open a case',exact:true}).click(); await page.waitForTimeout(4500);
  await L.shot(page,ID,'03-control-small-numbers');
  log('control: '+(await L.lines(page,/case|Fell|SC-|refused|could not|phone/i,3000)).slice(0,10).join(' | '));
}
