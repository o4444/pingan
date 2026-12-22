import re
D='/home/claude/tts/zv/sherpa-onnx-zipvoice-distill-zh-en-emilia/'
toks={l.rstrip('\n').split('\t')[0] for l in open(D+'tokens.txt',encoding='utf-8')}
INI=['zh','ch','sh','b','p','m','f','d','t','n','l','g','k','h','j','q','x','r','z','c','s','y','w']
def conv(p):
    p=p.replace('ü','v').replace('u:','v')
    if not p[-1].isdigit(): p+='5'
    for i in INI:
        if p.startswith(i) and len(p)>len(i)+1:
            a,b=i+'0',p[len(i):]
            if a in toks and b in toks: return [a,b]
    return [p] if p in toks else None
if __name__=='__main__':
    n=bad=0; seen=set(); miss={}
    # 自訂讀音（多音字、專有名詞）：放最前面，優先
    CUS=open('/home/claude/tts/custom.txt',encoding='utf-8').read().split('\n')
    with open('/home/claude/tts/lexicon.txt','w',encoding='utf-8') as o:
        for l in CUS+[ ' '.join([a[0]]+a[2:]) for a in (x.split(' ') for x in open(D+'pinyin.raw',encoding='utf-8').read().split('\n')) if len(a)>2]:
            f=l.split()
            if len(f)<2 or f[0] in seen: continue
            r=[conv(x) for x in f[1:]]
            if any(x is None for x in r):
                bad+=1
                for x,y in zip(f[1:],r):
                    if y is None: miss[x]=miss.get(x,0)+1
                continue
            seen.add(f[0]); o.write(f[0]+' '+' '.join(sum(r,[]))+'\n'); n+=1
    print(n,bad,sorted(miss.items(),key=lambda x:-x[1])[:20])
