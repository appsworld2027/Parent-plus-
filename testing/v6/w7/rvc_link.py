"""Lane RVC: connects one more parent to a child of a seeded academy. rvc_link.py <seed> <child>"""
from rvc_seed import *
v=json.load(open(Q+sys.argv[1]+'.json')); O=X(v['owner']); O.ac=v['ac']; p=parent(O,[(v['kids'][sys.argv[2]],sys.argv[2].split()[0])],'late'+sys.argv[2][:2].lower()); print(p.email)
