// Every engine that turns speech into words. A new one: its own file and one line here; a cloud one: only on the server.
import type { Failure, Transcriber } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import type { Lab } from '../tab.ts';
import { browserSpeech } from './browser.ts';
import { cloudTranscribers } from './cloud.ts';
import { indic } from './indic.ts';
import { shruti } from './shruti.ts';

const own = [shruti(), indic()] as const, here: Transcriber[] = [own[0], browserSpeech(), own[1]];
/** As the page opens, while there is a connection: the programs of the engines whose models are here. */
export const standBy = (): Promise<unknown> => Promise.all(own.map(e => e.standBy().catch(() => {})));
/** `cloud`: why the engines of the cloud are missing; null when they are there. */
export async function allEngines(lab: Lab): Promise<{ list: Transcriber[]; cloud: Failure | null }> { const c = await cloudTranscribers(lab); return c.ok ? { list: [...here, ...c.list], cloud: null } : { list: here, cloud: c }; }
export const transcribers = async (lab: Lab): Promise<Transcriber[]> => (await allEngines(lab)).list;
