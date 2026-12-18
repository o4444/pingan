"""陪考小家教全系列互連區塊：在每個家教頁底部插入「其他陪考小家教」小按鈕（並列、不放 QR code）。
新增家教時，在 TUTORS 加一行，再執行：python3 tools/series.py
重複執行會更新區塊，不會重複插入。"""
import os, re

BASE = 'https://o4444.github.io/pingan/'
TUTORS = [
    ('oshb', '🦺', '職安乙級', '職業安全衛生管理員'),
    ('esb', '🤝', '就服乙級', '就業服務乙級技術士'),
    ('netzero', '🌱', '淨零碳規劃管理師', '經濟部 iPAS'),
    ('env', '🌏', '空水廢毒', '環保專責證照'),
    ('ja', '🏅', '甲安／甲衛術科', '職業安全・衛生管理甲級'),
    ('wem', '🔬', '作業環境監測乙級', '化學性／物理性因子'),
    ('pe', '🎓', '工安／職衛技師', '專技高考 工業安全・職業衛生'),
]
START, END = '<!--SERIES-START-->', '<!--SERIES-END-->'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

CSS = """<style>
.series{max-width:960px;margin:8px auto 120px;padding:0 16px;font-family:inherit}
.series h2{font-size:16px;margin:0 0 8px}
.series .sg{display:flex;flex-wrap:wrap;gap:8px}
.series a.sc2{display:inline-flex;gap:6px;align-items:center;text-decoration:none;color:#14202b;background:#fff;border:2px solid #d9dee6;border-radius:999px;padding:6px 14px;font-size:14px;font-weight:700;white-space:nowrap}
.series a.sc2:hover{border-color:#14202b}
</style>"""

def block(cur):
    chips = ''.join(f'<a class="sc2" href="../{k}/" title="{sub}">{ic} {name}</a>' for k, ic, name, sub in TUTORS if k != cur)
    extra = ''
    if cur == 'pe':
        extra = '<h2 style="margin-top:14px">🧰 技師實務工具・延伸學習</h2><div class="sg">' + ''.join(f'<a class="sc2" href="../{k}/" title="{sub}">{name}</a>' for k, name, sub in PE_TOOLS) + '</div>'
    return f'{START}\n{CSS}\n<section class="series" aria-label="陪考小家教全系列"><h2>📚 陪考小家教・全系列　<small style="font-weight:400;color:#5b6675;font-size:13px">陪你一路考到證照</small></h2><div class="sg">{chips}</div>{extra}</section>\n{END}'

# pe（技師）另外加「技師實務工具」一列
PE_TOOLS = [('sbia', '💬 工地溝通對戰', '現場溝通對話遊戲（SBIA）'), ('method', '🏗️ 營造施工工法圖解', '工法流程與危害重點'), ('psm', '⚗️ 化工製程安全圖解', '製程危害與 PSM 管理'), ('cases', '🎬 職災案例影片庫', '依災害類型、作業、法條查案例'), ('hazard', '🔍 全員找找看', '拍照 AI 危害辨識')]
SKIP = set()
for k, *_ in TUTORS:
    if k in SKIP: continue
    p = os.path.join(ROOT, k, 'index.html')
    s = open(p, encoding='utf-8').read()
    b = block(k)
    if START in s:
        s = re.sub(re.escape(START) + r'.*?' + re.escape(END), lambda _: b, s, flags=re.S)
    else:
        if s.count('<main id="app"></main>') != 1: raise SystemExit(f'{k}: 找不到 <main id="app">')
        s = s.replace('<main id="app"></main>', '<main id="app"></main>\n' + b, 1)
    open(p, 'w', encoding='utf-8').write(s)
    print('ok', k)
