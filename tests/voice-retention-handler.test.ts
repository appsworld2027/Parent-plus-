import {describe,expect,it,vi} from 'vitest';
import {createRetentionHandler,type RetentionDeps} from '../supabase/functions/voice-retention/handler';

function make(over:Partial<RetentionDeps>={}){
  const deps:RetentionDeps={
    purge:vi.fn(async()=>3),
    pending:vi.fn(async()=>['a/1.audio','a/2.audio']),
    deleteBlob:vi.fn(async()=>true),
    clear:vi.fn(async()=>{}),
    authorised:vi.fn(()=>true),
    ...over};
  return deps;
}
const call=(d:RetentionDeps,method='POST')=>createRetentionHandler(d)(new Request('https://x/voice-retention',{method}));

// QA-DEF-6324: the sweep runs with the service role, so only the cron secret header or the service-role key may start it.
describe('voice-retention caller guard (QA-DEF-6324)',()=>{
  it('an unauthorised caller gets 401 and nothing runs (no purge, no delete)',async()=>{
    const d=make({authorised:vi.fn(()=>false)});const res=await call(d);
    expect(res.status).toBe(401);
    expect(d.purge).not.toHaveBeenCalled();expect(d.pending).not.toHaveBeenCalled();expect(d.deleteBlob).not.toHaveBeenCalled();
    expect(JSON.stringify(await res.json())).not.toMatch(/purged|deleted/);
  });
  it('the guard sees the request, so the secret header is what decides',async()=>{
    const authorised=vi.fn((r:Request)=>r.headers.get('x-retention-secret')==='s3cret');
    const h=createRetentionHandler(make({authorised}));
    expect((await h(new Request('https://x/v',{method:'POST',headers:{'x-retention-secret':'wrong'}}))).status).toBe(401);
    expect((await h(new Request('https://x/v',{method:'POST',headers:{'x-retention-secret':'s3cret'}}))).status).toBe(200);
  });
  it('a failing guard fails closed',async()=>{
    const d=make({authorised:vi.fn(()=>{throw new Error('db');})});
    expect((await call(d)).status).toBe(401);expect(d.purge).not.toHaveBeenCalled();
  });
  it('OPTIONS preflight needs no secret and runs nothing',async()=>{
    const d=make({authorised:vi.fn(()=>false)});expect((await call(d,'OPTIONS')).status).toBe(200);expect(d.purge).not.toHaveBeenCalled();
  });
  it('sameSecret compares in constant shape and never matches empty',async()=>{
    const {sameSecret}=await import('../supabase/functions/voice-retention/handler');
    expect(sameSecret('','')).toBe(false);expect(sameSecret('a','b')).toBe(false);expect(sameSecret('abc','abc')).toBe(true);expect(sameSecret('abc','abcd')).toBe(false);
  });
});

