"""技能檢定中心「學科測試參考資料」PDF → 各站題庫檔。
用法：python3 tools/bank/pdf2bank.py esb <195002A18.pdf>
      python3 tools/bank/pdf2bank.py tech <069001A11.pdf> …（營造、環測：保留附圖與上下標，產生 tools/bank/out/<檔名>.json 與 tutor/fig/*.webp；
        再由 tools/tutor/build.py 的 OFF 或 wem 頁面使用。題目最後半句黏在第 4 個選項的，列在 tails.txt）
      python3 tools/bank/pdf2bank.py common            （共同科目：從 oshb/bank116.js 取 c1～c4，產生 tutor/pool/common116.js）
PDF 來源：https://owinform.wdasec.gov.tw/ （檔名＝職類 5 碼＋級別 1 甲 2 乙 3 丙＋A 學科＋版次）
每次都會檢查：題號連續、四個選項、選項不重複、沒有「以上皆…」（選項會打亂，不能收）；有問題就停下來。"""
import json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NUM = '①②③④'
CJK = r'\u3400-\u9fff'

def join(ls):
    s = ''
    for l in ls:
        l = l.strip()
        if not l: continue
        if s and re.match(r'[A-Za-z0-9(]', l) and re.search(r'[A-Za-z0-9,.)]$', s): s += ' '
        s += l
    s = re.sub(r'\s+', ' ', s)
    s = re.sub(r'(?<=[\u3000-\u9fff\uff00-\uffef]) (?=[\u3000-\u9fff\uff00-\uffef])', '', s)
    s = re.sub(rf'(?<=[{CJK}])(?=\d)|(?<=\d)(?=[{CJK}])', ' ', s)  # 數字和中文之間統一留一格（PDF 斷行處會少）
    return s.replace('｣', '」').replace('｢', '「').strip()

def parse(pdf):
    t = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True, check=True).stdout
    g = lambda p: (re.search(p, t[:1200]) or [None, ''])[1].strip()
    meta = dict(file=g(r'檔案名稱\s*[:：]\s*(\S+)'), ver=g(r'版次編號\s*[:：]\s*(\S+)'), date=g(r'公告日期\s*[:：]\s*(.+)'), apply=g(r'(自.+?起報檢者適用)'))
    secs, qs, bad, cur, buf, hdr = [], [], [], None, None, False
    for ln in t.replace('\f', '\n').split('\n'):
        m = re.match(r'\s*(\d{5})\s+(.+?)\s+(甲級|乙級|丙級|不分級|單一級?)\s+工作項目\s*(\d+)\s*[:：]\s*(.*)', ln)
        if m:
            if buf: qs.append(buf); buf = None
            cur = int(m[4]); secs.append([cur, m[5].strip()]); hdr = True; continue
        m = re.match(r'\s*(\d{1,4})\.\s*\(\s*([1-4]{1,4})\s*\)\s*(.*)', ln)
        if m and cur is not None:
            if buf: qs.append(buf)
            hdr = False; buf = dict(s=cur, n=int(m[1]), a=m[2], l=[m[3]]); continue
        if not ln.strip() or re.match(r'\s*(Page|第)?\s*\d+\s*(of|/|頁)\s*\d*\s*頁?\s*$', ln) or re.match(r'^\s*\d{1,4}\s*$', ln): continue
        if hdr: secs[-1][1] += ln.strip()
        elif buf: buf['l'].append(ln)
    if buf: qs.append(buf)
    out = []
    for q in qs:
        s = join(q['l']); p = [s.find(c) for c in NUM]; w = f"{q['s']}-{q['n']}"
        if -1 in p or p != sorted(p): bad.append((w, '選項不完整', s[:90])); continue
        o = [s[p[i] + 1:(p[i + 1] if i < 3 else len(s))].strip() for i in range(4)]; o[3] = re.sub(r'\s*。\s*$', '', o[3]); stem = s[:p[0]].strip()
        if not stem or not all(o): bad.append((w, '空白', s[:90]))
        if len(set(o)) < 4: bad.append((w, '選項重複', o))
        if any(re.search(r'以上皆|皆是$|皆非$|皆可$|以上都', x) for x in o): bad.append((w, '以上皆…', o))
        if re.search(r'[\ue000-\uf8ff\ufffd]', s): bad.append((w, '怪字', s[:90]))
        if re.search(r'如圖|下圖|附圖|右圖|左圖', stem): bad.append((w, '要看圖', stem[:60]))
        out.append(dict(s=q['s'], n=q['n'], a=q['a'], q=stem, o=o))
    for sec, _ in secs:
        ns = [q['n'] for q in qs if q['s'] == sec]
        if sorted(ns) != list(range(1, len(ns) + 1)): bad.append((sec, '題號不連續', sorted(set(range(1, max(ns) + 1)) - set(ns))[:20]))
    return meta, secs, out, bad

