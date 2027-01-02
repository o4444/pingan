/* ✋ 先選、再按「確定」才對答案（全系列共用；職安乙級 oshb 自己有一份，不載入這支）
 * 以前點了就判分，手機誤觸會直接記成錯題。現在第一次點只是選起來，可以改；按「確定」或再點同一個選項才判分。
 * 想快的人可以勾「點了就對答案」（localStorage pk_quick，全系列共用）。
 * 作法：在點擊送到選項之前先攔下來，所以各站的 answer(i)、ttPick(i) 都不用改；複選、模擬考、行車、認真工作不受影響。 */
(function () {
  const RE = /^\s*(?:answer|ttPick)\(\d+\)\s*;?\s*$/, app = () => document.getElementById('app');
  const quick = () => { try { return localStorage.getItem('pk_quick') === '1'; } catch (e) { return false; } };
  const TX = { zh: ['確定', '點了就對答案（不用按確定）'], en: ['Confirm', 'Check my answer as soon as I tap'], tl: ['Kumpirmahin', 'Suriin agad kapag pinindot'], id: ['Konfirmasi', 'Langsung periksa saat diketuk'], vi: ['Xác nhận', 'Kiểm tra ngay khi chạm'], th: ['ยืนยัน', 'ตรวจคำตอบทันทีเมื่อแตะ'] };
  const t = (i) => (TX[typeof LANG === 'string' ? LANG : 'zh'] || TX.zh)[i];
  const ev = (p, n) => { try { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: p, title: n, event: true }); } catch (e) { } };
  const opts = () => { const a = app(); return !a || a.querySelector('[onclick^="TT.check"]') ? [] : [...a.querySelectorAll('.opts .opt')].filter((b) => !b.disabled && RE.test(b.getAttribute('onclick') || '')); };   // 有「送出答案」＝複選，原本就要按
  let pass = false;
  const sel = () => opts().find((b) => b.classList.contains('pk-sel'));
  function choose(b) { opts().forEach((x) => { x.classList.toggle('pk-sel', x === b); x.setAttribute('aria-pressed', x === b); }); const k = document.querySelector('.pkok'); if (k) k.disabled = false; }
  function go(b) { b = b || sel(); if (!b) return; pass = true; try { b.click(); } finally { pass = false; } sync(); }
  function sync() {
    const a = app(); if (!a) return; const o = opts(), bar = a.querySelector('.pkbar');
    if (!o.length) { if (bar) { bar.remove(); const q = a.querySelector('.pkq'); if (q) q.remove(); } return; }
    if (bar) return;
    const box = o[0].closest('.opts'), d = document.createElement('div'), q = document.createElement('label'); d.className = 'pkbar'; q.className = 'pkq';
    d.innerHTML = `<button type="button" class="btn pri pkok"${sel() ? '' : ' disabled'}>${t(0)}</button>`; d.firstChild.onclick = () => go(); d.hidden = quick();
    q.innerHTML = `<input type="checkbox"${quick() ? ' checked' : ''}> ⚡ ${t(1)}`;
    q.firstChild.onchange = function () { try { localStorage.setItem('pk_quick', this.checked ? '1' : '0'); } catch (e) { } d.hidden = this.checked; ev('quick-' + (this.checked ? 'on' : 'off'), '點了就對答案'); };
    box.after(d, q);
  }
  document.addEventListener('click', (e) => {
    if (pass || quick() || !e.target.closest) return; const b = e.target.closest('.opt'); if (!b || !opts().includes(b) || b.classList.contains('pk-sel')) return;
    e.preventDefault(); e.stopPropagation(); choose(b);
  }, true);
  window.addEventListener('keydown', (e) => {
    if (quick() || e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('input,select,textarea'))) return; const o = opts(); if (!o.length) return;
    if (e.key === 'Enter') { if (sel() && !(e.target.closest && e.target.closest('button,a,summary'))) { e.preventDefault(); e.stopImmediatePropagation(); go(); } return; }
    const i = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, a: 0, b: 1, c: 2, d: 3, e: 4 }[e.key.toLowerCase()]; if (i === undefined || !o[i]) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (o[i].classList.contains('pk-sel')) go(o[i]); else choose(o[i]);
  }, true);
  const st = document.createElement('style');
  st.textContent = '.opt.pk-sel{border-color:var(--ink,#14213d)!important;background:var(--bluebg,var(--sub,#e9effb))!important;box-shadow:inset 0 0 0 1px var(--ink,#14213d)}.pkbar{margin-top:12px}.pkbar[hidden]{display:none}.pkbar .btn{width:100%;min-height:48px;font-weight:700}.pkbar .btn:disabled{opacity:.45;cursor:default}.pkq{display:flex;align-items:center;gap:8px;font-size:14px;color:var(--ink2,var(--mute,#56607a));padding:8px 0 4px;cursor:pointer;min-height:36px}' +
    '@media(min-width:701px){.pkbar .btn{width:auto;min-width:160px}}@media(max-width:700px){.pkbar{position:sticky;bottom:0;z-index:6;background:var(--card,#fff);padding:10px 0;box-shadow:0 0 0 1px var(--card,#fff);border-top:1px solid var(--line,#dde2ec)}body:has(.tutor.min) .pkbar{padding-right:52px}}';
  (document.head || document.documentElement).appendChild(st);
  const boot = () => { const a = app(); if (!a) return; new MutationObserver(sync).observe(a, { childList: true, subtree: true }); sync(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
