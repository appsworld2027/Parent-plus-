"""Lane SVB (names5 round): like rvc_seed.py, and classes this evening for "I cannot teach today". Local services only. python3 svb_seed.py <name>..."""
import rvc_seed as base, rud_seed
from rvc_seed import *
class Y(W):
    def __init__(s,email,new=False): super().__init__(re.sub(r'^(rt[jf]|rud|rvc)-','svb-',email),new)
K.F.U=Y; rud_seed.W=Y; rud_seed.U=Y; base.X=Y; base.W=Y; base.Q='/tmp/w7/svb/'
if __name__=="__main__":
    for t in sys.argv[1:]:
        base.make(t); f=base.Q+t+'.json'; v=json.load(open(f)); O=type('O',(),{'ac':v['ac']})
        for b,n,h in ((v['some'],'some','18:00'),(v['none'],'none','19:00'),(v['all'],'all','20:00')): v['ids'][n+'0']=at(O,b,0,h)
        json.dump(v,open(f,'w')); print(t,json.dumps(v)[:330])
