/* 🔒 實作包付費鎖（工法圖解 method、製程圖解 psm 共用；要先載入 plan.js）
 * 使用者 2026-12-23 決定：實作包只含在全包，每個工具開放少量試看。12/25 00:00 前全部開放。
 * 用法：PinganPack.pro() 是否解鎖；box() 說明框；ask() 跳出說明；gate() 擋下列印、下載等按鈕；banner() 頁首橫幅；watch() 開通後不用重新整理。
 * 這支載不到時（例如 Artifact 版），各頁一律當成已解鎖。
 * 預覽 12/25 後、沒開通的畫面：網址加 ?pk=1225（只影響那一頁，不會存）；完整測試：localStorage.setItem('pg_sub_test','1')
 */
(function () {
  const P = window.PinganPlan, U = '../oshb/#unlock-all', G = [], PV = /[?&]pk=1225/.test(location.search);
  const pro = () => !PV && (!P || !P.pack || P.pack());
  const ev = (k) => { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'pack-' + k + location.pathname, title: '實作包付費鎖', event: true }); } catch (e) { } };
  const css = document.createElement('style');
  css.textContent = `.pk-box{border:2px dashed #f2b705;border-radius:14px;padding:16px;margin:12px 0;background:var(--hi2);color:var(--ink);font-size:15.5px;line-height:1.7}.pk-box h3{margin:0 0 6px;font-size:18px;color:#1b1f24}.pk-box p{margin:6px 0;color:#1b1f24}.pk-box small{display:block;color:#5c5333;font-size:13.5px;margin-top:6px}
.pk-box a.pk-go,.pk-d a.pk-go{display:inline-flex;align-items:center;min-height:46px;padding:0 20px;border-radius:12px;background:#1864ab;color:#fff!important;font-weight:800;text-decoration:none}.pk-box a:not(.pk-go),.pk-ban a{color:#0b4f8a!important;font-weight:700}
.pk-ban{border-radius:12px;padding:10px 14px;margin:0 0 14px;background:var(--hi2);color:var(--ink);font-size:15px;line-height:1.65;border:1px solid #f2b705}
.pk-tag{display:inline-block;border-radius:99px;padding:0 8px;font-size:12px;font-weight:800;font-style:normal;line-height:20px;background:var(--hi2);color:var(--ink);white-space:nowrap}.pk-tag.f{background:var(--okbg);color:var(--ink)}
.pk-line{border-left:4px solid #f2b705;background:var(--hi2);color:var(--ink);border-radius:8px;padding:8px 12px;margin:8px 0;font-size:14.5px}.pk-line a{color:#0b4f8a!important;font-weight:700}
.pk-d{border:0;border-radius:16px;padding:20px;max-width:min(420px,calc(100vw - 32px));background:var(--card);color:var(--ink);font:16px/1.7 "Noto Sans TC",sans-serif}.pk-d::backdrop{background:rgba(0,0,0,.55)}.pk-d h3{margin:0 0 6px;font-size:19px;color:#1b1f24}.pk-d p{margin:6px 0;color:#1b1f24}.pk-d button{min-height:46px;padding:0 18px;border-radius:12px;border:2px solid #ced4da;background:var(--card);color:#1b1f24;font:700 15px "Noto Sans TC",sans-serif;cursor:pointer}.pk-d .r{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.pk-box a:focus-visible,.pk-d a:focus-visible,.pk-d button:focus-visible{outline:3px solid #f08c00;outline-offset:2px}@media print{.pk-box,.pk-ban,.pk-line,.pk-d{display:none!important}}`;
  document.head.appendChild(css);
  const deal = P && P.deal && P.deal(); // 年底永久：12/31 前 300 元
  const go = (t) => `<a class="pk-go" href="${U}" data-pk="go">🔓 ${t || (deal ? '300 元永久解鎖（到 12/31 止）' : `開通全包（${(P && P.PR && P.PR.am) || 500} 元／月）`)}</a>`;
  const more = (deal ? '付一次，全部小家教和實作包永久解鎖。' : '3 個月、1 年另有優惠。') + '12/25 前贊助的創始會員自動解鎖。已經開通過？也是到開通頁，把方案帶到這台裝置。';
  const box = (t, b, f) => `<div class="pk-box"><h3>🔒 ${t}</h3>${b ? `<p>${b}</p>` : ''}${f ? `<p>${f}</p>` : ''}<p>${go()}</p><small>${more}</small></div>`;
  const line = (t) => `<div class="pk-line">🔒 ${t}　<a href="${U}" data-pk="go">開通全包 ›</a></div>`;
  function ask(t, b) {
    ev('ask');
    const d = document.createElement('dialog'); d.className = 'pk-d'; d.setAttribute('aria-label', t);
    d.innerHTML = `<h3>🔒 ${t}</h3><p>${b || '這個功能含在全包方案裡。'}</p><p style="font-size:14px;color:#495057">${more}</p><div class="r">${go()}<button type="button">先不用</button></div>`;
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('button')) d.close(); });
    d.addEventListener('close', () => d.remove());
    document.body.appendChild(d); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  document.addEventListener('click', (e) => {
    const t = e.target; if (!t || !t.closest) return;
    if (t.closest('[data-pk=go]')) { ev('go'); return; }
    if (!G.length || pro()) return;
    for (const g of G) { const b = t.closest(g.s); if (b && (!g.w || g.w(b))) { e.preventDefault(); e.stopImmediatePropagation(); ask(g.t, g.b); return; } }
  }, true);
  window.PinganPack = {
    pro, box, line, ask,
    /** 未解鎖時擋下符合選擇器的按鈕；w 是額外條件 */
    gate: (s, t, b, w) => { G.push({ s, t, b, w }); },
    /** pre：12/25 前的預告；free：之後的試看說明；已解鎖就清空 */
    banner(el, pre, free) {
      if (!el) return;
      const wait = !PV && P && P.pack && !P.on() && !P.life();
      el.innerHTML = wait ? `<div class="pk-ban">📢 ${pre}　<a href="${U}" data-pk="go">看方案 ›</a></div>` : pro() ? '' : `<div class="pk-ban">🔒 ${free}　<a href="${U}" data-pk="go">開通全包 ›</a></div>`;
    },
    /** 狀態改變（到了 12/25、在別的分頁開通）就重畫 */
    watch(cb) {
      let a = pro(), o = P && P.on ? P.on() : 0;
      const c = () => { const n = pro(), q = P && P.on ? P.on() : 0; if (n !== a || q !== o) { a = n; o = q; cb(); } };
      setInterval(c, 15000); window.addEventListener('storage', c); window.addEventListener('pageshow', c); document.addEventListener('visibilitychange', c);
    },
  };
})();
