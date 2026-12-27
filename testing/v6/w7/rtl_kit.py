"""Lane RTL: helpers (own accounts, starting with rtl-). Local services only."""
import rtj_kit as K
from rtj_kit import *
D='/tmp/claude-0/s/088294314898/scratchpad/rtl/'; OUT.clear()
class W(V):
    def __init__(s,email,new=False): super().__init__(email.replace('rtj-','rtl-').replace('rtf-','rtl-'),new)
K.F.U=W; U=W
def save(n): open(D+n,'w').write('\n'.join(OUT)+'\n')
def login(e): return W(e)
