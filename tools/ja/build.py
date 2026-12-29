"""甲安／甲衛術科小家教：從 pe/index.html（技師版引擎）產生 ja/index.html。
技師版程式更新後，重跑：python3 tools/ja/build.py，再跑 python3 tools/series.py（需要 qrcode 套件）
題庫在 tools/ja/data_sa.js（甲安）、data_hy.js（甲衛），請改這裡，不要直接改 ja/index.html。"""
import os, re
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
s = open(f'{R}/pe/index.html', encoding='utf-8').read()
rd = lambda f: open(f'{R}/tools/ja/{f}', encoding='utf-8').read()
def sub(a, b, n=1):
    global s
    c = s.count(a)
    if c != n: raise SystemExit(f'找不到或數量不符（{c}／{n}）：{a[:70]}')
    s = s.replace(a, b)
def cut(a, b, new):  # 從 a 開頭到 b 之前換成 new
    global s
    i = s.index(a); j = s.index(b, i); s = s[:i] + new + s[j:]

# ---- 題庫與科目 ----
cut('const ESSAY_SUBJ = {', 'const ES = (', "const ESSAY_SUBJ = {\n  sa: { cert: 'ise', n: '職業安全管理', icon: '🦺' },\n  hy: { cert: 'ohe', n: '職業衛生管理', icon: '🧪' }\n};\n")
cut('const ESSAYS = [', "if (typeof module !== 'undefined') module.exports", "const ESSAYS = [], PAPERS = [], TRENDS = [], OHE_SAF = [];\nconst FULL_YEARS = [{ year: 115, cert: 'ise', ids: [] }, { year: 115, cert: 'ohe', ids: [] }];\nconst EX = (id, subj, link, score, src, title, pts, ref) => ({ id, subj, link, score, src, title, pts, ref });\n" + rd('data_sa115.js') + rd('data_hy115.js') + rd('data_sa.js') + rd('data_hy.js') + rd('data_sa113.js') + rd('data_hy113.js') + rd('data_sa112.js') + rd('data_hy112.js') + rd('data_sa111.js') + rd('data_hy111.js') + rd('data_sa110.js') + rd('data_sa109.js') + rd('data_hy109.js'))
cut('const CERTS = {', 'const UN = ', "const CERTS = {\n  all: { n: '全部', icon: '🎓', full: '職業安全管理甲級＋職業衛生管理甲級' },\n  ise: { n: '甲安', icon: '🦺', full: '職業安全管理甲級（甲安）' },\n  ohe: { n: '甲衛', icon: '🧪', full: '職業衛生管理甲級（甲衛）' },\n  law: { n: '共同法規', icon: '⚖️', full: '職業安全衛生法規' }\n};\n")
cut('const EXAM_SUBJ = {', '\n', "const EXAM_SUBJ = { ise: ['sa'], ohe: ['hy'] };")
cut('const TOPIC_SUBJ = {', '\n', "const TOPIC_SUBJ = { sa: 'law', hy: 'hlth' };")
cut('const EXAM_SCHED = [', 'const ymd', 'const EXAM_SCHED = [];\n')
cut('const PASS_RULE = `', '\n', "const PASS_RULE = `術科測試成績以 <b>60 分</b>以上為及格；學科與術科都及格才能取得技術士證。實際規定以當年度技能檢定簡章為準。`;")
cut('const MOEX_Q = ', '\n', "const MOEX_Q = 'https://www.wdasec.gov.tw/';")
cut('function passEstHtml(cert) {', "\ndocument.addEventListener('keydown'", "function passEstHtml() { return ''; }\n")

# ---- 本機資料分開存；贊助解鎖、免費次數與老師設定和技師版共用 ----
SHARED = 'site pro tok code ai_day dev consent grade_api teacher tts_voice'.split()
s, _n = re.subn(r'\n<script>/\* 上次選甲安.*?</script>', '', s); assert _n == 1
sub("const SITE = 'pe'", "const SITE = 'ja'")
# 睡前故事的站別前綴（localStorage 與顯示名稱）；sleep.js 內有 SL_SITE === 'ja' 的分支
sub("window.SL_SITE = 'pe'", "window.SL_SITE = 'ja'")
i = s.index('<script>'); s = s[:i] + re.sub(r'\bpe_(?!(?:' + '|'.join(SHARED) + r')\b)', 'ja_', s[i:])

# ---- 114、115 年免費 ----
sub('p.year !== freeYear(p.cert)', 'p.year < 114')
s = s.replace('${freeYear(c)} 年${CERTS[c].n}', '114、115 年${CERTS[c].n}')
s = s.replace('免費版可使用：最新年度整份考卷', '免費版可使用：最近兩年整份考卷')

# ---- 批改請求註明考試 ----
sub("ref: q.ref.replace(/<br>/g, '\\n'), type: qTypeForGrade(q)", "exam: 'skillA', ref: q.ref.replace(/<br>/g, '\\n'), type: qTypeForGrade(q)", 2)

