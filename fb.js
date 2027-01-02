/* 小家教共用：頁面最下方「回報錯誤」→ Worker /bug → 儀表板（dash/）查看。
   自動附上：哪個小家教、目前畫面標題與前 400 字（方便找到哪一題）、網址、螢幕寬度、瀏覽器、最近的程式錯誤。 */
(() => {
  const API = 'https://pingan.mrchenshenhao.workers.dev/bug';
  const site = (location.pathname.split('/').filter(Boolean).slice(-1)[0] || '').replace(/\.html?$/, '') === 'index'
    ? location.pathname.split('/').filter(Boolean).slice(-2)[0] : (location.pathname.split('/').filter(Boolean).slice(-1)[0] || 'home');
  const ROOT = document.currentScript ? new URL('.', document.currentScript.src).href : '/pingan/';
  const errs = [];
  addEventListener('error', e => { if (errs.length < 5) errs.push(String(e.message || e.error || '').slice(0, 160) + (e.lineno ? ' @' + e.lineno : '')); });
  addEventListener('unhandledrejection', e => { if (errs.length < 5) errs.push('promise: ' + String(e.reason && e.reason.message || e.reason || '').slice(0, 160)); });
  const gc = (p, t) => { try { window.goatcounter && goatcounter.count({ path: site + '-' + p, title: t, event: true }); } catch (e) { } };
  const css = `#fbk{max-width:860px;margin:28px auto 0;padding:0 14px;font-size:14px}
#fbk>button{width:100%;font:inherit;font-weight:700;padding:11px 12px;border:2px dashed #9aa3b5;border-radius:12px;background:transparent;color:var(--mute,#5a6378);cursor:pointer}
#fbk form{border:2px solid var(--ink,#14213d);border-radius:12px;padding:12px 14px;background:var(--card,#fff);color:var(--ink,#14213d)}
#fbk h3{margin:0 0 6px;font-size:16px}#fbk p{margin:4px 0 8px;color:var(--mute,#5a6378);font-size:13px}
#fbk .k{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#fbk .k label{border:2px solid var(--line,#d5dae3);border-radius:999px;padding:4px 10px;cursor:pointer;color:var(--ink,#14213d)}
#fbk .k input{margin-right:4px}#fbk .k label:has(input:checked){border-color:var(--ink,#14213d);background:var(--hi2);color:var(--ink,#14213d)}
#fbk textarea,#fbk input[type=text]{width:100%;box-sizing:border-box;font:inherit;font-size:16px;border:2px solid var(--line,#d5dae3);border-radius:10px;padding:8px 10px;margin:4px 0;background:var(--card,#fff);color:var(--ink,#14213d)}
#fbk textarea{min-height:96px}#fbk .r{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px}
#fbk .r button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:10px 16px;cursor:pointer;background:var(--solid,#14213d);color:#fff}
#fbk .r button.g{background:transparent;color:var(--mute,#5a6378);border:2px solid #d5dae3}#fbk .m{font-weight:700}`;
  const KINDS = [['q', '題目或答案有誤'], ['ui', '畫面顯示異常'], ['fn', '功能壞掉'], ['ai', 'AI 批改不合理'], ['pay', '贊助或解鎖問題'], ['etc', '其他建議']];
  function mount() {
    if (document.getElementById('fbk')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const box = document.createElement('section'); box.id = 'fbk';
    const app = document.getElementById('app');
    (app && app.parentNode ? app.parentNode : document.body).appendChild(box);
    closed(box);
  }
  function closed(box) {
    box.innerHTML = '<button type="button">🐞 發現錯誤或題目怪怪的？回報給作者</button><p style="text-align:center;margin:4px 0 0"><a href="' + ROOT + 'privacy.html" style="display:inline-block;padding:10px;color:var(--mute,#5a6378)">隱私權政策</a></p>';
    box.firstChild.onclick = () => { open(box); gc('fb-open', '開啟錯誤回報'); };
  }
  function ctx() {
    const app = document.getElementById('app');
    const h = app && app.querySelector('h1,h2,h3');
    return { title: (h ? h.textContent : document.title).trim().slice(0, 80), text: (app ? app.innerText : '').replace(/\s+/g, ' ').trim().slice(0, 400) };
  }
  function open(box) {
    const c = ctx();
    box.innerHTML = `<form><h3>🐞 回報錯誤</h3><p>會一併送出你現在看到的畫面標題與部分文字（「${c.title.replace(/[<&]/g, '')}」），方便作者找到是哪一題。不會送出姓名或作答紀錄。</p>
<div class="k">${KINDS.map((k, i) => `<label><input type="radio" name="fbk" value="${k[0]}"${i ? '' : ' checked'}>${k[1]}</label>`).join('')}</div>
<textarea maxlength="1000" placeholder="哪裡有問題？例如：第 3 題題目只顯示一半、答案應該是 B、按了沒反應……" required></textarea>
<input type="text" maxlength="80" placeholder="聯絡方式（選填，Email 或 LINE；作者需要追問時才會聯絡）">
<div class="r"><button type="submit">送出回報</button><button type="button" class="g">取消</button><span class="m" aria-live="polite"></span></div></form>`;
    const f = box.querySelector('form'), m = box.querySelector('.m');
    box.querySelector('.g').onclick = () => closed(box);
    box.querySelector('textarea').focus();
    f.onsubmit = async e => {
      e.preventDefault();
      const text = f.querySelector('textarea').value.trim();
      if (text.length < 4) { m.textContent = '請多寫幾個字說明問題。'; return; }
      const btn = f.querySelector('button[type=submit]'); btn.disabled = true; m.style.color = ''; m.textContent = '送出中…';
      const now = ctx();
      try {
        const r = await fetch(API, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ site, kind: (f.querySelector('input[name=fbk]:checked') || {}).value || 'etc', text, contact: f.querySelector('input[type=text]').value.trim(),
            page: now.title, ctx: now.text, url: location.href.slice(0, 200), vw: innerWidth + '×' + innerHeight, ua: navigator.userAgent.slice(0, 160), err: errs.join(' | ') })
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.detail || '伺服器忙碌，請稍後再試');
        gc('fb-send', '送出錯誤回報');
        if (j.id) saveMine({ id: j.id, at: Date.now(), site, t: text.slice(0, 24) });
        box.innerHTML = '<form><h3>✅ 已收到，謝謝你！</h3><p>作者會盡快確認並修正；處理好之後，你下次打開小家教時畫面上方會通知你。</p></form>';
        setTimeout(() => closed(box), 6000);
      } catch (err) { btn.disabled = false; m.style.color = '#c0392b'; m.textContent = '送出失敗：' + (err.message || err); }
    };
  }
  // ====== 回報處理後通知：記住自己送出的回報，下次打開任何小家教時查狀態，已處理就在畫面上方告訴他 ======
  const NAMES = { oshb: '職安乙級', ja: '甲安甲衛', pe: '技師', netzero: '淨零碳', wem: '作業環境監測', env: '空水廢毒', esb: '就服乙級', bcm: '建築工程管理', ccm: '營造工程管理', idm: '室內裝修乙級', smr: '工地主任', qcc: '品管土木', qcm: '品管機電', fse: '消防設備士', fsp: '消防設備師', fpm: '防火管理人', isoh: 'ISO 45001', isoe: 'ISO 14001', gov: '公職國營', aiap: 'AI 應用規劃師', eng: '外商職安英文' };
  const MINE = 'pingan-fb-mine';
  function loadMine() { try { return JSON.parse(localStorage.getItem(MINE)) || []; } catch (e) { return []; } }
  function saveMine(x) {
    const a = loadMine().filter(o => Date.now() - o.at < 90 * 864e5); // 保留 90 天
    if (x) a.push(x);
    try { localStorage.setItem(MINE, JSON.stringify(a.slice(-20))); } catch (e) { }
  }
  async function checkFixed() {
    // seen＝已看過「已處理」通知；seen2＝已看過「評估中」通知。兩種各通知一次。
    const mine = loadMine().filter(o => !o.seen && Date.now() - o.at < 90 * 864e5);
    if (!mine.length) return;
    try {
      const r = await fetch(API + '-status?ids=' + mine.map(o => o.id).join(','), { cache: 'no-store' });
      if (!r.ok) return;
      const st = {}; ((await r.json()).list || []).forEach(x => { st[x.id] = x.st; });
      const fixed = mine.filter(o => st[o.id] === 1);
      const evalng = mine.filter(o => st[o.id] === 2 && !o.seen2);
      if (!fixed.length && !evalng.length) return;
      const all = loadMine();
      fixed.forEach(f => { const o = all.find(x => x.id === f.id); if (o) o.seen = 1; });
      evalng.forEach(f => { const o = all.find(x => x.id === f.id); if (o) o.seen2 = 1; });
      try { localStorage.setItem(MINE, JSON.stringify(all)); } catch (e) { }
      const md = d => { const x = new Date(d); return (x.getMonth() + 1) + '/' + x.getDate(); };
      const li = a => a.map(o => { const t = document.createElement('span'); t.textContent = o.t; return `${md(o.at)} ${NAMES[o.site] || ''}：「${t.innerHTML}${o.t.length >= 24 ? '…' : ''}」`; }).join('<br>');
      const show = (bg, fg, line, head, items, ev) => {
        const bar = document.createElement('div');
        bar.setAttribute('role', 'status');
        bar.style.cssText = `position:sticky;top:0;z-index:9999;background:${bg};color:${fg};border-bottom:2px solid ${line};padding:10px 40px 10px 14px;font-size:15px;line-height:1.5`;
        bar.innerHTML = head + '<br>' + li(items) + `<button aria-label="關閉" style="position:absolute;right:8px;top:6px;border:0;background:none;font-size:22px;cursor:pointer;color:${fg}">×</button>`;
        bar.querySelector('button').onclick = () => bar.remove();
        document.body.prepend(bar);
        gc(ev[0], ev[1]);
      };
      if (evalng.length) show('#fff8e1', '#7a4a00', '#f0c040', '🎁 <b>收到了，你的願望正在評估能不能做。</b>', evalng, ['fb-eval-seen', '看到回報評估中通知']);
      if (fixed.length) show('#e8f7ee', '#14532d', '#16a34a', '✅ <b>您發現的缺陷已修復，感謝您的幫忙！</b><br>如有任何問題再反應給我，謝謝你的支持。', fixed, ['fb-fixed-seen', '看到回報已處理通知']);
    } catch (e) { }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  setTimeout(checkFixed, 1500);
})();
