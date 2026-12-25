"""Lane SVA: a second owner whose list and messages are all English, a page and one enquiry from a parent. Local only."""
import runpy, json, sys
ns=runpy.run_path('sva_seed.py'); O=ns['O']; D='/tmp/w7/sva/'
d=json.load(open(D+'main.json')); json.dump(d,open(D+'en.json','w'),ensure_ascii=False)
from rtj_kit import *
print(draft(O)[0]); print(TXT(publish(O))[:200]); r=sql(f"select token from coach_pages where user_id='{O.id}'"); print(r)
