// Reading and publishing courses. Talks to Supabase as the signed-in person; the database decides who may read drafts and publish, checks every course again, and refuses a course that changed
// after it was read (supabase/candidates/202612233000_v6_course_library.sql). Address, key and session are those of the wording page (copy.js); no secret is stored here.
(function () {
  var URL_ = 'https://zcgcnycnanqkbdlwojln.supabase.co', KEY = 'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
  var $ = function (id) { return document.getElementById(id); };
  var LISTS = { sessionTemplates: 'Lessons', activities: 'Ideas', roadmaps: 'Month plans', feedbackWords: 'Feedback words', parentQuestions: 'Questions parents ask', tips: 'Tips', growthIdeas: 'Growth ideas', nextActions: 'Next steps', emptyStates: 'Words for empty screens' };
  var WORDS = { objective: 'Aim', preparation: 'Prepare', steps: 'Steps', easier: 'Easier', harder: 'Harder', materials: 'Materials', observe: 'Look for', words: 'Words', text: 'Text', homeTasks: 'To do at home', skills: 'Practises', dimension: 'About', place: 'Screen', goTo: 'Opens', levels: 'Level', tags: 'Made for', copy: 'Headlines', faqDefaults: 'Answers for parents',
    opportunities: 'Offers', welcomeKit: 'Welcome', specialisations: 'Specialisations', keywords: 'Words in class names', observationDimensions: 'What the coach observes', basicKit: 'Kit every class has', review: 'Checked by', theme: 'Look', avatarProps: 'Avatar', physical: 'Movement course' };
  var ses = null, cur = null, only = false, turn = 0, loading = 0;
  try { ses = JSON.parse(sessionStorage.getItem('cp_admin') || 'null'); } catch (e) { ses = null; }
  function keep(s) { ses = s; try { if (s) sessionStorage.setItem('cp_admin', JSON.stringify(s)); else sessionStorage.removeItem('cp_admin'); } catch (e) { /* private window: signed in until the tab closes */ } }
  function auth(grant, body) {
    return fetch(URL_ + '/auth/v1/token?grant_type=' + grant, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) {
      return r.json().then(function (j) { if (!r.ok || !j.access_token) throw new Error(r.status === 429 ? 'Too many tries. Wait a minute.' : 'That e-mail and password do not match.'); keep({ a: j.access_token, r: j.refresh_token, until: Date.now() + (j.expires_in - 60) * 1000 }); }); });
  }
  var renewing = null;
  function fresh() { if (ses && Date.now() < ses.until) return Promise.resolve(); if (!ses) return Promise.reject(new Error('Please sign in again.'));
    renewing = renewing || auth('refresh_token', { refresh_token: ses.r }).catch(function () { keep(null); show(); throw new Error('Please sign in again.'); }).finally(function () { renewing = null; }); return renewing; }
  function rpc(name, args) {
    return fresh().then(function () { return fetch(URL_ + '/rest/v1/rpc/' + name, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + ses.a, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) }); })
      .then(function (r) { return r.text().then(function (t) { var j = t ? JSON.parse(t) : null; if (!r.ok) { var e = new Error((j && j.message) || 'Something went wrong. Try again.'); e.code = j && j.code; throw e; } return j; }); });
  }
  function say(t, ok) { $('msg').hidden = !t; $('msg').textContent = t || ''; $('msg').className = ok ? 'ok' : ''; }
  // Every word from the database is set as text, never as HTML.
  function el(tag, text, cls) { var e = document.createElement(tag); if (text !== undefined && text !== null) e.textContent = text; if (cls) e.className = cls; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function show() { $('in').hidden = !!ses; $('app').hidden = !ses; if (ses) return; cur = null; turn++; loading = 0; $('load').disabled = false; ['courses', 'loading', 'items', 'stops', 'held', 'hist', 'name', 'sum'].forEach(function (x) { $(x).textContent = ''; }); $('who').value = ''; $('read').checked = false; }

  function named(k) { return WORDS[k] || k.replace(/([A-Z])/g, ' $1').replace(/^./, function (c) { return c.toUpperCase(); }); }
  /** Anything a course holds, as words a person can read. Nothing is left out: what has no place of its own is shown with its name. */
  function value(v) {
    if (v === null || v === undefined || v === '') return el('p', 'Nothing');
    if (typeof v === 'boolean') return el('p', v ? 'Yes' : 'No');
    if (typeof v !== 'object') return el('p', String(v));
    if (Array.isArray(v)) { if (!v.length) return el('p', 'Nothing'); var l = el('ul'); v.forEach(function (x) { add(l, typeof x === 'object' && x ? add(el('li'), Array.isArray(x) && x.every(function (y) { return typeof y === 'string'; }) ? el('p', x.join(' ')) : value(x)) : el('li', String(x))); }); return l; }
    var d = el('dl'); Object.keys(v).forEach(function (k) { add(d, el('dt', named(k)), add(el('dd'), value(v[k]))); }); return d;
  }
  function facts(x) {
    var f = []; if (x.ageBands) f.push('Ages ' + x.ageBands.join(', ')); if (x.minutes) f.push(x.minutes + ' minutes'); if (x.levels) f.push(x.levels.join(', ')); if (x.equipment) f.push('Kit: ' + (x.equipment.join(', ') || 'none'));
    if ('supervised' in x) f.push(x.supervised ? 'An adult supervises' : 'No supervision asked'); return f.join(' · ');
  }
  /** Fields of a lesson part or a week that have no place of their own: shown with their name, so nothing is published unread. */
  function others(o, known) { var rest = {}, n = 0; Object.keys(o).forEach(function (k) { if (known.indexOf(k) < 0) { rest[k] = o[k]; n++; } }); return n ? value(rest) : null; }
  function card(list, x, changed, titles) {
    var c = el('article', null, 'card'), h = el('header'), d = el('dl'); c.dataset.id = x.id; add(h, el('h3', x.title || x.dimension || x.id), changed ? el('span', cur.first ? 'New' : 'Changed', 'tag') : null); add(c, h); var f = facts(x); if (f) add(c, el('p', f, 'm'));
    Object.keys(x).forEach(function (k) {
      if (['id', 'title', 'ageBands', 'minutes', 'levels', 'equipment', 'supervised'].indexOf(k) >= 0 || (k === 'dimension' && !x.title)) return;
      if (k === 'stages') { x.stages.forEach(function (s) { var l = el('ol'); (s.steps || []).forEach(function (t) { add(l, el('li', t)); }); var body = add(el('dd'), l, 'weight' in s ? el('p', 'Share of the time: ' + s.weight, 'm') : null, others(s, ['kind', 'title', 'steps', 'weight'])); add(d, el('dt', ({ warmup: 'Warm-up', main: 'Main part', explore: 'Practise', close: 'Close' }[s.kind] || s.kind) + ': ' + s.title), body); }); return; }
      if (k === 'weeks') { x.weeks.forEach(function (w, i) { add(d, el('dt', 'Week ' + (i + 1) + ': ' + w.theme), add(el('dd', w.templateIds.map(function (t) { return titles[t] || t; }).join(', ')), others(w, ['theme', 'templateIds']))); }); return; }
      add(d, el('dt', named(k)), add(el('dd'), value(x[k])));
    });
    return add(c, d);
  }
  function draw() {
    var c = cur, changed = c.items.filter(function (i) { return i.changed; }).length, titles = {}, box = $('items'); c.items.forEach(function (i) { if (i.list === 'sessionTemplates') titles[i.item.id] = i.item.title; });
    $('name').textContent = c.label; $('sum').textContent = c.items.length + ' items · ' + (c.first ? 'never published' : changed + ' changed since the last published version' + (c.detailsChanged ? ', and the course details' : '') + (c.removed.length ? ' · taken out: ' + c.removed.join(', ') : ''));
    $('held').textContent = ''; if (c.details.held && c.first) add($('held'), add(el('div', null, 'card stop'), el('h3', 'Held: coaches do not see this course'), el('p', c.details.held), el('p', 'Publishing it under your name ends that.', 'm')));
    $('stops').textContent = ''; if (c.problems.length) { var s = el('div', null, 'card stop'), l = el('ul'); c.problems.forEach(function (p) { var m = /^([a-z0-9-]+): (.*)$/.exec(p), i = m && c.items.find(function (x) { return x.item.id === m[1]; }), t = i && (i.item.title || i.item.dimension); add(l, el('li', t ? t + ': ' + m[2] : p)); }); add($('stops'), add(s, el('h3', 'This cannot be published yet'), l)); }
    $('show').textContent = ''; if (!c.first) [[false, 'Everything'], [true, 'Only what changed']].forEach(function (o) { var b = el('button', o[1], 'pill'); b.type = 'button'; b.setAttribute('aria-pressed', String(only === o[0])); b.onclick = function () { only = o[0]; draw(); }; add($('show'), b); });
    box.textContent = ''; Object.keys(LISTS).concat(c.items.map(function (i) { return i.list; }).filter(function (k, n, all) { return !LISTS[k] && all.indexOf(k) === n; })).forEach(function (k) { var of = c.items.filter(function (i) { return i.list === k && (!only || i.changed); }); if (!of.length) return; add(box, el('h2', (LISTS[k] || named(k)) + ' (' + of.length + ')', 'sec')); of.forEach(function (i) { add(box, card(k, i.item, i.changed, titles)); }); });
    if (!only || c.detailsChanged) { var d = el('article', null, 'card'), rest = {}; Object.keys(c.details).forEach(function (k) { if (['code', 'coachType', 'version', 'label', 'held'].indexOf(k) < 0) rest[k] = c.details[k]; }); add(box, el('h2', 'About the course', 'sec'), add(d, c.detailsChanged && !c.first ? el('span', 'Changed', 'tag') : null, value(rest))); }
    if (!box.children.length) add(box, el('p', 'Nothing has changed since the last published version.', 'm')); ready();
  }
  function ready() {
    if (!cur) return; var nothing = !cur.first && !cur.detailsChanged && !cur.removed.length && !cur.items.some(function (i) { return i.changed; }), name = $('who').value.trim(), why = cur.problems.length ? 'Something above must be put right first.' : nothing ? 'Coaches already have exactly this.' : !$('read').checked ? 'Tick the box when you have read it all.' : name.length < 3 ? 'Write your name.' : '';
    $('why').textContent = why; $('pub').disabled = !!why || cur.busy;
  }
  function open(id) {
    var mine = ++turn; say(''); $('all').hidden = true; $('one').hidden = false; $('end').hidden = true; $('hist').hidden = true; ['name', 'items', 'stops', 'held', 'show'].forEach(function (x) { $(x).textContent = ''; }); $('sum').textContent = 'Loading…'; $('read').checked = false; only = false;
    return Promise.all([rpc('library_course_review', { p_id: id }), rpc('library_course_history', { p_id: id })]).then(function (r) { if (mine !== turn) return; cur = r[0]; cur.history = r[1]; cur.first = !r[1].length; $('end').hidden = false; draw(); $('name').focus(); })
      .catch(function (e) { if (mine !== turn) return; $('sum').textContent = ''; say(e.message); });
  }
  function paint(l) {
    var box = $('courses'); box.textContent = ''; if (!l.length) add(box, el('p', 'No course has been loaded yet. Press the button above.', 'm'));
    l.sort(function (a, b) { return a.id.split(':')[0] === b.id.split(':')[0] ? a.label.localeCompare(b.label) : a.id < b.id ? 1 : -1; });
    l.forEach(function (c) { var b = el('button', null, 'card pick'); b.type = 'button'; b.dataset.id = c.id; b.onclick = function () { open(c.id); }; add(box, add(b, el('b', c.label), el('span', (c.id.indexOf('coach:') === 0 ? 'Coach type · ' : '') + c.items + ' items' + (c.physical ? ' · movement' : ''), 'm'), c.published ? el('span', 'Version ' + c.published + ' published', 'm') : el('span', 'Not published', 'tag'))); });
  }
  function list() {
    var mine = ++turn; cur = null; $('one').hidden = true; $('all').hidden = false; $('courses').textContent = 'Loading…';
    return rpc('library_course_list').then(function (l) { if (mine === turn) paint(l); }).catch(function (e) { if (mine !== turn) return; $('courses').textContent = ''; say(e.message); });
  }
  /** Brings every course that came with the app into the database as a draft, one a call. The database keeps what an admin changed and refuses an older text. */
  function loadAll() {
    if (loading) return; var mine = loading = Date.now() + Math.random(), box = $('loading'), fresh_ = 0, same = 0, bad = []; $('load').disabled = true; box.textContent = 'Getting the newest texts…'; say('');
    var stop = function () { return mine !== loading; }, end = function (lines) { if (stop()) return; loading = 0; $('load').disabled = false; box.textContent = ''; lines.forEach(function (t) { if (t) add(box, el('p', t)); }); };
    return fetch('/admin/course-seed.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (seed) {
      return seed.courses.reduce(function (before, c, i) { return before.then(function () {
        if (stop()) return; box.textContent = 'Loading ' + (i + 1) + ' of ' + seed.courses.length + ': ' + c.label;
        return rpc('library_course_sync', { p_course: c }).then(function (n) { if (n) fresh_++; else same++; }, function (e) { if (!ses || !e.code || e.code === '42501' || e.code === 'PGRST202') throw e; bad.push(c.label + ': ' + e.message); });
      }); }, Promise.resolve()).then(function () { return stop() ? null : rpc('library_course_list'); }).then(function (l) {
        if (stop()) return; var away = seed.held.filter(function (h) { return !l.some(function (x) { return x.id === h.id; }); }).map(function (h) { return h.label; });
        end([(bad.length ? bad.length + ' could not be loaded. ' : 'Done. ') + fresh_ + ' new or changed, ' + same + ' already up to date. Nothing was published.'].concat(bad, away.length ? 'Not here yet: ' + away.join(', ') + '. This course is held back, so its text is not in this public file. It is added separately.' : ''));
        if (!$('all').hidden) paint(l);
      });
    }).catch(function (e) { end(['Stopped. ' + (e.code === 'PGRST202' ? 'The database is not ready for this yet.' : e.code || !ses ? e.message : 'The newest texts could not be loaded. Check your connection and try again.')]); });
  }
  $('load').onclick = loadAll;
  function start() {
    show(); if (!ses) return;
    return rpc('library_admin_check').then(function (ok) { if (!ok) { keep(null); show(); $('inmsg').textContent = 'This account is not a content admin. Ask for it to be added.'; return; } return list(); }).catch(function (e) { say(e.message); });
  }
  $('read').onchange = ready; $('who').oninput = ready; $('back').onclick = function () { say(''); list(); };
  $('his').onclick = function () { if (!cur) return; var h = $('hist'); h.hidden = !h.hidden; h.textContent = ''; if (!cur.history.length) add(h, el('li', 'Never published')); cur.history.forEach(function (x) { add(h, el('li', 'Version ' + x.version + ' · ' + new Date(x.at).toLocaleString() + ' · read by ' + x.readBy + (x.note ? ' · ' + x.note : ''))); }); };
  $('end').onsubmit = function (e) {
    e.preventDefault(); ready(); if (!cur || $('pub').disabled) return; var c = cur; c.busy = true; ready(); say('');
    rpc('library_course_publish', { p_id: c.id, p_read_by: $('who').value.trim(), p_read_mark: c.mark, p_note: '' }).then(function (v) { return open(c.id).then(function () { say(c.label + ' is published as version ' + v + '. Phones get it the next time the app opens.', true); }); })
      .catch(function (x) { c.busy = false; if (x.code === 'P0409') return open(c.id).then(function () { say('This course changed after you opened it. Here is the new list: please read it again.'); }); if (cur === c) ready(); say(x.message); });
  };
  $('out').onclick = function () { var s = ses; if (s) fetch(URL_ + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + s.a } }).catch(function () {}); keep(null); say(''); show(); };
  $('in').onsubmit = function (e) { e.preventDefault(); $('inmsg').textContent = ''; auth('password', { email: $('em').value.trim(), password: $('pw').value }).then(function () { $('pw').value = ''; start(); }).catch(function (x) { $('inmsg').textContent = x.message; }); };
  start();
})();
