"""Lane SVB: connects one more parent to a child of a seeded academy. svb_link.py <seed> <child>"""
import sys; A=sys.argv[1:]; sys.argv=sys.argv[:1]
from svb_seed import *
v=json.load(open(base.Q+A[0]+'.json')); O=Y(v['owner']); O.ac=v['ac']; p=parent(O,[(v['kids'][A[1]],A[1].split()[0])],'late'+A[1][:2].lower()); print(p.email)
