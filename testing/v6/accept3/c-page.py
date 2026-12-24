"""P303 tester C, by REST: V6-R-26 on the public page (words, class name, address, the coach's call name), V6-R-31 and V6-R-32 for a guest."""
from seed import *
LOG = os.environ['A3_OUT'] + '/c-page.log'; open(LOG, 'w').close(); BAD = []; A = Anon(); tag = RUN[-5:].lower()
def check(i, ok, saw):
    l = f"{'ok  ' if ok else 'FAIL'} {i}: {(saw if isinstance(saw, str) else json.dumps(saw, ensure_ascii=False, default=str))[:600]}"; print(l); open(LOG, 'a').write(l + '\n')
    if not ok: BAD.append(i)
o = coach('pown', 'Leela', studio=f'Leela {tag}'); b = batch(o, 'Evening Group'); weekly(o, b, [1, 3], '18:00'); kid(o, 'Rohan Mehta', [b]); kid(o, 'Zoya Khan', [b])
GOOD = dict(p_activity='Drawing', p_about='We draw together every week and learn colours.', p_age_group='6-9', p_area='Mylapore, Chennai', p_price_note='')
def tok(): return (o.rpc('get_my_coach_page')[1] or {}).get('token')
def guest(ref): return json.dumps([A.rpc(f, **a)[1] for f, a in (('public_coach_page_v2', dict(p_ref=ref)), ('v6_page_extra', dict(p_ref=ref)), ('get_shared_coach_page', dict(p_token=ref)), ('get_page_batches_by_ref', dict(p_ref=ref)), ('get_shared_page_batches', dict(p_token=ref)), ('get_shared_coach_faq_by_ref', dict(p_ref=ref)))], ensure_ascii=False)
must(http('PATCH', f'/rest/v1/batches?id=eq.{b}', o.tok, {'show_on_page': True}))
for k, v in (('p_about', 'Rohan loves these classes and draws every week.'), ('p_area', 'Rohan Nagar'), ('p_price_note', 'Ask Zoya'), ('p_age_group', 'Rohan, 6-9'), ('p_activity', 'Drawing with Zoya')):
    s1 = o.rpc('save_coach_page', **{**GOOD, k: v}); s2 = o.rpc('publish_coach_page'); check(f'R26 page: a name in {k[2:]} is not published', s1[0] == 400 and 'name' in s1[1]['message'].lower() and tok() is None, [s1, s2])
must(o.rpc('save_coach_page', **GOOD)); r = must(o.rpc('publish_coach_page')); t = tok(); g = guest(t); check('R26 control: a clean page is live with its facts', r['published'] and 'Mylapore' in g and '18:00' in g and 'Evening' in g, g)
must(o.rpc('save_coach_page_v2', p={'slug': f'rohan-mehta-{tag}'})); r = must(o.rpc('publish_coach_page')); check('R26 an address with a child’s name does not open', 'Mylapore' not in guest(f'rohan-mehta-{tag}'), r.get('v2'))
must(http('PATCH', f'/rest/v1/batches?id=eq.{b}', o.tok, {'name': 'Rohan special'})); g = guest(t); check('R26 a class named after a child stands without the name', 'Rohan' not in g and '18:00' in g, g)
must(o.rpc('save_coach_profile', p_gender='F', p_expertise=['drawing'], p_phone='', p_class_name='', p_lat=None, p_lng=None)); must(http('PATCH', f'/rest/v1/batches?id=eq.{b}', o.tok, {'name': 'Evening Group'}))
k = kid(o, 'Mylapore Das', [b]); g = guest(t); check('R26 a child who joins later takes the word off the live page', 'Mylapore' not in g, g); sql(f"delete from enrolments where student_id='{k}'"); 
# V6-R-32 guest and enquiry
o2 = coach('penq', 'Meera', studio=f'Meera {tag}'); must(o2.rpc('save_coach_page', **GOOD)); must(o2.rpc('publish_coach_page')); t2 = (o2.rpc('get_my_coach_page')[1])['token']
E = lambda ref=t2, **k: A.rpc('submit_page_enquiry', **{**dict(p_ref=ref, parent_in='Farida', age_in=7, phone_in='+919800012345', message_in='Do you teach on Sunday?'), **k})
check('R32 guest enquiry accepted', E()[1] is True, 'true'); check('R32 the same again: true, stored once', E()[1] is True and len(o2.get('visitor_requests')[1]) == 1, len(o2.get('visitor_requests')[1])); v = o2.get('visitor_requests')[1][0]; check('R32 the coach reads what was written', (v['parent_first_name'], v['child_age'], v['guardian_phone'], v['note']) == ('Farida', 7, '+919800012345', 'Do you teach on Sunday?'), v)
check('R32 another coach reads nothing of it', o.get('visitor_requests')[1] == [], 'none'); check('R32 a guest reads no enquiry', A.get('visitor_requests')[0] in (401, 403), A.get('visitor_requests'))
for n, k in (('no page', dict(ref='nothing')), ('age 1', dict(age_in=1)), ('age 18', dict(age_in=18)), ('no phone', dict(phone_in='')), ('a link', dict(message_in='see www.x.com')), ('blank name', dict(parent_in=' '))): r = E(**k); check(f'R32 refused: {n}', r[1] is False or r[0] >= 400, r)
o2.rpc('unpublish_coach_page'); check('R32 after unpublish no enquiry', E(message_in='late')[1] is False, 'false'); check('R32 after unpublish nothing to read', 'Mylapore' not in guest(t2), guest(t2))
print('FAILED:', BAD)
