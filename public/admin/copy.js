// Founders' wording page. Talks to Supabase as the signed-in person; the database decides who may read or change anything (202612231100_copy_admin.sql).
// The address and key below are the public client values from config/public-client.json (a test keeps them equal). No secret is stored here.
(function (root) {
  var URL_ = 'https://zcgcnycnanqkbdlwojln.supabase.co', KEY = 'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
  var CONNECTED = true;   // every V6 screen reads the published wording, from Welcome on (tests/component/V6PublishedWords.test.tsx)
  var PROMISE = /\b(guaranteed?|best|no\.? ?1|number one|100 ?%|certified|award|proven|fastest|cure)\b/i;
  // Same rules as the database, so a mistake shows while typing.
  function problem(text, line) {
    if (!text.trim()) return 'Write something, or remove this version';
    if (text !== text.trim() || /[\u0000-\u001f\u007f]/.test(text)) return 'Remove spaces at the ends and line breaks';
    if (text.length > line.max) return 'Too long for its place: ' + text.length + ' of ' + line.max + ' characters';
    var m, re = /\{([^{}]*)\}/g; while ((m = re.exec(text))) if (line.vars.indexOf(m[1]) < 0) return 'Unknown placeholder {' + m[1] + '}';
    if (line.vars.indexOf('email') >= 0 && text.indexOf('{email}') < 0) return 'Keep {email}: this line says whose account it is';
    if (/[{}]/.test(text.replace(/\{[^{}]*\}/g, ''))) return 'A curly bracket is not closed';
    if (!/[\p{L}\p{N}]/u.test(text.replace(/\{[^{}]*\}|\p{Default_Ignorable_Code_Point}/gu, ''))) return 'Write at least one word';
    return '';
  }
  function hint(text) { return PROMISE.test(text) ? 'This sounds like a promise to parents. Are you sure?' : ''; }
  function changed(line) { return line.options[line.live - 1] !== line.inApp; }
  // The database takes at most 2000 lines in one call (library_copy_sync), and the app has more. A part that arrived stays; the next visit sends what is missing.
  function parts(rows) { var out = []; for (var i = 0; i < rows.length; i += 1000) out.push(rows.slice(i, i + 1000)); return out; }
  /** Does the wording file (number v) hold something the database's line does not know yet? A line that a newer page loaded is left alone; a founder's longer line keeps its room. */
  function newer(x, l, v) {
    if (!l) return true; if (v < l.v) return false;
    var room = l.options.reduce(function (n, o) { return Math.max(n, o.length); }, x.max), of = function (a) { return JSON.stringify([a.place, a.label, a.vars]); };
    return JSON.stringify(l.shipped) !== JSON.stringify(x.options) || of(l) !== of(x) || l.max !== room;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { newer: newer, problem: problem, parts: parts, hint: hint, changed: changed, URL_: URL_, KEY: KEY };
  if (typeof document === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); }, esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var T = { playful: 'Playful', friendly: 'Friendly', professional: 'Professional' }, SUB = { drawing: 'Drawing', phonetics: 'Phonetics', gymnastics: 'Gymnastics', football: 'Football', any: 'Other subjects' };
  var st = { tab: 'theme', sub: 'drawing', th: '', tone: 'playful', place: '', q: '' }, lines = [], by = {}, P = null, ses = null, queue = {};
  try { ses = JSON.parse(sessionStorage.getItem('cp_admin') || 'null'); } catch (e) { ses = null; }
  function keep(s) { ses = s; try { if (s) sessionStorage.setItem('cp_admin', JSON.stringify(s)); else sessionStorage.removeItem('cp_admin'); } catch (e) { /* private window: stay signed in until the tab closes */ } }
  function auth(grant, body) {
    return fetch(URL_ + '/auth/v1/token?grant_type=' + grant, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) {
      return r.json().then(function (j) { if (!r.ok || !j.access_token) throw new Error(r.status === 429 ? 'Too many tries. Wait a minute.' : 'That e-mail and password do not match.'); keep({ a: j.access_token, r: j.refresh_token, until: Date.now() + (j.expires_in - 60) * 1000 }); }); });
  }
  var renewing = null;
  function fresh() { if (ses && Date.now() < ses.until) return Promise.resolve(); if (!ses) return Promise.reject(new Error('Please sign in again.'));
    renewing = renewing || auth('refresh_token', { refresh_token: ses.r }).catch(function () { keep(null); show(); throw new Error('Please sign in again.'); }).finally(function () { renewing = null; }); return renewing; }
  function rpc(name, args) {
    return fresh().then(function () { return fetch(URL_ + '/rest/v1/rpc/' + name, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + ses.a, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) }); })
      .then(function (r) { return r.text().then(function (t) { var j = t ? JSON.parse(t) : null; if (!r.ok) throw new Error((j && j.message) || 'Something went wrong. Try again.'); return j; }); });
  }
  function say(t, ok) { $('msg').hidden = !t; $('msg').textContent = t || ''; $('msg').className = ok ? 'ok' : ''; }
  // Signed out: nothing of the wording or the history stays in the page.
  function show() { $('in').hidden = !!ses; $('app').hidden = !ses; if (ses) return; lines = []; by = {}; $('hist').hidden = true; [$('list'), $('ph'), $('hist').querySelector('ul')].forEach(function (x) { x.innerHTML = ''; }); }
  function load() { return rpc('library_copy_list').then(function (l) { lines = l; by = {}; l.forEach(function (x) { by[x.id] = x; }); }); }
  function start() {
    show(); if (!ses) return;
    $('count').textContent = 'Loading…';
    Promise.all([rpc('library_admin_check'), fetch('/admin/copy-seed.json').then(function (r) { return r.json(); })]).then(function (a) {
      if (!a[0]) { keep(null); show(); $('inmsg').textContent = 'This account is not a founder admin. Ask for it to be added.'; return; }
      P = a[1].preview; st.th = st.th || P.themes[0].id;
      return load().then(function () {
        // A database without the newer step (202612253000) only takes lines it does not have.
        var v = a[1].version, able = lines.some(function (l) { return 'v' in l; }), send = a[1].lines.filter(function (x) { return able ? newer(x, by[x.id], v) : !by[x.id]; });
        var renewed = able ? send.filter(function (x) { return by[x.id] && JSON.stringify(by[x.id].shipped) !== JSON.stringify(x.options); }).length : 0; if (!send.length) return;
        return parts(send).reduce(function (before, rows) { return before.then(function () { return able ? rpc('library_copy_update', { p_version: v, rows: rows }) : rpc('library_copy_sync', { rows: rows }); }); }, Promise.resolve()).then(load)
          .then(function () { if (renewed) say(renewed + (renewed === 1 ? ' line has' : ' lines have') + ' newer words from the app. What you wrote yourself stays as it is.', true); });
      }).then(draw);
    }).catch(function (e) { say(e.message); $('count').textContent = ''; });
  }
  function fill(t) { return t.replace(/\{subject\}/g, st.sub === 'any' ? 'Dance' : SUB[st.sub]).replace(/\{name\}/g, 'Ananya').replace(/\{weeks\}/g, 4).replace(/\{count\}/g, 3); }
  function live(id) { var l = by[id]; return l ? esc(fill(l.options[l.live - 1])) : ''; }
  function pills(id, items, cur, pick) { $(id).innerHTML = items.map(function (x) { return '<button class="pill" data-v="' + esc(x[0]) + '" aria-pressed="' + (x[0] === cur) + '">' + esc(x[1]) + '</button>'; }).join(''); $(id).hidden = !items.length; $(id).onclick = function (e) { var b = e.target.closest('button'); if (b) { pick(b.dataset.v); draw(); } }; }
  function shown() {
    if (st.tab === 'theme') { var th = st.sub === 'any' ? 'any' : st.th; return lines.filter(function (l) { var p = l.id.split('|'); return p[0] === 'theme' && p[2] === th && p[3] === st.tone; }); }
    if (st.tab === 'tone') return lines.filter(function (l) { var p = l.id.split('|'); return p[0] === 'tone' && p[2] === st.tone; });
    var q = st.q.trim().toLowerCase(); return lines.filter(function (l) { return q ? (l.options.join(' ') + ' ' + l.place).toLowerCase().indexOf(q) >= 0 : l.id.indexOf('app|') === 0 && l.place === st.place; }).slice(0, 80);
  }
  function count() { var n = lines.filter(changed).length; $('count').textContent = n ? n + (n === 1 ? ' change' : ' changes') + ' not published yet' : 'Everything is published'; $('pub').disabled = !n; }
  function where(l) { var p = l.id.split('|'); return p[0] === 'app' ? l.place : p[0] === 'tone' ? l.place + ' · ' + T[p[2]] : ((P.themes.find(function (t) { return t.id === p[2]; }) || { name: 'Other subjects' }).name) + ' · ' + T[p[3]]; }
  function card(l) {
    var c = changed(l);
    return '<div class="card" data-id="' + esc(l.id) + '"><header><h2>' + esc(l.label || where(l)) + '</h2>' + (l.label && st.tab === 'app' ? '<span class="m">' + esc(where(l)) + '</span>' : '') + '<span class="tag"' + (c ? '' : ' hidden') + '>Not published yet</span></header>' +
      l.options.map(function (o, i) { return '<div class="o"><input type="radio" name="' + esc(l.id) + '" data-i="' + i + '" aria-label="Use this version"' + (l.live === i + 1 ? ' checked' : '') + '><textarea rows="1" data-i="' + i + '" aria-label="Version ' + (i + 1) + '">' + esc(o) + '</textarea>' + (l.options.length > 1 ? '<button class="x" data-del="' + i + '" aria-label="Remove version ' + (i + 1) + '">×</button>' : '<span></span>') + '</div><p class="err" data-e="' + i + '"></p>'; }).join('') +
      '<div class="row">' + (l.options.length < 9 ? '<button class="lnk" data-add>+ Write another version</button>' : '') + '<span class="m" style="margin-left:auto">' + (l.vars.length ? 'You can use ' + l.vars.map(function (v) { return esc('{' + v + '}'); }).join(' ') + ' · ' : '') + 'up to ' + l.max + ' characters</span></div></div>';
  }
  function preview() {
    var app = st.tab === 'app'; $('ph').hidden = app; $('main').className = app ? 'g one' : 'g'; if (app) return;
    var k = P.themes.find(function (t) { return t.id === st.th; }) || P.themes[0]; if (st.sub === 'any') k = P.themes[0]; var s = k.subject, a = P.accents[s], b = P.bands[s], v = { glow: k.colors.glow, base: k.colors.base, pf: k.colors.panelFrom, pt: k.colors.panelTo, tint: a.accent, rf: b.from, ro: b.to, rt: b.text };
    Object.keys(v).forEach(function (n) { $('ph').style.setProperty('--' + n, v[n]); });
    var t = function (x) { return live('tone|' + x + '|' + st.tone); }, h = function (x) { return live('theme|' + x + '|' + (st.sub === 'any' ? 'any' : st.th) + '|' + st.tone); }, wk = '<img src="' + esc(P.weeks[s]) + '" alt="">';
    $('ph').innerHTML = st.tab === 'tone' ? '<div class="hero" style="min-height:0"><small>Today</small><b>' + t('today.greeting') + '</b>✓ ' + t('today.status.classes') + '</div><div class="ab"><b>' + t('class.done.greeting') + '</b>' + t('class.done.title') + '</div><div class="ab"><b>Share how it went</b>' + t('feedback.nudge') + '</div><div class="rd"><span>' + t('roadmap.ready') + '</span>' + wk + '</div><div class="po" style="padding-top:13px"><b>' + t('back.long.title') + '</b></div>'
      : '<div class="hero"><img src="' + esc(P.people[s]) + '" alt=""><div><small>' + esc(st.sub === 'any' ? 'Dance' : SUB[st.sub]) + '</small><b>' + h('page.headline') + '</b></div></div><div class="ab"><b>About the programme</b>' + h('page.about') + '</div><div class="rd"><span>' + h('roadmap.title') + '</span>' + wk + '</div><div class="po"><b>' + h('poster.headline') + '</b></div>';
  }
  function draw() {
    if (!ses) return;
    var th = st.tab === 'theme', app = st.tab === 'app', places = []; lines.forEach(function (l) { if (l.id.indexOf('app|') === 0 && places.indexOf(l.place) < 0) places.push(l.place); }); places.sort(); st.place = st.place || (places.indexOf('Today') >= 0 ? 'Today' : places[0]);
    pills('tabs', [['theme', 'By subject and theme'], ['tone', 'Greetings and messages'], ['app', 'Whole app']], st.tab, function (v) { st.tab = v; });
    pills('subs', th ? Object.keys(SUB).map(function (k) { return [k, SUB[k]]; }) : app && !st.q ? places.map(function (p) { return [p, p]; }) : [], th ? st.sub : st.place, function (v) { if (th) { st.sub = v; var d = P.themes.find(function (t) { return t.subject === v && t.default; }); if (d) st.th = d.id; } else st.place = v; });
    pills('ths', th && st.sub !== 'any' ? P.themes.filter(function (t) { return t.subject === st.sub; }).map(function (t) { return [t.id, t.name]; }) : [], st.th, function (v) { st.th = v; });
    pills('tns', app ? [] : Object.keys(T).map(function (k) { return [k, T[k]]; }), st.tone, function (v) { st.tone = v; });
    $('find').hidden = !app; preview(); var s = shown(); $('list').innerHTML = s.map(card).join('') || '<p class="m">No line matches. Try another word.</p>'; count();
  }
  // One save at a time per line; each carries the time last seen, so two founders never overwrite each other silently.
  function save(l) {
    var bad = l.options.map(function (o) { return problem(o, l); }), el = document.querySelector('[data-id="' + CSS.escape(l.id) + '"]');
    if (el) { bad.forEach(function (b, i) { var e = el.querySelector('[data-e="' + i + '"]'); if (e) e.textContent = b || hint(l.options[i]); }); el.querySelector('.tag').hidden = !changed(l); }
    count(); preview(); if (bad.some(Boolean)) { l.failed = true; return; }
    queue[l.id] = (queue[l.id] || Promise.resolve()).then(function () { return rpc('library_copy_save', { p_id: l.id, p_options: l.options, p_live: l.live, p_seen: l.at }); }).then(function (r) { l.at = r.at; l.failed = false; }).catch(function (e) { l.failed = true; say('Not saved: ' + e.message); });
  }
  function lineOf(e) { var c = e.target.closest('[data-id]'); return c && by[c.dataset.id]; }
  $('list').addEventListener('change', function (e) { var l = lineOf(e), i = +e.target.dataset.i; if (!l) return; say(''); if (e.target.type === 'radio') l.live = i + 1; else { l.options[i] = e.target.value.trim(); e.target.value = l.options[i]; } save(l); });
  $('list').addEventListener('input', function (e) { var l = lineOf(e); if (l && e.target.tagName === 'TEXTAREA') { var i = +e.target.dataset.i; e.target.closest('.card').querySelector('[data-e="' + i + '"]').textContent = problem(e.target.value, l) || hint(e.target.value); } });
  $('list').addEventListener('click', function (e) {
    var l = lineOf(e); if (!l) return; var redraw = function () { var c = document.querySelector('[data-id="' + CSS.escape(l.id) + '"]'); c.outerHTML = card(l); return document.querySelector('[data-id="' + CSS.escape(l.id) + '"]'); };
    if (e.target.dataset.del !== undefined) { var i = +e.target.dataset.del; l.options.splice(i, 1); if (l.live > i + 1 || l.live > l.options.length) l.live--; redraw(); save(l); }
    else if (e.target.dataset.add !== undefined) { l.options.push(''); var t = redraw().querySelectorAll('textarea'); t[t.length - 1].focus(); }
  });
  $('q').addEventListener('input', function (e) { st.q = e.target.value; draw(); });
  // Before Publish and Go back: try a failed save once more, and stop if a founder's words are still not saved.
  function saved() { lines.forEach(function (l) { if (l.failed) save(l); }); return settled().then(function () { var l = lines.find(function (x) { return x.failed; }); if (l) throw new Error('Not saved: ' + (l.label || where(l)) + '. Try again, or reload the page to see the latest wording.'); }); }
  function settled() { return Promise.all(Object.keys(queue).map(function (k) { return queue[k]; })); }
  $('pub').onclick = function () {
    var wrong = lines.find(function (l) { return l.options.some(function (o) { return problem(o, l); }); });
    if (wrong) return say('One line still has a problem: ' + (wrong.label ? wrong.label + ', ' : '') + where(wrong) + ' (“' + wrong.options.find(function (o) { return problem(o, wrong); }).slice(0, 40) + '”). Fix or remove it first.');
    $('pub').disabled = true; saved().then(function () { return rpc('library_copy_publish', { p_note: '' }); }).then(function (v) { return load().then(function () { draw(); say('Published as version ' + v + (CONNECTED ? '. Phones get it the next time the app opens.' : '. Saved. The app starts using it when the V6 screens are connected.'), true); }); }).catch(function (e) { say(e.message); count(); });
  };
  function history() { return rpc('library_copy_history').then(function (h) { if (!ses) return; $('hist').querySelector('ul').innerHTML = h.map(function (x, i) { return '<li><span>Version ' + x.version + ' · ' + esc(new Date(x.at).toLocaleString()) + ' · ' + x.changed + ' lines' + (x.note ? ' · ' + esc(x.note) : '') + '</span>' + (i ? '<button class="btn q" data-back="' + x.version + '">Go back to this</button>' : '<b>Latest</b>') + '</li>'; }).join('') + (h.length ? '<li><span>The wording that came with the app</span><button class="btn q" data-back="0">Go back to this</button></li>' : '') || '<li>Nothing published yet. The app uses its original wording.</li>'; }); }
  $('his').onclick = function () { $('hist').hidden = !$('hist').hidden; if (!$('hist').hidden) history().catch(function (e) { say(e.message); }); };
  $('hist').onclick = function (e) { var b = e.target.closest('[data-back]'); if (!b) return; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Tap again to confirm'; return; } b.disabled = true; saved().then(function () { return rpc('library_copy_restore', { p_version: +b.dataset.back }); }).then(function (v) { return load().then(function () { draw(); say('Back on that wording, as version ' + v + '.', true); return history(); }); }).catch(function (x) { say(x.message); b.disabled = false; }); };
  $('out').onclick = function () { var s = ses; settled().then(function () { if (s) fetch(URL_ + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + s.a } }).catch(function () {}); keep(null); show(); }); };
  $('in').onsubmit = function (e) { e.preventDefault(); $('inmsg').textContent = ''; auth('password', { email: $('em').value.trim(), password: $('pw').value }).then(function () { $('pw').value = ''; start(); }).catch(function (x) { $('inmsg').textContent = x.message; }); };
  start();
})(this);
