import { all, canSwitch, recorderOf } from './kind.ts';
export const focus = recorderOf('focus', 'Voice focus', 'Asks the phone to bring out the voice, quieten the noise and even out the level.', all(true), () => (canSwitch('voiceIsolation', 'noiseSuppression') ? '' : 'This browser cannot quieten noise.'));
