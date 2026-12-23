"""產生各站圖示（icon-192、icon-512）與分享圖 og.jpg。需要 playwright＋Chromium：python3 tools/tutor/icons.py"""
import base64, io, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright
from build import SITES, ROOT
imgs = ['data:image/webp;base64,' + base64.b64encode(open(os.path.join(ROOT, 'tutor/img', n), 'rb').read()).decode() for n in ('f-present.webp', 'm-clap.webp')]
ONLY = sys.argv[1:]  # 只重畫指定的站：python3 tools/tutor/icons.py fse fsp
F = "font-family:'Noto Sans TC','Noto Sans CJK TC',sans-serif"
def stripe(c): return f"background:repeating-linear-gradient(-45deg,{c['hi']} 0 28px,{c['ink']} 28px 56px)"
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    for s in SITES:
        if ONLY and s['key'] not in ONLY: continue
        c, d = s['c'], os.path.join(ROOT, s['key'])
        pg.set_viewport_size(dict(width=512, height=512))
        fs = 120 if len(s['short']) <= 3 else 104 if len(s['short']) == 4 else 96
        pg.set_content(f"<body style=\"margin:0;width:512px;height:512px;background:{c['ink']};{F};text-align:center;overflow:hidden\"><div style='padding-top:78px;font-weight:900;font-size:158px;line-height:1.1;color:{c['hi']}'>陪考</div><div style='font-weight:900;font-size:{fs}px;line-height:1.2;color:#fff;white-space:nowrap'>{s['short']}</div><div style='position:absolute;left:0;right:0;bottom:0;height:72px;{stripe(c)}'></div></body>")
        im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); im.save(os.path.join(d, 'icon-512.png')); im.resize((192, 192), Image.LANCZOS).save(os.path.join(d, 'icon-192.png'))
        pg.set_viewport_size(dict(width=1200, height=630)); t, l1, l2 = s['og']
        pg.set_content(f"<body style=\"margin:0;width:1200px;height:630px;background:{c['ink']};{F};color:#fff;position:relative;overflow:hidden\"><div style='height:20px;{stripe(c)}'></div><div style='position:absolute;left:70px;top:76px;width:690px'><span style='background:{c['hi']};color:{c['ink']};font-weight:900;font-size:28px;padding:8px 18px;border-radius:10px'>{s['badge']}</span><div style='font-weight:900;font-size:{72 if len(t) <= 8 else 62}px;line-height:1.25;margin-top:26px'>{t}</div><div style='font-weight:900;font-size:64px;color:{c['hi']};line-height:1.3'>陪考小家教</div><div style='font-size:28px;line-height:1.6;margin-top:18px;color:#f1f1f1'>{l1}<br>{l2}</div></div><img src='{imgs[0]}' style='position:absolute;right:185px;bottom:0;height:430px'><img src='{imgs[1]}' style='position:absolute;right:10px;bottom:0;height:530px'></body>")
        pg.wait_for_timeout(150); Image.open(io.BytesIO(pg.screenshot())).convert('RGB').save(os.path.join(d, 'og.jpg'), quality=86)
    b.close()
print('icons ok', ONLY or len(SITES))
