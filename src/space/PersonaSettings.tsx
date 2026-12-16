// "Make it yours" persona settings (W2.5; requirements 1.10 personalisation controls, 2.08 avatar customisation, 2.10 theme
// preview and reset; W2.14 / 1.05 declared coach type). Reference: V4+ prototype route 'settings'. Shown only when the
// personalisedSpace flag is on (src/space/flag.ts); otherwise renders nothing and V4 is unchanged.
// Presentation only: data goes through the persona service (src/persona); rules live in persona and identity.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Avatar } from '../identity/avatars';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { getPack, PACK_MANIFESTS, type AccentKey, type PackCode } from '../curriculum';
import { LANGUAGES, themeFor, tr, type StringKey, themePreview, type Language } from '../identity';
import {
  AGE_GROUPS, COACH_TYPE_LABELS, COACH_TYPE_NOTES, DECLARED_COACH_TYPES, TEACHING_MODES, TEACH_STYLES, loadPersona, prefersOriginalLook, resetAllPersona, resetPersona,
  patchError, saveDeclaredCoachType, savePersonaPatch, setOriginalLook, type AvatarStyle, type DeclaredCoachType, type LoadedPersona,
  type NameContext, type PersonaClient, type TeachingFields, type PersonaInput, type PersonaOverrides, type PersonaPatch,
} from '../persona';
import { personalisedSpaceEnabled, spaceEnv } from './flag';

const SRC_LABEL = { declared: 'Your choice', inferred: 'Suggested', observed: 'From your use', missing: 'Not added' } as const;
const THEME_NAMES: Record<AccentKey, string> = { peach: 'Peach', lavender: 'Lavender', mint: 'Mint', gold: 'Gold', rose: 'Rose', sky: 'Sky (V4 default)' };
const THEME_ORDER: AccentKey[] = ['peach', 'lavender', 'mint', 'gold', 'rose', 'sky'];
const STYLE_LABEL: Record<AvatarStyle, string> = { female: 'Female', male: 'Male', neutral: 'Neutral' };
const STYLE_ORDER: AvatarStyle[] = ['female', 'male', 'neutral'];
// Subject labels come from the pack manifests (W5 wiring, lane L7): every PackCode has one; general keeps its V4+ wording.
const SUBJECT = Object.fromEntries(Object.values(PACK_MANIFESTS).map(m => [m.code, m.code === 'general' ? 'General coaching' : m.label])) as Record<PackCode, string>;
// 1.09: language names. The Hindi name is shown beside it so a Hindi reader can find it. NEEDS NATIVE REVIEW (founder item).
const LANGUAGE_LABEL: Record<Language, string> = { en: 'English', hi: 'Hindi' };
const LANGUAGE_SHOWN: Record<Language, string> = { en: 'English', hi: 'Hindi (हिन्दी)' };
// VIS-B: declared Style, Age group and Teaching mode (presentation only, optional). Labels go through tr(); Hindi is a machine draft.
type TeachKey = keyof TeachingFields;
const TEACH_FIELDS: { key: TeachKey; label: StringKey; values: readonly string[]; option: (v: string) => StringKey }[] = [
  { key: 'teachStyle', label: 'persona.style', values: TEACH_STYLES, option: v => `persona.style.${v}` as StringKey },
  { key: 'ageGroup', label: 'persona.ageGroup', values: AGE_GROUPS, option: v => `persona.age.${v}` as StringKey },
  { key: 'teachingMode', label: 'persona.teachingMode', values: TEACHING_MODES, option: v => `persona.mode.${v}` as StringKey },
];
const themeName = (k: AccentKey) => THEME_NAMES[k].replace(' (V4 default)', '');

// roster: the coach's learners' names, so the display name never names a child (shared public-text validator).
// names is required (QA #477): the learners and the coach's provider profile name, loaded before this screen opens
// (PersonaSettingsGate), so the child check on the display name is never silently off.
type Props = { client: PersonaClient; userId: string; base: Omit<PersonaInput, 'overrides'>; names: NameContext; onBack?: () => void };
type Draft = { themeKey: AccentKey; style: AvatarStyle; prop: string };

