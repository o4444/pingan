"""錄音：python3 rec.py <第幾個行程> <共幾個行程>（在裝好 misaki 的環境跑，見 README.md）
au.json → eng/au/<代號>.mp3；每段錄完用 Whisper 聽寫比對，差太多的換速度重錄，最後還不行的列在 log。"""
import json, os, re, subprocess, sys, difflib, numpy as np, soundfile as sf
import tts, asr
from num2words import num2words
D=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(os.path.dirname(os.path.dirname(D)),'eng','au'); os.makedirs(OUT,exist_ok=True)
SR=24000; AU=json.load(open(os.path.join(D,'au.json'),encoding='utf-8'))
def trim(x,th=.008):
    i=np.where(np.abs(x)>th)[0]; return x[max(0,i[0]-600):i[-1]+1800] if len(i) else x
def chunks(t):
    o=[]
    for s in re.split(r'(?<=[.?!])\s+(?=[A-Z"(])',t):
        if re.search(r'\b(Mr|Ms|Mrs|Dr)\.$',o[-1]) if o else False: o[-1]+=' '+s
        elif o and len(o[-1])+len(s)<190: o[-1]+=' '+s
        else: o.append(s)
    return o
def speak(t,v,sp):
    P=[]
    for c in chunks(t):
        x,ph,m=tts.say(c,v,sp)
        if m: print('  缺音',m,c)
        P+= [np.zeros(int(.28*SR),np.float32)] if P else []; P.append(trim(x))
    x=np.concatenate(P); r=np.sqrt(np.mean(x[np.abs(x)>.01]**2)); return np.clip(x*(.085/r),-.97,.97).astype(np.float32)
def norm(s):
    s=s.lower().replace('é','e').replace('percent','%'); s=re.sub(r'\$?(\d[\d,]*)(\.\d+)?',lambda m:num2words(float(m[0].strip('$').replace(',',''))) if re.search(r'\d',m[0]) else '',s); return re.sub(r'[^a-z]','',s)
def sim(a,b):
    f=lambda x,y:difflib.SequenceMatcher(None,norm(x),norm(y),autojunk=False).ratio(); m=re.match(r'[A-D]\.\s+(.+)',a) # 選項代號單念常被聽成別的字（C→See），只比後面的句子
    return f(a,b) if not m else max(f(a,b),f(m[1],b),f(m[1],re.sub(r'^\S+\s+','',b)))
def main(i,n):
    ks=[k for j,k in enumerate(sorted(AU)) if j%n==i and not os.path.exists(os.path.join(OUT,k+'.mp3'))]; log=open(f'/home/claude/eng/log{i}.txt','a',encoding='utf-8')
    for c,k in enumerate(ks,1):
        X=[]; low=1; w=''
        for v,t,gap,sp in AU[k]:
            best=(0,None,'')
            for s in (sp,sp*.94,sp*1.05):
                x=speak(t,v,s); h=' '.join(asr.hear(x[a:a+SR*28]) for a in range(0,len(x),SR*28)); r=sim(t,h)
                if r>best[0]: best=(r,x,h)
                if r>.93: break
            if best[0]<low: low,w=best[0],f'{t} ⇒ {best[2]}'
            X+=[np.zeros(int(gap*SR),np.float32),best[1]]
        sf.write(f'/tmp/r{i}.wav',np.concatenate(X+[np.zeros(int(.25*SR),np.float32)]),SR)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'/tmp/r{i}.wav','-ac','1','-b:a','48k',os.path.join(OUT,k+'.mp3')],check=True)
        log.write(f'{k}\t{low:.2f}\t{w if low<.93 else ""}\n'); log.flush()
        if c%25==0: print(c,'/',len(ks),flush=True)
if __name__=='__main__': main(int(sys.argv[1]),int(sys.argv[2]))
