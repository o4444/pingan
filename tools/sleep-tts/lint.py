import json,re
from pypinyin import pinyin,Style
import importlib.util,sys
src=open('rec.py',encoding='utf-8').read().split('def split')[0].split('from asr')[0]; exec("from tts import *\nimport re")
exec("def spk(t):\n"+open('rec.py',encoding='utf-8').read().split('def spk(t):\n')[1].split('def ref')[0])
LX={}
for l in open('lexicon.txt',encoding='utf-8'):
    f=l.split(); p=[];c=''
    for x in f[1:]:
        if x.endswith('0'): c=x[:-1]
        else: p.append(c+x); c=''
    if len(p)==len(f[0]): LX[f[0]]=p
M=max(map(len,LX)); M=min(M,10)
def read(t):
    o=[];i=0
    while i<len(t):
        for n in range(min(M,len(t)-i),0,-1):
            w=t[i:i+n]
            if w in LX: o+=[(c,p,w) for c,p in zip(w,LX[w])]; i+=n; break
        else: o.append((t[i],None,t[i])); i+=1
    return o
if __name__=='__main__':
    S=json.load(open('segs.json')); D={}
    for x in S:
        for q in re.split('(?<=[。！？，；：])',spk(x['t'])):
            if not q: continue
            r=read(q); py=pinyin(q,style=Style.TONE3,neutral_tone_with_five=True,v_to_u=False,errors=lambda s:list(s))
            if len(py)!=len(r): print('len',q); continue
            for (c,p,w),y in zip(r,py):
                if p is None:
                    if re.match('[\u4e00-\u9fff]',c): print('無讀音',c,q)
                elif p!=y[0]: D.setdefault((c,p,y[0],w),[]).append(f"{x['id']}{x['k']}:{q}")
    for k,v in sorted(D.items(),key=lambda z:z[0]): print(k[0],'字典',k[1],'／比對',k[2],'詞',k[3],len(v),v[0])
