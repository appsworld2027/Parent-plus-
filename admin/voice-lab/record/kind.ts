// What the three recorders have in common.
import { LAB, type Processing, type Recorder, type Status } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { hasMicrophone, openMicrophone } from './microphone.ts';

/** `does`: one line for the founder. */
export type LabRecorder = Recorder & { does: string };
export const NOT_SAID: Processing = { voiceIsolation: null, noiseSuppression: null, autoGainControl: null, echoCancellation: null };
export const all = (on: boolean): Processing => ({ voiceIsolation: on, noiseSuppression: on, autoGainControl: on, echoCancellation: on });
/** Whether this browser lets a page switch one of these. */
export const canSwitch = (...what: (keyof Processing)[]): boolean => { const s = (navigator.mediaDevices?.getSupportedConstraints?.() ?? {}) as Record<string, boolean | undefined>; return what.some(w => s[w]); };
/** `asked` null: nothing is asked for. `cannot`: why not on this phone, or empty. */
export function recorderOf(id: string, name: string, does: string, asked: Processing | null, cannot: () => string = () => ''): LabRecorder {
  const status = async (): Promise<Status> => { const why = hasMicrophone() ? cannot() : 'This browser gives a page no way to record.'; return why ? { state: 'not-on-this-phone', why } : { state: 'ready', why: '' }; };
  return {
    does, status, option: { id, kind: 'recorder', name, place: 'phone', service: null, sound: 'stays', cost: 'Free', limit: `No daily limit, up to ${LAB.seconds / 60} minutes each`, maker: 'https://github.com/appsworld2027/Parent-plus-', licence: 'Our own', scoreTrusted: false, live: false },
    // Nothing is waited for before the microphone is asked: a phone wants that in the moment of the tap.
    run: async (input, how) => ((hasMicrophone() && !cannot()) ? openMicrophone(asked ? { ...asked } as MediaTrackConstraints : true, asked ?? NOT_SAID, input, how.signal) : { ok: false, code: 'NOT_HERE' }),
  };
}
