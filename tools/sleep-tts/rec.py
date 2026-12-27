import sys,json,os,re,time,numpy as np,soundfile as sf,subprocess
from tts import *; import tts as M
from asr import R,pcer,clean
W,N=int(sys.argv[1]),int(sys.argv[2]); OUT='/home/claude/tts/out/'; NUM=re.compile('[零一二三四五六七八九十百千万半]')
def spk(t):
    t=t.replace(' AI ','欸愛').replace('AI ','欸愛').replace(' AI','欸愛').replace('AI','欸愛').replace('WBGT','達不溜，逼，雞，踢').replace('PPM','批批欸姆').replace(' A 權衡','欸權衡')
    t=re.sub('[「」『』《》・]','',t); return re.sub(r'\s+','',cc.convert(t).replace('〇','零').replace('石绵','石棉').replace('著','着'))
def ref(t): return re.sub('[达批逼鸡踢姆欸爱]|不溜','',spk(t))
def split(t):
    o=[]
    for x in re.split(r'(?<=[。！？])',t):
        if not x.strip(' 」』'): 
            if o: o[-1]+=x
            continue
        if o and (len(o[-1])<14 or len(x)<9): o[-1]+=x
        else: o.append(x)
    r=[]
    for x in o:
        if len(x)>62 and '，' in x:
            m=min([i for i,c in enumerate(x) if c in '，；'],key=lambda i:abs(i-len(x)/2)); r+= [x[:m+1],x[m+1:]]
        else: r.append(x)
    return r
def hear(s):
    x=np.interp(np.arange(0,len(s),24000/16000),np.arange(len(s)),s).astype('float32'); st=R.create_stream(); st.accept_waveform(16000,x); R.decode_stream(st); return st.result.text
def trim(s):
    e=np.abs(s); k=np.where(e>0.012)[0]
    return s if len(k)==0 else s[max(0,k[0]-960):min(len(s),k[-1]+2400)]
T=make(1); S=json.load(open('segs.json')); log=open(f'log{W}.txt','a')
for n,x in enumerate(S):
    if n%N!=W: continue
    out=f"{OUT}{x['id']}/{x['k']}.mp3"
    if os.path.exists(out): continue
    parts=[];rep=[]
    for q in split(x['t']):
        best=None
        for take in range(5):
            a=T.generate(spk(q),P,ps.tolist(),sr,speed=0.95,num_steps=4); s=trim(np.array(a.samples,dtype='float32')); h=hear(s)
            c=pcer(ref(q),re.sub('[a-zA-Z 爱]','',h)); nm=[''.join(NUM.findall(z)) for z in (ref(q),h)]; bad=nm[0]!=nm[1] or ('PPM' in q and not re.search('p ?p ?m',h)) or ('WBGT' in q and not re.search('w ?b ?g ?t',h))
            sc=c+(0.15 if bad else 0)
            if best is None or sc<best[0]: best=(sc,c,bad,s,h,take)
            if sc<=0.03 or (take>=2 and sc<=0.07): break
        parts+= [best[3],np.zeros(int(24000*(0.42 if q.rstrip('」')[-1] in '。！？' else 0.2)),dtype='float32')]
        rep.append([q,round(best[0],3),best[2],best[5]+1,best[4]])
    s=np.concatenate(parts[:-1]); os.makedirs(os.path.dirname(out),exist_ok=True); w=out+'.wav'; sf.write(w,s,24000)
    subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-af','loudnorm=I=-18:TP=-2:LRA=11','-ar','24000','-ac','1','-b:a','48k',out],check=True); os.remove(w)
    log.write(json.dumps([x['id'],x['k'],round(len(s)/24000,1),rep],ensure_ascii=False)+'\n'); log.flush()
print('done')
