#!/usr/bin/env python3
"""檢查「小老師帶你按計算機」（cxg.js）：每一站、每一種計算題各出 N 題，看有沒有按法。

用法：先在 repo 根目錄開 python3 -m http.server 8123，再跑
    python3 -B tools/cxg_check.py [每種題數=60] [站名 …]
沒有按法的題型會列出步驟，通常是步驟只寫了結果、沒寫算式；補成「名稱 = 算式 = 結果」就好。
"""
import sys, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
N = int(sys.argv[1]) if len(sys.argv) > 1 else 60
SITES = sys.argv[2:] or [p.parent.name for p in sorted(ROOT.glob('*/index.html')) if 'cmap.js' in p.read_text(encoding='utf-8')]
JS = r'''(n) => { const out = {}; let gens; try { gens = [...new Set(ALLGENS)] } catch (e) { return null } try { gens = gens.concat(Object.keys(REV).map(k => k + '~rev')) } catch (e) { } if (typeof calcBox !== 'function') return null;
 for (const g of gens) { const r = { ok: 0, no: 0, loose: 0, st: 0, bad: [], L: [] };
  for (let i = 0; i < n; i++) { let q; try { q = makeQuestion(g.replace('~rev', ''), /~rev/.test(g) ? { rev: true } : undefined) } catch (e) { break } if (!q || !q.formula || !q.formula.expr || q.formula.expr === '—') break;
   const p = CXG.plan(q), a = (q.opts.find(o => o.correct) || {}).text;
   if (p) { // 按進去的數字要有來源：題目、已知條件、公式、前面算出來的；不然學員不知道哪來的
     const nn = (t) => (CXG.strip(t).replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number), src = new Set(nn([q.stem, ...q.known, q.formula.expr, q.formula.vars, q.formula.cond, q.formula.mnemonic].join(' '))); let bad = '';
     p.forEach((x) => { x.note.forEach(t => { if (!/[=＝]/.test(t) || /查表|選|取|⚠/.test(t)) nn(t).forEach(v => src.add(v)); }); nn(x.src.replace(/Ans/g, '')).forEach(v => { if (![...src].some(u => u === v || Math.abs(u / 100 - v) < 1e-9 || Math.abs(u * 1000 - v) < 1e-6 || Math.abs(u / 1000 - v) < 1e-9) && !(v <= 10 && Number.isInteger(v)) && ![24.45, 22.4, 100, 1000, 0.5, 60, 1e6, 2.71828].includes(v)) bad += ' ' + v; }); nn(x.res).forEach(v => src.add(v)); src.add(x.t.v); });
     if (bad) { r.un = (r.un || 0) + 1; r.ux = r.ux || bad + '  ｜' + q.steps.map(CXG.strip).join(' ‖ '); }
     r.ok++; r.st += p.length; if (p.some(x => x.w === 2)) { r.loose++; if (!r.lx) r.lx = p.filter(x => x.w === 2).map(x => x.src + ' → ' + x.r + ' ｜步驟寫 ' + x.res).join('；') } if (r.L.length < 1) r.L.push(p.map(x => '〔' + x.lab + '〕' + x.src + ' ⇒ ' + x.res).join(' ／ ') + '  ◎' + a) }
   else { r.no++; if (r.bad.length < 1) r.bad.push(q.steps.map(CXG.strip).join(' ‖ ') + '  ◎' + a) } }
  if (r.ok + r.no) out[g] = r } return out }'''
with sync_playwright() as p:
    b = p.chromium.launch(); T = [0, 0, 0]; show = '-v' in sys.argv
    for s in [x for x in SITES if x != '-v']:
        c = b.new_context(viewport={'width': 390, 'height': 844}); pg = c.new_page()
        pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith('data:') else r.abort())
        pg.goto(f'http://127.0.0.1:8123/{s}/', wait_until='load', timeout=60000); pg.wait_for_timeout(300)
        if not pg.evaluate("typeof CXG !== 'undefined'"): pg.add_script_tag(path=str(ROOT / 'cxg.js'))
        r = pg.evaluate(JS, N); c.close()
        if not r: continue
        full = [g for g, x in r.items() if not x['no']]; T[0] += len(r); T[1] += len(full); T[2] += sum(x['loose'] for x in r.values())
        print(f'== {s}：{len(r)} 種計算題，{len(full)} 種每題都有按法')
        for g, x in r.items():
            if x['no']: print(f"  ✗ {g} {x['no']}/{x['ok'] + x['no']}  {x['bad'][0][:420]}")
            if x.get('un'): print(f"  ? {g} 有來源不明的數字 {x['un']}/{x['ok']}：{x['ux'][:420]}")
            if show and x['L']: print(f"  ✓ {g} {x['L'][0][:600]}")
            if x['loose'] and '-v' in sys.argv: print(f"    ~ {g} 進位差 {x['loose']}/{x['ok']}：{x['lx'][:240]}")
    print(f'合計 {T[0]} 種，{T[1]} 種完整，進位差 {T[2]} 題')
