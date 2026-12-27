"""Lane RTW: a child whose own name can be read as another's (ईशान beside ईशा), in the second academy. Local only."""
from rtw_seed import *
v=json.load(open(D+'two.json')); O=W(v['owner']); O.ac=v['ac']
k={'ईशान Rao':kid(O,'ईशान Rao',[v['b']]),'ईशा Bose':kid(O,'ईशा Bose',[v['a']])}; sql(f"update enrolments set starts_on=starts_on-20 where student_id in ('{k['ईशान Rao']}','{k['ईशा Bose']}')"); v['kids'].update(k); json.dump(v,open(D+'two.json','w'),ensure_ascii=False)
