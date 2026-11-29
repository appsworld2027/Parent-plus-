function fresh(){
const names=['Ria','Aarav','Kiara','Vihaan','Myra','Arjun K','Saanvi','Kabir','Anaya','Reyansh','Ira','Advik','Tara','Dhruv','Zoya','Krish','Aditi','Neil'];
const students=names.map((n,i)=>({id:'s'+i,name:n,age:4+i%4,level:'Beginner',guardian:n+'’s parent',phone:'Not stored in sample',batches:[{b:i<8?'b1':i<12?'b2':'b3',state:'Active',from:'2026-08-01',to:''}],archived:false,link:['Approved','Approved','Not invited','Approved','Pending approval','Not invited','Invited','Not invited'][i%8],consent:i%5===0?{private:true,group:false}:i%5===1?{private:true,group:true}:{private:false,group:false},safety:i===0?'Peanut allergy. From mother, confirmed 2 Nov.':''}));
const batches=[{id:'b1',name:'Clay Juniors',ages:'4–6',room:'Room 1',fee:2500,cap:10,coach:'Meera',archived:false},{id:'b2',name:'Colour Explorers',ages:'5–7',room:'Room 1',fee:2200,cap:6,coach:'Arjun',archived:false},{id:'b3',name:'Weekend Makers',ages:'6–8',room:'Room 2',fee:1800,cap:6,coach:'Meera',archived:false}];
const C=(id,bid,date,s,e,status='Scheduled')=>({id,b:bid,date,start:s,end:e,room:bid==='b3'?'Room 2':'Room 1',status,att:null,hist:[],why:'',old:[]});
const classes=[C('c1','b3','2026-11-28','11:00','12:30'),C('c2','b1','2026-11-28','17:00','18:00'),C('c0','b1','2026-11-26','17:00','18:00','Completed'),C('c3','b2','2026-11-30','16:00','17:00'),C('c4','b1','2026-12-01','17:00','18:00'),C('c5','b1','2026-12-03','17:00','18:00'),C('c6','b2','2026-11-23','16:00','17:00','Completed')];
const c0=classes[2];c0.att={marks:Object.fromEntries(students.filter(s=>s.batches[0].b==='b1').map((s,i)=>[s.id,i===2?'Absent':i===5?'Excused':'Present'])),by:'Meera',at:'26 Nov 18:05'};
const inv=(id,sid,month,amt,paid=0)=>({id,s:sid,month,amt,receipts:paid?[{id:id+'r',amt:paid,date:'2026-11-05',mode:'UPI (outside app)',reversed:''}]:[],voided:'',due:month+'-10',dispute:'',credit:0});
const invoices=students.slice(0,12).map((s,i)=>{const fee=batches.find(x=>x.id===s.batches[0].b).fee;return {...inv('i'+i,s.id,'2026-11',fee,[0,3,4,6,9].includes(i)?fee:i===7?1000:0),b:s.batches[0].b}});
invoices.push({...inv('i90','s1','2026-10',2500),b:'b1'});
students.slice(12).forEach((s,i)=>invoices.push({...inv('i'+(20+i),s.id,'2026-11',1800,1800),b:'b3'}));
return {view:'welcome',arg:'',stack:[],form:{},flash:null,confirm:null,off:false,role:'Owner',academy:'The Creative Room',user:'Meera',session:null,resend:0,
students,batches,classes,invoices,log:[],
updates:[{id:'u1',text:'We practised pinch pots today.',to:['s0','s1','s3'],kind:'Batch',pb:'b1',state:'Published',date:'2026-11-26',skills:['Fine motor'],home:'',milestone:'',media:null,versions:[],shared:['s0'],wa:{}}],
trials:[{id:'t1',child:'Aditya',age:5,b:'b1',slot:'Thu 3 Dec · 17:00',parent:'Sneha',status:'Requested'},{id:'t2',child:'Ishita',age:7,b:'b2',slot:'Mon 30 Nov · 16:00',parent:'Rahul',status:'Requested'},{id:'t3',child:'Om',age:6,b:'b3',slot:'Sat 21 Nov · 11:00',parent:'Pallavi',status:'Expired'}],
threads:[{id:'m1',who:'Manu (Ria’s papa)',s:'s0',msgs:[['them','Will Ria need an apron on Tuesday?','Received']],unread:true,blocked:false,reported:false},{id:'m2',who:'Neha (Aarav’s mum)',s:'s1',msgs:[['them','Aarav will miss Tuesday, family function.','Received']],unread:true,blocked:false,reported:false}],
announcements:[],followups:[{id:'q1',t:'Fee reminder · Kiara',link:'inv|i2',outcome:''}],
makeups:[{id:'k1',s:'s2',missed:'c0',status:'Eligible',slot:''}],
plans:[{from:'2026-08-01',amt:2500,due:10,discount:0}],holidays:[],
staff:[{name:'Meera',email:'meera@creative.test',role:'Owner',state:'Active',batches:['b1','b3']},{name:'Arjun',email:'arjun@creative.test',role:'Coach',state:'Active',batches:['b2']},{name:'Sana',email:'sana@creative.test',role:'Coach',state:'Pending',batches:[]},{name:'Dev',email:'dev@creative.test',role:'Admin',state:'Expired',batches:[]}],
profile:{type:'Studio',name:'The Creative Room',area:'Baner, Pune',subjects:'Clay, art, craft',ages:'4–8',mode:'At studio',quals:'',status:'Draft',reason:'',evidence:''},
listing:{ages:'4–8',venue:'Baner studio',capacity:10,price:2500,trial:'One free trial',cancel:'24 hours',published:false},
cases:[{id:'CASE-104',cat:'Parent complaint',urg:'Normal',text:'Question about a class photo.',owner:'Meera',status:'Open',history:['Opened 24 Nov']}],
data:null,suspended:false,prefs:{tz:'Asia/Kolkata',reminders:'On',quiet:'20:00–08:00'},drafts:{}};
}
const stu=id=>S.students.find(s=>s.id===id), bat=id=>S.batches.find(x=>x.id===id), cls=id=>S.classes.find(x=>x.id===id);
const mine=bid=>S.role!=='Coach'||bat(bid).coach==='Arjun';
const myBatches=()=>S.batches.filter(x=>!x.archived&&mine(x.id));
/* enrolled on a date: drives rosters, audiences, fees */
const roster=(bid,date=TODAY)=>S.students.filter(s=>!s.archived&&s.batches.some(e=>e.b===bid&&e.from<=date&&(!e.to||e.to>=date)&&!['Exited','Pending','Transferred','Paused'].includes(e.state)));
const paidOf=i=>i.receipts.filter(r=>!r.reversed).reduce((a,r)=>a+r.amt,0);
const bal=i=>i.voided?0:Math.max(0,i.amt-i.credit-paidOf(i));
const invState=i=>i.voided?'Voided':bal(i)===0?'Paid':i.due<TODAY?'Overdue':'Due';
const visibleInv=()=>S.invoices.filter(i=>S.role!=='Coach');