# ---- 首頁 ----
sub("['trend', '🔮 趨勢考題']]", "['one', '✍️ 單題練習']]")
sub("essaySubj = subj || null;", "if (essayView === 'trend') essayView = 'full'; essaySubj = subj || (essayView === 'one' && { ise: 'sa', ohe: 'hy' }[curCert]) || null;")
sub("<button class=\"btn ghost\" onclick=\"essayHome()\">← 所有科目</button>", "")
cut("<li>📜 <b>歷屆原題整份考</b>", '\n', "<li>📜 <b>歷屆術科整份考</b>：109～115 年甲安、甲衛共 37 份考卷（110 年目前只有甲安第 1 梯次），每份 5 題、每題 20 分，照 60 分及格線算分。</li>")
sub("收錄 ${Math.min(...ys)}～${Math.max(...ys)} 年歷屆原題＋趨勢題`", "收錄 ${[...new Set(ys)].sort().join('、')} 年術科考題`")
sub("'收錄歷屆原題＋趨勢題'", "'收錄歷屆術科考題'")
cut('跟正式考試一樣：每科一份原題考卷', '</p>', '跟正式術科一樣：一份 5 題、每題 20 分，交卷後先看解析，AI 再逐題給分，看總分有沒有達 ${PASS} 分。想先快速知道程度，可以用「⚡ 快速模式」。')
cut("if (fy) { const done", '\n', "")
s = s.replace("fy ? fy.ids.map(paperById).filter(Boolean) : ps.filter(p => p.year === y && p.cert === c)", "ps.filter(p => p.year === y && p.cert === c)")
sub("""已自動帶入考選部公告的考試日期，要改再自行調整""", """設定你要考的梯次日期，這裡會幫你倒數""")
sub("題目依考選部 ${p.year} 年試題收錄", "題目依 ${p.year} 年公告試題整理")
sub("考選部考畢試題查詢</a>。</p>", "技能檢定中心</a>。</p>")
sub("，<b>每題都要寫</b>（任一科 0 分就不及格）", "，<b>每題都要寫</b>（空白一題就少 20 分）")
sub("技師考試是六科平均，其他科也要穩住。", "再寫一份不同梯次，確認不是運氣。")
sub("正式考試每科 2 小時寫 4～5 題，每題約 25 分鐘，口說的內容要能寫成 300～600 字的分點答案", "正式術科一份寫 5 題，每題約 20 分鐘，口說的內容要能寫成分點答案")
sub("一題 20～25 分通常要寫 300～600 字", "一題 20 分要把每個小題的要點都寫到")
sub("'🏅 技師水準'", "'🏅 甲級水準'"); sub("若當年及格線下修有機會，但還不", "離 60 分不遠，但還不")

# ---- 出處與說明 ----
sub("題目依考選部公布試題收錄（表格、附圖可能以文字整理），正式內容以原卷為準。", "題目依公告試題收錄，正式內容以原卷為準。")
sub("取材自高考、地方特考、公共衛生師等相關考試，不是技師考題。", "取材自相關考試，不是甲級術科考題。")
sub("查考選部原卷", "技能檢定中心")
cut('技師考試（工業安全技師、職業衛生技師）全部為申論題', '申論題', '甲安、甲衛術科為問答與計算題；本頁題目依公告試題改寫。')
s = s.replace('考選部考畢試題查詢', '技能檢定中心')
s = s.replace('https://wwwq.moex.gov.tw/exam/wFrmExamQandASearch.aspx" target="_blank" rel="noopener">技能檢定中心', 'https://www.wdasec.gov.tw/" target="_blank" rel="noopener">技能檢定中心')  # 頁尾原卷連結也要換
sub("題目依考選部公開之考畢試題整理改寫", "題目依技能檢定中心公開之試題整理改寫")

sub("，趨勢題為依公開資訊推導之模擬題。申論題由 AI", "。問答題由 AI")
sub("；趨勢題為依公開資訊推導之模擬題，不代表實際命題", "")
sub("題目依你的錯題與弱科從歷屆題、趨勢題中挑選", "題目依你的錯題從歷屆題中挑選")
sub("，並附一題趨勢題", "")
sub("把 ${p.year} 年其他科也寫完，才能算整年六科平均是否達 ${PASS} 分：", "再寫 ${p.year} 年其他梯次，確認每份都能達 ${PASS} 分：")
sub("🔓 贊助解鎖全部年份", "🔓 贊助解鎖不限次 AI")
# 這條在 12/25 改方案制（PR #232）之後就失效了，而 sub() 一不符就中止，
# 所以 build.py 從那天起整支跑不動，ja 一直靠手動編輯維持。
# 新的文案是方案制價格（單項 100／全包 300），兩站通用、不需要改寫，故移除這條。
sub("所有歷屆年度的<b>整份原題考卷</b>（之後新增的年份也包含）", "113 年以前（持續新增）的<b>整份術科考卷</b>（114、115 年全部免費）；同一台裝置上，技師小家教也會一起解鎖")
sub("就能寫所有年度的整份考卷，快速模式也不限次數", "AI 批改、快速和行車模式就不限次數")
sub("已贊助解鎖：所有年度整份考卷、AI 批改", "已贊助解鎖：AI 批改")
sub("得分率最低的科目挑題，湊成一份 100 分的考卷，每科最多 2 題", "得分率最低的題目挑起，湊成一份 100 分的考卷")
sub("或選一個科目開始寫申論；每科都有歷屆整份考卷和單題練習。", "或點下面開始寫單題。")

