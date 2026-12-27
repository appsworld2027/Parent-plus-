"""Lane SXB, Q280S2-NSVC-01: the own child has no spelling (not answered, or skipped), a namesake has one. EXPECTED (05-DECISIONS 19: "a child whose question was skipped or not answered (shown as not checked, never blocking)"; "the child's own in a note for that child"): the note that names only its own child is sent, or the sentence says truly what to do."""
import sxb_run
from rva_kit import *
for la,own,oth,t in (('devanagari',('Tara Roy','तारा रॉय'),('Tara Bose','तारा बोस'),'तारा रॉय ने आज अच्छा गाया'),('gujarati',('Riya Shah','રિયા શાહ'),('Riya Patel','રિયા પટેલ'),'રિયા શાહે આજે સરસ ગાયું'),('tamil',('Meena Raj','மீனா ராஜ்'),('Meena Devi','மீனா தேவி'),'மீனா இன்று நன்றாக பாடினார்')):
    O=coach('own'+la[:2],'Kavita Rao'); b=batch(O,'Beginners'); A=kid(O,own[0],[b]); B=kid(O,oth[0],[b]); P=parent(O,[(A,'K')],'o'+la[:2]); l=link(O,A); say('==',la,own,oth)
    def go(w): say(w,'| note',res(note(O,b,[A],t)[1]),'| private',res(O.rpc('send_family_message',target_link=l,body_in=t)))
    go('neither answered'); must(spell(O,B,oth[0],la,oth[1])); go('only the namesake answered'); must(spell(O,A,own[0],la,None)); go('own child skipped'); ordinary(O,t,[t.split()[0]],A); go('after the answer "not another child"'); must(spell(O,A,own[0],la,own[1])); go('own child answered')
save('own.txt')
