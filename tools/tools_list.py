"""產生各頁最下面的「平安收工其他工具」清單（總站＋各工具頁共用同一份）。
新增工具或小家教時：在 FREE 或 TUTORS 加一行，再執行 python3 tools/tools_list.py
（重複執行結果一樣；各頁不會列出自己）
2026-12-23 使用者：「這些可以再簡化嗎？不然畫面太長了」→ 預設收合成幾行，點開才列出；價格只在小家教標題寫一次。"""
import glob, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FULL = 'https://o4444.github.io/pingan/'
OFFLINE = {'method', 'psm', 'sbia', 'size'}  # 這幾頁會被存成單檔離線看，連結要用完整網址
# （資料夾, 圖示, 名稱, 一句說明）；平安收工本身在根目錄，資料夾留空
FREE = [
    ('', '🦺', '平安收工', '當一天工安的模擬遊戲'),
    ('sbia', '🗣️', '工地溝通對戰', '像寶可夢一樣練習跟師傅溝通'),
    ('cases', '🎬', '職災案例宣導庫', '晨會投影、講師講義'),
    ('method', '🏗️', '營造施工工法圖解', '新人看懂工法與危害'),
    ('size', '📏', '營造職安尺寸圖解', '護欄、施工架數字一張圖'),
    ('psm', '🏭', '化工製程安全圖解', '新人看懂製程危害與評估'),
    ('hazard', '🔍', '全員找找看', '拍照找危害'),
    ('career', '🧭', '工安入門建議', '適合哪種工安'),
    ('f25', '🩺', 'F25 白卡預審', '體檢報告格式預審'),
    ('hwri', '⚠️', '危險作業通報判斷', '116/1/1 新制・我要不要通報'),
    ('report', '📋', '危險作業申報小幫手', '帶出法定措施，填完印成 PDF'),
    ('audit', '🕵️', '今日當稽核員', '看哪裡、問什麼、寫不符合、產生報告'),
]
TUTORS = [
    ('oshb', '📗', '職安乙級（乙員）'), ('ja', '🏅', '甲安／甲衛術科'), ('pe', '🎓', '工安／職衛技師'),
    ('wem', '🧪', '作業環境監測乙級'), ('esb', '🤝', '就業服務乙級'), ('env', '🌏', '空水廢毒（環保專責）'),
    ('netzero', '🌱', '淨零碳規劃管理師'), ('bcm', '🏢', '建築工程管理（甲乙）'), ('ccm', '🌉', '營造工程管理（甲乙）'),
    ('idm', '🛋️', '室內裝修工程管理乙級'), ('smr', '👷', '營造業工地主任'), ('qcc', '📐', '品管人員（土木）'),
    ('qcm', '⚡', '品管人員（機電）'), ('fse', '🧯', '消防設備士'), ('fsp', '🚒', '消防設備師'),
('fpm', '🚨', '防火管理人'), ('isoh', '📋', 'ISO 45001 稽核員'), ('isoe', '🌿', 'ISO 14001 稽核員'), ('boss', '🦺', '職安業務主管（甲乙丙丁）'), ('phch', '🧪', '基礎物理化學（非本科）'), ('sup', '🪪', '作業主管（高壓氣體・營造・有害）'), ('pmg', '🏢', '公寓大廈管理服務人'), ('aiap', '🤖', 'AI 應用規劃師（iPAS 初級・中級）'), ('eng', '🌐', '外商職安英文（稽核・會議・報告・面試）'),
]
CSS = """<style>
#pinganTools{box-sizing:border-box;max-width:560px;margin:28px auto 0;padding:2px 14px;border-radius:14px;background:#fff;border:1px solid #d8dee6;box-shadow:0 2px 10px rgba(0,0,0,.08);font-family:system-ui,-apple-system,"Noto Sans TC","Microsoft JhengHei",sans-serif;color:#1f2933;line-height:1.4;position:relative;z-index:1;clear:both;text-align:left}
#pinganTools details{margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none}
#pinganTools .ptl-r{box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;min-height:50px;margin:0;padding:6px 2px;border:0;background:none;color:#1f2933!important;font-size:15px;font-weight:700;text-decoration:none;cursor:pointer;list-style:none}
#pinganTools .ptl-r::-webkit-details-marker{display:none}
#pinganTools .ptl-r::before{content:none}
#pinganTools .ptl-r::after{content:"";flex:0 0 auto;width:8px;height:8px;margin:0 4px;border:solid #7b8794;border-width:0 2px 2px 0;transform:rotate(-45deg)}
#pinganTools details>.ptl-r::after{transform:translateY(-2px) rotate(45deg)}
#pinganTools details[open]>.ptl-r::after{transform:translateY(2px) rotate(-135deg)}
#pinganTools .ptl-l{border-top:1px solid #e4e7eb}
#pinganTools .ptl-i{font-size:19px;flex:0 0 auto}
#pinganTools .ptl-n{flex:1 1 auto;min-width:0}
#pinganTools .ptl-d{font-size:12px;font-weight:400;color:#52606d;display:block}
#pinganTools .ptl-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:0 0 12px}
#pinganTools .ptl-g a{display:flex;gap:6px;align-items:center;min-height:44px;padding:4px 8px;border:1px solid #e4e7eb;border-radius:10px;text-decoration:none;color:#1f2933!important;background:#f8f9fa;font-size:14px;font-weight:700}
#pinganTools .ptl-g a:hover{border-color:#d9480f;background:#fff4e6}
@media (max-width:360px){#pinganTools .ptl-g{grid-template-columns:1fr}}
@media (max-width:600px){#pinganTools{margin:20px 12px 0}}
@media print{#pinganTools{display:none!important}}
</style>"""
JS = """<script>/* pingan-gc-tools：統計其他工具與贊助點擊 */
(function(){try{var c=document.getElementById("pinganTools");if(!c)return;c.addEventListener("click",function(e){var a=e.target.closest("a");if(!a)return;try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:(a.dataset.k||"tool")+location.pathname,title:a.dataset.k==="sponsor"?"贊助點擊":"其他工具點擊",event:true})}catch(x){}})}catch(e){}})();
</script>"""
START, END = '<!-- pingan-tools start -->', '<!-- pingan-tools end -->'