sub("set.filter(x => x.subj === q.subj).length < 2", "true"); sub("min: best.length * 25", "min: best.length * 20")

i = s.index('function quickStart('); i = s.index('for (const s of subs) {', i); s = s[:i] + 'for (const s of Array(QUICK_N).fill(subs[0])) {' + s[i + len('for (const s of subs) {'):]

# ---- 共通用詞（由長到短） ----
h = s.index('const CERTS = {'); d0 = s.index("const ESSAYS = [], PAPERS"); d1 = s.index("if (typeof module !== 'undefined')", d0)
def words(t):
    for a, b in [('工業安全技師、職業衛生技師（專技高考）', '職業安全管理甲級、職業衛生管理甲級（甲安、甲衛）'), ('工業安全技師／職業衛生技師</b>（專技高考）', '甲安／甲衛</b>術科'),
                 ('考選部・專技高考技師考試', '技能檢定中心'), ('https://wwwc.moex.gov.tw/', 'https://www.wdasec.gov.tw/'),
                 ('工業安全技師＋職業衛生技師', '職業安全管理甲級＋職業衛生管理甲級'), ('工業安全技師／職業衛生技師', '甲安／甲衛術科'),
                 ('工安／職衛技師', '甲安／甲衛術科'), ('專技高考', '技能檢定'), ('非考選部官方標準答案</b>（考選部未公布申論題標準答案）', '非官方標準答案</b>（主管機關未公布術科標準答案）'),
                 ('技師陪考小家教', '甲級術科小家教'), ('技師小家教', '甲級術科小家教'), ('技師考試全是申論題', '甲級術科以問答題為主'), ('技師考試<b>全部是申論題</b>', '甲級術科<b>以問答題為主</b>'),
                 ('<b>技師考試全部是申論題</b>', '<b>甲級術科以問答題為主</b>'), ('技師考試是申論題', '甲級術科是問答題'), ('技師考試', '甲級術科'), ('越來越接近技師', '越來越接近及格'),
                 ('技師程度', '術科程度'), ('技師及格', '術科及格'), ('離技師多遠', '離及格多遠'), ('接近技師', '接近及格'), ('達技師及格線', '達及格線'), ('技師申論', '術科問答'), ('技師級', '甲級'),
                 ('考選部', '技能檢定中心'), ('申論題', '問答題'), ('申論', '問答')]:
        t = t.replace(a, b)
    return t
s = words(s[:d0]) + s[d0:d1] + words(s[d1:])
s = s.replace('執業職業衛生技師', '執業職業衛生技師')

# ---- 頁首 ----
def meta(p, v):
    global s
    s, n = re.subn(r'(<meta (?:name|property)="' + re.escape(p) + r'" content=")[^"]*(")', lambda m: m[1] + v + m[2], s)
    if n != 1: raise SystemExit('meta ' + p)
meta('description', '職業安全管理甲級（甲安）、職業衛生管理甲級（甲衛）術科免費陪考：109～115 年術科考題、評分要點與解析，寫完 AI 逐點批改，另有計算題、法規數值卡與行車模式。')
meta('og:title', '甲安／甲衛術科 AI 陪考小家教')
meta('og:description', '術科問答寫完，先看解析，AI 再逐點給分，告訴你漏了哪些要點。109～115 年甲安、甲衛術科共 185 題，通勤也能用聽的、用講的練。')
meta('og:url', 'https://o4444.github.io/pingan/ja/')
meta('og:image', 'https://o4444.github.io/pingan/ja/og.jpg?v=2')
meta('og:image:alt', '申論寫完誰幫你改？AI 逐點批改，甲安、甲衛術科也能練')
s = re.sub(r'<title>[^<]*</title>', '<title>甲安／甲衛術科 AI 陪考小家教</title>', s, count=1)
s = s.replace('https://o4444.github.io/pingan/pe/', 'https://o4444.github.io/pingan/ja/').replace('copyright.html', '../pe/copyright.html').replace('../pe/../pe/', '../pe/')
os.makedirs(f'{R}/ja', exist_ok=True)
s = s.replace('href="privacy.html"', 'href="../pe/privacy.html"')  # ja 資料夾沒有隱私權政策頁，連到技師版那份
open(f'{R}/ja/index.html', 'w', encoding='utf-8').write(s)
print('ok', round(len(s.encode()) / 1e6, 2), 'MB')
