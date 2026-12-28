/* 🌙 睡前法規小故事（技師 pe/、甲級 ja/、乙級各站 wem/… 共用模組；沿用乙級 oshb 的 slRun 結構）
 * 頁面先設 window.SL_SITE = 站別（localStorage 前綴），再載入本檔與該站的 stories.js（window.SL_STORIES）。
 * 選填 window.SL_CFG = { name 標題站名, intro 說明, pro() 是否已解鎖, unlock(說明) 前往解鎖, ev(名稱, 標題) 統計, foot() 頁尾, done(id) 聽完一篇 }；
 * 沒給就用頁面自己的 isPro、unlockView、gcEv、foot（pe、ja）。乙級各站由 tutor/core.js 給。
 * 故事有 au:true 時播預錄配音 sleep/<id>/<段>.mp3（缺檔自動改用裝置語音）；沒有就直接用裝置語音。
 * 需要頁面提供：$、setNav */
(function () {
  if (document.getElementById('slcss')) return;
  const st = document.createElement('style'); st.id = 'slcss';
  st.textContent = `.slwrap{background:#0f1730;color:#dfe5f5;border-radius:16px;padding:18px 16px;margin:12px 0}.slwrap h1{color:#fff;margin:0 0 4px}.slwrap .sub{color:#aab4cf}.slwrap a{color:#9fc0ff}
.slcard{display:flex;gap:12px;align-items:center;width:100%;text-align:left;background:#18234a;border:1px solid #2a3a6e;color:#e8ecf8;border-radius:12px;padding:12px;margin:8px 0;font:inherit;cursor:pointer}
.slcard .ic{font-size:28px}.slcard small{display:block;color:#9aa6c6;font-size:13px}.slcard .lk{margin-left:auto;font-size:13px;color:#f2b705;white-space:nowrap}
.slset{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:14px;margin:8px 0}.slset select{font-size:15px;padding:6px;border-radius:8px}
.slplay{width:100%;background:#f2b705;color:#1b1b1b;border:0;border-radius:12px;padding:12px;font:inherit;font-weight:700;cursor:pointer;margin:6px 0}
#slp{position:fixed;inset:0;background:#05070f;color:#c9d2ea;z-index:9999;display:flex;flex-direction:column;padding:20px 18px env(safe-area-inset-bottom)}
#slp .t{color:#8f9bc0;font-size:14px}#slp .txt{flex:1;overflow:auto;font-size:22px;line-height:1.9;margin:16px 0;color:#cfd7ee}
#slp .ctl{display:flex;gap:10px;justify-content:center;padding-bottom:16px}#slp .ctl button{background:#151d38;color:#dfe5f5;border:1px solid #2a3a6e;border-radius:999px;font-size:18px;padding:12px 18px;font-family:inherit}
#slp .src{font-size:12px;color:#5f6a8a}#slp .src a{color:#7f8db8}`;
  document.head.appendChild(st);
})();
const SL_FREE = 3; let SL = null;
const slCfg = () => window.SL_CFG || {};
const slPro = () => slCfg().pro ? slCfg().pro() : isPro();
const slGc = (p, t) => slCfg().ev ? slCfg().ev(p, t) : gcEv(p, t);
const slUnlock = m => slCfg().unlock ? slCfg().unlock(m) : unlockView(m);
const slHasPk = () => (window.SL_STORIES || []).some(x => x.au); // 本站有沒有預錄配音
const slPk = () => slPrefs().pk !== 0; // 預設用陪考小家教預錄配音；選了裝置語音才是 0
const slK = k => (window.SL_SITE || 'pe') + '_' + k;
const slSleep = ms => new Promise(r => setTimeout(r, ms));
function slPrefs() { try { return Object.assign({ tm: '30', r: 0.95 }, JSON.parse(localStorage.getItem(slK('slp')) || '{}')); } catch (e) { return { tm: '30', r: 0.95 }; } }
function slDone() { try { return JSON.parse(localStorage.getItem(slK('sl_done')) || '{}'); } catch (e) { return {}; } }
function slUnlockTts() { try { if (speechSynthesis.speaking) speechSynthesis.cancel(); speechSynthesis.resume(); const u = new SpeechSynthesisUtterance('。'); u.lang = 'zh-TW'; u.volume = 0.01; speechSynthesis.speak(u); } catch (e) { } }
function slVoices() {
  const vs = (speechSynthesis.getVoices() || []).filter(v => /^(zh|cmn)/i.test(v.lang));
  const sc = v => (/(TW|Hant)/i.test(v.lang) ? 10 : /HK/i.test(v.lang) ? 2 : 0) + (/Natural|Neural|Online|Premium|Enhanced|增強|高品質|Siri/i.test(v.name) ? 6 : 0) + (/Google/i.test(v.name) ? 3 : 0) + (/HsiaoChen|曉臻|HsiaoYu|曉雨|YunJhe|雲哲|Mei-?Jia|美佳/i.test(v.name) ? 2 : 0) - (/Hanhan|Yating|Zhiwei/i.test(v.name) ? 3 : 0);
  return vs.map(v => [sc(v), v]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
}
function slVoice() { const vs = slVoices(), want = slPrefs().v; return (want && vs.find(v => v.name === want)) || vs[0] || null; }
function slVoiceOpts() { const vs = slVoices(), pk = slHasPk() && slPk(), cur = pk ? '' : (slVoice() || {}).name, own = slHasPk() ? `<option value="__pk" ${pk ? 'selected' : ''}>🎙 陪考小家教配音（推薦）</option>` : ''; return own + (vs.length ? vs.map(v => `<option value="${v.name.replace(/"/g, '&quot;')}" ${v.name === cur ? 'selected' : ''}>${v.name.replace(/^Microsoft /, '').slice(0, 40)}${/(TW|Hant)/i.test(v.lang) ? '（台灣）' : /HK/i.test(v.lang) ? '（香港）' : '（中國）'}</option>`).join('') : `<option value="" ${pk ? '' : 'selected'}>（手機預設中文語音）</option>`); }
function slSavePrefs() { const p = slPrefs(), sv = $('#slV'), v = sv ? sv.value : null; try { localStorage.setItem(slK('slp'), JSON.stringify({ tm: ($('#slTm') || {}).value || p.tm, r: +(($('#slR') || {}).value || p.r), v: v === null || v === '__pk' ? p.v || '' : v, pk: v === null || !slHasPk() ? p.pk : v === '__pk' ? 1 : 0 })); } catch (e) { } }
function slTest() {
  slUnlockTts(); slSavePrefs(); slGc('sleep-voice-test', '睡前故事試聽語音');
  if (slHasPk() && slPk()) { const x = SL_STORIES.find(y => y.au); try { if (window.__slT) window.__slT.pause(); const a = window.__slT = new Audio(`sleep/${x.id}/0.mp3`); a.playbackRate = (+slPrefs().r || 0.95) / 0.95; a.play().catch(() => { }); } catch (e) { } return; }
  const u = new SpeechSynthesisUtterance('晚安，今天也辛苦了。我們來聽一個小故事，聽著聽著，就把法規記起來了。'); u.lang = 'zh-TW'; const v = slVoice(); if (v) u.voice = v; u.rate = slPrefs().r;
  setTimeout(() => { speechSynthesis.cancel(); speechSynthesis.speak(u); }, 150);
}
function sleepHome() {
  setNav('sleep'); window.scrollTo(0, 0);
  const p = slPrefs(), done = slDone(), pro = slPro(), pk = slHasPk(), name = slCfg().name || (window.SL_SITE === 'ja' ? '甲安／甲衛' : '技師');
  const cards = SL_STORIES.map((x, i) => `<button class="slcard" onclick="slOpen(${i})"><span class="ic">${x.ic}</span><span><b>${i + 1}. ${x.t}</b><small>${x.sub}・${x.law}・約 ${x.min} 分鐘${done[x.id] ? '・✓ 聽過' : ''}</small></span>${i >= SL_FREE && !pro ? '<span class="lk">🔒 贊助</span>' : ''}</button>`).join('');
  $('#app').innerHTML = `<div class="slwrap"><h1>🌙 ${slCfg().title || '睡前法規小故事'}・${name}</h1><p class="sub">${slCfg().intro || '每篇都是真實發生過的事故：先聽故事，再聽「為什麼會出事」的原理，最後是對應的管理觀念、法規和一句口訣。'}關燈、躺好，聽著聽著就記住了。</p>
  <div class="slset"><label>⏱ 定時關閉 <select id="slTm" onchange="slSavePrefs()">${[['15', '15 分鐘'], ['30', '30 分鐘'], ['45', '45 分鐘'], ['one', '聽完這篇就停'], ['all', '全部播完']].map(([v, t]) => `<option value="${v}" ${p.tm === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <label>語速 <select id="slR" onchange="slSavePrefs()">${[[0.85, '慢'], [0.95, '睡前（建議）'], [1.05, '正常']].map(([v, t]) => `<option value="${v}" ${Math.abs(+p.r - v) < 0.03 ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
  <div class="slset"><label>🗣 聲音 <select id="slV" style="max-width:230px" onchange="slSavePrefs()">${slVoiceOpts()}</select></label><button class="slcard" onclick="slTest()" style="width:auto;margin:0;padding:6px 12px">▶ 試聽</button></div>
  <details style="font-size:13px;color:#aab4cf;margin:4px 0 10px"><summary>${pk ? '聽不到、沒有網路，或想換聲音？' : '聲音不自然？'}</summary>${pk ? '預設是陪考小家教的預錄配音，要連網路播放；載入不到時會自動改用裝置語音。也可以在「聲音」選單改選手機／電腦內建的語音（離線也能聽），' : '聲音是用手機／電腦內建的語音念的（離線也能聽），'}選單裡標「台灣」、名稱有 Natural／Online／增強／高品質 的最自然。<br>・<b>iPhone／iPad</b>：設定 → 輔助使用 → 朗讀內容 → 聲音 → 中文（台灣）→ 下載「美佳（增強版）」。<br>・<b>Android</b>：設定 → 搜尋「文字轉語音」→ Google 語音服務 → 安裝語音資料 → 中文（台灣）。<br>・<b>電腦</b>：用 Microsoft Edge 開，會有「曉臻／曉雨 Online (Natural)」台灣自然語音。</details>
  <button class="slplay" onclick="slOpen(0, true)">▶ 從第 1 篇開始連播</button>${cards}
  <p class="sub" style="font-size:13px">${pro ? '已解鎖：全部故事都能聽。' : `前 ${SL_FREE} 篇免費；贊助解鎖後全部 ${SL_STORIES.length} 篇都能聽。`}播放時螢幕保持全黑、不自動鎖定，定時到了會慢慢變小聲再停止。事故年份、人數以公開調查資料為準（每篇附來源）；法規請以全國法規資料庫現行條文為準。</p></div>` + (slCfg().foot || foot)();
  if (!slVoices().length) speechSynthesis.onvoiceschanged = () => { const el = $('#slV'); if (el) el.innerHTML = slVoiceOpts(); };
  slGc('sleep-open', '睡前故事頁');
}
function slOpen(i, chain) {
  const x = SL_STORIES[i]; if (!x) return;
  if (i >= SL_FREE && !slPro()) { slGc('sleep-locked', '睡前故事點到贊助篇'); return slUnlock(`睡前法規小故事前 ${SL_FREE} 篇免費；贊助解鎖後全部故事都能聽。`); }
  slSavePrefs(); const p = slPrefs(), mins = { '15': 15, '30': 30, '45': 45 }[p.tm];
  slStop(); slUnlockTts();
  SL = { id: Date.now(), i, chain: !!chain || p.tm === 'all' || !!mins, one: p.tm === 'one', end: mins ? Date.now() + mins * 60000 : 0, r: +p.r || 0.95, k: 0, paused: false, au: x.au && slPk() ? new Audio() : null }; try { if (window.__slT) window.__slT.pause(); } catch (e) { }
  const d = document.createElement('div'); d.id = 'slp'; document.body.appendChild(d);
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { if (SL) SL.wl = w; else w.release(); }).catch(() => { }); } catch (e) { }
  slRun(SL.id);
}
function slStop() { if (!SL) return; const s = SL; SL = null; try { speechSynthesis.cancel(); } catch (e) { } try { s.au && s.au.pause(); } catch (e) { } try { s.wl && s.wl.release(); } catch (e) { } clearTimeout(s.dog); const d = document.getElementById('slp'); if (d) d.remove(); }
function slVol() { if (!SL || !SL.end) return 1; const left = SL.end - Date.now(); return left > 120000 ? 1 : Math.max(0.2, left / 120000); }
function slTimeUp() { return SL && SL.end && Date.now() > SL.end; }
function slSay(text, src) {
  return new Promise(ok => {
    const id = SL && SL.id; if (!id) return ok();
    if (src && SL.au) {
      const a = SL.au; let done = false; const fin = bad => { if (done) return; done = true; clearTimeout(SL && SL.dog); a.onended = a.onerror = null; if (bad && SL && SL.id === id && !SL.paused) slSay(text).then(ok); else ok(); };
      a.onended = () => fin(false); a.onerror = () => fin(true); a.src = src; a.playbackRate = (SL.r || 0.95) / 0.95; a.volume = slVol();
      const pr = a.play(); if (pr && pr.catch) pr.catch(() => fin(true)); SL.dog = setTimeout(() => fin(false), 90000); return;
    }
    const parts = text.split(/(?<=[。！？；])/).reduce((a, x) => { const l = a[a.length - 1]; if (l && (l + x).length < 80) a[a.length - 1] = l + x; else if (x.trim()) a.push(x); return a; }, []); let i = 0; const v = slVoice();
    const next = () => { clearTimeout(SL && SL.dog); if (!SL || SL.id !== id || SL.paused || i >= parts.length) return ok(); const t = parts[i++], u = new SpeechSynthesisUtterance(t); u.lang = 'zh-TW'; if (v) u.voice = v; u.rate = SL.r; u.volume = slVol(); let done = false; const fin = () => { if (done) return; done = true; next(); }; u.onend = fin; u.onerror = fin; SL.dog = setTimeout(fin, Math.max(5000, t.length * 400 / SL.r + 2000)); speechSynthesis.resume(); speechSynthesis.speak(u); };
    next();
  });
}
function slView(x, txt) {
  const d = document.getElementById('slp'); if (!d || !SL) return;
  const left = SL.end ? Math.max(0, Math.ceil((SL.end - Date.now()) / 60000)) : 0;
  d.innerHTML = `<div class="t">${x.ic} 第 ${SL.i + 1} 篇・${x.t}　${SL.end ? `⏱ 約 ${left} 分鐘後關閉` : SL.one ? '⏱ 聽完這篇就停' : ''}</div><div class="txt">${txt}</div>
  <div class="src">資料來源：${x.src.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join('、')}</div>
  <div class="ctl"><button onclick="slPause()">${SL.paused ? '▶ 繼續' : '⏸ 暫停'}</button><button onclick="slNext()">⏭ 下一篇</button><button onclick="slStop();slGc('sleep-close','睡前故事關閉')">✕ 關閉</button></div>`;
}
function slPause() { if (!SL) return; SL.paused = !SL.paused; if (SL.paused) { speechSynthesis.cancel(); try { SL.au && SL.au.pause(); } catch (e) { } slView(SL_STORIES[SL.i], '⏸ 已暫停。按「繼續」從這一段重新念。'); } else slRun(SL.id); }
function slNext() { if (!SL) return; const n = SL.i + 1; if (n >= SL_STORIES.length) return slStop(); if (n >= SL_FREE && !slPro()) { slStop(); return slOpen(n); } speechSynthesis.cancel(); try { SL.au && SL.au.pause(); } catch (e) { } SL.id = Date.now(); SL.i = n; SL.k = 0; SL.paused = false; SL.au = SL_STORIES[n].au && slPk() ? (SL.au || new Audio()) : null; slRun(SL.id); }
async function slRun(id) {
  const x = SL_STORIES[SL.i]; slGc('sleep-play-' + x.id, '睡前故事：' + x.t);
  const sub = x.sub.replace(/(\d{4})\s*(年代)?/g, (m, y, g) => y.split('').map(d => '零一二三四五六七八九'[d]).join('') + (g ? '年代' : '年，')).replace(/→/g, '改成');
  const segs = [`今晚的故事，${x.t}。${sub}。`, ...x.body, `最後，輕鬆回想一題。${x.q}`, '__wait', `答案是：${x.a}`, '今天的故事就到這裡。晚安。'];
  while (SL && SL.id === id && !SL.paused && SL.k < segs.length) {
    const t = segs[SL.k];
    if (t === '__wait') { slView(x, `🤔 ${x.q}<br><br><span style="color:#6b7aa5">（想一想⋯⋯）</span>`); await slSleep(7000); }
    else { slView(x, t); await slSay(t, SL.au ? `sleep/${x.id}/${SL.k}.mp3` : ''); await slSleep(900); }
    if (!SL || SL.id !== id || SL.paused) return;
    SL.k++;
    if (slTimeUp()) { slGc('sleep-timer', '睡前故事定時關閉'); return slStop(); }
  }
  if (!SL || SL.id !== id || SL.paused) return;
  try { const d = slDone(); d[x.id] = Date.now(); localStorage.setItem(slK('sl_done'), JSON.stringify(d)); } catch (e) { }
  slGc('sleep-done', '睡前故事聽完一篇'); if (slCfg().done) slCfg().done(x.id);
  const n = SL.i + 1;
  if (SL.one || !SL.chain || n >= SL_STORIES.length || (n >= SL_FREE && !slPro())) { slView(x, '🌙 晚安。'); await slSleep(2500); return slStop(); }
  await slSleep(3000); if (!SL || SL.id !== id) return;
  SL.id = Date.now(); SL.i = n; SL.k = 0; SL.au = SL_STORIES[n].au && slPk() ? (SL.au || new Audio()) : null; slRun(SL.id);
}
