#!/usr/bin/env python3
"""共用 JS 改了之後跑這支：把各頁 <script src> 的版本號換成檔案內容的雜湊。

沒有版本號的話，瀏覽器和已加到主畫面的 PWA 會一直用上次存的舊檔，
改了職涯地圖（cmap.js）或同步（sync.js）使用者也看不到。
用內容雜湊當版本：檔案沒變版本就不變，不會害大家重抓。
"""
import hashlib, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHARED = ['cmap.js', 'sync.js', 'track.js', 'fb.js', 'plan.js', 'tts.js', 'pack.js', 'cxg.js', 'fml.js', 'pad.js', 'pick.js', 'lawref.js', 'lawtext/index.js']

def h6(p):
    return hashlib.sha1(p.read_bytes()).hexdigest()[:6]

ver = {}
for name in SHARED:
    f = ROOT / name
    if f.exists():
        ver[name] = h6(f)

pages = [ROOT / 'index.html'] + sorted(ROOT.glob('*/index.html')) + sorted(ROOT.glob('*/*.html'))
seen, changed = set(), []
for page in pages:
    if page in seen or 'node_modules' in str(page):
        continue
    seen.add(page)
    s = old = page.read_text(encoding='utf-8')
    for name, v in ver.items():
        # src="cmap.js"、src="../cmap.js?v=abc123" 都換成現在的雜湊
        s = re.sub(r'(src="(?:\.\./)?' + re.escape(name) + r')(?:\?v=[^"]*)?"', r'\1?v=' + v + '"', s)
    if s != old:
        page.write_text(s, encoding='utf-8')
        changed.append(str(page.relative_to(ROOT)))

# Service Worker 的快取名也跟著共用檔一起變，舊快取才會被清掉
sw = ROOT / 'tutor' / 'sw-base.js'
if sw.exists():
    allv = hashlib.sha1(''.join(sorted(ver.values())).encode()).hexdigest()[:6]
    s = old = sw.read_text(encoding='utf-8')
    s = re.sub(r"const C = SITE \+ '-v[0-9a-z]+'", "const C = SITE + '-v" + allv + "'", s)
    if s != old:
        sw.write_text(s, encoding='utf-8')
        changed.append('tutor/sw-base.js')

print('版本：' + '、'.join(f'{k} {v}' for k, v in ver.items()))
print(f'更新 {len(changed)} 個檔' if changed else '沒有需要更新的檔')
