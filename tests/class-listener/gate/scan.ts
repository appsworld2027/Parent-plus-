// Reads the source of the app and finds everything that could reach a network outside listener/gate/. Native code included.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import ts from 'typescript';

/** A model download that only receives: the file, the exact address, and why. Everything else is a fault. */
export type Download = { file: string; address: string; why: string };
export type Found = { file: string; line: number; what: string; text: string };
const TEXT = /\.(?:tsx?|jsx?|mjs|cjs|kts?|java|swift|mm?|hh?|hpp|cc?|cpp|cxx|gradle|xml|json|podspec|rb|properties|txt|cmake|pro|plist|entitlements|xcprivacy|sh|py)$/;
/** Names of formats, not places: nothing is ever asked there. */
const NAMESPACES = ['http://schemas.android.com/apk/res/android', 'http://schemas.android.com/apk/res-auto', 'http://schemas.android.com/tools', 'http://www.apple.com/DTDs/PropertyList-1.0.dtd'];
const JS: [string, RegExp][] = [['fetch', /fetch/i], ['XMLHttpRequest', /XMLHttpRequest|XHR/i], ['WebSocket', /web_?socket/i], ['a socket', /socket/i], ['another way out', /\b(?:EventSource|sendBeacon|axios|WebView|RTCPeerConnection|Networking|uploadAsync|openURL|Worklet)\b|@supabase\/|\bsupabase\s*\.(?!co)|createClient|createUpload|createDownload/], ['a hidden name', /\b(?:globalThis|global|window)\s*(?:\?\.)?\[|(?<=[=(,;]\s*|return\s+)self\s*\[|\beval\s*\(|new Function\b|\brequire\s*\((?!\s*['"])|\bimport\s*\((?!\s*['"])/]];
/** A word a coach may say that only looks like a way out: this exact place in this one file, and why. Everything else in the file is still searched. */
export const SPOKEN = [{ file: 'listener/summary/sign.ts', text: '|plug|socket|switchboard|', why: 'a child at a wall socket stands on top as "Please look"' }];
const NATIVE: [string, RegExp][] = [['fetch', /\bfetch\s*\(/], ['a socket', /\bsocket|Socket\b|\bsockaddr|\bgetaddrinfo\b/], ['a web client', /java\.net|javax\.net|android\.net\.(?:http|Network|Connectivity)|HttpURLConnection|HttpClient|okhttp|OkHttp|ktor|retrofit|cronet|Volley|DownloadManager|WebView|URLSession|URLRequest|NSURLConnection|URLConnection|CFNetwork|import\s+Network\b|NWConnection|Alamofire|curl_|libcurl|openStream\s*\(|contentsOf\s*:\s*URL\s*\(\s*string/]];
const ADDRESS = /\b(?:https?|wss?|ftp):\/\/[^\s'"`<>)\\]+|\b(?:https?|wss?):\/?\/?['"`]|['"`]:\/\/|\b\d{1,3}(?:\.\d{1,3}){3}:\d+|\b[a-z0-9-]+\.(?:supabase\.co|huggingface\.co|googleapis\.com|groq\.com|cloudflare\.com)\b/gi;
const SENDS = /\bsetDoOutput\b|\bdoOutput\b|requestMethod\s*=\s*"(?!GET)|\bPOST\b|\bPUT\b|httpBody|uploadTask|\bbody\s*:/;
/** What the app may take from packages: nothing in this list talks to a network by itself. */
const PACKAGES = /^(?:react|react\/jsx-runtime|react-native|react-native-svg|react-native-safe-area-context|expo|expo-modules-core|expo-status-bar|expo-constants|expo-secure-store|expo-font|expo-crypto|@testing-library\/.*)$/;

/** Comments become spaces, so that lines stay. A string is kept whole; what is not surely a comment is kept too. */
export function withoutComments(code: string, kind: string): string {
  const blank = (t: string) => t.replace(/[^\n]/g, ' ');
  if (kind === '.xml' || kind === '.plist') return code.replace(/<!--[\s\S]*?-->/g, blank);
  if (['.json', '.properties', '.txt', '.podspec', '.rb', '.sh', '.py', '.cmake'].includes(kind)) return code;
  return code.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`|(^|[\s{(,;])(\/\*[\s\S]*?\*\/)|(^|[\s{}(),;])(\/\/[^\n]*)/g, (all, a?: string, block?: string, b?: string, line?: string) => (block !== undefined ? a + blank(block) : line !== undefined ? b + blank(line) : all));
}

export function look(file: string, raw: string, downloads: readonly Download[] = []): Found[] {
  const kind = extname(file), code = SPOKEN.filter(s => s.file === file).reduce((c, s) => c.replace(s.text, t => ' '.repeat(t.length)), withoutComments(raw, kind)), out: Found[] = [], add = (at: number, what: string, text: string) => { out.push({ file, line: code.slice(0, at).split('\n').length, what, text: text.slice(0, 80) }); };
  const mine = downloads.filter(d => d.file === file), js = /^\.(?:tsx?|jsx?|mjs|cjs|json)$/.test(kind);
  // A listed download may use a web client and its own address, never a way to send.
  for (const [what, r] of js ? JS : NATIVE) { const m = r.exec(code); if (m && !mine.length) add(m.index, what, m[0]); }
  if (mine.length) { const m = SENDS.exec(code); if (m) add(m.index, 'a download that can send', m[0]); }
  for (const m of code.matchAll(ADDRESS)) if (!NAMESPACES.some(n => m[0] === n) && !mine.some(d => d.address === m[0])) add(m.index, 'a web address', m[0]);
  return out;
}

export const filesIn = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : []).flatMap(e => (['node_modules', 'build', '.gradle', '.expo', 'Pods', '.cxx'].includes(e.name) ? [] : e.isDirectory() ? filesIn(join(dir, e.name)) : TEXT.test(e.name) ? [join(dir, e.name)] : []));
/** What a file takes in, read by TypeScript itself: 'copied from "words"' inside a text is no import, and an import in any form is one. */
export function importsOf(code: string, file = 'a.ts'): string[] {
  const out: string[] = [], add = (n?: ts.Node) => { if (n && ts.isStringLiteralLike(n)) out.push(n.text); };
  const walk = (n: ts.Node): void => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) add(n.moduleSpecifier); else if (ts.isExternalModuleReference(n)) add(n.expression);
    else if (ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(n.expression) && n.expression.text === 'require') || (ts.isPropertyAccessExpression(n.expression) && ts.isIdentifier(n.expression.expression) && n.expression.expression.text === 'require'))) add(n.arguments[0]);
    ts.forEachChild(n, walk);
  };
  walk(ts.createSourceFile(file, code, ts.ScriptTarget.Latest, false)); return out;
}
/** Only for types: gone in the app. */
const withoutTypes = (code: string) => code.replace(/^\s*(?:import|export)\s+type\s[^;]*;/gm, '');
export function resolve(from: string, to: string): string | null {
  const base = normalize(join(dirname(from), to)); return ['', '.ts', '.tsx', '.js', '.json', '/index.ts', '/index.tsx'].map(e => base + e).find(p => existsSync(p) && statSync(p).isFile()) ?? null;
}
/** Everything the app takes in from the rest of the repository, one step after the other; what the gate takes in for itself is the gate's. */
export function borrowed(start: readonly string[], gate: string): { files: string[]; packages: Found[] } {
  const seen = new Set<string>(), todo = [...start], packages: Found[] = [];
  while (todo.length) {
    const file = todo.pop()!; if (seen.has(file) || file.startsWith(gate) || !/\.(?:tsx?|jsx?|mjs|cjs)$/.test(file)) continue; seen.add(file);
    for (const to of importsOf(withoutTypes(readFileSync(file, 'utf8')), file)) {
      if (to.startsWith('.')) { const next = resolve(file, to); if (next) todo.push(next); } else if (!PACKAGES.test(to)) packages.push({ file, line: 0, what: 'a package that is not on the list', text: to });
    }
  }
  return { files: [...seen].filter(f => !start.includes(f)), packages };
}
