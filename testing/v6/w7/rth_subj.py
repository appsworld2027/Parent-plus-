"""Lane RTH, QA-DEF-13514: coaches of the earlier app, with subjects V6 does not offer. Local services only."""
from rth_kit import *
R={}
for tag,x in (('hw',['handwriting']),('tu',['tuition']),('two',['tuition','handwriting']),('dt',['drawing','tuition']),('cal',['calligraphy']),('unk',['pottery']),('swi',['swimming'])):
    o=coach(tag,'Ananya Rao'); 
    b=batch(o,'Beginners'); k=kid(o,'Tiya',[b]); cls(o,b,'1 day')
    try: sql(f"select set_config('coach_profile.confirm','on',false); update coach_profile set expertise=array[{','.join(repr(i) for i in x)}] where user_id='{o.id}'")
    except Exception as e: say('!!',tag,str(e)[:200])
    r=o.rpc('ensure_coach_page_draft',p_activity=x[0].title(),p_about='',p_age_group='',p_area='',p_price_note=''); q=o.rpc('publish_coach_page'); say(tag,sql(f"select expertise from coach_profile where user_id='{o.id}'"),r[0],q[0]); R[tag]={'email':o.email,'token':(q[1] or {}).get('token') if isinstance(q[1],dict) else None}
json.dump(R,open(D+'subj.json','w'))
