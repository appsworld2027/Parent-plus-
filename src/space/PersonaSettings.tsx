// "Make it yours" persona settings (W2.5; requirements 1.10 personalisation controls, 2.08 avatar customisation, 2.10 theme
// preview and reset; W2.14 / 1.05 declared coach type). Reference: V4+ prototype route 'settings'. Shown only when the
// personalisedSpace flag is on (src/space/flag.ts); otherwise renders nothing and V4 is unchanged.
// FB19 profile lane (21 Dec 2026): back arrow in the top row; name and "<Subject> Coach" beside a tappable photo (Camera / Gallery / Existing avatar,
// photo kept on this device, PROVISIONAL); flat field list whose options open inline and move on to the next field; Save, Reset and
// Original look as three buttons with one line saying what Save keeps.
// FB18 lane C (18 Dec 2026): one lean edit screen. Label left, value right in an EditableBox (pencil bottom-right); Subject, Coach type and the
// teaching fields open a pop-up selector; ready-made avatars come from the subject; minimal themes; several languages; one Save at the end;
// then a read-only "This is your profile" summary and an automatic return home. Save also sets the persisted profileSaved flag (home shows
// a pencil instead of "Make it yours"). Nothing from the home page (fees, attendance, next class) is ever shown here.
// Presentation only: data goes through the persona service (src/persona); rules live in persona and identity.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Avatar } from '../identity/avatars';
import { SmallBackButton } from '../ui/SmallBackButton';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { getPack, PACK_MANIFESTS, type AccentKey, type PackCode } from '../curriculum';
import { themeFor, tr, type StringKey, type Language } from '../identity';
import {
  AGE_GROUPS, COACH_TYPE_LABELS, DECLARED_COACH_TYPES, SPOKEN_LANGUAGES, TEACHING_MODES, TEACH_STYLES, declaredLanguages, loadPersona, prefersOriginalLook, resetAllPersona,
  patchError, savePersonaPatch, setOriginalLook, type AvatarStyle, type DeclaredCoachType, type LoadedPersona,
  type NameContext, type PersonaClient, type TeachingFields, type PersonaInput, type PersonaPatch, type SpokenLanguage,
} from '../persona';
import { personalisedSpaceEnabled, spaceEnv } from './flag';
import { PHOTO_ERROR, deviceAvatarPhotoPicker, deviceAvatarPhotoStore, photoDataUrl, type AvatarPhotoPicker, type AvatarPhotoStore } from './avatarPhoto';

export type { AvatarPhotoPicker, AvatarPhotoStore } from './avatarPhoto';

const THEME_NAMES: Record<AccentKey, string> = { peach: 'Peach', lavender: 'Lavender', mint: 'Mint', gold: 'Gold', rose: 'Rose', sky: 'Sky' };
// Minimal theme options (FB18): the V4 default plus two; a theme the coach saved earlier is always kept in the list.
const THEME_CHOICES: AccentKey[] = ['sky', 'peach', 'mint'];
const LANG_NAME = Object.fromEntries(SPOKEN_LANGUAGES.map(l => [l.code, l.label])) as Record<SpokenLanguage, string>;
// Subject labels come from the pack manifests (W5 wiring, lane L7): every PackCode has one; general keeps its V4+ wording.
const SUBJECT = Object.fromEntries(Object.values(PACK_MANIFESTS).map(m => [m.code, m.code === 'general' ? 'General coaching' : m.label])) as Record<PackCode, string>;
// VIS-B: declared Style, Age group and Teaching mode (presentation only, optional). Labels go through tr(); Hindi is a machine draft.
type TeachKey = keyof TeachingFields;
const TEACH_FIELDS: { key: TeachKey; label: StringKey; values: readonly string[]; option: (v: string) => StringKey }[] = [
  { key: 'teachStyle', label: 'persona.style', values: TEACH_STYLES, option: v => `persona.style.${v}` as StringKey },
  { key: 'ageGroup', label: 'persona.ageGroup', values: AGE_GROUPS, option: v => `persona.age.${v}` as StringKey },
  { key: 'teachingMode', label: 'persona.teachingMode', values: TEACHING_MODES, option: v => `persona.mode.${v}` as StringKey },
];
const themeName = (k: AccentKey) => THEME_NAMES[k];
const STYLE_LABEL: Record<AvatarStyle, string> = { female: 'Female', male: 'Male', neutral: 'Neutral' };
const AUTO_RETURN_MS = 2500;

