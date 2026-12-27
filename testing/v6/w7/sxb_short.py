"""Lane SXB, QA-DEF-13762 with 202612253300, real API: short e and o. EXPECTED: a spelling that sounds alike is asked (or refused), at every door, both ways. Neighbours: other names with the short e and o, at the start and inside; everyday words that begin so."""
import sxb_run
from rva_kit import *
O=coach('se','Kavita Rao'); b=batch(O,'Beginners'); om=kid(O,'Om',[b]); k=kid(O,'Start',[b]); P=parent(O,[(om,'Om')],'sp'); l=link(O,om); was='Start'; bad=N=0
C=[('Adrian','एड्रियन','ऍड्रियन अॅड्रियन ॲड्रियन ऍड्रियनने ॲड्रियनला अॅड्रियनसाठी ऍड्रीयन'),('Adrian','ॲड्रियन','एड्रियन एड्रियनने अॅड्रियन ऍड्रियन'),('Adrian','अॅड्रियन','एड्रियन ॲड्रियन ऍड्रियनला'),('Anson','ऍन्सन','एन्सन ॲन्सन अॅन्सन'),('Alvaro','अॅल्वारो','एल्वारो ॲल्वारो'),('Andrew','ॲन्ड्र्यू','एंड्र्यू अॅन्ड्र्यू ऍंड्र्यू'),('Oscar','ऑस्कर','ओस्कर आॅस्कर ऒस्कर'),('Austin','ऑस्टिन','ओस्टिन आॅस्टिन'),('Oliver','ऑलिव्हर','ओलिव्हर आॅलिव्हर'),('Sandra','सॅंड्रा','सेंड्रा सैंड्रा'),('Amit','अमित','अॅमित'),('Alex','ઍલેક્સ','એલેક્સ અૅલેક્સ એલેક્સને'),('Oscar','ઑસ્કર','ઓસ્કર આૅસ્કર')]
for en,own,al in C:
    if was!=en: must(O.rpc('v6_rename_student',target_student=k,was=was,new_name=en)); was=en
    sc='gujarati' if '\u0a80'<=own[0]<='\u0aff' else 'devanagari'; must(spell(O,k,en,sc,own))
    for w in al.split():
        t=w+(' આજે સરસ ગાયું' if sc=='gujarati' else ' ने आज अच्छा गाया'); r=[say_class(O,b,t),note(O,b,[om],t)[1],O.rpc('send_family_message',target_link=l,body_in=t),O.rpc('approve_child_card',target_academy=O.ac,target_student=om,card_month='2026-12',card_signature='s',card_idea='',card_body=t)]
        g=['silent' if x[0]<300 else {'P0409':'asked','22023':'refused'}.get(x[1]['code'],x[1]['code']) for x in r]; N+=4; no='silent' in g; bad+=no; say('SILENT' if no else 'ok',en,own,'|',w,'|',' / '.join(g)); free(O); sql(f"update family_messages set created_at=created_at-interval '2 hours' where academy_id='{O.ac}'")
say('tries',N,'words silent',bad); save('short.txt')
