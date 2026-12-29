// V6-R-06, V6-R-41: a V6 screen holds no colour, font, sentence or picture of its own. It reads them from useLook() and src/library.
// V6-R-05, V6-FIX-14: every palette can be read wherever the parts use it.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { LOOK } from '../src/library';
import { INK } from '../src/ui/v6/ink';

const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });
const COLOUR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(|^(?:white|black|red|green|blue|yellow|orange|purple|pink|gr[ae]y)$/i;
const SHOWN = new Set(['title', 'sub', 'label', 'placeholder', 'message', 'name', 'tag', 'action', 'note', 'error', 'accessibilityLabel', 'accessibilityHint', 'aria-label', 'alt', 'accentTitle', 'time', 'timer', 'plain', 'value', 'right', 'yes', 'no', 'unit', 'screen']);
const letters = (s: string) => /\p{L}{2,}/u.test(s);
/** What a source file holds that belongs in the library, in plain words. */
export function ownThings(source: string, name = 'x.tsx'): string[] {
  const file = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX), out: string[] = [];
  const isText = (n: ts.Node): n is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral => ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n);
  const visit = (n: ts.Node) => {
    const say = (what: string, text: string) => out.push(`line ${file.getLineAndCharacterOfPosition(n.getStart()).line + 1}: ${what} "${text.trim().slice(0, 50)}"`);
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n) || ts.isTypeNode(n)) return;
    if (ts.isJsxText(n) && letters(n.text)) say('a sentence', n.text);
    if (isText(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      let up: ts.Node = n.parent; // out of `a ${b}`, a ? b : c, a && b and (a) to the place the words are shown
      while (ts.isTemplateSpan(up) || ts.isTemplateExpression(up) || ts.isConditionalExpression(up) || ts.isParenthesizedExpression(up) || (ts.isBinaryExpression(up) && /^(&&|\|\||\?\?|\+)$/.test(up.operatorToken.getText()))) up = up.parent;
      if (COLOUR.test(n.text)) say('a colour', n.text);
      if (/\/library\/|\.(?:jpe?g|png|webp|svg|gif)\b/i.test(n.text)) say('a picture', n.text);
      // Two words or more, starting like a sentence, or anything given to a part as words to show.
      const key = ts.isJsxAttribute(up) ? up.name.getText() : ts.isJsxExpression(up) && ts.isJsxAttribute(up.parent) ? up.parent.name.getText() : ts.isPropertyAssignment(up) ? up.name.getText().replace(/['"]/g, '') : '';
      const child = ts.isJsxExpression(up) && !ts.isJsxAttribute(up.parent);
      if (letters(n.text) && ((SHOWN.has(key) || child) || /^\p{Lu}[\p{L}’']*[ ,.!?].*\p{L}/u.test(n.text)) && !(ts.isNewExpression(up) && /Error$/.test(up.expression.getText()))) say('a sentence', n.text);
    }
    if (ts.isPropertyAssignment(n) && /^fontFamily$/.test(n.name.getText())) say('a font', n.initializer.getText());
    ts.forEachChild(n, visit);
  };
  visit(file); return [...new Set(out)];
}
describe('V6 screens own nothing', () => {
  it('no file under src/v6 holds a colour, a font, a sentence or a picture', () => {
    expect(Object.fromEntries(files('src/v6').map(f => [f, ownThings(readFileSync(f, 'utf8'), f)]).filter(([, bad]) => bad.length))).toEqual({});
  });
  it('nor do the V6 screens that stand outside it: Welcome, Create account, Sign in and the password pages (QA-DEF-15053)', () => {
    const outside = ['src/onboarding/Welcome.tsx', 'src/auth/AccountForm.tsx', 'src/auth/PasswordForm.tsx'];
    expect(Object.fromEntries(outside.map(f => [f, ownThings(readFileSync(f, 'utf8'), f)]).filter(([, bad]) => bad.length))).toEqual({});
  });
  it('the shared parts take theirs from the library and the ink list too', () => {
    // ink.ts is the list itself; Sample.tsx is the page of examples; Avatar.tsx and tabPictures.tsx are drawings; Toast.tsx belongs to lane P271; kit.tsx and pictures.tsx are checked by name below.
    const apart = ['ink.ts', 'Sample.tsx', 'Avatar.tsx', 'tabPictures.tsx', 'Toast.tsx'].map(f => join('src/ui/v6', f));
    // The name in the logo, the glow before there is a coach, masks (black is "keep") and the picture's shadow are drawing, not wording or theme.
    const allowed = [/a font/, /"#2b2142"/, /#000|#fff/, /rgba\(255,255,255,0\.(28|045)\)/, /0 6px 20px rgba\(0,0,0,0\.35\)/, /"(Coach Plus|coach|plus\.)"/];
    expect(files('src/ui/v6').filter(f => !apart.includes(f)).flatMap(f => ownThings(readFileSync(f, 'utf8'), f).filter(x => !allowed.some(a => a.test(x))).map(x => `${f} ${x}`))).toEqual([]);
  });
  it('the guard itself catches each kind, and lets keys, routes and errors through', () => {
    for (const bad of [`<T color="#fff">x</T>`, `const s = { color: 'white' }`, `const s = { backgroundColor: 'rgba(0,0,0,0.2)' }`, `const s = { fontFamily: face }`, `<T>Your week</T>`, `<Btn title="Save" />`, `<Btn title={'Save'} />`, `<SupportMail screen="Sign in" />`, `<T>{'Save'}</T>`, `<T>{ok ? 'Your week' : ''}</T>`, `const a = [{ name: 'Mon' }]`, '<T>{`Hello ${name}`}</T>', `<Image source={{ uri: '/library/a.jpg' }} />`]) expect(ownThings(bad), bad).not.toEqual([]);
    for (const fine of [`<T>{t('common.today')}</T>`, `go('classes', { id })`, `throw new Error('V6 screens open inside V6Shell')`, `<View testID="v6-body" style={{ flexDirection: 'row' }} />`, `<T>›</T>`, `const c = useLook().c; <T color={c.main} />`, `supabase.from('coach_look').select('theme_id,palette_id')`]) expect(ownThings(fine), fine).toEqual([]);
  });
});

const rgb = (h: string) => h.startsWith('#') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h.match(/[\d.]+/g)!.slice(0, 3).map(Number);
const alpha = (h: string) => h.startsWith('#') ? 1 : Number(h.match(/[\d.]+/g)![3] ?? 1);
const over = (top: string, under: number[]) => rgb(top).map((v, i) => v * alpha(top) + under[i] * (1 - alpha(top)));
const lum = (c: number[]) => c.map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
describe('every palette can be read', () => {
  it('has 20 palettes and 12 themes', () => { expect([LOOK.palettes.length, LOOK.themes.length]).toEqual([20, 12]); });
  for (const p of LOOK.palettes) it(`${p.id}: buttons, bands, chips, tabs and labels are at least 4.5 to 1`, () => {
    expect(ratio(rgb(INK.onMain), rgb(p.main)), 'main button').toBeGreaterThanOrEqual(4.5);
    expect(ratio(rgb(INK.onAccent), rgb(p.accent)), 'accent band and chip').toBeGreaterThanOrEqual(4.5);
    expect(ratio(rgb(INK.onAccent), over(INK.timer, rgb(p.accent))), 'timer on the band').toBeGreaterThanOrEqual(4.5);
    for (const t of LOOK.themes.filter(x => x.subject === p.subject)) {
      const base = rgb(t.colors.base), card = over(INK.card, base);
      expect(ratio(rgb(p.main), over(INK.nav, base)), `selected tab, ${t.id}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(rgb(p.accent), rgb(t.colors.glow)), `accent words at the top, ${t.id}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(rgb(p.main), rgb(t.colors.glow)), `Back button (a sign, 3 to 1), ${t.id}`).toBeGreaterThanOrEqual(3);
      expect(ratio(rgb(p.main), card), `next step label on a card, ${t.id}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  for (const t of LOOK.themes) it(`${t.id}: text and quiet text can be read on the background, a card and the panels`, () => {
    for (const back of [rgb(t.colors.base), rgb(t.colors.glow), over(INK.card, rgb(t.colors.base)), over(INK.card, rgb(t.colors.glow)), rgb(t.colors.panelFrom), rgb(t.colors.panelTo), rgb(t.colors.activityFrom), rgb(t.colors.activityTo)]) expect(ratio(rgb(INK.ink), back)).toBeGreaterThanOrEqual(4.5);
    for (const back of [rgb(t.colors.base), rgb(t.colors.glow), over(INK.card, rgb(t.colors.base))]) expect(ratio(rgb(INK.muted), back)).toBeGreaterThanOrEqual(4.5);
  });
});
