/* 陪考小家教・外商英文（eng）專用：題庫登記＋英文音檔播放。
 * 在 tutor/pool/eng.js（資料，由 tools/eng/build.py 產生）之後、site.js 之前載入。
 * 音檔 eng/au/<代號>.mp3、插圖 eng/fig/<代號>.svg。題目欄位：au 音檔、auo 音檔已經念了選項、sx 行車模式念的中文、gp 題組、nf 不放進閃卡、tip 提示、short 列表用的短標題。 */
window.EN = (function () {
  const D = window.ENG, $a = () => document.getElementById('app');
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const btn = (c, js, t, lab) => `<span class="${c}" role="button" tabindex="0"${lab ? ` aria-label="${lab}"` : ''} onclick="${js}">${t}</span>`; // 用 span：收藏清單、閃卡會把題目放進 <button>，裡面不能再放 <button>
  const player = (id) => `<span class="en-au" data-a="${id}">${btn('en-p', `EN.tap('${id}',event)`, '▶ 播放音檔')}${btn('en-s', 'EN.speed(event)', '1×', '換播放速度')}${btn('en-x', 'EN.auto(event)', '🔁 自動：關', '換題自動播放')}<span class="en-t"><i></i></span></span>`;
  const word = (id, t) => btn('en-w2', `EN.tap('${id}',event)`, `${esc(t)} 🔊`, `${esc(t)} 聽發音`);
  const hid = (t) => `<span class="en-h">${esc(t)}</span>`; // 聽力選項：作答前不顯示文字
  const fold = (t, h) => `<details class="en-tx"><summary>${t}</summary>${h}</details>`;
  const br = (s) => esc(s).replace(/\n/g, '<br>');

  /* ---------- 題庫登記 ---------- */
  const TIP = {
    e1: '先看圖裡的人在做什麼、東西在哪裡，再聽動詞。名詞對、動詞錯是最常見的陷阱。', e2: '先抓第一個字（Who、Where、When…）。聽到和題目很像的字要小心，多半是陷阱。',
    e3: '先看題目和選項，再放音檔。答案通常照題目順序出現。', e4: '先看題目和選項，再放音檔。開頭常講目的，結尾常講要你做什麼。',
    e5: '先看空格前後，判斷要填什麼詞性，再看意思。', e6: '要填整句的那一格，看前一句和後一句在講什麼。', e7: '先看題目要找什麼，再回文章找。正確選項常常換句話說。',
    j1: '先抓第一個字，再聽關鍵詞。工地用語常一字兩義，例如 lift、load、guard。', j2: '先看題目和選項，再放音檔。聽清楚是誰要做、什麼時候做。', j3: '工具箱會議的順序多半是：發生過什麼、今天怎麼做、找誰。',
    j4: '先看標題和表格，知道是哪一種文件，再找題目要的那一格。', j5: '報告常用被動語態，也要注意固定搭配，例如 comply with、prior to。',
    ev: '先聽發音，再想像例句的情境。', eo: '先聽發音，再想像在工地會怎麼用。', ew: '先想：對誰說、要達成什麼目的。文法對、語氣不對也不行。'
  };
  const add = (u, L) => { CB[u] = (CB[u] || []).concat(L.map((x) => Object.assign({ tip: TIP[u] }, x))); };
  const mc = (p, x) => Object.assign({ a: esc(p[1]), d: p.slice(2, 5).map((t) => [esc(t), p[6], '']) }, x);
  add('e1', D.p1.map(([id, fig, zh, o, c, az, ex, ty]) => ({ au: id, auo: 1, nf: 1, keep: 1, short: '照片描述：' + zh, o: o.map(hid), a: hid(o[c]), d: o.filter((_, i) => i !== c).map((t) => [hid(t), ty, '']),
    q: `<img class="en-fig" src="fig/${fig}.svg" width="600" height="380" alt="照片描述題的插圖">${player(id)}<b class="en-q">聽四句話，選出最符合圖片的一句。</b>`,
    ex: `${esc(az)}<br>${ex}${fold('📄 看四句原文', o.map((t, i) => `(${'ABCD'[i]}) ${esc(t)}`).join('<br>'))}` })));
  [['e2', D.p2, '應答問題'], ['j1', D.os, '工地應答']].forEach(([u, L, nm]) => add(u, L.map(([id, q, o, c, zq, za, ex, ty]) => ({ au: id, auo: 1, nf: 1, keep: 1, short: nm + '：' + q, sx: `問題是：${zq} 回答是：${za}`, o: o.map(hid), a: hid(o[c]), d: o.filter((_, i) => i !== c).map((t) => [hid(t), ty, '']),
    q: `${player(id)}<b class="en-q">聽問句和三個回應，選出最適當的回應。</b>`,
    ex: `<b>${esc(q)}</b><br>${esc(o[c])}<br><small>${esc(zq)}／${esc(za)}</small><br>${ex}` }))));
  const WHO = { W: '女', M: '男', W2: '女二', M2: '男二' };
  [['e3', D.p3, '簡短對話'], ['e4', D.p4, '簡短獨白'], ['j2', D.od, '現場對話'], ['j3', D.ot, '工具箱會議']].forEach(([u, L, nm]) => L.forEach(([id, t, tx, zh, g, Q]) => {
    const tb = g.length ? `<div class="en-sc"><table class="en-g">${g.map((r, i) => `<tr>${r.map((c) => `<t${i ? 'd' : 'h'}>${esc(c)}</t${i ? 'd' : 'h'}>`).join('')}</tr>`).join('')}</table></div>` : '';
    const tr = fold(`📄 ${t}：原文`, tx.map(([w, s]) => (tx.length > 1 ? `<b>${WHO[w]}</b>：` : '') + esc(s)).join('<br>')) + fold('🀄 中譯', br(zh));
    add(u, Q.map((p) => mc(p, { gp: id, nf: 1, short: `${nm}：${p[0]}`, q: `${player(id)}${tb}<b class="en-q">${esc(p[0])}</b>`, ex: esc(p[5]) + tr })));
  }));
  [['e5', D.p5], ['j5', D.oe]].forEach(([u, L]) => add(u, L.map((p) => ({ a: esc(p[1]), d: p.slice(2, 5).map((t) => [esc(t), p[7], '']), q: esc(p[0]).replace('___', '<u class="en-bl">　　　</u>'), short: p[0].replace('___', '＿＿'), ex: `${esc(p[6])}<br><small>${esc(p[0]).replace('___', `<b>${esc(p[1])}</b>`)}</small><br><small>${esc(p[5])}</small>` }))));
  // 文件排版：空行分段；連續兩行以上有「 | 」的當表格
  const doc = (t, cur) => t.split(/\n{2,}/).map((b) => {
    const out = []; let T = []; const end = () => { if (T.length > 1) out.push(`<div class="en-sc"><table class="en-g">${T.map((r, i) => `<tr>${r.map((c) => `<t${i ? 'd' : 'h'}>${esc(c)}</t${i ? 'd' : 'h'}>`).join('')}</tr>`).join('')}</table></div>`); else if (T.length) out.push(esc(T[0].join(' | ')) + '<br>'); T = []; };
    b.split('\n').forEach((l) => { const c = l.split(' | '); if (c.length > 1) T.push(c); else { end(); out.push(`<p>${esc(l).replace(/^([A-Z][A-Za-z '’/&;.-]{0,44}(?: ?[(\[][^)\]]*[)\]])?):(?= )/, '<b>$1:</b>')}</p>`); } }); end(); return `<div>${out.join('')}</div>`;
  }).join('').replace(/\[(\d)\]/g, (m, n) => (cur == null ? `<b>[${n}]</b>` : `<u class="en-bl${n === cur ? ' on' : ''}">(${n})</u>`));
  D.p6.forEach(([t, k, tx, zh, Q], i) => add('e6', Q.map((p) => mc(p, { gp: 'g' + i, nf: 1, short: `段落填空：${t} 第 ${p[0]} 格`, q: `<div class="en-doc"><small>${esc(k)}</small>${doc(tx, p[0])}</div><b class="en-q">第 (${p[0]}) 格要填什麼？</b>`, ex: esc(p[5]) + fold('🀄 全文大意', br(zh)) }))));
  [['e7', D.p7, '閱讀'], ['j4', D.or, '職安文件']].forEach(([u, L, nm]) => L.forEach(([id, t, docs, zh, Q]) => add(u, Q.map((p) => mc(p, { gp: id, nf: 1, short: `${nm}：${p[0]}`, q: `${docs.map(([k, x]) => `<div class="en-doc"><small>${esc(k)}</small>${doc(x)}</div>`).join('')}<b class="en-q">${esc(p[0])}</b>`, ex: esc(p[5]) + fold('🀄 文章大意', br(zh)) })))));
  // 單字：同一主題變成一張速記表；誘答取同主題的其他字
  D.v.forEach(([u, topic, L]) => {
    const M = MEMO[u] = MEMO[u] || [], T = { t: topic, src: '點英文聽發音和例句', rows: L.map((x) => [word(x[0], x[1]), esc(x[3]), `${esc(x[4])}<br>${esc(x[5])}`]) }, n = L.length; M.push(T);
    add(u, L.map(([id, w, pos, zh, en, ez], i) => ({ au: id, memo: T, row: i, short: w, sx: `${zh}。例句：${ez}`, a: esc(zh), d: [1, 3, 6].map((k) => L[(i + k) % n]).map((y) => [esc(y[3]), '單字', `「${y[3]}」是 ${y[1]}。`]),
      q: `<span class="en-w">${esc(w)}</span> <small>${esc(pos)}</small>${player(id)}`, ex: `<b>${esc(w)}</b>（${esc(pos)}）${esc(zh)}<br>${esc(en)}<br><small>${esc(ez)}</small>` })));
  });
  add('ew', D.w.map(([id, q, a, b, c, d, az, ex, ty]) => ({ nf: 1, short: q, q: esc(q), a: esc(a), d: [b, c, d].map((t) => [esc(t), ty, '']), ex: `${player(id)}<b>${esc(a)}</b><br><small>${esc(az)}</small><br>${ex}` })));

  /* ---------- 播放 ---------- */
  const A = new Audio(); A.preload = 'auto'; let now = '', err = '', seen = '';
  const G = (k, d) => { try { return localStorage.getItem('eng_' + k) || d; } catch (e) { return d; } }, P = (k, v) => { try { localStorage.setItem('eng_' + k, v); } catch (e) { } };
  let spd = +G('spd', 1) || 1, aut = G('auto', '0') === '1';
  function play(id) {
    if (now !== id) { now = id; err = ''; A.src = 'au/' + id + '.mp3'; } else if (A.ended || err) { err = ''; A.currentTime = 0; }
    A.playbackRate = spd; const p = A.play(); if (p) p.catch((e) => { if (e && e.name === 'AbortError') return; if (e && e.name !== 'NotAllowedError') err = id; sync(); });
    sync();
  }
  const stopE = (e) => { if (e) { e.stopPropagation(); e.preventDefault(); } };
  function tap(id, e) { stopE(e); if (now === id && !A.paused) { A.pause(); return sync(); } play(id); }
  function speed(e) { stopE(e); spd = { 1: 0.8, 0.8: 1.2 }[spd] || 1; A.playbackRate = spd; P('spd', spd); sync(); }
  function auto(e) { stopE(e); aut = !aut; P('auto', aut ? '1' : '0'); const a = first(); if (aut && a && A.paused) play(a.dataset.a); sync(); }
  const first = () => { const a = $a(); return a && a.querySelector('.stem .en-au'); };
  const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }; // 內容一樣就不要動，不然會一直觸發 MutationObserver
  function sync() {
    document.querySelectorAll('.en-au').forEach((x) => {
      const on = x.dataset.a === now, p = x.querySelector('.en-p'), t = err === x.dataset.a && on ? '⚠️ 載入失敗，再點一次' : on && !A.paused ? '⏸ 暫停' : on && A.ended ? '🔁 再聽一次' : on && A.currentTime > 0 ? '▶ 繼續' : '▶ 播放音檔';
      put(p, t); put(x.querySelector('.en-s'), spd + '×'); put(x.querySelector('.en-x'), '🔁 自動：' + (aut ? '開' : '關')); x.querySelector('.en-t i').style.width = (on && A.duration ? A.currentTime / A.duration * 100 : 0) + '%';
    });
  }
  ['play', 'pause', 'ended', 'timeupdate'].forEach((k) => A.addEventListener(k, sync)); A.addEventListener('error', () => { if (now) err = now; sync(); });
  // 換畫面：要播的音檔不在畫面上就停；開了自動播放就播新的一題（同一組的下一題不重播）
  function change() {
    if (typeof DV !== 'undefined' && DV) return; const a = first(), id = a ? a.dataset.a : '';
    if (!A.paused && now && !(a && id === now) && !document.querySelector(`#app [data-a="${now}"]`)) A.pause();
    if (id !== seen) { seen = id; if (aut && id && !document.querySelector('#app .opt:disabled') && !document.getElementById('ttcard')) { if (id === now) A.currentTime = 0; play(id); } }
    sync();
  }
  // 行車模式：播完一段才往下；按「下一題」「暫停」「結束」時 dvSkip／dvStop 會叫 halt()
  let done = null; const halt = () => { A.pause(); if (done) { const f = done; done = null; f(); } };
  const drive = (id) => new Promise((ok) => {
    if (!DV || DV.stop) return ok(); let dog; const fin = () => { clearTimeout(dog); A.removeEventListener('ended', fin); A.removeEventListener('error', fin); done = null; ok(); };
    done = fin; A.addEventListener('ended', fin); A.addEventListener('error', fin); dog = setTimeout(fin, 45000); now = ''; play(id);
  });
  // 手機要在點擊當下播過一次，之後程式才能自動播
  const unlock = () => { try { now = ''; A.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; const p = A.play(); if (p) p.catch(() => { }); } catch (e) { } };

  document.head.insertAdjacentHTML('beforeend', `<style>
.en-au{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px;font-size:16px;font-weight:700}
.en-au [role=button]{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:4px 16px;border-radius:999px;border:2px solid var(--ink);cursor:pointer;user-select:none;-webkit-user-select:none}
.en-au .en-p{background:var(--solid);border-color:var(--solid);color:#fff;white-space:nowrap;min-width:132px}.en-au .en-s,.en-au .en-x{white-space:nowrap;padding:4px 10px;border-color:var(--line);font-size:14px;color:var(--ink2,var(--ink))}
.en-au .en-t{flex:1 0 100%;height:6px;border-radius:3px;background:var(--line);overflow:hidden}.en-au .en-t i{display:block;width:0;height:100%;background:var(--hi)}
.en-q{display:block;margin-top:4px}.en-fig{display:block;width:100%;max-width:520px;height:auto;border-radius:10px;margin:0 0 12px}
.en-w{font-size:30px;font-weight:900;overflow-wrap:anywhere}.en-w+small{color:var(--mute);margin-right:8px}.en-w~.en-au{margin-top:10px}
.en-w2{cursor:pointer;font-weight:700;display:inline-block;padding:6px 0}
.mm tr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);border-bottom:1px solid var(--line);padding:4px 0}.mm,.mm tbody{display:block}table.mm td:nth-child(n){border:0;width:auto}.mm td:nth-child(3){grid-column:1/3;padding-top:0}.mm td small{font-size:14px;line-height:1.5}.mm .en-w2{min-height:32px;padding:4px 0}
.en-bl{display:inline-block;line-height:1.25;text-decoration:none;border-bottom:2px solid var(--ink);padding:0 6px;font-weight:700}.en-bl.on{background:var(--hi2);outline:2px solid var(--hi);border-radius:4px}
.en-doc{border:1px solid var(--line);background:var(--sub);border-radius:10px;padding:12px 14px;margin:0 0 12px;font-size:16px;line-height:1.65;font-weight:400;overflow-wrap:anywhere}.en-doc>small{display:block;color:var(--mute);margin-bottom:6px}.en-doc>div+div{margin-top:10px}.en-doc p{margin:0 0 5px}
.en-sc{overflow-x:auto;margin:8px 0 12px}.en-g{border-collapse:collapse;font-size:14.5px;line-height:1.45;width:100%;overflow-wrap:normal}.en-g th,.en-g td{border:1px solid var(--line);padding:6px 8px;text-align:left}.en-g th{background:var(--hi2)}
.en-tx{margin:10px 0 0}.en-tx summary{cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center}
.opt .num{font-family:inherit}.opt:not(:disabled):not(.ok):not(.ng) .en-h{display:none}
.opt:not(:disabled):not(.ok):not(.ng):has(.en-h)>span:last-child::after{content:"聽音檔，選這一句";color:var(--mute);font-weight:400}
.ttitem .en-au,.ttitem .en-doc,.ttitem .en-fig,.ttitem .en-sc,.pkpad{display:none}
.en-tm{max-width:900px;margin:8px auto;padding:0 16px;font-size:13px;color:var(--mute);text-align:center}
</style>`);
  document.addEventListener('keydown', (e) => { const b = e.target.closest && e.target.closest('.en-au [role=button],.en-w2'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.click(); } });
  addEventListener('DOMContentLoaded', () => {
    new MutationObserver(change).observe($a(), { childList: true, subtree: true }); change();
    const s0 = window.dvSkip, s1 = window.dvStop, s2 = window.driveStart;
    window.dvSkip = function () { const r = s0.apply(this, arguments); halt(); return r; }; window.dvStop = function () { const r = s1.apply(this, arguments); halt(); return r; };
    window.driveStart = function () { unlock(); return s2.apply(this, arguments); };
  });
  return { tap, play, speed, auto, drive, unlock, el: A };
})();
