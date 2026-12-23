"""讀 PDF 版面 → 題目。和 pdf2bank.parse（純文字）的差別：圖片留在題目或選項原本的位置（{{圖檔名}}），上下標轉成 <sup>／<sub>。
圖片直接取 PDF 內嵌的原圖，不會帶到浮水印。需要 pip install pymupdf pillow"""
import hashlib, html, io, os, re
import pymupdf
from PIL import Image
HEAD = re.compile(r'\s*(\d{5})\s+(.+?)\s+(甲級|乙級|丙級)\s+工作項目\s*(\d+)\s*[:：]\s*(.*)')
START = re.compile(r'\s*(\d{1,4})\.\s*\(\s*([1-4]{1,4})\s*\)\s*')
NUM = '①②③④'; CJK = r'\u3000-\u9fff\uff00-\uffef'

def rows(page):
    R, small, img = [], [], []
    for b in page.get_text('rawdict', flags=pymupdf.TEXT_PRESERVE_IMAGES | pymupdf.TEXT_PRESERVE_WHITESPACE)['blocks']:
        if b['type'] == 1: img.append((pymupdf.Rect(b['bbox']), b['image'])); continue
        for l in b['lines']:
            for s in l['spans']:
                for c in s['chars']: (small if s['size'] < 9 else R).append((c['origin'][1], c['bbox'][0], c['bbox'][2], c['c'], c['bbox'][1]))
    out = []
    for y, x0, x1, c, top in sorted(R):
        if out and abs(out[-1]['y'] - y) < 4: out[-1]['t'].append((x0, 'c', c, x1)); out[-1]['top'] = min(out[-1]['top'], top)
        else: out.append(dict(y=y, top=top, t=[(x0, 'c', c, x1)]))
    out = [r for r in out if any(t[2].strip() for t in r['t'])]  # 只有空白的列不算，不然下標會掛錯
    for y, x0, x1, c, top in small:
        if not c.strip(): continue
        gap = lambda r: not any(t[1] == 'c' and t[2].strip() and t[0] < x1 - 1 and t[3] > x0 + 1 for t in r['t'])  # 小字要落在那一列的空隙裡
        r = min(out, key=lambda r: (not (gap(r) and abs(r['y'] - y) < 14), abs(r['y'] - y))); r['t'].append((x0, 'sup' if y < r['y'] - 1.5 else 'sub', c, x1))
    for box, data in img:
        r = min(out, key=lambda r: abs(r['top'] - box.y0)); r['t'].append((box.x0, 'img', (box, data), box.x1))
    for r in out: r['t'].sort(key=lambda t: t[0]); r['s'] = ''.join(t[2] for t in r['t'] if t[1] == 'c')
    return out

def figure(box, data, figs):
    im = Image.open(io.BytesIO(data)); im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA') else im.convert('RGB')
    if im.mode == 'RGBA': bg = Image.new('RGB', im.size, 'white'); bg.paste(im, mask=im.split()[3]); im = bg
    w = min(im.width, max(24, int(box.width * 3)))  # 畫面上最多放大到 3 倍，夠清楚就好
    if w < im.width: im = im.resize((w, max(1, round(im.height * w / im.width))), Image.LANCZOS)
    k = hashlib.md5(im.tobytes() + bytes(str((round(box.width), round(box.height))), 'ascii')).hexdigest()[:8]
    figs[k] = (im, round(box.width / 12, 2), round(box.height / 12, 2)); return '{{%s}}' % k  # 寬高以「幾個字」為單位（內文 12pt）

def tidy(toks, figs):
    s, tag = '', None
    for x0, kind, v, x1 in toks:
        if kind != tag and tag in ('sup', 'sub'): s += f'</{tag}>'
        if kind != tag and kind in ('sup', 'sub'): s = s.rstrip() + f'<{kind}>'
        s += figure(*v, figs) if kind == 'img' else html.escape(v, quote=False); tag = kind
    return s + (f'</{tag}>' if tag in ('sup', 'sub') else '')

def norm(ls):
    s = ''
    for l in ls:
        l = l.strip()
        if s and re.match(r'[A-Za-z0-9(]', l) and re.search(r'[A-Za-z0-9,.)]$', s): s += ' '
        s += l
    s = re.sub(r'\s+', ' ', s)
    s = re.sub(rf'(?<=[{CJK}]) (?=[{CJK}])', '', s)
    s = re.sub(r'(?<=[\u3400-\u9fff])(?=\d)|(?<=\d)(?=[\u3400-\u9fff])', ' ', s)
    s = re.sub(r'\s+(?=</?su[pb]>)|(?<=<su[pb]>)\s+', '', s); s = re.sub(r'(</su[pb]>) (?=[，。、）)；：？])', r'\1', s)
    return s.replace('｣', '」').replace('｢', '「').strip()

TAILS = {}
for _l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tails.txt'), encoding='utf-8'):
    if _l.strip() and _l[0] != '#': _f, _q, _t = _l.rstrip('\n').split(' ', 2); TAILS[_f, _q] = _t

