# 查某幾段實際會怎麼念：python3 rd.py esb riceoil 0 1
import sys,json,re
exec(open('lint.py',encoding='utf-8').read().split("if __name__")[0])
for x in json.load(open(f'segs_{sys.argv[1]}.json')):
    if x['id']==sys.argv[2] and str(x['k']) in sys.argv[3:]:
        for q in re.split('(?<=[。！？，；：])',spk(x['t'])):
            if q: print(' '.join(c+(p or '') for c,p,w in read(q)))
