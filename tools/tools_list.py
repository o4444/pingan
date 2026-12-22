"""把總站 index.html 的「📚 陪考小家教」卡片清單，同步到各工具頁最下面的工具清單。
新增小家教時：先改總站 index.html 的清單，再執行 python3 tools/tools_list.py
（重複執行結果一樣；各頁不會列出自己；連結沿用該頁原本的寫法：相對路徑或完整網址）"""
import glob, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FULL = 'https://o4444.github.io/pingan/'
GRID = re.compile(r'(📚 陪考小家教</p>(?:<p class="ptl-sub">[^<]*</p>)?<div class="ptl-g">)(.*?)(</div>)', re.S)
CARD = re.compile(r'<a href="([a-z0-9]+)/" data-k="tool-([a-z0-9]+)">.*?</a>', re.S)

def read(p): return open(p, encoding='utf-8', newline='').read()

src = GRID.findall(read(os.path.join(ROOT, 'index.html')))
if len(src) != 1: raise SystemExit('總站 index.html：找不到唯一一份小家教清單')
cards = [(m.group(1), m.group(0)) for m in CARD.finditer(src[0][1])]
if ''.join(c for _, c in cards) != src[0][1]: raise SystemExit('總站 index.html：清單裡有看不懂的卡片')
for k, _ in cards:
    if not os.path.exists(os.path.join(ROOT, k, 'index.html')): raise SystemExit(f'{k}：資料夾不存在')

for p in sorted(glob.glob(os.path.join(ROOT, '*', 'index.html'))):
    s = read(p); me = os.path.basename(os.path.dirname(p))
    if 'id="pinganTools"' not in s: continue
    m = GRID.findall(s)
    if len(m) != 1: raise SystemExit(f'{me}：小家教清單有 {len(m)} 份，先看一下再改')
    base = FULL if f'href="{FULL}netzero/" data-k="tool-netzero"' in m[0][1] else '../'
    new = ''.join(c.replace(f'<a href="{k}/"', f'<a href="{base}{k}/"', 1) for k, c in cards if k != me)
    t = GRID.sub(lambda x: x.group(1) + new + x.group(3), s)
    if t != s: open(p, 'w', encoding='utf-8', newline='').write(t)
    print(('更新' if t != s else '不變'), me, new.count('<a '), '張')
