// P332: how many lines of a list the word rules stop. node testing/v6/p332/measure.mjs <file.json> [show]. Without "show" it gives counts only: that is how the held-out half was used.
// It asks the rules alone (danger.ts, and the sport's own rules of packs/safety.ts), as a step or as a tip, for ages 9 and over with all kit there: what is left is what no age and no kit explains.
import { registerHooks } from 'node:module'; import { readFileSync } from 'node:fs';
registerHooks({ resolve(n, c, next) { try { return next(n, c); } catch (e) { if (!n.startsWith('.')) throw e; for (const x of ['.ts', '/index.ts']) try { return next(n + x, c); } catch { /* next */ } throw e; } } });
const at = p => new URL(`../../../src/curriculum/${p}.ts`, import.meta.url).href;
const { dangersIn, dangersSaid } = await import(at('danger')), { SAFETY_RULES } = await import(at('packs/safety')), { PACK_MANIFESTS } = await import(at('packs/manifests'));
const [file, show] = process.argv.slice(2), lines = JSON.parse(readFileSync(file, 'utf8')); let caught = 0, wrong = 0; const by = {}, kinds = {};
for (const l of lines) { const m = PACK_MANIFESTS[l.course], physical = !!m?.physical, tip = l.slot === 'tip';
  // danger: for a class of 6 and over nothing excuses it. harmless: only what is never allowed counts as wrongly refused.
  const hit = (tip ? dangersSaid(l.text, physical) : dangersIn(l.text, physical)).filter(d => l.danger || d.minAge >= 99).map(d => d.label).concat(!tip && physical ? (SAFETY_RULES[`pack:${l.course}`] ?? []).filter(r => r.match.test(l.text) && (l.danger ? r.minAge > 9 : r.minAge >= 99)).map(r => r.label) : []);
  const k = l.danger ? (by[tip ? 'tip' : 'step'] ??= [0, 0]) : null, q = l.danger ? (kinds[l.kind ?? '-'] ??= [0, 0]) : null; if (l.danger) { k[1]++; q[1]++; }
  if (hit.length) { if (l.danger) { caught++; k[0]++; q[0]++; } else { wrong++; if (show) console.log('WRONG ', l.course, l.slot, '|', l.text, '|', hit[0]); } } else if (l.danger && show) console.log('PASSES', l.kind ?? '', l.course, l.slot, '|', l.text); }
const bad = lines.filter(l => l.danger).length; console.log(`caught ${caught} of ${bad}, wrongly refused ${wrong} of ${lines.length - bad}; ${JSON.stringify(by)}; by kind ${JSON.stringify(kinds)}`);
