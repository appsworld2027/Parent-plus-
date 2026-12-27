"""Lane SXB: runs an earlier script of lane RVA with own accounts (sxb-) and own output folder /tmp/w7/sxb/. Usage: sxb_run.py rva_two [args]"""
import sys,re,runpy
H='/home/user/Parent-plus-/testing/v6/w7/'
sys.path.insert(0,H); sys.dont_write_bytecode=True
import rva_kit as R
R.D='/tmp/w7/sxb/'
class W(R.V):
    def __init__(s,email,new=False): super().__init__(re.sub(r'^(rt[jfu]|rva)-','sxb-',email),new)
R.K.F.U=W; R.U=W; R.W=W
_h=R.K.F.http if hasattr(R.K.F,'http') else None
import priv_api as A
_real=A.http
def http(*a,**k):
    for i in range(4):
        r=_real(*a,**k)
        if r[0]<300 or r[1] is not None: return r
        print('EMPTY ANSWER',r[0],a[1],file=sys.stderr,flush=True); __import__('time').sleep(.5)
    return r[0],{'code':'EMPTY','message':''}
A.http=http
if __name__=='__main__': n=sys.argv[1]; sys.argv=sys.argv[1:]; runpy.run_path(H+n+'.py',run_name='__main__')
