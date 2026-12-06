import os
from PIL import Image, ImageDraw
D='/home/claude/qa-q17/testing/2026-12-06/Q17-crosscut/screenshots/'
pairs=[(f'Q17-PAR-{s}--proto-v4.png',f'Q17-{s}--390x844.png',s) for s in ['coach-signin','coach-signup','coach-forgot','coach-onboarding','coach-today','coach-schedule','coach-post','coach-students','coach-fees','coach-menu','coach-class','coach-families','coach-reports','coach-settings','coach-path','coach-trials']]
pairs+=[(f'Q17-PAR-{s}--proto-aurora.png',f'Q17-{s}--390x844.png',s) for s in ['parent-home','parent-week','parent-together','parent-explore']]
for a,b,s in pairs:
    if not (os.path.exists(D+a) and os.path.exists(D+b)): print('missing',s); continue
    A=Image.open(D+a).convert('RGB'); B=Image.open(D+b).convert('RGB')
    h=844; A=A.resize((int(A.width*h/A.height),h)); B=B.resize((int(B.width*h/B.height),h))
    W=A.width+B.width+20; C=Image.new('RGB',(W,h+30),'white'); C.paste(A,(0,30)); C.paste(B,(A.width+20,30))
    d=ImageDraw.Draw(C); d.text((5,8),'PROTOTYPE',fill='black'); d.text((A.width+25,8),'APP preview cdj7uzp24 @4ad87d4e',fill='black')
    C.save(D+f'Q17-PAR-{s}--prototype-vs-app.png'); 
print('done')
