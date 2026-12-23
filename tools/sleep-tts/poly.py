import re,json,sys
exec(open('lint.py',encoding='utf-8').read().split("if __name__")[0])
C='种量调倒当应吐落长为重给参率曝传转处晕背担载间数难分假差降只中朝行还了得地散教兴便模强几没和都蒙磨过泊剥削禁盛缝血壳似撒扁相更卷看干少好乐正切弹露待发称'
C=set(C)
G={}
for s in sys.argv[1:]:
    for x in json.load(open(f'segs_{s}.json')):
        for q in re.split('(?<=[。！？，；：、])',spk(x['t'])):
            r=read(q)
            for i,(c,p,w) in enumerate(r):
                if c in C and p: G.setdefault(c,{}).setdefault(p,{}).setdefault(''.join(z[0] for z in r[max(0,i-3):i+3]).strip('，。、：；？'),0)
SKIP={'了':'le5','都':'dou1','没':'mei2','和':'he2','过':'guo4','只':'zhi3','为':'wei4','给':'gei3','少':'shao3','几':'ji3','得':'de5','还':'hai2','相':'xiang1','中':'zhong1','分':'fen1','行':'xing2','好':'hao3','发':'fa1'}
for c,v in G.items():
    for p,z in v.items():
        if SKIP.get(c)==p and c not in '得还': continue
        print(c+p,'｜'.join(z))