// roster: the coach's learners' names, so the display name never names a child (shared public-text validator).
// names is required (QA #477): the learners and the coach's provider profile name, loaded before this screen opens
// (PersonaSettingsGate), so the child check on the display name is never silently off.
// onBack leaves the screen without saving; onSaved (default onBack) is called after the summary, automatically, so the coach lands on home.
type Props = { client: PersonaClient; userId: string; base: Omit<PersonaInput, 'overrides'>; names: NameContext; onBack?: () => void; onSaved?: () => void;
  // FB19 C18: where the coach's own photo is kept and how a photo is picked; the defaults use this device (tests pass their own).
  photoStore?: AvatarPhotoStore; photoPicker?: AvatarPhotoPicker };
type Form = { photo: string | null; name: string; primary: PackCode; declared: DeclaredCoachType | null; style: AvatarStyle; prop: string; themeKey: AccentKey; languages: SpokenLanguage[]; teach: TeachingFields };
type PickerKey = 'subject' | 'type' | TeachKey;
// After a choice the next field opens (FB19 C22); the last one simply closes.
const PICK_ORDER: PickerKey[] = ['subject', 'type', ...TEACH_FIELDS.map(x => x.key)];

const Btn = ({ label, text, onPress, disabled, on, soft, swatch, grow }: { label: string; text: string; onPress: () => void; disabled?: boolean; on?: boolean; soft?: boolean; swatch?: string; grow?: boolean }) =>
  // react-native-web 0.21 ignores accessibilityState, so chip selection is also given as aria-pressed (QA #447).
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected: !!on }} aria-pressed={on === undefined ? undefined : on} disabled={disabled} onPress={onPress}
    style={[s.btn, soft && s.soft, on && s.on, grow && s.growBtn, swatch ? { backgroundColor: swatch, minWidth: 44 } : null, disabled && { opacity: 0.6 }]}>
    <Text style={swatch ? s.swatchText : on ? s.onText : soft ? s.softText : s.btnText}>{text}</Text>
  </Pressable>;

const formFrom = (l: LoadedPersona, photo: string | null = null): Form => {
  const p = l.persona!; const langs = declaredLanguages(l.prefs);
  return { photo, name: p.displayName, primary: p.primary, declared: l.declaredCoachType, style: p.avatar.style, prop: p.avatar.prop, themeKey: p.themeKey, languages: langs.length ? langs : [p.language], teach: l.teaching };
};

