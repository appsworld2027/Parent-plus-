// sign up a fictional account through the app, then onboard (coach) ; q: role, app(coach|parent)
export default async function({S,L,log,q,mk,pw}){ const role=q.get('role'); const app=q.get('app')||'coach'; const o=await mk(role); S[role].page=o.page; const page=o.page;
 await page.goto(L.BASE+(app==='parent'?'/parent':'/'),{waitUntil:'networkidle'});
 await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(500);
 await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(role)); await page.getByLabel('Password',{exact:true}).fill(pw); await page.getByLabel('Confirm password',{exact:true}).fill(pw);
 await page.getByRole('button',{name:'Create account',exact:true}).click(); await page.waitForTimeout(6000);
 if(app==='coach'){ await page.getByLabel('Your name',{exact:true}).fill('Meera Q62 Test'); await page.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q62 Studio'); await page.getByRole('button',{name:'Create my workspace',exact:true}).click(); await L.waitToday(page); }
 log(role+' '+(await L.text(page,300)).replace(/\n+/g,' | '));
}
