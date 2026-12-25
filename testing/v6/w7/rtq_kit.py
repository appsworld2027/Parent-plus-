"""Lane RTQ: helpers (own accounts, starting with rtq-). Local services only."""
import rtj_kit as K
from rtj_kit import *
D='/tmp/claude-0/s/088294314898/scratchpad/rtq/'; OUT.clear()
class W(V):
    def __init__(s,email,new=False): super().__init__(email.replace('rtj-','rtq-').replace('rtf-','rtq-'),new)
K.F.U=W; U=W
def save(n): open(D+n,'w').write('\n'.join(OUT)+'\n')
def login(e): return W(e)