export function PersonaSettings({ client, userId, base, names, onBack, onSaved, photoStore, photoPicker }: Props) {
  const [loaded, setLoaded] = useState<LoadedPersona | null>(null);
  const [f, setF] = useState<Form | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [picker, setPicker] = useState<PickerKey | null>(null);
  const [source, setSource] = useState<'closed' | 'menu' | 'avatars'>('closed');
  const savedPhoto = useRef<string | null>(null);
  const store = useRef<AvatarPhotoStore>(photoStore ?? deviceAvatarPhotoStore(userId)); store.current = photoStore ?? store.current;
  const picks = photoPicker ?? deviceAvatarPhotoPicker;
  const [view, setView] = useState<'edit' | 'summary'>('edit');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const baseRef = useRef(base); baseRef.current = base;
  const leave = useRef(onSaved ?? onBack); leave.current = onSaved ?? onBack;

  const load = useCallback(async () => {
    const r = await loadPersona(client, userId, baseRef.current);
    setLoaded(r);
    if (r.persona) setF(cur => formFrom(r, cur ? cur.photo : savedPhoto.current));
    return r;
  }, [client, userId]);
  useEffect(() => { void load(); }, [load]);
  // The photo is read once; a store that fails to read simply means no photo.
  useEffect(() => { let live = true; store.current.get().then(v => { if (!live) return; savedPhoto.current = v; setF(cur => (cur && cur.photo === null ? { ...cur, photo: v } : cur)); }, () => {}); return () => { live = false; }; }, []);
  // After Save the read-only summary is shown, then the coach returns home by itself.
  useEffect(() => {
    if (view !== 'summary') return;
    const t = setTimeout(() => leave.current?.(), AUTO_RETURN_MS);
    return () => clearTimeout(t);
  }, [view]);

  // Kill switch (env off, or garbage) -> nothing; otherwise the space is on for every coach.
  if (!personalisedSpaceEnabled({ env: spaceEnv() })) return null;
  if (!loaded) return <View style={s.page}><Text accessibilityLiveRegion="polite" style={s.note}>Loading your look…</Text></View>;
  if (!loaded.persona || !f) {
    return <View style={s.page}>
      <Text accessibilityRole="header" style={s.h1}>Your profile</Text>
      <Text accessibilityRole="alert" style={s.err}>{loaded.error ?? 'Could not load your look.'}</Text>
      <Btn label="Try loading again" text="Try again" onPress={() => { setLoaded(null); void load(); }} />
    </View>;
  }

  const p = loaded.persona;
  const lang = p.language;
  const original = prefersOriginalLook(loaded.prefs);
  const pack = getPack(f.primary);
  const avatars = pack.avatarProps.includes(f.prop) ? pack.avatarProps : [f.prop, ...pack.avatarProps];
  const accent = themeFor({ themeKey: f.themeKey }).accent;
  const themes = THEME_CHOICES.includes(p.themeKey) ? THEME_CHOICES : [...THEME_CHOICES, p.themeKey];
  const subjects = p.expertise.includes(f.primary) ? p.expertise : [f.primary, ...p.expertise];
  const set = (patch: Partial<Form>) => { setF({ ...f, ...patch }); setError(''); };
  const teachValue = (k: TeachKey, form: Form = f) => { const v = form.teach[k]; const fd = TEACH_FIELDS.find(x => x.key === k)!; return v ? tr(fd.option(v), lang) : tr('persona.choose', lang); };
  const langText = (codes: SpokenLanguage[]) => codes.map(c => LANG_NAME[c]).join(', ');
  const typeText = (t: DeclaredCoachType | null) => t ? COACH_TYPE_LABELS[t] : tr('persona.choose', lang);
  const roleText = (code: PackCode) => code === 'general' ? 'Coach' : `${SUBJECT[code]} Coach`;

  // The picker's options for the open pop-up: [value, text] pairs and how a choice is applied to the draft.
  const pick = (): { title: string; opts: [string, string][]; current: string | null; apply: (v: string) => void } | null => {
    if (picker === 'subject') return { title: 'Subject', opts: subjects.map(c => [c, SUBJECT[c]]), current: f.primary, apply: v => set({ primary: v as PackCode, prop: getPack(v as PackCode).avatarProps[0] ?? f.prop }) };
    if (picker === 'type') return { title: 'Coach type', opts: DECLARED_COACH_TYPES.map(t => [t, COACH_TYPE_LABELS[t]]), current: f.declared, apply: v => set({ declared: v as DeclaredCoachType }) };
    const fd = TEACH_FIELDS.find(x => x.key === picker);
    return fd ? { title: tr(fd.label, lang), opts: fd.values.map(v => [v, tr(fd.option(v), lang)]), current: f.teach[fd.key], apply: v => set({ teach: { ...f.teach, [fd.key]: v } as TeachingFields }) } : null;
  };
  const pk = pick();
  const choose = (v: string) => { if (!pk) return; pk.apply(v); const i = PICK_ORDER.indexOf(picker!); setPicker(PICK_ORDER[i + 1] ?? null); };
  // FB19 C18: a photo from the camera or the gallery. Cancel (null) changes nothing; a file the photo rules refuse shows a calm error.
  async function takePhoto(via: 'camera' | 'gallery') {
    setSource('closed'); setError('');
    let bytes: Uint8Array | null = null;
    try { bytes = await picks[via](); } catch { bytes = null; }
    if (!bytes) return;
    const url = photoDataUrl(bytes);
    if (!url) { setError(PHOTO_ERROR); return; }
    setF(cur => (cur ? { ...cur, photo: url } : cur));
  }

  async function save() {
    if (lock.current || !f || !loaded?.persona) return;
    const bad = patchError({ displayName: f.name }, names);
    if (bad) { setError(bad); return; }
    const cur = formFrom(loaded);
    const patch: PersonaPatch = {};
    if (f.name.trim() !== cur.name) patch.displayName = f.name;
    if (f.primary !== cur.primary) patch.primary = f.primary;
    if (f.declared !== cur.declared) patch.declaredCoachType = f.declared;
    if (f.themeKey !== cur.themeKey) patch.themeKey = f.themeKey;
    if (f.style !== cur.style || f.prop !== cur.prop) patch.avatar = { style: f.style, prop: f.prop };
    for (const fd of TEACH_FIELDS) if (f.teach[fd.key] !== cur.teach[fd.key]) (patch as Record<string, unknown>)[fd.key] = f.teach[fd.key];
    // The interface language follows the choice: Hindi only when Hindi is picked without English.
    const uiLang: Language = f.languages.includes('hi') && !f.languages.includes('en') ? 'hi' : 'en';
    if (uiLang !== lang) patch.language = uiLang;
    lock.current = true; setBusy(true); setError('');
    try {
      if (Object.keys(patch).length) {
        const r = await savePersonaPatch(client, patch, names);
        if (!r.ok) { setError(r.error); return; }
      }
      // The flag and the language list are separate so every other value is kept even if this part fails (candidate not applied yet).
      if (f.photo !== savedPhoto.current) {
        try { if (f.photo) await store.current.set(f.photo); else await store.current.clear(); savedPhoto.current = f.photo; }
        catch { setError('Could not save the photo on this device. Try a smaller photo.'); return; }
      }
      await savePersonaPatch(client, { profileSaved: true, languages: f.languages });
      await load(); setView('summary');
    } finally { lock.current = false; setBusy(false); }
  }

  async function runReset(fn: () => Promise<{ ok: boolean; error?: string }>) {
    if (lock.current) return; lock.current = true; setBusy(true); setError('');
    try { const r = await fn(); if (!r.ok) { setError(r.error ?? 'Could not save. Try again.'); return; } await load(); } finally { lock.current = false; setBusy(false); }
  }

  // The coach's picture: their own photo when there is one, otherwise the chosen ready-made avatar.
  const face = (size: number) => f.photo
    ? <Image accessibilityLabel="Profile photo" source={{ uri: f.photo }} style={{ width: size, height: size, borderRadius: size / 2 }} />
    : <Avatar style={f.style} prop={f.prop} accent={accent} size={size} />;

  if (view === 'summary') {
    const rows: [string, string][] = [['Display name', f.name || 'Not added'], ['Subject', SUBJECT[f.primary]], ['Specialisation', p.specialisations.join(', ') || 'Not added'], ['Coach type', typeText(f.declared)],
      ...TEACH_FIELDS.map(fd => [tr(fd.label, lang), teachValue(fd.key)] as [string, string]), ['Theme', themeName(f.themeKey)], ['Languages', langText(f.languages)]];
    return <View style={s.page} accessibilityLiveRegion="polite">
      <View style={s.head}>
        {original ? null : face(72)}
        <Text accessibilityRole="header" style={s.h1}>This is your profile</Text>
      </View>
      <View style={s.flat}>{rows.map(([k, v]) => <View key={k} accessibilityLabel={`${k}: ${v}`} style={s.fieldRow}><Text style={s.rowLabel}>{k}</Text><Text style={s.val}>{v}</Text></View>)}</View>
      <Btn label="Go to home" text="Go to home" onPress={() => leave.current?.()} />
    </View>;
  }

  // Flat value with a small pencil (FB19 C20: no card, no border).
  const Edit = ({ label, onEdit }: { label: string; onEdit: () => void }) =>
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onEdit} style={s.pencil}><Text style={s.pencilIcon}>✎</Text></Pressable>;
  // The options of the open field, right under it (FB19 C22). A pick applies it and opens the next field.
  const panel = (key: PickerKey) => picker === key && pk
    ? <View key={`${key}-options`} accessibilityRole="radiogroup" accessibilityLabel={`Choose ${pk.title.toLowerCase()}`} style={s.options}>
      <View style={s.line}>{pk.opts.map(([v, text]) => <Btn key={v} label={`${pk.title} ${text}`} text={text} on={pk.current === v} onPress={() => choose(v)} />)}</View>
      <Btn label="Close choices" text="Close" soft onPress={() => setPicker(null)} />
    </View> : null;
  const row = (key: PickerKey, label: string, value: string, empty: boolean, editLabel: string) => <React.Fragment key={key}>
    <View testID={`row-${key}`} style={s.fieldRow}>
      <Text style={s.rowLabel}>{label}</Text>
      <View accessibilityLabel={`${label}: ${value}`} style={s.val}><Text style={empty ? s.prompt : s.rowValue}>{value}</Text></View>
      <Edit label={editLabel} onEdit={() => setPicker(key)} />
    </View>
    {panel(key)}
  </React.Fragment>;

  return <View style={s.page}>
    <View accessibilityLabel="Profile header" style={s.head}>
      {onBack ? <SmallBackButton onPress={onBack} /> : null}
      {original ? null : <View style={s.photoCol}>
        <Pressable accessibilityRole="button" accessibilityLabel="Avatar preview" onPress={() => setSource(source === 'closed' ? 'menu' : 'closed')} style={[s.avatarRing, { borderColor: accent }]}>{face(72)}</Pressable>
        <Btn label="Upload photo" text="Upload" soft onPress={() => setSource(source === 'closed' ? 'menu' : 'closed')} />
      </View>}
      <View style={s.who}>
        {editingName
          ? <View>
            <TextInput accessibilityLabel="Display name" value={f.name} maxLength={40} onChangeText={v => set({ name: v })} style={s.input} placeholderTextColor={c.muted} />
            <Btn label="Done editing name" text="Done" soft disabled={busy} onPress={() => { const bad = patchError({ displayName: f.name }, names); if (bad) { setError(bad); return; } setEditingName(false); }} />
          </View>
          : <View style={s.nameRow}>
            <View accessibilityLabel={`Display name: ${f.name || 'Not added'}`} style={s.nameVal}><Text accessibilityRole="header" style={s.h1}>{f.name || 'Add your name'}</Text></View>
            <Edit label="Edit display name" onEdit={() => setEditingName(true)} />
          </View>}
        <View style={s.nameRow}>
          <View accessibilityLabel={`Role: ${roleText(f.primary)}`} style={s.nameVal}><Text style={s.role}>{roleText(f.primary)}</Text></View>
          <Edit label="Edit subject" onEdit={() => setPicker('subject')} />
        </View>
        {p.specialisations.length ? <View accessibilityLabel={`Specialisation: ${p.specialisations.join(', ')}`}><Text style={s.small}>{p.specialisations.join(' · ')}</Text></View> : null}
      </View>
    </View>

    {source !== 'closed' && !original ? <View accessibilityLabel="Choose picture source" style={s.sheet}>
      <Text accessibilityRole="header" style={s.rowLabel}>Profile picture</Text>
      {source === 'menu' ? <View style={s.line}>
        <Btn label="Capture with camera" text="Capture with camera" onPress={() => { void takePhoto('camera'); }} />
        <Btn label="Choose from gallery" text="Choose from gallery" onPress={() => { void takePhoto('gallery'); }} />
        <Btn label="Pick an existing avatar" text="Pick an existing avatar" onPress={() => setSource('avatars')} />
      </View> : <View accessibilityLabel="Avatar existing choices" style={s.line}>{avatars.map(pr => <Pressable key={pr} accessibilityRole="button" accessibilityLabel={`Avatar ${pr}`} accessibilityState={{ selected: !f.photo && f.prop === pr }} aria-pressed={!f.photo && f.prop === pr}
        onPress={() => { set({ prop: pr, photo: null }); setSource('closed'); }} style={[s.avatarPick, !f.photo && f.prop === pr && { borderColor: accent, borderWidth: 3 }]}><Avatar style={f.style} prop={pr} accent={accent} size={44} /></Pressable>)}</View>}
      <Btn label="Close picture options" text="Close" soft onPress={() => setSource('closed')} />
    </View> : null}

    {panel('subject')}

    <View accessibilityLabel="Profile fields" style={s.flat}>
      {row('type', 'Coach type', typeText(f.declared), !f.declared, 'Edit coach type')}
      {TEACH_FIELDS.map(fd => row(fd.key, tr(fd.label, lang), teachValue(fd.key), !f.teach[fd.key], `Edit ${tr(fd.label, 'en').toLowerCase()}`))}
    </View>

    <View style={s.section}>
      <Text style={s.small}>Theme</Text>
      <View style={s.line}>{themes.map(k => <Btn key={k} label={`Theme ${themeName(k)}`} text={f.themeKey === k ? '✓' : ' '} swatch={themeFor({ themeKey: k }).accent} on={f.themeKey === k} onPress={() => set({ themeKey: k })} />)}</View>
    </View>

    <View style={s.section}>
      <Text style={s.small}>Languages</Text>
      <View style={s.line}>{SPOKEN_LANGUAGES.map(l => <Btn key={l.code} label={`Language ${l.label}`} text={l.label} on={f.languages.includes(l.code)}
        onPress={() => { const has = f.languages.includes(l.code); if (has && f.languages.length === 1) { setError('Keep at least one language.'); return; } set({ languages: has ? f.languages.filter(x => x !== l.code) : [...f.languages, l.code] }); }} />)}</View>
    </View>

    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    <Text style={s.foot}>Save keeps every change on this page: name, role, picture, theme and languages. Reset goes back to the suggested look. Original look switches to the plain V4 screens.</Text>
    <View style={s.bar}>
      <Btn label="Save" text="Save changes" disabled={busy} grow onPress={() => { void save(); }} />
      <Btn label="Reset everything to suggested" text="Reset" soft grow disabled={busy} onPress={() => { void runReset(() => resetAllPersona(client)); }} />
      <Btn label={original ? 'Use my personalized look' : 'Return to original V4 look'} text={original ? 'Personalized look' : 'Original look'} soft grow disabled={busy}
        onPress={() => { void runReset(() => setOriginalLook(client, !original)); }} />
    </View>
  </View>;
}