const Btn = ({ label, text, onPress, disabled, on, soft, swatch }: { label: string; text: string; onPress: () => void; disabled?: boolean; on?: boolean; soft?: boolean; swatch?: string }) =>
  // react-native-web 0.21 ignores accessibilityState, so chip selection is also given as aria-pressed (QA #447).
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected: !!on }} aria-pressed={on === undefined ? undefined : on} disabled={disabled} onPress={onPress}
    style={[s.btn, soft && s.soft, on && s.on, swatch ? { backgroundColor: swatch, minWidth: 44 } : null, disabled && { opacity: 0.6 }]}>
    <Text style={swatch ? s.swatchText : on ? s.onText : soft ? s.softText : s.btnText}>{text}</Text>
  </Pressable>;

export function PersonaSettings({ client, userId, base, names, onBack }: Props) {
  const [loaded, setLoaded] = useState<LoadedPersona | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  const baseRef = useRef(base); baseRef.current = base;

  const load = useCallback(async () => {
    const r = await loadPersona(client, userId, baseRef.current);
    setLoaded(r);
    if (r.persona) setDraft({ themeKey: r.persona.themeKey, style: r.persona.avatar.style, prop: r.persona.avatar.prop });
    return r;
  }, [client, userId]);
  useEffect(() => { void load(); }, [load]);

  async function run(save: () => Promise<{ ok: boolean; error?: string }>, done: string, after?: () => void) {
    if (lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice('');
    try {
      const r = await save();
      if (!r.ok) { setError(r.error ?? 'Could not save. Try again.'); return; }
      await load(); after?.(); setNotice(done);
    } finally { lock.current = false; setBusy(false); }
  }

  // Loading: shown only when the env flag alone already turns the space on; otherwise nothing until prefs are known (fail closed).
  if (!loaded) return personalisedSpaceEnabled({ env: spaceEnv(), prefs: null })
    ? <View style={s.page}><Text accessibilityLiveRegion="polite" style={s.note}>Loading your look…</Text></View> : null;
  if (!personalisedSpaceEnabled({ env: spaceEnv(), prefs: loaded.prefs })) return null;
  if (!loaded.persona || !draft) {
    return <View style={s.page}>
      <Text accessibilityRole="header" style={s.h1}>Make it yours</Text>
      <Text accessibilityRole="alert" style={s.err}>{loaded.error ?? 'Could not load your look.'}</Text>
      <Btn label="Try loading again" text="Try again" onPress={() => { setLoaded(null); void load(); }} />
    </View>;
  }

  const p = loaded.persona;
  const declared = loaded.declaredCoachType;
  const original = prefersOriginalLook(loaded.prefs);
  const pack = getPack(p.primary);
  const props = pack.avatarProps.includes(p.avatar.prop) ? pack.avatarProps : [p.avatar.prop, ...pack.avatarProps];
  const preview = themePreview(p.themeKey).preview(draft.themeKey);
  const themeChanged = preview.shown !== preview.saved;
  const avatarChanged = draft.style !== p.avatar.style || draft.prop !== p.avatar.prop;
  const previewing = themeChanged || avatarChanged;
  const shownTheme = themeFor({ themeKey: draft.themeKey });
  const avatarDeclared = p.provenance.avatar === 'declared';

  const rows: { key: string; label: string; value: string; src: keyof typeof SRC_LABEL; reset?: keyof PersonaOverrides | 'declaredCoachType' | TeachKey }[] = [
    { key: 'name', label: 'Display name', value: p.displayName || 'Not added', src: p.displayName ? p.provenance.displayName : 'missing', reset: 'displayName' },
    { key: 'subject', label: 'Subject', value: SUBJECT[p.primary], src: p.provenance.expertise, reset: 'primary' },
    // VIS-09 #3: specialisation is read from the batch names and the profile (never asked); no value means no row value, never a guess.
    { key: 'specialisation', label: 'Specialisation', value: p.specialisations.length ? p.specialisations.join(', ') : 'Not added', src: p.specialisations.length ? 'inferred' : 'missing' },
    { key: 'type', label: 'Coach type', value: declared ? COACH_TYPE_LABELS[declared] : 'Not added', src: declared ? 'declared' : 'missing', reset: 'declaredCoachType' },
    { key: 'avatar', label: 'Avatar', value: avatarDeclared ? `${STYLE_LABEL[p.avatar.style]} presentation · ${p.avatar.prop}` : `Not set (neutral) · ${p.avatar.prop}`, src: avatarDeclared ? 'declared' : 'missing', reset: 'avatar' },
    { key: 'theme', label: 'Theme', value: themeName(p.themeKey), src: p.provenance.themeKey, reset: 'themeKey' },
    { key: 'language', label: 'Language', value: LANGUAGE_SHOWN[p.language], src: p.language === 'en' ? 'inferred' : 'declared', reset: 'language' },
    // VIS-B: Style, Age group and Teaching mode are declared by the coach only (never inferred); unset reads "Not set (neutral)".
    ...TEACH_FIELDS.map(f => { const v = loaded.teaching[f.key]; return { key: f.key, label: tr(f.label, p.language), value: v ? tr(f.option(v), p.language) : tr('persona.notSet', p.language), src: (v ? 'declared' : 'missing') as keyof typeof SRC_LABEL, reset: f.key }; }),
    // VIS-09 #3: the other subjects found in the coach's batches.
    { key: 'also', label: 'Also teaches', value: p.expertise.filter(code => code !== p.primary).map(code => SUBJECT[code]).join(', ') || 'Nothing else', src: 'inferred' },
  ];
  // A field can be reset only when the coach changed it. Subject is reset when a primary subject was chosen.
  const canReset = (r: (typeof rows)[number]) => r.reset && (r.key === 'subject' ? p.primary !== p.expertise[0] : r.src === 'declared');
  const resetLabel = (r: (typeof rows)[number]) => TEACH_FIELDS.some(f => f.key === r.key) ? `Reset ${r.key} to not set` : `Reset ${r.label.toLowerCase()} to suggested`;
  const doReset = (r: (typeof rows)[number]) => run(() => r.reset === 'declaredCoachType' ? saveDeclaredCoachType(client, null) : TEACH_FIELDS.some(f => f.key === r.reset) ? savePersonaPatch(client, { [r.reset as TeachKey]: null }) : resetPersona(client, r.reset as keyof PersonaOverrides), 'Reset to suggested.');

  function saveLook() {
    const patch: PersonaPatch = {};
    if (themeChanged) patch.themeKey = draft!.themeKey;
    if (avatarChanged) patch.avatar = { style: draft!.style, prop: draft!.prop };
    void run(() => savePersonaPatch(client, patch), 'Your look is saved.');
  }

  return <View style={s.page}>
    {onBack ? <Btn label="Back" text="Back" soft onPress={onBack} /> : null}
    <Text accessibilityRole="header" style={s.h1}>Make it yours</Text>
    {original ? null : <View accessibilityLabel="Avatar preview" style={[s.card, s.previewCard]}>
      <View style={[s.avatarRing, { borderColor: shownTheme.accent }]}>
        <Avatar style={draft.style} prop={draft.prop} accent={shownTheme.accent} size={72} />
      </View>
      <Text style={s.previewName}>{p.displayName || 'Your name'}</Text>
    </View>}
    <View style={s.card}>
      <Text style={s.note}>Every personalised value shows where it came from and can be changed or reset.</Text>
      {rows.map(r => <View key={r.key} style={s.row}>
        <View accessibilityLabel={`${r.label}: ${r.value}, ${SRC_LABEL[r.src]}`} style={s.grow}>
          <Text style={s.rowLabel}>{r.label}</Text>
          <Text style={s.rowValue}>{r.value}</Text>
        </View>
        <Text testID="provenance" style={[s.src, r.src === 'declared' ? { color: c.background, backgroundColor: c.mint } : { color: c.muted, borderWidth: 1, borderColor: c.border }]}>{SRC_LABEL[r.src]}</Text>
        {r.key === 'name' ? <Btn label="Change display name" text="Change" soft disabled={busy} onPress={() => { setName(p.displayName); setEditingName(true); setError(''); }} /> : null}
        {canReset(r) ? <Btn label={resetLabel(r)} text="Reset to suggested" soft disabled={busy} onPress={() => { void doReset(r); }} /> : null}
      </View>)}
      {editingName ? <View style={s.section}>
        <TextInput accessibilityLabel="Display name" value={name} maxLength={40} onChangeText={v => { setName(v); setError(''); }} style={s.input} placeholderTextColor={c.muted} />
        <View style={s.line}>
          <Btn label="Save display name" text="Save" disabled={busy} onPress={() => {
            const bad = patchError({ displayName: name }, names);
            if (bad) { setError(bad); return; }
            void run(() => savePersonaPatch(client, { displayName: name }, names), 'Name saved.', () => setEditingName(false));
          }} />
          <Btn label="Cancel name change" text="Cancel" soft disabled={busy} onPress={() => { setEditingName(false); setError(''); }} />
        </View>
      </View> : null}
    </View>

    {p.expertise.length > 1 ? <View style={s.section}>
      <Text style={s.small}>Main subject</Text>
      <View style={s.line}>{p.expertise.map(code => <Btn key={code} label={`Subject ${SUBJECT[code]}`} text={SUBJECT[code]} on={p.primary === code} disabled={busy}
        onPress={() => { void run(() => savePersonaPatch(client, { primary: code }), 'Subject saved.'); }} />)}</View>
    </View> : null}

    <View style={s.section}>
      <Text style={s.small}>Avatar presentation (your choice; never inferred)</Text>
      <View style={s.line}>{STYLE_ORDER.map(st => <Btn key={st} label={`Avatar presentation ${STYLE_LABEL[st]}`} text={STYLE_LABEL[st]} on={draft.style === st} disabled={busy} onPress={() => setDraft({ ...draft, style: st })} />)}</View>
      <Text style={s.small}>Prop</Text>
      <View style={s.line}>{props.map(pr => <Btn key={pr} label={`Avatar prop ${pr}`} text={pr} on={draft.prop === pr} disabled={busy} onPress={() => setDraft({ ...draft, prop: pr })} />)}</View>
      <Text style={s.small}>Theme</Text>
      <View style={s.line}>{THEME_ORDER.map(k => <Btn key={k} label={`Theme ${themeName(k)}`} text={draft.themeKey === k ? '✓' : ' '} swatch={themeFor({ themeKey: k }).accent} on={draft.themeKey === k} disabled={busy} onPress={() => setDraft({ ...draft, themeKey: k })} />)}</View>
      {previewing ? <View style={[s.preview, { backgroundColor: shownTheme.accent }]} accessibilityLiveRegion="polite">
        <Text style={{ color: shownTheme.onAccent, fontWeight: '700' }}>
          {`Preview: ${[themeChanged ? themeName(draft.themeKey) : '', avatarChanged ? `${STYLE_LABEL[draft.style]} presentation · ${draft.prop}` : ''].filter(Boolean).join(', ')}. Not saved yet.`}
        </Text>
      </View> : null}
      {previewing ? <View style={s.line}>
        <Btn label="Save my look" text="Save my look" disabled={busy} onPress={saveLook} />
        <Btn label="Cancel preview" text="Cancel" soft disabled={busy} onPress={() => setDraft({ themeKey: p.themeKey, style: p.avatar.style, prop: p.avatar.prop })} />
      </View> : null}
    </View>

    <View style={s.section} accessibilityLabel="How you teach">
      <Text accessibilityRole="header" style={s.small}>{tr('persona.style', p.language)} · {tr('persona.ageGroup', p.language)} · {tr('persona.teachingMode', p.language)}</Text>
      <Text style={s.note}>{tr('persona.fieldsNote', p.language)}</Text>
      {TEACH_FIELDS.map(f => <View key={f.key} accessibilityRole="radiogroup" accessibilityLabel={tr(f.label, p.language)} style={s.section}>
        <Text style={s.small}>{tr(f.label, p.language)}</Text>
        <View style={s.line}>{f.values.map(v => <Btn key={v} label={`${tr(f.label, 'en')} ${tr(f.option(v), 'en')}`} text={tr(f.option(v), p.language)} on={loaded.teaching[f.key] === v} disabled={busy}
          onPress={() => { void run(() => savePersonaPatch(client, { [f.key]: loaded.teaching[f.key] === v ? null : v } as PersonaPatch), tr('persona.saved', p.language)); }} />)}</View>
      </View>)}
    </View>

    <View style={s.section}>
      <Text style={s.small}>Language</Text>
      <View style={s.line}>{LANGUAGES.map(l => <Btn key={l} label={`Language ${LANGUAGE_LABEL[l]}`} text={LANGUAGE_SHOWN[l]} on={p.language === l} disabled={busy}
        onPress={() => { void run(() => savePersonaPatch(client, { language: l }), 'Language saved.'); }} />)}</View>
    </View>

    <View style={s.section}>
      <Text style={s.small}>Coach type</Text>
      <View style={s.line}>{DECLARED_COACH_TYPES.map((t: DeclaredCoachType) => <Btn key={t} label={`Coach type ${COACH_TYPE_LABELS[t]}`} text={COACH_TYPE_LABELS[t]} on={declared === t} disabled={busy}
        onPress={() => { void run(() => saveDeclaredCoachType(client, t), 'Coach type saved.'); }} />)}</View>
      {declared ? <Text style={s.note}>{COACH_TYPE_NOTES[declared]}</Text> : null}
    </View>

    <Text style={s.foot}>Your own page and identity are yours to publish.</Text>
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    {!!notice && <Text accessibilityLiveRegion="polite" style={s.ok}>{notice}</Text>}
    <View style={s.line}>
      <Btn label="Reset everything to suggested" text="Reset to suggested" soft disabled={busy} onPress={() => { void run(() => resetAllPersona(client), 'Reset to suggested.'); }} />
      <Btn label={original ? 'Use my personalised look' : 'Return to original V4 look'} text={original ? 'Use my personalised look' : 'Return to original V4 look'} soft disabled={busy}
        onPress={() => { void run(() => setOriginalLook(client, !original), original ? 'Personalised look restored.' : 'Original V4 look: no personalised artwork or accent.'); }} />
    </View>
  </View>;
}

const s = StyleSheet.create({
  page: { gap: 14, padding: 16, backgroundColor: c.background },
  h1: { fontSize: 24, fontWeight: '800', color: c.text },
  card: { backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 10, borderWidth: 1, borderColor: c.border },
  note: { color: c.text, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: c.border },
  grow: { flexGrow: 1, flexShrink: 1, minWidth: 140 },
  rowLabel: { color: c.text, fontWeight: '700', fontSize: 14 }, rowValue: { color: c.muted, fontSize: 13 },
  // VIS-09 #4: where a value came from is a pill (prototype "YOUR CHOICE" / "SUGGESTED"); the coach's own choice is the filled one.
  src: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, overflow: 'hidden' },
  previewCard: { alignItems: 'center' }, previewName: { color: c.text, fontSize: 18, fontWeight: '800' },
  avatarRing: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 999, padding: 10 }, foot: { color: c.muted, fontSize: 13, lineHeight: 18 },
  section: { gap: 8 }, small: { color: c.muted, fontSize: 13, fontWeight: '700' },
  line: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { borderWidth: 1, borderColor: c.outline, borderRadius: 10, padding: 10, color: c.text, minHeight: 44 },
  preview: { borderRadius: 12, padding: 12 },
  btn: { backgroundColor: c.text, minHeight: 44, borderRadius: 12, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: c.background, fontWeight: '700' },
  soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' }, on: { backgroundColor: c.mint },
  onText: { color: c.background, fontWeight: '800' }, swatchText: { color: '#000000', fontWeight: '800' },
  err: { color: c.rose, fontSize: 14, lineHeight: 20 }, ok: { color: c.mint, fontSize: 14, lineHeight: 20 },
});
