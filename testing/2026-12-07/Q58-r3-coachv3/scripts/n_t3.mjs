import * as H from './h2.mjs';
export default async function({pages,L,log,q}){ const page=pages[q.get('p')||'coach2']; const id=q.get('id'), step=q.get('s')||'today', key=q.get('k')||'All caught up';
  log('today: '+await H.today(page)); if(id) await H.shotAt(page,id,step,key); }