describe('voice-retention sweep',()=>{
  it('purges expired data, deletes every queued blob and clears the queue rows',async()=>{
    const d=make();const res=await call(d);
    expect(res.status).toBe(200);expect(await res.json()).toEqual({purged:3,deleted:2,failed:0});
    expect(d.deleteBlob).toHaveBeenCalledWith('a/1.audio');expect(d.clear).toHaveBeenCalledWith('a/2.audio');
  });
  it('a blob that cannot be deleted stays queued for the next sweep and is counted, never cleared',async()=>{
    const d=make({deleteBlob:vi.fn(async(p:string)=>p!=='a/1.audio')});
    const body=await (await call(d)).json();
    expect(body).toEqual({purged:3,deleted:1,failed:1});
    expect(d.clear).toHaveBeenCalledTimes(1);expect(d.clear).toHaveBeenCalledWith('a/2.audio');
  });
  it('a throwing delete counts as failed and does not stop the rest',async()=>{
    const d=make({deleteBlob:vi.fn(async(p:string)=>{if(p==='a/1.audio')throw new Error('net');return true;})});
    expect(await (await call(d)).json()).toEqual({purged:3,deleted:1,failed:1});
  });
  it('still deletes queued blobs when the purge step fails, and reports it',async()=>{
    const d=make({purge:vi.fn(async()=>{throw new Error('db');})});
    const res=await call(d);expect(res.status).toBe(500);
    expect(d.deleteBlob).toHaveBeenCalledTimes(2);
  });
  it('the response and errors never contain a path or child text',async()=>{
    const text=JSON.stringify(await (await call(make())).json());expect(text).not.toMatch(/audio|\//);
  });
  it('only POST and OPTIONS are accepted',async()=>{
    expect((await call(make(),'GET')).status).toBe(405);expect((await call(make(),'OPTIONS')).status).toBe(200);
  });
});

// QA-DEF-2702: on parentplus-dev every Storage DELETE returned 400 FST_ERR_CTP_EMPTY_JSON_BODY because the request
// said Content-Type: application/json with no body, so queued audio blobs were never removed.
import {storageDeleteRequest} from '../supabase/functions/voice-retention/handler';
describe('storageDeleteRequest (QA-DEF-2702)',()=>{
  const [url,init]=storageDeleteRequest('https://ref.supabase.co','service-key','a1/b2.audio');
  const headers=new Headers(init.headers);
  it('sends no Content-Type and no body on the DELETE',()=>{
    expect(init.method).toBe('DELETE');expect(headers.has('content-type')).toBe(false);expect(init.body).toBeUndefined();
  });
  it('authenticates with the service key and targets the voice-notes object, encoding each path segment',()=>{
    expect(headers.get('apikey')).toBe('service-key');expect(headers.get('authorization')).toBe('Bearer service-key');
    expect(url).toBe('https://ref.supabase.co/storage/v1/object/voice-notes/a1/b2.audio');
    expect(storageDeleteRequest('https://r','k','a b/c#d.audio')[0]).toBe('https://r/storage/v1/object/voice-notes/a%20b/c%23d.audio');
  });
});
describe('voice-draft immediate audio delete (QA-DEF-2702)',()=>{
  it('sends the bodiless DELETE without the JSON Content-Type header',async()=>{
    const src=(await import('node:fs')).readFileSync('supabase/functions/voice-draft/index.ts','utf8');
    const line=src.split('\n').find(l=>l.includes('async deleteAudio('))!;
    expect(line).toContain("method:'DELETE'");expect(line).not.toMatch(/headers:service|Content-Type/);
  });
});
// P107 (found reading back 202612061500 on parentplus-dev): Storage answers a DELETE of an object that was never uploaded with
// HTTP 400 {"statusCode":"404","error":"not_found"}, not 404. The queue row then failed every hour forever. A missing object
// is already gone. Typed drafts (QA-DEF-1902) never upload audio, so every one of them hits this path.
import {storageObjectGone} from '../supabase/functions/voice-retention/handler';
describe('storageObjectGone',()=>{
  it('2xx and 404 are gone',()=>{expect(storageObjectGone(200,'')).toBe(true);expect(storageObjectGone(404,'')).toBe(true);});
  it('400 not_found (missing object) is gone',()=>{
    expect(storageObjectGone(400,'{"statusCode":"404","error":"not_found","message":"Object not found"}')).toBe(true);
  });
  it('any other failure stays queued',()=>{
    expect(storageObjectGone(400,'{"statusCode":"400","error":"FST_ERR_CTP_EMPTY_JSON_BODY"}')).toBe(false);
    expect(storageObjectGone(400,'not json')).toBe(false);
    expect(storageObjectGone(403,'{"statusCode":"404","error":"not_found"}')).toBe(false);
    expect(storageObjectGone(500,'')).toBe(false);
  });
});
// P118 (QA-DEF-2702 retest): the real Storage wiring, not a stubbed deleteBlob. A queue row whose object no longer exists
// (Storage answers 400 {"statusCode":"404","error":"not_found"} or 404) is cleared and counted as deleted, never as failed.
import {storageDeleteBlob} from '../supabase/functions/voice-retention/handler';
describe('sweep with the Storage wiring (QA-DEF-2702)',()=>{
  const storage=(status:number,body:string)=>vi.fn(async()=>new Response(body,{status}));
  it('a missing object (400 not_found) is cleared and counted deleted, failed stays 0',async()=>{
    const fetchFn=storage(400,'{"statusCode":"404","error":"not_found","message":"Object not found"}');
    const d=make({pending:vi.fn(async()=>['a/gone.audio']),deleteBlob:storageDeleteBlob('https://r','k',fetchFn as unknown as typeof fetch)});
    expect(await (await call(d)).json()).toEqual({purged:3,deleted:1,failed:0});
    expect(d.clear).toHaveBeenCalledWith('a/gone.audio');
    const [to,init]=fetchFn.mock.calls[0] as unknown as [string,RequestInit];
    expect(to).toBe('https://r/storage/v1/object/voice-notes/a/gone.audio');expect(init.method).toBe('DELETE');
  });
  it('a plain 404 is cleared too; a 500 stays queued and counts as failed',async()=>{
    const d404=make({pending:vi.fn(async()=>['a/x.audio']),deleteBlob:storageDeleteBlob('https://r','k',storage(404,'') as unknown as typeof fetch)});
    expect(await (await call(d404)).json()).toEqual({purged:3,deleted:1,failed:0});
    const d500=make({pending:vi.fn(async()=>['a/x.audio']),deleteBlob:storageDeleteBlob('https://r','k',storage(500,'oops') as unknown as typeof fetch)});
    expect(await (await call(d500)).json()).toEqual({purged:3,deleted:0,failed:1});
    expect(d500.clear).not.toHaveBeenCalled();
  });
  it('index.ts uses this wiring',()=>{
    const src=(require('node:fs') as typeof import('node:fs')).readFileSync('supabase/functions/voice-retention/index.ts','utf8');
    expect(src).toMatch(/deleteBlob:storageDeleteBlob\(url,svc/);
  });
});