def block(me):
    base = FULL if me in OFFLINE else ('' if not me else '../')
    def url(k): return base + (k + '/' if k else '')
    def text(n, d): return f'<span class="ptl-n">{n}' + (f'<span class="ptl-d">{d}</span>' if d else '') + '</span>'
    def card(k, i, n, d=''): return f'<a href="{url(k)}" data-k="tool-{k or "game"}"><span class="ptl-i">{i}</span>{text(n, d)}</a>'
    def fold(i, n, d, cards, cls='', op=''):
        return f'<details{cls}{op}><summary class="ptl-r"><span class="ptl-i">{i}</span>{text(n, d)}</summary><div class="ptl-g">{"".join(cards)}</div></details>'
    free = [card(*x) for x in FREE if x[0] != me]
    tut = [card(*x) for x in TUTORS if x[0] != me]
    h = fold('🧰', f'工安工具 {len(free)} 個', '' if not me else '模擬遊戲、職災案例、工法圖解…', free, op='' if me else ' open')  # 總站沒有別的入口，免費工具維持展開
    h += fold('📚', f'陪考小家教 {len(tut)} 種證照', '每天免費練；單項 200 元／月、考試季 300 元／90 天、全包 500 元／月', tut, ' class="ptl-l"')
    if me != 'jarvis':
        h += f'<a class="ptl-r ptl-l" href="{url("jarvis")}" data-k="tool-jarvis"><span class="ptl-i">🛡️</span>{text("賈維斯-ESH 環安衛管理系統（試用中）", "")}</a>'
    h += f'<a class="ptl-r ptl-l" href="https://portaly.cc/o4444/support" target="_blank" rel="noopener noreferrer sponsored" data-k="sponsor"><span class="ptl-i">☕</span>{text("覺得好用？贊助支持作者", "")}</a>'
    return (f'{START}\n<!-- 這一塊由 tools/tools_list.py 產生，要改請改那支再執行 -->\n{CSS}\n'
            f'<div id="pinganTools" role="navigation" aria-label="平安收工其他工具">{h}</div>\n{JS}\n{END}')

for k, *_ in FREE + TUTORS + [('jarvis',)]:
    if not os.path.exists(os.path.join(ROOT, k, 'index.html')): raise SystemExit(f'{k}：資料夾不存在')
for p in [os.path.join(ROOT, 'index.html')] + sorted(glob.glob(os.path.join(ROOT, '*', 'index.html'))):
    s = open(p, encoding='utf-8', newline='').read()
    if 'id="pinganTools"' not in s: continue
    me = '' if os.path.dirname(p) == ROOT else os.path.basename(os.path.dirname(p))
    if s.count(START) != 1 or s.count(END) != 1: raise SystemExit(f'{me or "總站"}：清單區塊不是剛好一份，先看一下再改')
    b = block(me)
    t = s[:s.index(START)] + b + s[s.index(END) + len(END):]
    if t != s: open(p, 'w', encoding='utf-8', newline='').write(t)
    print('更新' if t != s else '不變', me or '總站', b.count('<a '), '個連結')