def tail(q, last, t):
    """第 4 個選項的尾巴 t 移走：短的單位（公尺、個月）四個選項都補上；其他接回題目"""
    im = ''.join(re.findall(r'\{\{\w+\}\}', t)); t = re.sub(r'\{\{\w+\}\}', '', t).strip(' 。'); q['tail'] = t or im; q['o'][3] = last
    end = re.search(r'[？?：:]$', q['q'])
    if t and re.fullmatch(r'[\d.,~～/%％±×:： ]+', last) and (re.fullmatch(UNIT, t) or (end and len(t) < 6)): q['o'] = [o + ' ' + t for o in q['o']]
    elif end and re.match(rf'(?:{UNIT})，', t): u, r = t.split('，', 1); q['o'] = [o + ' ' + u for o in q['o']]; q['q'] += r  # 「…之間？①0.5 …④2 公尺，但…者不在此限」
    elif end and t[0] == '但': q['q'] += t
    elif t: q['q'] = (q['q'][:-1] + t) if end else q['q'] + '＿＿' + t
    q['q'] += im
UNIT = r'(平方|立方)?公[尺分厘釐]|[ckm]?m|㎝|㎜|日|天|個月|年|度|℃|小時|分鐘|秒|倍|層樓|樓|萬元|噸|才|點|根|k?g/m|(cm|kgf?/cm|M)<sup>[23]</sup>'

def parse(pdf):
    d = pymupdf.open(pdf); t0 = d[0].get_text(); g = lambda p: (re.search(p, t0) or [None, ''])[1].strip()
    meta = dict(file=g(r'檔案名稱\s*[:：]\s*(\S+)'), ver=g(r'版次編號\s*[:：]\s*(\S+)'), date=g(r'公告日期\s*[:：]\s*(.+)'), apply=g(r'(自.+?起報檢者適用)'))
    secs, qs, figs, cur, buf, hdr = [], [], {}, None, None, False
    for p in d:
        for r in rows(p):
            if r['y'] > p.rect.height - 60 and re.search(r'Page\s*\d+\s*of', r['s']): continue
            m = HEAD.match(r['s'])
            if m: buf = None; cur = int(m[4]); secs.append([cur, m[5].strip()]); hdr = True; continue
            if cur is None: continue
            m = START.match(r['s'])
            if m:  # 拿掉題號與答案欄
                n = len(m[0].replace(' ', '')); toks = []
                for t in r['t']:
                    if n and t[1] == 'c': n -= 1 if t[2].strip() else 0; continue
                    toks.append(t)
                buf = dict(s=cur, n=int(m[1]), a=m[2], l=[tidy(toks, figs)]); qs.append(buf); hdr = False; continue
            if hdr: secs[-1][1] += r['s'].strip(); continue
            if buf and (r['s'].strip() or len(r['t'])): buf['l'].append(tidy(r['t'], figs))
    out = []
    for q in qs:
        s = norm(q.pop('l')); p = [s.find(c) for c in NUM]; q['raw'] = s
        if -1 in p or p != sorted(p): q['bad'] = '選項不完整'; out.append(q); continue
        q['o'] = [s[p[i] + 1:(p[i + 1] if i < 3 else len(s))].strip() for i in range(4)]; q['o'][3] = re.sub(r'\s*。\s*$', '', q['o'][3]); q['q'] = s[:p[0]].strip(); out.append(q)
        t = TAILS.get((meta['file'], f"{q['s']}-{q['n']}"))
        if t and t[0] == '+': i = q['o'][3].index('(1)'); q['q'] += ' ' + q['o'][3][i:]; q['o'][3] = q['o'][3][:i].strip(' 。'); q['tail'] = t; continue
        if t:
            assert q['o'][3].endswith(t), (meta['file'], q['s'], q['n'], q['o'][3]); tail(q, q['o'][3][:-len(t)].strip(), t); continue
        N = r'[\d.,~～∼/%％+\-±×xX:：＋－ ]+'
        if all(re.fullmatch(N, o) for o in q['o'][:3]):  # 「①1 ②2 ③3 ④6 個月，逾期…」：最後的文字其實是題目的一部分
            m = re.match(rf'({N}?)\s*([^\d.,~～∼/%％+\-±×:：＋－ √].*)$', q['o'][3])
            if m and m[1].strip() and m[2][0] not in '{X': tail(q, m[1].strip(), m[2].strip())
    K = r'\{\{(\w+)\}\}'
    for q in out:
        if 'o' not in q: continue
        if '<sup>mm</sup>' in ''.join(q['o']): q['o'] = [re.sub(r'<sup>mm</sup>|\s*' + K, ' mm', o) for o in q['o']]  # 180001A14 1-142：單位排成上標、其中一個還是圖
        ks = re.findall(K, ''.join(q['o']))
        if len(ks) == 1 and not any(figs[k][2] > 2.6 for k in re.findall(K, q['q'])) and figs[ks[0]][2] > 2 and '{{%s}}' % ks[0] not in q['o']:  # 題目的圖因為排版落在選項中間：移回題目
            q['o'] = [norm([re.sub(r'\s*' + K + r'\s*', '', o)]) for o in q['o']]; q['q'] += '{{%s}}' % ks[0]
        big = [k for k in re.findall(K, q['q']) if figs[k][2] > 2.6 and '『{{%s}}' % k not in q['q']]
        if len(big) > 1 and not re.search(r'\}\}\s*\{\{', q['q']): continue  # 「俯視圖為〔圖〕，正視圖為〔圖〕」要留在原位
        for k in big: q['q'] = re.sub(r'\s*\{\{%s\}\}\s*' % k, '', q['q'], count=1)  # 大張的圖移到題目最後；公式、符號留在原位
        q['q'] += ''.join('{{%s}}' % k for k in big)
    return meta, secs, out, figs
