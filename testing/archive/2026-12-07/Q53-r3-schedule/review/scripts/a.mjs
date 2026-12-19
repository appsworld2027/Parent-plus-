export default async function({S,L,log}){ const page=S.coach.page;
 await page.getByRole('button',{name:'Dismiss',exact:true}).first().click({timeout:1500}).catch(()=>{});
 await page.getByRole('tab',{name:'Students',exact:true}).click({force:true}); await page.waitForTimeout(2000);
 await page.getByRole('button',{name:'Refresh roster'}).click(); await page.waitForTimeout(3500);
 await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(3000);
 await page.getByRole('button',{name:'Refresh Parent requests'}).click().catch(()=>{}); await page.waitForTimeout(2000);
 await page.getByRole('checkbox',{name:'I verified the guardian and child match for Ria Test',exact:true}).click();
 await page.getByRole('button',{name:'Approve Parent connection for Ria Test',exact:true}).click();
 await page.getByText('Connection approved. Previously shared feedback is now available to this parent.',{exact:true}).waitFor({timeout:30000}); log('approved');
}
