// Every V6 screen reads the look here (V6-R-06): `useLook()`. Without a provider (signed out) it is the default look.
import React, { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { deviceStorage } from '../../deviceStorage';
import { createLibrary, loadThemeCopy, type Release, type ThemeCopy, type Tone } from '../../library';
import { lookBackend } from './backend';
import { createLookStore, lookFor, type LookState, type LookStore } from './service';

const signedOut: LookState = { ready: false, subject: 'drawing', gender: null, choices: {}, save: 'saved', look: lookFor({ subject: 'drawing', gender: null, choices: {} }) };
const none: LookStore = { get: () => signedOut, subscribe: () => () => {}, load: async () => {}, choose: () => {}, reset: () => {}, retry: () => {}, close: () => {} };
const Context = createContext<{ store: LookStore; release: Release | null }>({ store: none, release: null });

export function LookProvider({ client, userId, release = null, children }: { client: { from(table: string): unknown }; userId: string; release?: Release | null; children: React.ReactNode }) {
  const [store, setStore] = useState<LookStore>(none);
  useEffect(() => {
    const next = createLookStore({ userId, backend: lookBackend(client, userId), cache: deviceStorage });
    setStore(next); void next.load();
    const online = () => next.retry();
    globalThis.addEventListener?.('online', online);
    return () => { globalThis.removeEventListener?.('online', online); next.close(); };
  }, [client, userId]);
  const value = useMemo(() => ({ store, release }), [store, release]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** 'martial_arts' → 'Martial arts', as V6 names a subject inside a sentence. */
export const subjectName = (code: string) => code.charAt(0).toUpperCase() + code.slice(1).replace(/_/g, ' ');

export function useLook() {
  const { store, release } = useContext(Context);
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  const [words, setWords] = useState<{ subject: string; copy: ThemeCopy }>();
  useEffect(() => { let live = true; void loadThemeCopy(state.subject).then(copy => { if (live) setWords({ subject: state.subject, copy }); }); return () => { live = false; }; }, [state.subject]);
  const library = useMemo(() => createLibrary({ subject: state.subject, subjectName: subjectName(state.subject), release,
    themeCopy: words?.subject === state.subject ? words.copy : undefined, saved: { ...state.choices, avatar: state.look.avatar } }), [state, release, words]);
  /** The same coach's words in another tone, for the samples in the Library. */
  const inTone = (tone: Tone) => createLibrary({ subject: state.subject, subjectName: subjectName(state.subject), release, saved: { ...state.choices, tone } });
  return { ...state, library, inTone, name: subjectName(state.subject), character: library.character(state.gender), choose: store.choose, reset: store.reset, retry: store.retry };
}
