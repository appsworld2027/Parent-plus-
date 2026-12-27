// The two look screens inside the shell's real look provider, with a stand-in for moving between screens.
import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, vi } from 'vitest';
import type { CoachLook } from '../../src/library';
import { LookProvider, nextChoice, type LookCoach } from '../../src/ui/v6/look';
import { ShellContext, type Shell } from '../../src/v6/shell/context';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
export const shell = { go: vi.fn(), to: vi.fn(), back: vi.fn(), tab: vi.fn() };
/** Every look the screen asked to be saved, in order. */
export const saved: CoachLook[] = [];
let host: HTMLDivElement, root: Root;
export function mount() {
  beforeEach(() => { saved.length = 0; vi.clearAllMocks(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
  afterEach(() => { act(() => root.unmount()); host.remove(); });
}
export const coach = (subject: string, gender = 'F'): LookCoach => ({ name: 'Ananya', subject, home: subject, gender, subjectName: subject[0].toUpperCase() + subject.slice(1) });

function App({ who, children }: { who: LookCoach; children: React.ReactNode }) {
  const [look, setLook] = useState<CoachLook>({});
  return <ShellContext.Provider value={shell as unknown as Shell}>
    <LookProvider coach={who} saved={look} release={null} change={next => { saved.push(next); setLook(now => nextChoice(now, next)); }}>{children}</LookProvider>
  </ShellContext.Provider>;
}
export async function show(screen: React.ReactNode, who = coach('drawing')) { await act(async () => { root.render(<App who={who}>{screen}</App>); }); }
export const text = () => host.textContent ?? '';
const words = (e: Element) => e.getAttribute('aria-label') ?? e.textContent ?? '';
/** A button or choice by its label, or by the words it starts with. */
export const button = (name: string) => { const all = [...host.querySelectorAll<HTMLElement>('[role=button], [role=radio]')]; return (all.find(e => words(e) === name) ?? all.find(e => words(e).startsWith(name)))!; };
export const press = async (name: string) => { await act(async () => { button(name).click(); }); };
export const on = (name: string) => (button(name).getAttribute('aria-checked') ?? button(name).getAttribute('aria-pressed')) === 'true';
