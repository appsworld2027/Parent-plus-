import {describe,expect,it,vi} from 'vitest';
import {createRetentionHandler,type RetentionDeps} from '../supabase/functions/voice-retention/handler';

function make(over:Partial<RetentionDeps>={}){
  const deps:RetentionDeps={
    purge:vi.fn(async()=>3),
    pending:vi.fn(async()=>['a/1.audio','a/2.audio']),
    deleteBlob:vi.fn(async()=>true),
    clear:vi.fn(async()=>{}),
    ...over};
  return deps;
}
const call=(d:RetentionDeps,method='POST')=>createRetentionHandler(d)(new Request('https://x/voice-retention',{method}));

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
