#!/usr/bin/env python3
"""產生 AI 解析用的現行法規清單：oshb/lawcheck.js、hazard-worker/src/lawcheck.js（兩份相同），
以及解析下方顯示的條文原文：lawtext/<代碼>.json、lawtext/index.js（法規＝Worker 的 EXPL_LAWS 清單）。

資料：github.com/kong0107/mojLawSplitJSON（全國法規資料庫開放資料，每週更新）。
  python3 -B tools/lawcheck/build.py            # 重新下載並產生
  python3 -B tools/lawcheck/build.py --tpl      # 只換程式（tpl.js），法規清單沿用現有的
修法後（尤其新增條號、法規改名）重跑一次；沒重跑的話，新條號會被當成不存在而不顯示條號，法規名稱還在。
"""
import hashlib, json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
OUT = [ROOT / 'oshb/lawcheck.js', ROOT / 'hazard-worker/src/lawcheck.js']
SRC = pathlib.Path('/tmp/mojlaw')
URL = 'https://github.com/kong0107/mojLawSplitJSON.git'
# 勞動、環保、消防、營建、能源、輻射、工業與電業、商品檢驗、水利、公路、食品、防疫：全收；其他部會只收法律、條例和施行細則
FULL = ('N', 'O0020', 'O0030', 'O0040', 'O0050', 'O0060', 'O0070', 'O0080', 'O0090', 'O0100', 'O0110', 'O0120', 'O0130', 'D0070', 'D0120', 'J0130', 'J0160', 'J0030', 'J0100', 'J0110', 'K0040', 'L0040', 'L0050', 'J0070')
EXTRA = {'碳費收費辦法', '工程施工查核小組作業辦法', '建築物室內裝修管理辦法'}   # 其他站會引用、上面規則沒收到的
SKIP = re.compile(r'組織|編制|處務|辦事細則|基金|獎章|獎勵|補助|貸款|會議規則|設置辦法$|委員會|收費|員工|聘用|人事')
# 不在全國法規資料庫、但職安署確有發布的指引
GUIDE = ['人因性危害預防計畫指引', '異常工作負荷促發疾病預防指引', '執行職務遭受不法侵害預防指引', '工作場所母性健康保護技術指引', '臺灣職業安全衛生管理系統指引']
ALIAS = {
    '職安法': '職業安全衛生法', '職安法施行細則': '職業安全衛生法施行細則', '設施規則': '職業安全衛生設施規則', '職安設施規則': '職業安全衛生設施規則', '營造標準': '營造安全衛生設施標準', '勞基法': '勞動基準法',
    '特化標準': '特定化學物質危害預防標準', '有機規則': '有機溶劑中毒預防規則', '容許暴露標準': '勞工作業場所容許暴露標準', '危害通識規則': '危害性化學品標示及通識規則', '作業環境監測實施辦法': '勞工作業環境監測實施辦法',
    '災保法': '勞工職業災害保險及保護法', '職災保險法': '勞工職業災害保險及保護法', '勞保條例': '勞工保險條例', '就保法': '就業保險法', '性工法': '性別平等工作法', '個資法': '個人資料保護法', '毒管法': '毒性及關注化學物質管理法',
    '空污法': '空氣污染防制法', '水污法': '水污染防治法', '廢清法': '廢棄物清理法', '環評法': '環境影響評估法', '氣候法': '氣候變遷因應法', '刑法': '中華民國刑法', '憲法': '中華民國憲法',
    '勞檢法': '勞動檢查法', '教育訓練規則': '職業安全衛生教育訓練規則', '職安衛管理辦法': '職業安全衛生管理辦法', '通識規則': '危害性化學品標示及通識規則', '健康保護規則': '勞工健康保護規則',
}


def git(*a, **k):
    return subprocess.run(['git', '-c', 'gc.auto=0', '-C', str(SRC), *a], check=True, text=True, capture_output=True, **k).stdout


def base(n):
    """同名法規資料庫會加註「最低工資法（112.12.27制定）」，拿掉括號才是大家寫的名稱（已廢止的那一部之後會濾掉）"""
    return re.sub(r'（(?:新|舊)?[\s\d.]+(?:制定|訂定|發布|公布)）$', '', n)


def want(x):
    n, p = base(x['name']), x['PCode']
    if n in EXTRA:
        return True
    if SKIP.search(n):
        return False
    return p.startswith(FULL) or bool(re.search(r'((?<!辦)法|條例|(?<!辦)法施行細則|條例施行細則)$', n)) and len(n) <= 22


def load():
    if not (SRC / '.git').exists():
        subprocess.run(['git', 'clone', '-q', '--depth', '1', '--filter=blob:none', '--no-checkout', URL, str(SRC)], check=True)
    git('checkout', 'HEAD', '--', 'index.json')
    idx = [x for x in json.load(open(SRC / 'index.json', encoding='utf-8-sig')) if want(x)]
    tree = dict(reversed(l.split(' ', 2)[2].split('\t')) for l in git('ls-tree', '-r', 'HEAD', 'FalVMingLing').splitlines())
    paths = [f"FalVMingLing/{x['PCode']}.json" for x in idx]
    git('-c', 'fetch.negotiationAlgorithm=noop', 'fetch', '-q', 'origin', '--no-tags', '--no-write-fetch-head', '--filter=blob:none', '--stdin', input='\n'.join(tree[p] for p in paths))
    git('checkout', 'HEAD', '--pathspec-from-file=-', input='\n'.join(paths))
    rows = [(base(x['name']), x['PCode'], json.load(open(SRC / p, encoding='utf-8-sig'))) for x, p in zip(idx, paths)]
    dead = lambda j: bool(str(j.get('廢止註記') or '').strip())
    rows.sort(key=lambda r: not dead(r[2]))   # 同名時現行的排後面，蓋過已廢止的
    return [(n, j) for n, _, j in rows], git('log', '-1', '--format=%cs').strip(), {n: pc for n, pc, _ in rows}


