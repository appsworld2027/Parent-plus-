// FB16 S5 A2: the page behind https://<web>/open?to=/path. It tries the app first (a registered device has it installed); if the app does
// not take over, it sends the person to the Play Store or App Store. Desktop and unknown browsers show both buttons and never guess.
(function (root) {
  var SAFE = /^\/[A-Za-z0-9/_.-]{0,199}$/;
  function safeTarget(to) { return !to || to.indexOf('//') === 0 || to.indexOf('..') !== -1 || !SAFE.test(to) ? '/' : to; }
  function https(u) { return typeof u === 'string' && u.indexOf('https://') === 0 ? u : null; }
  function openPlan(i) {
    var ua = i.userAgent || '', links = i.links || {};
    var store = /Android/i.test(ua) ? https(links.android) : /iPhone|iPad|iPod/i.test(ua) ? https(links.ios) : null;
    return { appUrl: 'parentplus-coach://open' + safeTarget(i.to), storeUrl: store, showBoth: !/Android|iPhone|iPad|iPod/i.test(ua) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { openPlan: openPlan, safeTarget: safeTarget };
  if (typeof document === 'undefined') return;
  fetch('/store-links.json').then(function (r) { return r.json(); }).catch(function () { return {}; }).then(function (links) {
    var plan = openPlan({ userAgent: navigator.userAgent, to: new URLSearchParams(location.search).get('to'), links: links });
    var set = function (id, href) { var a = document.getElementById(id); if (a && https(href)) a.href = href; else if (a) a.hidden = true; };
    set('play', links.android); set('appstore', links.ios);
    document.getElementById('both').hidden = !plan.showBoth;
    if (!plan.showBoth && plan.storeUrl) { location.href = plan.appUrl; setTimeout(function () { if (!document.hidden) location.href = plan.storeUrl; }, 1500); }
  });
})(this);
