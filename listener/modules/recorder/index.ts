// The recorder of the Class listener. Shape: listener/core/types.ts. The native part is in android/ and ios/; both give the same functions and events.
import { requireNativeModule } from 'expo-modules-core';
import type { Meter, Piece, Recorder, RecorderStatus } from '../../core/types';

type Permission = 'granted' | 'refused' | 'blocked';
type Play = { at: number; playing: boolean };
type Native = {
  permission(): Promise<Permission>; ask(): Promise<Permission>; start(id: string): Promise<void>; stop(): Promise<void>; status(): Promise<RecorderStatus>; recovered(): Promise<string[]>;
  pieces(id: string): Promise<Piece[]>; meters(id: string): Promise<Meter[]>; cut(id: string, from: number, to: number): Promise<string>; play(id: string, from: number, to: number | null): Promise<void>; pause(): Promise<void>;
  read(id: string, name: string): Promise<string | null>; write(id: string, name: string, text: string): Promise<void>; bytes(id: string, name: string): Promise<Uint8Array>; drop(id: string, name: string): Promise<void>; classes(): Promise<string[]>; remove(id: string): Promise<void>; removeAll(): Promise<void>;
  addListener(event: 'status', f: (s: RecorderStatus) => void): { remove(): void }; addListener(event: 'play', f: (p: Play) => void): { remove(): void };
};

const phone = requireNativeModule<Native>('ListenerRecorder');

export const recorder: Recorder = {
  permission: () => phone.permission(), ask: () => phone.ask(),
  start: id => phone.start(id), stop: () => phone.stop(), status: () => phone.status(),
  onStatus: f => { const s = phone.addListener('status', f); return () => s.remove(); },
  recovered: () => phone.recovered(), pieces: id => phone.pieces(id), meters: id => phone.meters(id), cut: (id, from, to) => phone.cut(id, from, to),
  play: (id, from, to) => phone.play(id, from, to ?? null), pause: () => phone.pause(),
  onPlay: f => { const s = phone.addListener('play', p => f(p.at, p.playing)); return () => s.remove(); },
  read: (id, name) => phone.read(id, name), write: (id, name, text) => phone.write(id, name, text), bytes: (id, name) => phone.bytes(id, name), drop: (id, name) => phone.drop(id, name),
  classes: () => phone.classes(), remove: id => phone.remove(id), removeAll: () => phone.removeAll(),
};
