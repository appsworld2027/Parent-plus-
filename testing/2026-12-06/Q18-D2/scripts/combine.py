import sys,glob,os
from PIL import Image, ImageDraw
D='/home/claude/qa-q29/testing/2026-12-06/Q18-D2/screenshots/'
for pr in sorted(glob.glob(D+'PARITY-*--proto.png')):
    name=pr[len(D)+7:-len('--proto.png')]; ap=D+f'PARITY-{name}--app.png'
    a=Image.open(pr).convert('RGB')
    if os.path.exists(ap): b=Image.open(ap).convert('RGB')
    else:
        b=Image.new('RGB',(390,844),(40,40,40)); ImageDraw.Draw(b).text((20,400),'No matching app screen',fill=(255,200,200))
    H=max(a.height,b.height)+30; c=Image.new('RGB',(a.width+b.width+20,H),(255,255,255))
    c.paste(a,(0,30)); c.paste(b,(a.width+20,30)); d=ImageDraw.Draw(c)
    d.text((5,8),f'{name}: V4 prototype',fill=(0,0,0)); d.text((a.width+25,8),'App (preview 605aba0f, 390x844)',fill=(0,0,0))
    c.save(D+f'PARITY-{name}--prototype-vs-app.png',optimize=True)
    print(name, 'app' if os.path.exists(ap) else 'NO APP')