# ---------- 就業服務乙級：工作項目 01 題數多，依法規分到現有六個單元 ----------
def esb_unit(q):
    if q['s'] == 2: return 'recruit'
    if q['s'] == 3: return 'career'
    s = q['q']; a = s + ' '.join(q['o'])
    if re.search(r'外國|外籍|移工|外勞|仲介.*看護|海洋漁撈|聘僱許可|入國', s): return 'mig'
    if re.search(r'就業保險|失業給付|失業認定|職業災害保險|勞工保險|投保|老年給付|提早就業', s): return 'ei'
    if re.search(r'中高齡|高齡者|身心障礙|特定對象|就業促進津貼|銀髮|更生|原住民|獨力負擔|青年|照顧服務員', s): return 'equity'
    if re.search(r'勞動基準法|勞工退休金|大量解僱|勞資爭議|性別平等工作|性別工作|工會|團體協約|最低工資|基本工資|資遣|性騷擾|勞動契約|育嬰|產假|職業安全衛生', s): return 'labor'
    if not re.match(r'依就業服務法', s) and re.search(r'勞動力(?!發展署)|失業率|求供倍數|就業市場|勞動需求|勞動供給|勞動市場|人力資源調查|求職就業率|求才利用率|景氣|失業類型|摩擦性|結構性|循環性|行業標準|行業別|職業標準分類', s): return 'market'
    return 'job'

def w(path, head, var, data):
    with open(os.path.join(ROOT, path), 'w', encoding='utf-8') as f:
        f.write(head + f'window.{var} = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('寫入', path, os.path.getsize(os.path.join(ROOT, path)) // 1024, 'KB')
NOTE = '// 依著作權法第 9 條，依法令舉行之各類考試試題不受著作權保護；答案以技能檢定中心公告為準。由 tools/bank/pdf2bank.py 產生，不要直接改。\n'

def tech(pdfs):
    import html, layout
    fig = os.path.join(ROOT, 'tutor/fig'); out_ = os.path.join(ROOT, 'tools/bank/out'); os.makedirs(fig, exist_ok=True); os.makedirs(out_, exist_ok=True)
    z = lambda s: re.sub(r'[\s。]', '', html.unescape(re.sub(r'\{\{\w+\}\}|</?su[pb]>', '', s))).replace('｣', '」').replace('｢', '「')
    for pdf in pdfs:
        meta, secs, qs, figs = layout.parse(pdf); A = {(q['s'], q['n']): q for q in qs}; _, _, plain, _ = parse(pdf)
        # 用另一套抽字工具（pdftotext）的結果逐題對照：題數、答案、文字、順序都要一樣
        assert len(A) == len(plain) == len(qs)
        for b in plain: a = A[b['s'], b['n']]; assert a['a'] == b['a'] and z(a['raw']) == z(b['q'] + ''.join(NUM[i] + b['o'][i] for i in range(4))), (meta['file'], b['s'], b['n'])
        for s, _ in secs: ns = [q['n'] for q in qs if q['s'] == s]; assert ns == list(range(1, len(ns) + 1)), (meta['file'], s, '題號不連續')
        ref = lambda t: re.sub(r'\{\{(\w+)\}\}', lambda m: '{{%s:%s:%s}}' % (m[1], figs[m[1]][1], figs[m[1]][2]), t)
        rows, skip = [], []
        for q in qs:
            if len(set(q['o'])) < 4 or '本題刪題' in q['q']: skip.append(f"{q['s']}-{q['n']}"); continue  # 官方已刪的題；官方選項重複，打亂後會有兩個一樣的
            assert q['q'] and all(q['o']); rows.append([f"{q['s']}-{q['n']}", q['a'], ref(q['q']), *map(ref, q['o'])])
        for k in sorted(set(re.findall(r'\{\{(\w+):', json.dumps(rows)))): figs[k][0].save(os.path.join(fig, k + '.webp'), 'WEBP', lossless=True, method=6)
        json.dump(dict(meta=meta, secs=secs, skip=skip, q=rows), open(os.path.join(out_, meta['file'] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
        print(meta['file'], meta['ver'], meta['apply'], len(rows), '題，複選', sum(len(r[1]) > 1 for r in rows), '，有圖', sum('{{' in ''.join(r) for r in rows), '，沒收', skip)

if __name__ == '__main__':
    what = sys.argv[1]
    if what == 'common':
        B = json.loads(re.search(r'window\.BANK116\s*=\s*(\{.*\})', open(os.path.join(ROOT, 'oshb/bank116.js'), encoding='utf-8').read(), re.S)[1])
        q = [r[:7] for r in B['q'] if r[0][0] == 'c' and not any(re.search(r'以上皆|皆是|皆非|以上都', x) for x in r[3:7])]
        w('tutor/pool/common116.js', '// 技能檢定共同科目 90006～90009（116 年 1 月 1 日起報檢者適用）。欄位：[編號, 答案, 題目, 選項1～4]\n' + NOTE, 'COMMON116', q); print(len(q), '題'); sys.exit()
    if what == 'tech': tech(sys.argv[2:]); sys.exit()
    meta, secs, out, bad = parse(sys.argv[2]); print(meta)
    for s, n in secs: print('  項目', s, n, sum(q['s'] == s for q in out), '題，複選', sum(q['s'] == s and len(q['a']) > 1 for q in out))
    if bad: print('有問題，先處理：'); [print('  ', b) for b in bad]; sys.exit(1)
    unit = dict(esb=esb_unit)[what]
    rows = [[f"{q['s']}-{q['n']}", q['a'], q['q'], *q['o'], unit(q)] for q in out]
    c = {}
    for r in rows: c[r[7]] = c.get(r[7], 0) + 1
    print('  分到單元', c)
    w(f'{what}/bank.js', f"// 技能檢定中心學科測試參考資料 {meta['file']}（{meta['ver']}，{meta['date']}公告，{meta['apply']}）。\n// 欄位：[工作項目-題號, 答案, 題目, 選項1～4, 單元]\n" + NOTE, 'BANK_OFF', dict(meta=dict(meta, secs=secs), q=rows))
