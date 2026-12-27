"""Lane RTU: accounts for rtu-look.probe.ts: list in English, messages in the coach's script; one owner for V6 off."""
from rtu_kit import *
A=coach('look','Rina Shah'); b=batch(A,'Beginners'); om=kid(A,'Om Patil',[b]); cls(A,b,'1 day'); P=parent(A,[(om,'Om')],'lp')
for n in ('Priya Nair','Rutuja Kale','Krunal Shah','Esha Jain','Rohan Mehta'): kid(A,n,[b])
for t in ('பிரியா நன்றாக பாடினாள்','ऋतुजा ने अच्छा गाया','ईशाने छान गायले','કૃણાલે સરસ દોર્યું'): free(A); print(t,res(say_class(A,b,t)))
free(A); json.dump({'c':A.email,'p':P.email,'b':b},open(D+'look.json','w'))