def arts(j):
    mx, sub, dele = 0, [], []
    for a in j.get('法規內容') or []:
        m = re.search(r'(\d+)(?:-(\d+))?', a.get('條號') or '')
        if not m:
            continue
        k = m[1] + ('-' + m[2] if m[2] else '')
        gone = re.fullmatch(r'\s*[（(]?刪除[）)]?\s*', a.get('條文內容') or '')
        if not m[2]:
            mx = max(mx, int(m[1]))
            if gone:
                dele.append(k)
        elif not gone:
            sub.append(k)
    return f"{mx};{','.join(sub)};{','.join(dele)}".rstrip(';') if mx else ''


def roc(d):
    d = str(d or '')
    return f'{int(d[:4]) - 1911}/{int(d[4:6])}/{int(d[6:8])}' if re.fullmatch(r'\d{8}', d) else ''


def texts(rows, date, pcode):
    """條文原文：一部法規一個檔，網頁看到哪一部才載入"""
    out, by, idx = ROOT / 'lawtext', dict(rows), {}
    rd = lambda f: (ROOT / f).read_text(encoding='utf-8')
    names = re.search(r'EXPL_LAWS = "([^"]+)"', rd('hazard-worker/src/index.js'))[1].split('、')
    law, pe = rd('tutor/law.js'), rd('pe/index.html')   # 其他站的法規卡、技師與甲級的法規版本表
    names += re.findall(r"\['([^']+)', \[", law[law.index('const LAWS'):law.index('const map')])
    names += re.findall(r"^  \['([^']+)', '\d", pe[pe.index('const LAW_VER'):pe.index('const LAW_NOTE')], re.M)
    miss = [n for n in dict.fromkeys(names) if n not in by]
    names = [n for n in dict.fromkeys(names) if n in by and not str(by[n].get('廢止註記') or '').strip()]
    if miss:
        print('沒有條文原文（名稱不在清單裡）：', '、'.join(miss))
    out.mkdir(exist_ok=True)
    for f in out.glob('*.json'):
        f.unlink()
    for n in names:
        j, pc, a = by[n], pcode[n], {}
        for x in j.get('法規內容') or []:
            m = re.search(r'(\d+)(?:-(\d+))?', x.get('條號') or '')
            if m:
                a[m[0]] = re.sub(r'[ \t\u3000]*\r?\n', '\n', x.get('條文內容') or '').strip()
        idx[n] = [pc, roc(j.get('最新異動日期'))]
        o = {'n': n, 'd': idx[n][1], 'a': a}
        if str(j.get('生效日期') or '') > date.replace('-', ''):   # 有條文還沒施行（99991231＝施行日另定）
            o['e'] = [str(j.get('生效日期')), re.sub(r'\s+', '', re.sub(r'／|/', '', j.get('生效內容') or ''))]
        (out / f'{pc}.json').write_text(json.dumps(o, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    s = '/* 條文原文索引（tools/lawcheck/build.py 產生，不要直接改）：名稱 → [法規資料庫代碼, 最新修正日期] */\nwindow.LAWTEXT = ' + json.dumps({'date': date, 'laws': idx}, ensure_ascii=False, separators=(',', ':')) + ';\n'
    (out / 'index.js').write_text(s, encoding='utf-8')
    subprocess.run([sys.executable, '-B', str(ROOT / 'tools/bump.py')], check=True, stdout=subprocess.DEVNULL)   # 換版本號


def stamp(page, name, s):
    page.write_text(re.sub(re.escape(name) + r'\?v=\w+', name + '?v=' + hashlib.sha1(s.encode()).hexdigest()[:6], page.read_text(encoding='utf-8')), encoding='utf-8')


def main():
    tpl = (HERE / 'tpl.js').read_text(encoding='utf-8')
    if '--tpl' in sys.argv:
        d = json.loads(re.search(r'^  const DATA = (\{.*\});$', OUT[0].read_text(encoding='utf-8'), re.M)[1])
    else:
        rows, date, pcode = load()
        laws, old = {}, {}
        for n, j in rows:
            if str(j.get('廢止註記') or '').strip():
                continue
            laws[n] = arts(j)
        for n, j in rows:   # 沿革裡的「原名稱：○○」
            if n in laws:
                for o in re.findall(r'原名稱\s*[：:]\s*([^）)；;，。]+)', re.sub(r'\s', '', j.get('沿革內容') or '')):
                    if o not in laws and 4 <= len(o) <= 40:
                        old[o] = n
        for g in GUIDE + ['建築技術規則']:   # 建築技術規則分成四編，條號不比對
            laws[g] = ''
        for v in ALIAS.values():
            assert v in laws, v
        d = {'date': date, 'laws': laws, 'old': old}
        texts(rows, date, pcode)
    js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    s = tpl.replace('/*DATA*/', js(d)).replace('/*ALIAS*/', js(ALIAS))
    for f in OUT:
        f.write_text(s, encoding='utf-8')
    stamp(ROOT / 'oshb/index.html', 'lawcheck.js', s)   # 換掉網頁裡的版本號，手機才會抓新的
    print(f"現行法規 {len(d['laws'])} 部、舊名稱 {len(d['old'])} 個，資料日期 {d['date']}，{len(s.encode()) // 1024} KB")


main()
