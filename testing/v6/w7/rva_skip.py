"""Lane RVA: skipped or unanswered is as before 1700; a spelling that is an ordinary word; what a coach is told. In the private copy. EXPECTED beside each line."""
import sys
if "copy" in sys.argv: import rva_db
from rva_kit import *
from rva_names import ALL,SC,MID,ends
O=coach('skip','Kavita Rao'); b=batch(O,'Beginners'); om=kid(O,'Om',[b]); k=kid(O,'Start',[b]); P=parent(O,[(om,'Om')],'sp'); AD=staff(O,b,'sad',True)
# The rule without spellings (child_names of 1997 gave the typed names only) against the server: unanswered, then skipped.
was='Start'; worse=[]; same=0; ns={'plain':0,'skip':0}
for i,(g_,la,en,own) in enumerate(ALL):
    if was!=en: must(O.rpc('v6_rename_student',target_student=k,was=was,new_name=en)); was=en
    f=ends(la,own); t=MID[la].format(f[i%len(f)]); old=sql(f"select certain or cardinality(ask)>0 from coach_private.name_check($q${t}$q$,array['Om',$q${en}$q$])")[0][0]=='t'; free(O)
    a=say_class(O,b,t); must(spell(O,k,en,SC[la],None)); free(O); c=say_class(O,b,t)
    for n,r in (('plain',a),('skip',c)):
        if r[0]<300: ns[n]+=1
        if (r[0]<300)==old: worse.append((n,en,t,res(r),old))
        else: same+=1
say('108 names, unanswered and skipped: as before',same,'| other than before',len(worse),worse[:4],'| sent in silence',ns)
say('== a spelling that is an ordinary word'); 
for en,sc,w,ts in (('Aurora','devanagari','और',['पानी और टॉवेल लाओ','कल क्लास है और परसों छुट्टी']),('Hay','devanagari','है',['कल छुट्टी है']),('Ani','devanagari','आणि',['पाणी आणि टॉवेल आणा']),('Ajay','devanagari','आज',['आज क्लास है']),('आंद','latin','And',['Bring water and a towel']),('दी','latin','The',['The class is at five'])):
    must(O.rpc('v6_rename_student',target_student=k,was=was,new_name=en)); was=en; r=spell(O,k,en,sc,w)
    for t in ts:
        free(O); x=say_class(O,b,t); a=O.rpc('v6_words_to_ask',target_batch=b,target_student=None,said=t)[1]; ordinary(O,t,a) if a else None; free(O); say(en,'spelled',w,res(r),'|',t,'|',res(x),'| asks',a,'| after the answer',res(say_class(O,b,t)))
say('== second in charge writes to families (reads no spelling)',res(say_class(AD,b,'आज क्लास है')),'| own rights to notes',res(note(AD,b,[om],'Om danced well',ac=O.ac)[1]))
save('skip-copy.txt' if 'copy' in sys.argv else 'skip-real.txt')
