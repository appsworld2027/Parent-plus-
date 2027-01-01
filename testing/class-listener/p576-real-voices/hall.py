# harder than asked: a big hall, 1.2 s echo, direct voice 3 dB under its echo, noise 5 dB under the voice, then 20 dB quieter. Notes and classes of the subset.
import json,os,random,numpy as np
from scipy.signal import fftconvolve
N=np.random.default_rng(11); R=random.Random(11); L=json.load(open('sounds/sub/list.json')); os.makedirs('sounds/hall',exist_ok=True)
rd=lambda i:np.fromfile(f'sounds/sub/{i}.pcm','<i2')/32768; db=lambda x:10*np.log10(np.mean(x**2)+1e-12); notes=[x for x in L if x['kind']=='note']
for q in L:
    x=rd(q['id']); n=int(1.2*16000); h=N.standard_normal(n)*10**(-3*np.arange(n)/n); h[:80]=0; h/=np.sqrt(np.sum(h**2)); h[0]=10**(-3/20); y=fftconvolve(x,h)[:len(x)]
    z=sum(np.resize((lambda v:v/10**(db(v)/20))(rd(u['id'])),len(x)) for u in R.sample([u for u in notes if u['language']!=q['language']],6)); hh=N.standard_normal(n)*10**(-3*np.arange(n)/n); z=fftconvolve(z,hh)[:len(x)]; z/=10**(db(z)/20)
    w=np.fft.rfft(N.standard_normal(len(x))); w[1:]/=np.sqrt(np.arange(1,len(w))); w=np.fft.irfft(w,len(x)); w/=10**(db(w)/20); m=(z+w)/10**(db(z+w)/20)
    y=(y+m*10**((db(y[np.abs(x)>.003*0])-5)/20))*.1; np.clip(np.round(y*32768),-32768,32767).astype('<i2').tofile(f"sounds/hall/{q['id']}.pcm")
json.dump(L,open('sounds/hall/list.json','w'),ensure_ascii=False)
