import { all, canSwitch, recorderOf } from './kind.ts';
export const raw = recorderOf('raw', 'Raw', 'Asks the phone to change nothing: the sound as the microphone hears it.', all(false), () => (canSwitch('noiseSuppression', 'autoGainControl', 'echoCancellation') ? '' : 'This browser cannot switch its own processing off.'));
