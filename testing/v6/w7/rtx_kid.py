"""Lane RTX: adds one child to the first class of a seeded academy. Local only."""
from rtx_seed import *
v=json.load(open(D+sys.argv[1]+'.json')); O=W(v['owner']); O.ac=v['ac']; print(kid(O,sys.argv[2],[v['b']]))
