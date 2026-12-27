// "Forgot password?" for both admin pages (index.html and courses.html). Loaded before the page's own script.
// Only an address on the admin list gets the e-mail (public.library_admin_email, supabase/candidates/202612251500_v6_admin_email.sql). The new password is set by the login service, for the owner of the mailbox.
// Only the link of the e-mail opens the new password (founder, 25 Dec 2026). Its key belongs to one account: the login service says which, the page shows it, and the save uses that key and no other. Public client values only (a test keeps them equal); nobody's address stands here.
(function () {
  var URL_ = 'https://zcgcnycnanqkbdlwojln.supabase.co', KEY = 'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5', MIN = 8, MAX_BYTES = 72;
  var NOT_ADMIN = 'This e-mail is not an admin. Contact an admin to be added as admin.', OLD = 'That link is not right or too old. Ask for a new e-mail.', FAIL = 'Something went wrong. Try again.';
  var $ = function (id) { return document.getElementById(id); }, mail = '', ses = null, busy = false;

  document.head.insertAdjacentHTML('beforeend', '<style>body.fp #in,body.fp #app{display:none!important}#fp{max-width:380px;margin:12vh auto;padding:0 16px;display:none}body.fp #fp{display:grid;gap:12px}#fp form,#fp2:not([hidden]){display:grid;gap:12px}#fpmsg{color:var(--bad);font-size:14px}#fpmsg.ok{color:var(--acc)}#forgot,#fpback,#fpagain{border:0;background:none;color:var(--main);min-height:44px;padding:4px 0;font-weight:600;justify-self:start}</style>');
  document.body.insertAdjacentHTML('beforeend', '<section id="fp" aria-labelledby="fph"><h1 id="fph" tabindex="-1">Reset your password</h1>'
    + '<form id="fp1"><p class="m">For admins only. We send an e-mail to set a new password. It is the same password as in the Coach Plus app.</p><label>E-mail<input id="fpem" type="email" autocomplete="username" required></label><button class="btn">Send e-mail</button></form>'
    + '<div id="fp2" hidden><p class="m">Look for an e-mail to <b id="fpto"></b>. Open the link in it to set a new password for that account. Only the newest e-mail works, and only once.</p><button type="button" id="fpagain">Send another e-mail</button></div>'
    + '<form id="fp3" hidden><p class="m">This changes the password of this account only. At least ' + MIN + ' characters.</p><label>Account<input id="fpwho" type="email" autocomplete="username" readonly></label><label>New password<input id="fpn" type="password" autocomplete="new-password" required></label><label>New password again<input id="fpr" type="password" autocomplete="new-password" required></label><button class="btn">Save new password</button></form>'
    + '<p id="fpmsg" role="alert"></p><button type="button" id="fpback">Back to sign in</button></section>');
  $('in').insertAdjacentHTML('beforeend', '<button type="button" id="forgot">Forgot password?</button>');

  function say(t, ok) { $('fpmsg').textContent = t || ''; $('fpmsg').className = ok ? 'ok' : ''; }
  function step(n, t, ok) { document.body.classList.add('fp'); [1, 2, 3].forEach(function (i) { $('fp' + i).hidden = i !== n; }); say(t, ok); var i = n === 3 ? $('fpn') : n === 2 ? $('fph') : $('fpem'); i.focus(); }
  function call(path, body, how) {
    var h = { apikey: KEY, 'Content-Type': 'application/json' }; if (ses) h.Authorization = 'Bearer ' + ses.a;
    return fetch(URL_ + path, { method: how || 'POST', headers: h, body: how === 'GET' ? undefined : JSON.stringify(body || {}) }).catch(function () { throw new Error('No connection. Try again.'); }).then(function (r) {
      return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { /* not JSON: the status says enough */ } return { ok: r.ok, status: r.status, body: j, code: (j && (j.error_code || j.code)) || '' }; }); });
  }
  function form(id, run) { $(id).addEventListener('submit', function (e) { e.preventDefault(); if (busy) return; busy = true; say(''); var b = $(id).querySelector('.btn'); b.disabled = true;
    Promise.resolve().then(run).catch(function (x) { say(x.message || FAIL); }).then(function () { busy = false; b.disabled = false; }); }); }
  function signedIn(j) { ses = { a: j.access_token, r: j.refresh_token, until: Date.now() + ((Number(j.expires_in) || 3600) - 60) * 1000 }; }
  // The key of the e-mail opens the new password for an admin only; for anybody else nothing is changed.
  function open_() { return call('/rest/v1/rpc/library_admin_check').then(function (r) { if (!r.ok) { ses = null; throw new Error(r.status === 401 ? OLD : FAIL); } if (r.body !== true) { ses = null; throw new Error(NOT_ADMIN); }
    return call('/auth/v1/user', null, 'GET'); }).then(function (r) { var who = r.ok && r.body && r.body.email; if (!who) { ses = null; throw new Error(r.status === 401 || r.status === 403 ? OLD : FAIL); } $('fpwho').value = who; step(3); }); }

  form('fp1', function () {
    mail = $('fpem').value.trim().toLowerCase(); ses = null; if (!mail) throw new Error('Type your e-mail.'); $('fpto').textContent = mail;
    return call('/rest/v1/rpc/library_admin_email', { p_email: mail }).then(function (r) {
      if (!r.ok) throw new Error(FAIL); if (r.body !== true) throw new Error(NOT_ADMIN);
      return call('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { email: mail });
    }).then(function (r) {
      // An e-mail went out already: its link still works, so the page still says to open it. "after 59 seconds" is the service's own wait between two e-mails.
      if (r.status === 429) { var wait = /after (\d+) second/.exec((r.body && (r.body.msg || r.body.message)) || ''); step(2, 'No new e-mail was sent. ' + (wait ? 'Use the one you have, or ask again in ' + wait[1] + ' seconds.' : 'Too many were asked for. Use the last one you have, or ask again in an hour.')); return; }
      if (r.code === 'email_address_not_authorized') throw new Error('The test e-mail service cannot send to this address yet. No e-mail was sent. Ask the other admin.');
      if (!r.ok) throw new Error('The e-mail could not be sent. Try again later.');
      step(2, 'E-mail sent. Look in the spam folder too.', true);
    });
  });
  form('fp3', function () {
    if (!ses) throw new Error(OLD);
    var a = $('fpn').value; if (Array.from(a).length < MIN) throw new Error('Use at least ' + MIN + ' characters.'); if (new TextEncoder().encode(a).length > MAX_BYTES) throw new Error('This password is too long.'); if (a !== $('fpr').value) throw new Error('The two passwords are not the same.');
    // Back waits: a password on its way counts, so nobody may leave thinking it was given up.
    var back = $('fpback'), free = function () { back.disabled = false; }; back.disabled = true; say('Saving. Please wait.', true);
    var saving = call('/auth/v1/user', { password: a }, 'PUT').then(function (r) {
      if (!r.ok) throw new Error(r.code === 'same_password' ? 'This is your old password. Choose another one.' : r.code === 'weak_password' ? 'This password is too easy to guess. Choose another one.' : r.status === 401 || r.status === 403 ? OLD : 'Not saved. Try again.');
      // Saved. Other devices are signed out; if that fails the password is still the new one.
      return call('/auth/v1/logout?scope=others').catch(function () {}).then(function () { $('fpn').value = $('fpr').value = ''; try { sessionStorage.setItem('cp_admin', JSON.stringify(ses)); } catch (e) { /* private window: sign in with the new password */ } location.replace(location.pathname); });
    });
    saving.then(free, free); return saving;
  });
  $('forgot').addEventListener('click', function () { $('fpem').value = $('em').value; step(1); });
  $('fpagain').addEventListener('click', function () { $('fpem').value = mail; step(1); });
  $('fpback').addEventListener('click', function () { if (this.disabled) return; ses = null; ['fpwho', 'fpn', 'fpr'].forEach(function (x) { $(x).value = ''; }); say(''); document.body.classList.remove('fp'); $('em').focus(); });

  // A second link put into the address of this tab changes only the part behind #, so the page has to be loaded again to read it and to take its key out of the address.
  window.addEventListener('hashchange', function () { if (/[#&](access_token|error)=/.test(location.hash)) location.reload(); });
  // The link of the e-mail, opened here. Its key leaves the address at once, so it does not stay in the history.
  var h = new URLSearchParams(String(location.hash || '').replace(/^#/, ''));
  if (h.get('error') || (h.get('type') === 'recovery' && h.get('access_token'))) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* the page still works */ }
    if (h.get('error')) step(1, OLD); else { signedIn({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_in: h.get('expires_in') }); open_().catch(function (x) { step(1, x.message === NOT_ADMIN || x.message === OLD ? x.message : 'The link could not be checked, and it works only once. Ask for a new e-mail.'); }); }
  }
})();
