// generic: q.js = JS expression body run with {page,L,log}
export default async function({page,L,log,q}){
  const fn=new (Object.getPrototypeOf(async function(){}).constructor)('page','L','log','q',q.get('js')); await fn(page,L,log,q);
}
