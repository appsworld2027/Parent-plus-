// P303, rules 06 and 41: own scan of the V6 screens for colours, fonts, sentences and pictures. Usage: node d-literals.mjs [planted]. Reads the syntax tree, not the text.
import ts from 'typescript'; import { readFileSync, readdirSync, statSync } from 'node:fs'; import { join } from 'node:path';
const all = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? all(p) : /\.tsx?$/.test(f) && !/\.d\.ts$/.test(f) ? [p] : []; });
const files = [...all('src/v6'), 'src/onboarding/Welcome.tsx', 'src/onboarding/SetupV6.tsx', 'src/auth/AccountForm.tsx', 'src/auth/PasswordForm.tsx'].map(f => [f, readFileSync(f, 'utf8')]);
if (process.argv[2] === 'planted') files.push(['PLANTED.tsx', `const A = () => <V style={{ color: '#ff0000', fontFamily: 'Poppins' }}><T>Good morning coach</T><I src="/library/x.webp" accessibilityLabel="Open the plan" /></V>;`]);
const out = [], colour = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$|^(rgba?|hsla?)\(|gradient\(/i;
for (const [f, src] of files) { const s = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const hit = (n, kind, t) => out.push(`${kind}\t${f}:${s.getLineAndCharacterOfPosition(n.getStart()).line + 1}\t${t.replace(/\s+/g, ' ').trim().slice(0, 140)}`);
  const walk = n => {
    if (ts.isJsxText(n) && /[\p{L}]{2}/u.test(n.text)) hit(n, 'sentence', n.text);
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) { const t = n.text, p = n.parent;
      if (colour.test(t.trim())) hit(n, 'colour', t);
      else if (/\.(webp|png|jpe?g|svg)\b|^data:image/.test(t)) hit(n, 'picture', t);
      else if (!/^[\w.|:-]+$/.test(t.trim()) && /[\p{L}]{2,}[ ,.!?’']+[\p{L}]{1,}/u.test(t) && !ts.isImportDeclaration(p) && !ts.isExportDeclaration(p)) { let q = n, thrown = false; while (q) { if (ts.isThrowStatement(q) || (ts.isNewExpression(q) && /Error$/.test(q.expression.getText()))) thrown = true; q = q.parent; } hit(n, thrown ? 'error-text' : 'sentence', t); } }
    if (ts.isPropertyAssignment(n) && n.name.getText() === 'fontFamily' && ts.isStringLiteral(n.initializer)) hit(n, 'font', n.initializer.text);
    ts.forEachChild(n, walk); }; walk(s); }
console.log(out.join('\n')); console.error(`${files.length} files, ${out.length} hits`);
