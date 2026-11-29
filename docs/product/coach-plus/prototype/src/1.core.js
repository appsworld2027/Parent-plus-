const TODAY='2026-11-28';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const A={},V={},T={};
const rupee=n=>'₹'+Number(n).toLocaleString('en-IN');
const day=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const addDays=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
let S;
/* ui helpers */
const b=(t,a,arg='',cls='',extra='')=>`<button type="button" class="btn ${cls}" data-a="${a}" data-x="${esc(arg)}" ${extra}>${t}</button>`;
const go=(t,v,arg='',cls='')=>b(t,'go',v+'|'+arg,cls);
const h=(title,sub,ids='')=>`<h1>${title}</h1>${sub?`<p class="m">${sub}</p>`:''}<div>${ids.split(' ').filter(Boolean).map(i=>`<span class="req">${i}</span>`).join('')}</div>`;
const note=(t,c='')=>`<div class="note ${c}">${t}</div>`;
const pill=(t,c='')=>`<span class="pill ${c}">${t}</span>`;
const COL=['--sun','--rose','--blue','--mint','--grape','--tang'];
const av=n=>`<span class="av" style="background:var(${COL[(n.charCodeAt(0)+n.length)%6]})">${esc(n[0])}</span>`;
const item=(title,sub,right='',v='',arg='',icon='')=>v?`<button type="button" class="it" data-a="go" data-x="${v}|${arg}">${icon||av(title)}<span class="t"><b>${title}</b><span>${sub}</span></span>${right||'›'}</button>`:`<div class="it">${icon||av(title)}<span class="t"><b>${title}</b><span>${sub}</span></span>${right}</div>`;
const list=(rows,empty)=>rows.length?`<div class="list">${rows.join('')}</div>`:`<div class="card"><p class="m">${empty}</p></div>`;
const F=(k,def='')=>S.form[k]??def;
const inp=(k,label,def='',type='text',extra='')=>`<label class="f" for="f_${k}">${label}</label><input id="f_${k}" data-f="${k}" type="${type}" value="${esc(F(k,def))}" ${extra}>`;
const area=(k,label,def='',ph='')=>`<label class="f" for="f_${k}">${label}</label><textarea id="f_${k}" data-f="${k}" rows="3" placeholder="${esc(ph)}">${esc(F(k,def))}</textarea>`;
const sel=(k,label,opts,def)=>`<label class="f" for="f_${k}">${label}</label><select id="f_${k}" data-f="${k}">${opts.map(o=>{const[v,t]=Array.isArray(o)?o:[o,o];return`<option value="${esc(v)}" ${String(F(k,def??''))===String(v)?'selected':''}>${esc(t)}</option>`}).join('')}</select>`;
const chips=(k,opts,def,multi)=>(multi&&(T[k]=def),'')+`<div class="row">${opts.map(o=>{const[v,t]=Array.isArray(o)?o:[o,o];const cur=F(k,def);const on=multi?(cur||[]).includes(v):cur===v;return b(t,multi?'multi':'pick',k+'|'+v,'',`aria-pressed="${on}"`)}).join('')}</div>`;
A.pick=x=>{const[k,v]=x.split('|');S.form[k]=v};
A.multi=x=>{const[k,v]=x.split('|');const c=S.form[k]??(T[k]||[]);S.form[k]=c.includes(v)?c.filter(i=>i!==v):[...c,v]};
function say(t,c=''){S.flash=[t,c]}
const fail=t=>{say(t,'r');return false};
function nav(v,arg='',keepForm){if(S.view==='post'&&(S.form.text||'').trim()&&v!=='post'&&v!=='update'&&S.session)S.keep={who:S.role,form:S.form};if(!keepForm)S.form={};if(v==='post'&&!arg&&S.keep&&S.keep.who===S.role){S.form={...S.keep.form,review:false};arg=S.keep.form.init||''}S.view=v;S.arg=arg;S.confirm=null;S.scroll=true}
A.go=x=>{const[v,...r]=x.split('|');S.stack.push([S.view,S.arg]);nav(v,r.join('|'))};
A.back=()=>{const p=S.stack.pop();p?nav(p[0],p[1]):nav('today')};
A.tab=v=>{S.stack=[];nav(v)};
/* two-tap confirm for destructive actions */
const sure=(label,a,arg,warn)=>S.confirm===a+arg?`${note(warn,'r')}<div class="row">${b('Yes, '+label.toLowerCase(),a,arg,'p')}${b('Keep as is','unsure')}</div>`:b(label,'ask',a+arg,'d');
A.ask=x=>S.confirm=x;A.unsure=()=>S.confirm=null;
const online=()=>S.off?fail('You are offline. Nothing was changed or sent.'):true;
const audit=(what)=>S.log.unshift({who:S.role==='Coach'?'Arjun (coach)':'Meera ('+S.role.toLowerCase()+')',at:day(TODAY),what});
