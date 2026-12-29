#!/usr/bin/env python3
"""檢查「公式總整理」（fml.js）：每一站每種計算題出 N 題，題目用到的公式版本是不是都列在整理頁。

用法：先在 repo 根目錄開 python3 -m http.server 8123，再跑
    python3 -B tools/fml_check.py [每種題數=200] [站名 …]
報「沒列到」就到 fml.js 的 FIX 補上那個版本；報「標題會變」就在 FIX 給固定標題 t。
"""
import sys, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
N = int(sys.argv[1]) if len(sys.argv) > 1 else 200
SITES = sys.argv[2:] or [p.parent.name for p in sorted(ROOT.glob('*/index.html')) if 'fml.js' in p.read_text(encoding='utf-8')]
JS = r'''(n) => { if (!window.PinganFml) return null; const nz = (s) => s.replace(/\s/g, ''), bad = []; let k = 0;
 // 莫耳體積換溫度、合在一行寫的三條排氣機定律，算同一條
 const same = (e) => nz(e).replace(/24\.04|22\.4(?!\d)/g, '24.45');
 for (const u of Object.values(UNITS)) for (const g of (u.gens || [])) { const x = PinganFml.item(g); if (!x) continue; k++; const L = new Set(x.v.map((v) => same(v[1]))), all = same(x.v.map((v) => v[1]).join('；')), T = new Set();
  for (let i = 0; i < n; i++) { let q; try { q = makeQuestion(g) } catch (e) { continue } const e = same(q.formula.expr); if (!L.has(e) && e !== all) { bad.push(g + ' 沒列到：' + q.formula.expr); break } T.add(q.title) }
  if (T.size > 1 && !(PinganFml.FIX[g] || {}).t) bad.push(g + ' 標題會變：' + [...T].join(' / '));
  for (const s of [x.t, ...x.v.map((v) => v[1])]) if (!s || /undefined|NaN|<|&lt;/.test(s)) bad.push(g + ' 內容怪怪的：' + s); }
 return [k, bad] }'''
with sync_playwright() as p:
    b = p.chromium.launch(); total = 0; err = 0
    for s in SITES:
        c = b.new_context(viewport={'width': 390, 'height': 844}); pg = c.new_page()
        pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith('data:') else r.abort())
        pg.goto(f'http://127.0.0.1:8123/{s}/', wait_until='load', timeout=60000); pg.wait_for_timeout(300); r = pg.evaluate(JS, N); c.close()
        if not r: print(f'== {s}：沒有載入 fml.js'); err += 1; continue
        total += r[0]; err += len(r[1]); print(f'== {s}：{r[0]} 條' + ''.join('\n  ✗ ' + x for x in r[1]))
    print(f'合計 {total} 條，問題 {err} 個'); sys.exit(1 if err else 0)