const s = StyleSheet.create({
  page: { gap: 14, paddingHorizontal: 16, paddingBottom: 16, paddingTop: 4, backgroundColor: c.background },
  h1: { fontSize: 24, fontWeight: '800', color: c.text },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  val: { flex: 1, minHeight: 44, justifyContent: 'center' }, plain: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  sheet: { borderWidth: 2, borderColor: c.border, backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 10 }, avatarPick: { borderRadius: 12, borderWidth: 1, borderColor: c.border, padding: 4, minWidth: 52, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 10, borderWidth: 1, borderColor: c.border },
  flat: { gap: 6 }, options: { gap: 8, paddingBottom: 6 }, photoCol: { alignItems: 'center', gap: 6 }, who: { flex: 1, gap: 4, minWidth: 0 },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }, nameVal: { flexGrow: 1, flexShrink: 1, flexBasis: 100, minHeight: 44, justifyContent: 'center' }, role: { color: c.muted, fontSize: 15, fontWeight: '600' },
  prompt: { color: c.text, fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' },
  pencil: { width: 44, height: 44, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, pencilIcon: { fontSize: 16, color: c.muted },
  bar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, growBtn: { flexGrow: 1, flexBasis: 130 },
  note: { color: c.text, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: c.border },
  grow: { flexGrow: 1, flexShrink: 1, minWidth: 140 },
  rowLabel: { color: c.text, fontWeight: '700', fontSize: 14, width: 104 }, rowValue: { color: c.muted, fontSize: 13 },
  // VIS-09 #4: where a value came from is a pill (prototype "YOUR CHOICE" / "SUGGESTED"); the coach's own choice is the filled one.
  src: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, overflow: 'hidden' },
  previewCard: { alignItems: 'center' }, previewName: { color: c.text, fontSize: 18, fontWeight: '800' },
  avatarRing: { minWidth: 44, minHeight: 44, borderWidth: 2, borderStyle: 'dashed', borderRadius: 999, padding: 10 }, foot: { color: c.muted, fontSize: 13, lineHeight: 18 },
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
