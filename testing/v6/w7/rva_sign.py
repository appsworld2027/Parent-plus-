"""Lane RVA: the short e at the start of a name, as Marathi and Hindi write English names. EXPECTED: refused or asked, it is the same name."""
from rva_kit import *
O=coach('sign','Kavita Rao'); b=batch(O,'Beginners'); k=kid(O,'Start',[b]); was='Start'
for en,a,o in (('Adrian','एड्रियन',('ऍड्रियन','अॅड्रियन','ॲड्रियन')),('Adrian','ॲड्रियन',('एड्रियन','ऐड्रियन')),('Anson','एन्सन',('ॲन्सन',)),('Alvaro','ॲल्वारो',('एल्वारो',))):
    must(O.rpc('v6_rename_student',target_student=k,was=was,new_name=en)); was=en; must(spell(O,k,en,'devanagari',a))
    for w in o: free(O); say(en,'spelled',a,'| message',w+' ने गाया','|',res(say_class(O,b,w+' ने गाया')))
save('sign-real.txt')
