# wrong words. Two counts: strict (same letters after tidying) and sound (spelling variants and the other script count as right when plainly the same word). Same rules for every engine.
import re,unicodedata,functools
DROP=set('um uh umm uhm hmm mm mhm hm mmhmm uhhuh er erm ah अ आ अं हम्म हम हूं हूँ हुम उम्म उम म्म एम'.split())-{'आ','हम','हूं','हूँ','एम'}
EN={"i'm":'i am',"it's":'it is',"that's":'that is',"don't":'do not',"wanna":'want to','gonna':'going to','gotta':'got to',"cause":'because',"'cause":'because','cuz':'because','ok':'okay',"you're":'you are',"they're":'they are',"we're":'we are',"there's":'there is',"what's":'what is',"can't":'can not','cannot':'can not',"didn't":'did not',"i've":'i have',"i'd":'i would',"i'll":'i will',"isn't":'is not',"doesn't":'does not',"wasn't":'was not',"he's":'he is',"she's":'she is',"let's":'let us',"you've":'you have',"we've":'we have',"yep":'yeah','yah':'yeah','kinda':'kind of','favourite':'favorite','colour':'color','programme':'program'}
ONE='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); TEN='x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
HI='शून्य एक दो तीन चार पांच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास'.split()
def num(n,hi):
    if hi:
        if n<=50: return HI[n]
        if n>=1000: return num(n//1000,1)+' हजार'+(' '+num(n%1000,1) if n%1000 else '')
        if n>=100: return num(n//100,1)+' सौ'+(' '+num(n%100,1) if n%100 else '')
        return {60:'साठ',70:'सत्तर',75:'पचहत्तर',80:'अस्सी',90:'नब्बे'}.get(n,str(n))
    if n<20: return ONE[n]
    if n<100: return TEN[n//10]+(' '+ONE[n%10] if n%10 else '')
    if 1100<=n<2000 and n%100: return num(n//100,0)+' '+num(n%100,0)
    if n<1000: return ONE[n//100]+' hundred'+(' '+num(n%100,0) if n%100 else '')
    return num(n//1000,0)+' thousand'+(' '+num(n%1000,0) if n%1000 else '')
def words(t,hi):
    t=unicodedata.normalize('NFD',re.sub(r'<[^>]*>|\[[^\]]*\]|\([^)]*(?:music|laugh|noise)[^)]*\)',' ',t)).lower().replace('़','').replace('’',"'"); t=unicodedata.normalize('NFC',t).replace('ँ','ं').replace('\u200d','').replace('\u200c','')
    t=''.join(str(unicodedata.digit(c)) if c.isdigit() else c for c in t); t=re.sub(r'(?<=\d),(?=\d)','',t); t=re.sub(r'\d+',lambda m:' '+num(int(m[0]),hi)+' ' if len(m[0])<7 else m[0],t)
    t=re.sub(r"[^\w\u0900-\u0963' ]",' ',t.replace('ः','')); o=[]
    for w in t.split(): o+=EN.get(w,w).replace("'",'').split()
    return [w for w in o if w not in DROP and w]
dev=lambda w:any('\u0900'<=c<='\u097f' for c in w)
SAME={'यह':'ये','यहि':'येहि','वह':'वो','उन्होंने':'उनने','ठिक':'ठिक','छ':'छह','छे':'छह','छः':'छह','हां':'हा','जि':'जि'}
def folddev(w):
    w=re.sub('[नणमङञ]्(?=[क-ह])','ं',w); 
    for a,b in ('ी','ि'),('ू','ु'),('ई','इ'),('ऊ','उ'),('ॉ','ो'),('ऑ','ओ'),('ै','े'),('ऐ','ए'),('ौ','ो'),('औ','ओ'),('ं',''),('ये','ए'),('यी','इ'),('यि','इ'),('ण','न'),('ष','श'),('्',''): w=w.replace(a,b)
    return {'यह':'ए','वह':'वो'}.get(w,w)
C=dict(zip('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह','k k g g n c c j j n t t d d n t t d d n p f b b m y r l v s s s h'.split()))
V=dict(zip('अआइईउऊऋएऐओऔऑऍ','a a i i u u ri e e o o o e'.split())); S=dict(zip('ािीुूृेैोौॉॅ','a i i u u ri e e o o o e'.split()))
def rom(w):
    o=''; 
    for i,c in enumerate(w):
        if c in C:
            o+=C[c]; nx=w[i+1] if i+1<len(w) else ''
            if nx not in S and nx!='्' and nx: o+='a'
        elif c in V: o+=V[c]
        elif c in S: o+=S[c]
        elif c=='ं': o+='n'
    return fold(o)
def lat(w):
    w=re.sub('tion$|sion$|ssion$','san',w); w=re.sub('c(?=[eiy])','s',w); w=w.replace('chh','c').replace('ch','\1').replace('ck','k').replace('c','k').replace('\1','c').replace('q','k').replace('ph','f').replace('sh','s').replace('x','ks').replace('w','v').replace('z','j').replace('ee','i').replace('oo','u').replace('igh','ai').replace('ai','e').replace('au','o').replace('ou','o')
    return fold(re.sub('(?<=[bcdgjkptrl])h','',w))
def fold(w): w=re.sub(r'(.)\1+',r'\1',w); w=w.replace('ph','f').replace('y','i'); return re.sub(r'(.)\1+',r'\1',w)
skel=lambda r:re.sub('[aeiou]','',r).replace('g','j').replace('n','')+('A' if r[:1] in 'aeiou' else '')
T='है:hai:he हैं:hain:hai हां:haan:ha:han ये:ye:yeh यह:ye:yeh:yah वो:vo:wo:woh वह:vo:wo:woh:vah:wah को:ko का:ka के:ke की:ki:kee कि:ki:ke में:mein:me:main:mai मैं:main:mein:mai नहीं:nahi:nahin:nai से:se पे:pe पर:par:per तो:to:toh भी:bhi:bhee ही:hi:hee हो:ho जो:jo ना:na न:na हम:hum:ham एक:ek और:aur:or क्या:kya था:tha थे:the थी:thi जी:ji ने:ne इस:is उस:us आप:aap:ap अब:ab कर:kar:ker रहा:raha रहे:rahe रही:rahi दो:do क्यों:kyun:kyon:kyu हूं:hoon:hun:hu बहुत:bahut:bohot:bohat कुछ:kuch:kuchh अच्छा:acha:achha:accha कहां:kahan:kaha यहां:yahan:yaha वहां:wahan:vahan सब:sab गया:gaya गई:gayi:gai गए:gaye:gae लिए:liye:lie चाहिए:chahiye:chahie'.split()
TAB={(x.split(':')[0],r) for x in T for r in x.split(':')[1:]}
def lev(a,b):
    p=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        q=[i]
        for j,y in enumerate(b,1): q.append(min(p[j]+1,q[-1]+1,p[j-1]+(x!=y)))
        p=q
    return p[-1]
@functools.lru_cache(None)
def same(a,b,loose):
    if a==b: return True
    if not loose: return False
    if dev(a)!=dev(b):
        d,l=(a,b) if dev(a) else (b,a)
        if (d,l) in TAB: return True
        if any(x[0]==d for x in TAB): return False
        x,y=rom(d),lat(l); n=max(len(x),len(y)); e=lev(x,y)
        return e<=n*.25 or (len(skel(x))>=2 and skel(x)==skel(y) and e<=n*.6)
    if dev(a): return folddev(a)==folddev(b)
    return a.rstrip('s')==b.rstrip('s') and a[-2:]=="'s"
def count(ref,hyp,hi,loose):
    a,b=words(ref,hi),words(hyp,hi); n,m=len(a),len(b); INF=9**9; D=[[INF]*(m+1) for _ in range(n+1)]; B={}; D[0][0]=0
    for i in range(n+1):
        for j in range(m+1):
            if i==j==0: continue
            o=[]
            if i: o.append((D[i-1][j]+1,1,0,'d'))
            if j: o.append((D[i][j-1]+1,0,1,'i'))
            if i and j: s=same(a[i-1],b[j-1],loose); o.append((D[i-1][j-1]+(not s),1,1,'=' if s else 's'))
            if i>1 and j and same(a[i-2]+a[i-1],b[j-1],loose): o.append((D[i-2][j-1],2,1,'='))
            if i and j>1 and same(a[i-1],b[j-2]+b[j-1],loose): o.append((D[i-1][j-2],1,2,'='))
            D[i][j],*B[i,j]=min(o)
    i,j,c=n,m,dict(s=0,d=0,i=0,pairs=[])
    while i or j:
        x,y,k=B[i,j]
        if k!='=': c[k]+=1; c['pairs'].append((' '.join(a[i-x:i]),' '.join(b[j-y:j])))
        i-=x;j-=y
    return dict(wrong=D[n][m],words=n,**c)
