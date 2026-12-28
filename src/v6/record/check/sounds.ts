// The sounds on this phone. Lane D's store (src/v6/record/store.ts) takes this place; until it is there nothing is kept and nobody is told that it was: Save then says that the sound can't be stored.
import type { SoundStore } from './save';

export const sounds: SoundStore = { keepSound: async () => { throw new Error('No store on this phone yet'); }, soundOf: async () => null, removeSound: async () => undefined, soundIds: async () => new Set() };
