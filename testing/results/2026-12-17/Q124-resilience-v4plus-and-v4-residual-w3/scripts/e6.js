const L=require('./lib');
(async()=>{const b=await L.launch();
// E6 expiry: respond 401 JWT expired to rest/rpc after load, then save a student
{const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');await p.waitForTimeout(3000);await L.goTab(p,'Students');
 await p.getByRole('button',{name:/Add a student/}).first().click();await p.waitForTimeout(1000);
 await p.getByLabel('Student name').fill('Expiry Kid Q124');await p.getByText('Sat 10am').last().click();
 await p.route(/supabase\.co\/(rest|functions)\/v1\//,r=>r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}));
 await p.route(/supabase\.co\/auth\/v1\/token/,r=>r.fulfill({status:400,contentType:'application/json',body:'{"error":"invalid_grant","error_description":"Invalid Refresh Token: Already Used"}'}));
 await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(6000);
 console.log('E6 expired:',(await L.body(p)).slice(0,700));await L.shot(p,'e6','expired');await L.btns(p);
 await c.close();}
// E7 two tabs
{const c=await L.ctx(b);const a=await c.newPage();await L.signin(a,'qa-q124-coach@example.test');await a.waitForTimeout(3000);
 const t2=await c.newPage();await t2.goto(L.BASE+'/');await t2.waitForTimeout(4000);console.log('E7 second tab:',(await L.body(t2)).slice(0,160));await L.shot(t2,'e7','tab2');
 // sign out in tab A, act in A again
 await a.getByRole('button',{name:'Menu'}).first().click();await a.waitForTimeout(800);await a.getByRole('button',{name:'Sign out'}).click();await a.waitForTimeout(3000);
 console.log('E7 after sign out A:',(await L.body(a)).slice(0,160));
 await c.close();}
await b.close();})();
