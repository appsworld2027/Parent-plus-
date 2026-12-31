// Class listener: joins the parts of docs/product/class-listener/CONTRACT.md. A part that another track still builds may be missing; the app starts all the same and says so.
import type { ComponentType } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { expo } from './app.json';
import type { CoachVoice, Gate, Hearing, PhoneAi, Recorder, Summarise } from './core/types';
import { withoutVoices, withVoices } from './modules/coach-voice/voices';

export const PARTS = ['recorder', 'hearing', 'gate', 'summarise', 'Compare', 'Screens', 'coachVoice', 'phoneAi'] as const;
type Name = (typeof PARTS)[number];
export type Joined = { recorder: Recorder; hearing: Hearing; gate: Gate; summarise: Summarise; /** CONTRACT.md 12: a later track; undefined: not built yet. */ coachVoice?: CoachVoice; phoneAi?: PhoneAi };
/** Every screen gets the parts; Screens also gets Compare, to open it. */
type Parts = Joined & { Compare: ComponentType<Joined> | null; Screens: ComponentType<Joined & { Compare: ComponentType<Joined> | null; /** For the report: which build this was. */ app: string }> | null; why: Partial<Record<Name, string>> };

const LOAD: Record<Name, () => object> = {
  recorder: () => { try { return require('./modules/recorder'); } catch (e) { throw e; } },
  hearing: () => { try { return require('./modules/hear'); } catch (e) { throw e; } },
  gate: () => { try { return require('./gate'); } catch (e) { throw e; } },
  summarise: () => { try { return require('./summary'); } catch (e) { throw e; } },
  Compare: () => { try { return require('./screens/compare'); } catch (e) { throw e; } },
  Screens: () => { try { return require('./screens'); } catch (e) { throw e; } },
  coachVoice: () => { try { return require('./modules/coach-voice'); } catch (e) { throw e; } },
  phoneAi: () => { try { return require('./modules/phone-ai'); } catch (e) { throw e; } },
};

const LISTS = ['abilities', 'classes', 'recovered'];
/** Stands where a part is missing: lists are empty, everything else refuses in plain words. */
const absent = <T,>(name: Name, answer?: object) => new Proxy({}, { get: (_, key) => {
  const k = String(key);
  if (/^on[A-Z]/.test(k)) return () => () => {};
  return async () => { if (answer) return answer; if (LISTS.includes(k)) return []; throw new Error(`${name} is not in this build`); };
} }) as T;

export function join(load: Record<Name, () => object>): Parts {
  const why: Parts['why'] = {};
  const take = <T,>(name: Name): T | null => {
    try {
      const part = (load[name]() as Record<string, T | undefined>)[name];
      if (!part) throw new Error(`gives no "${name}"`);
      return part;
    } catch (e) { const said = e instanceof Error ? e.message : String(e); why[name] = /no such file|cannot find module|unknown module|unable to resolve/i.test(said) ? 'not in this build' : said; return null; }
  };
  const recorder = take<Recorder>('recorder') ?? absent<Recorder>('recorder'), hearing = take<Hearing>('hearing') ?? absent<Hearing>('hearing'), summarise = take<Summarise>('summarise') ?? (async () => { throw new Error('summarise is not in this build'); }), coachVoice = take<CoachVoice>('coachVoice') ?? undefined;
  // CONTRACT.md 25: the marks stand beside the words on the screens; a summary never sees them.
  const marks = !!coachVoice?.mark;
  return {
    recorder, hearing: marks ? withVoices(hearing, recorder, coachVoice!) : hearing,
    gate: take<Gate>('gate') ?? absent<Gate>('gate', { ok: false, code: 'not-in-this-build' }),
    summarise: marks ? withoutVoices(summarise) : summarise,
    Compare: take('Compare'), Screens: take('Screens'), coachVoice, phoneAi: take<PhoneAi>('phoneAi') ?? undefined, why,
  };
}

const BUILD = (process.env.EXPO_PUBLIC_BUILD_SHA ?? 'local').slice(0, 9);
let joined: Parts | undefined;
export default function App({ parts = joined ??= join(LOAD) }: { parts?: Parts }) {
  const { Screens, why, ...rest } = parts;
  return <SafeAreaProvider><SafeAreaView style={s.page} testID="listener-shell">
    {Screens ? <Screens {...rest} app={`${expo.version} (${BUILD})`} /> : <ScrollView contentContainerStyle={s.list}>
      <Text style={s.title}>Coach Plus Preview</Text>
      <Text style={s.text}>Test app for listening to a class. Build {BUILD}</Text>
      {PARTS.map(p => <Text key={p} testID={`part-${p}`} style={s.text}>{`${p}: ${why[p] ?? 'ready'}`}</Text>)}
    </ScrollView>}
  </SafeAreaView></SafeAreaProvider>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0E1420' }, list: { padding: 24, gap: 12 },
  title: { color: '#FFFFFF', fontSize: 26, fontWeight: '700' }, text: { color: '#C9D3E3', fontSize: 16, lineHeight: 24 },
});
