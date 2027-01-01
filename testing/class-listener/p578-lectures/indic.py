import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
from real import *
I=dict(short=4,long=8)
for h in sys.argv[1]:
    for s in('lect','talk'): line(f'[{h}] indic {s} cut',real('indic',s,h,lambda q,c:cut(q,**I)),None)
    for l in('hi','mixed'): w=whole('indic',h,l); line(f'[{h}] indic {l} recordings whole',w); line(f'[{h}] indic {l} joined cut',classes('indic',h,l,lambda q,c:cut(q,**I)),w)
