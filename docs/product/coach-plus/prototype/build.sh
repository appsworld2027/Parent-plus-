cd "$(dirname "$0")"
{ cat <<'H'
<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Coach Plus: All Journeys v3</title><style>
H
cat src/0.css
cat <<'H'
</style></head><body><div class="wrap">
<div id="phone"><div id="top"></div><div id="tour" hidden></div><main id="main"></main><nav id="nav" aria-label="Coach app"></nav></div>
<aside id="side"><h2>Coach Plus · prototype v3</h2>
<p class="m">Your “Coach App: Detailed Requirements” plus the new small-coach ideas, which are proposed and marked “New”. AI, voice, photo reading, QR and WhatsApp are simulated. Sample date Sat 28 Nov 2026. All people are fictional. Nothing is sent, charged or saved; reload resets.</p>
<div class="card"><button type="button" class="btn p" id="jmap">Coach journeys</button> <button type="button" class="btn" id="start">Start at Today</button> <button type="button" class="btn" id="reset">Sign-in screen</button> <button type="button" class="btn" id="expire">End the session</button>
<label class="f" for="role">View as</label><select id="role"><option>Owner</option><option>Admin</option><option>Coach</option></select>
<label class="f">Sample verification reviewer</label><div class="row" id="rev"></div>
<div class="row"><label><input type="checkbox" id="off"> Offline</label><label><input type="checkbox" id="ids" checked> Show requirement IDs</label></div></div>
<h2>Not carried over from your earlier prototype</h2><p class="m">Plan and billing, paid featured placement, sample star reviews, the connection map and founder-decision pages. Charging coaches conflicts with the free-for-coaches rule; tell us if you want any of these back.</p><h2>Requirement coverage</h2><p class="m">“Open” loads fresh sample data at that screen.</p><div id="cov"></div></aside></div>
<script>
(()=>{
H
cat src/[1-9].*.js src/a.*.js src/n*.js src/b.*.js
cat <<'H'
})();
</script></body></html>
H
} > coach-plus-prototype.html
sed -n '/^<script>/,/^<\/script>/p' coach-plus-prototype.html | sed '1d;$d' | node --check - && echo BUILT $(wc -c < coach-plus-prototype.html)
