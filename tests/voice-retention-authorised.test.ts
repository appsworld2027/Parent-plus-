// QA-DEF-6324 (review P233): the REAL caller guard of voice-retention (not a mocked one). Fictional keys only.
import {describe,expect,it,vi} from 'vitest';
import {createAuthorised} from '../supabase/functions/voice-retention/authorise';
import {sameSecret} from '../supabase/functions/voice-retention/handler';

const SERVICE='service-key-aaaa',ANON='anon-key-bbbbbbb',SECRET='cron-secret-1234';
const req=(h:Record<string,string>={})=>new Request('https://x/voice-retention',{method:'POST',headers:h});
const rows=(value:unknown)=>vi.fn(async()=>new Response(JSON.stringify(value),{status:200}));
function guard(o:{key?:string;fetchFn?:typeof fetch}={}){const fetchFn=o.fetchFn??rows([{value:SECRET}]);return {fetchFn,authorised:createAuthorised({url:'https://p.supabase.co',serviceKey:o.key??SERVICE,fetchFn})};}

describe('voice-retention authorised() (QA-DEF-6324)',()=>{
  it('the service-role key as bearer passes and needs no database read',async()=>{
    const g=guard();expect(await g.authorised(req({authorization:`Bearer ${SERVICE}`}))).toBe(true);expect(g.fetchFn).not.toHaveBeenCalled();
  });
  it('the anon key as bearer fails',async()=>{expect(await guard().authorised(req({authorization:`Bearer ${ANON}`}))).toBe(false);});
  it('a coach or parent JWT as bearer fails',async()=>{expect(await guard().authorised(req({authorization:'Bearer eyJ.coach.jwt'}))).toBe(false);});
  it('no credentials at all fails and reads nothing',async()=>{const g=guard();expect(await g.authorised(req())).toBe(false);expect(g.fetchFn).not.toHaveBeenCalled();});
  it('the correct secret header passes (anon bearer alongside, as the cron sends)',async()=>{
    const g=guard();expect(await g.authorised(req({authorization:`Bearer ${ANON}`,'x-retention-secret':SECRET}))).toBe(true);
    const [to,init]=(g.fetchFn as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(String(to)).toContain('/rest/v1/push_settings?name=eq.retention_cron_secret&select=value');
    expect((init as RequestInit).headers).toMatchObject({apikey:SERVICE,Authorization:`Bearer ${SERVICE}`});
  });
  it('a wrong secret fails',async()=>{expect(await guard().authorised(req({'x-retention-secret':'cron-secret-9999'}))).toBe(false);});
  it('a missing secret header fails',async()=>{expect(await guard().authorised(req({authorization:`Bearer ${ANON}`}))).toBe(false);});
  it('an empty service key never opens the function (empty bearer, empty secret)',async()=>{
    const g=guard({key:''});
    expect(await g.authorised(req({authorization:'Bearer '}))).toBe(false);
    expect(await g.authorised(req({authorization:'Bearer '+ANON,'x-retention-secret':SECRET}))).toBe(false);
    expect(g.fetchFn).not.toHaveBeenCalled();
  });
  it('an empty stored secret never matches an empty header',async()=>{
    expect(await guard({fetchFn:rows([{value:''}])}).authorised(req({'x-retention-secret':''}))).toBe(false);
    expect(await guard({fetchFn:rows([{value:''}])}).authorised(req({'x-retention-secret':'x'}))).toBe(false);
  });
  it('fails closed when the push_settings read errors, throws, is empty, or is malformed',async()=>{
    const h={'x-retention-secret':SECRET};
    expect(await guard({fetchFn:vi.fn(async()=>new Response('{}',{status:500}))}).authorised(req(h))).toBe(false);
    expect(await guard({fetchFn:vi.fn(async()=>{throw new Error('net');})}).authorised(req(h)).catch(()=>false)).toBe(false);
    expect(await guard({fetchFn:rows([])}).authorised(req(h))).toBe(false);
    expect(await guard({fetchFn:rows([{}])}).authorised(req(h))).toBe(false);
  });
});

describe('sameSecret',()=>{
  it('compares every character: a difference at any position fails, equal passes, empty and length mismatch fail',()=>{
    expect(sameSecret('abcdef','abcdef')).toBe(true);
    for(let i=0;i<6;i++){const b='abcdef'.split('');b[i]='Z';expect(sameSecret('abcdef',b.join(''))).toBe(false);}
    expect(sameSecret('','')).toBe(false);expect(sameSecret('abc','abcd')).toBe(false);expect(sameSecret('abcd','abc')).toBe(false);
  });
});
