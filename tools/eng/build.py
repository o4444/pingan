"""外商英文小家教（eng）題庫：python3 -B tools/eng/build.py
原稿 tools/eng/*.txt（格式見各檔檔頭）→ tutor/pool/eng.js；要錄的音檔清單 → tools/eng/au.json（錄音：rec.py）
音檔代號＝內容雜湊：改了英文就會換代號，要重錄；中譯、解析改了不用重錄。代號在題目文字裡，所以改英文會讓那一題的學習紀錄重新開始。"""
import hashlib, json, os, re
D=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(D))
rd=lambda f:[l.rstrip('\n') for l in open(os.path.join(D,f+'.txt'),encoding='utf-8')]
H=lambda s:int(hashlib.sha1(s.encode()).hexdigest(),16); AU={}
def au(pre,segs):
    """segs：[[聲音, 文字, 前面停幾秒, 速度]]"""
    k=pre+hashlib.sha1(json.dumps(segs,ensure_ascii=False).encode()).hexdigest()[:6]; AU[k]=segs; return k
W=['af_heart','bf_emma','af_bella','af_sarah','bf_isabella','af_kore']; M=['am_michael','bm_george','am_fenrir','bm_lewis','am_puck','bm_fable']
def order(key,a,d):
    """選項固定順序：正解的位置由題目雜湊決定"""
    L=d[:]; r=H('o'+key); 
    for i in range(len(L)-1,0,-1): j=(r>>(8*i))%(i+1); L[i],L[j]=L[j],L[i]
    L.insert(H('p422'+key)%(len(d)+1),a); return L
def rows(f,n):
    for i,l in enumerate(rd(f),1):
        if not l.strip() or l[0]=='#': continue
        if l[0]=='@': yield l; continue
        p=[x.strip() for x in l.split('|')]; assert len(p)==n,(f,i,len(p),l); yield p
out={}
# Part 1
fig=zh=None; out['p1']=[]
for p in rows('p1',7):
    if isinstance(p,str): fig,zh=p[1:].split('|'); assert os.path.exists(os.path.join(ROOT,'eng/fig',fig+'.svg')),fig; continue
    o=order(p[0],p[0],p[1:4]); v=(W+M)[H(p[0])%12]
    k=au('a',[[v,f'{"ABCD"[i]}.  {t}',.9 if i else .2,1] for i,t in enumerate(o)]); out['p1'].append([k,fig,zh,o,o.index(p[0]),p[4],p[5],p[6]])
# Part 2
for f in ('p2','os'):
  out[f]=[]
  for p in rows(f,8):
    o=order(p[0],p[1],p[2:4]); h=H(p[0]); a,b=(W,M) if h&1 else (M,W); q,r=a[(h>>4)%6],b[(h>>8)%6]
    k=au('b',[[q,p[0],.2,1]]+[[r,f'{"ABC"[i]}.  {t}',1.0 if i==0 else .7,1] for i,t in enumerate(o)]); out[f].append([k,p[0],o,o.index(p[1]),p[4],p[5],p[6],p[7]])
# Part 3、4、6、7：一組一篇、好幾題
def blocks(f):
    B=[]; sec=None
    for i,l in enumerate(rd(f),1):
        if l.startswith('#') and not l.startswith('##'): continue
        if l.startswith('=== '): B.append(dict(h=l[4:].split('|'),t=[],zh=[],g=[],q=[])); sec='t'; continue
        if l in ('[zh]','[g]'): sec=l[1:-1]; continue
        if l.startswith('? '):
            p=[x.strip() for x in l[2:].split('|')]; assert len(p)==7 and len(set(p[1:5]))==4,(f,i,l); B[-1]['q'].append(p); continue
        if B: B[-1][sec].append(l)
    for b in B: b['t']='\n'.join(b['t']).strip(); b['zh']='\n'.join(b['zh']).strip(); assert b['q'] and b['zh'],b['h']
    return B
