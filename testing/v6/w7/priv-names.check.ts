(globalThis as any).__DEV__ = false;
import { test, vi } from 'vitest';
vi.mock('../../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-secure-store', () => ({}));
vi.mock('expo-crypto', () => ({}));
vi.mock('expo-audio', () => ({}));


const kids = ['Mira S','Om Patil','Joy Fernandes','आरव शर्मा','Zoë Khan','Kabir','Jo','Art','D’Souza Ria','May Roy','李 雷',' Will  Dsouza','A. Kumar'].map((name,i)=>({id:String(i),name}));
test('x',async()=>{ const { childNamed } = await import('/home/user/Parent-plus-/src/v6/classes/model'); const { approvalProblem } = await import('/home/user/Parent-plus-/src/voice/service'); for (const t of ['Om did brilliantly today','Well done Mira','well done mira','Mira’s work was great','Joy Fernandes was great','They had joy today','आरव ने अच्छा किया','Zoe did well','Zoë did well','Jo tried hard','Bring your art folder','Ria was kind','See you in May','李 did well','We will be late','Kumar did well','Fernandes did well','Miraa did well','Kabu did well','Patil finished first','Kabirs work'])
 console.log(t.padEnd(30),'| broadcast:',childNamed(t,kids),'| feedback:',approvalProblem([{id:'a',studentId:null,text:t,scope:'batch',decision:'approve',flag:null} as never],kids)?.slice(0,30)); });