for f,pre in (('p3','c'),('od','c'),('p4','t'),('ot','t')):
    out[f]=[]
    for b in blocks(f):
        L=[l.split(': ',1) for l in b['t'].split('\n') if l.strip()]; h=H(b['h'][0]+b['h'][1]); vo={}
        for who,_ in L:
            if who not in vo: P=W if who[0]=='W' else M; c=(h>>(4 if who[0]=='W' else 9))%6; vo[who]=P[(c+(3 if who[-1]=='2' else 0))%6]
        k=au(pre,[[vo[w],t,.45 if i else .2,1] for i,(w,t) in enumerate(L)])
        nm={'W':'W','M':'M','W2':'W2','M2':'M2'}; tx=[[nm[w],t] for w,t in L]
        out[f].append([k,b['h'][1],tx,b['zh'],[r.split('|') for r in b['g'] if r.strip()],b['q']])
for f in ('p5','oe'): out[f]=[p for p in rows(f,8)]
for p in out['p5']+out['oe']: assert p[0].count('___')==1 and len(set(p[1:5]))==4,p
out['p6']=[]
for b in blocks('p6'):
    assert all(f'[{i}]' in b['t'] for i in range(1,5)) and [q[0] for q in b['q']]==list('1234'),b['h']; out['p6'].append([b['h'][1],b['h'][2],b['t'],b['zh'],b['q']])
for f in ('p7','or'):
  out[f]=[]
  for b in blocks(f):
    docs=[x.split('\n',1) for x in re.split(r'^## ',b['t'],flags=re.M) if x.strip()]; out[f].append([b['h'][0],b['h'][1],[[t.strip(),x.strip()] for t,x in docs],b['zh'],b['q']])
# 單字：短字單獨念容易不清楚，VO 是比過幾種聲音後挑的
VO={'light duties':'am_michael','manual handling':'am_michael','aisle':'af_heart','slip':'am_fenrir','trip':'af_bella','spill':'af_heart','tax':'am_fenrir','fare':'am_fenrir','fatigue':'am_michael','caught-in':'am_michael','shipment':'af_bella','scaffold':'af_heart','earplugs':'am_fenrir','customer':'am_michael','toolbox talk':'am_michael','face shield':'am_fenrir','fit test':'bf_emma'}
out['v']=[]; u=None
for p in rows('vocab',5):
    if isinstance(p,str): u,t=p[1:].split('|'); out['v'].append([u,t,[]]); continue
    L=out['v'][-1][2]; v=VO.get(p[0]) or ['af_heart','am_michael','bf_emma'][H(p[0])%3]; L.append([au('v',[[v,p[0]+'.',.15,.9],[v,p[3],.6,1]]),*p])
for u,t,L in out['v']:
    z=[x[3] for x in L]; w=[x[1] for x in L]; assert len(set(z))==len(z) and len(set(w))==len(w) and len(z)>=8,(t,z)
# 情境
out['w']=[[au('w',[[(W+M)[H(p[1])%12],p[1],.2,1]]),*p] for p in rows('ew',8)]
js='/* 由 tools/eng/build.py 產生，原稿在 tools/eng/*.txt。題目全部自編，不是官方試題；英文語音以 Kokoro-82M（Apache 2.0）合成 */\nwindow.ENG = {\n'+',\n'.join(f'"{k}":[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in v)+'\n]' for k,v in out.items())+'\n};\n'
open(os.path.join(ROOT,'tutor/pool/eng.js'),'w',encoding='utf-8').write(js)
json.dump(AU,open(os.path.join(D,'au.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=0)
n={k:sum(len(x[2]) for x in v) if k=='v' else sum(len(x[-1]) for x in v) if k in ('p3','p4','p6','p7','od','ot','or') else len(v) for k,v in out.items()}
from collections import Counter
print(n,'共',sum(n.values()),'題；音檔',len(AU)); print('正解位置 p1',Counter(x[4] for x in out['p1']),'p2',Counter(x[3] for x in out['p2']))
d=os.path.join(ROOT,'eng/au'); have={x[:-4] for x in os.listdir(d)} if os.path.isdir(d) else set(); print('還沒錄',len(set(AU)-have),'；多餘',sorted(have-set(AU))[:5],len(have-set(AU)))
