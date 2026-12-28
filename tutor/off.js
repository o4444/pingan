/* 陪考小家教・官方題庫共用：題目轉換（複選、附圖）、作答判斷、學科 80 題抽題。
 * 用的站：tutor/site.js 的各站（bcm、ccm、idm…）與 wem。頁面要有全域的 L、ERR、shuffle、CB、cur、mock、$（都在呼叫時才用到）。
 * 樣式在 tutor/off.css。 */
// 官方題庫：[編號, 答案, 題目, 選項1～4, 自編解析（可空白）]（格式同 oshb/bank116.js）。答案兩位以上＝複選
// 題目、選項裡的 {{圖檔:寬:高}} 換成 tutor/fig/ 的圖（寬高以「幾個字」為單位，由 tools/bank/pdf2bank.py 產生）
const MISS = '複選漏選或多選';
const FIG = s => String(s).replace(/((?:\{\{\w+:[\d.]+:[\d.]+\}\})+)$/, m => /:(\d+\.?\d*)\}\}/.exec(m)[1] > 2.6 ? `<span class="qfb">${m}</span>` : m)
  .replace(/\{\{(\w+):([\d.]+):[\d.]+\}\}/g, (_, k, w) => `<img class="qf" src="../tutor/fig/${k}.webp" alt="題目附圖" style="--w:${w}">`);
// all＝轉檔時已逐題檢查過（舊格式才要濾）：選項有「以上皆…」「ABC 皆…」的題目不能打亂，不收
// keep＝解析裡用 (A)～(D) 指官方選項：出題時不打亂選項（見 site.js conceptQ）
const offQ = (L, src, all, keep) => L.filter(x => all || (x[1].length === 1 && !x.slice(3, 7).some(o => /以上(皆|均)|^.{0,4}皆(是|非|可|對|錯)|[①②③④A-D]\s*(皆|均)/.test(o))))
    .map(x => {
      const o = x.slice(3, 7).map(FIG), alt = x[1].includes('|'), S = x[1].match(/\d/g).map(n => n - 1), a = S.map(i => o[i]).join('</b>、<b>'); // 「2|4」＝官方公告 B 或 D 都給分（單選）
      const b = { q: FIG(x[2]), ex: x[7] ? `${x[7]}<br><small style="opacity:.75">題目與答案：${src}；解析為本站自編。</small>` : `答案：<b>${a}</b>。（${src}，官方未附解析）`, off: 1, o, no: x[0].slice(x[0].indexOf('-') + 1), ...(keep ? { keep: 1 } : {}) };
      if (alt) b.alt = S.map(i => o[i]);
      if (S.length > 1 && !alt) b.m = o.map((t, i) => [t, S.includes(i), MISS, S.includes(i) ? '這一項要選。' : '這一項不在官方答案裡。']);
      else { b.a = o[S[0]]; b.d = o.filter((_, i) => !S.includes(i)).map(t => [t, ERR.concept, `正確是「${o[S[0]]}」。`]); }
      return b;
    });
const MISS_TIP = '複選題要全對才給分：每個選項獨立判斷對或錯，不要因為已經選了兩個就停。';

const MUL = '<span class="bd mul">複選・全對才給分</span>';
const right = q => q.multi ? Array.isArray(q.chosen) && q.opts.every((o, i) => !!o.correct === q.chosen.includes(i)) : q.chosen != null && !!q.opts[q.chosen].correct; // 這題答對了嗎
const ansText = q => q.opts.map((o, i) => o.correct ? `(${L[i]}) ${o.text}` : '').filter(Boolean).join('　');
function pickOpt(i) { // 複選：點一下選、再點一下取消；按「送出」才算作答
  if (!cur || cur.chosen != null) return; const s = cur.sel = cur.sel || [], k = s.indexOf(i); if (k >= 0) s.splice(k, 1); else s.push(i);
  document.querySelectorAll('#app .opt').forEach((b, j) => b.classList.toggle('sel', s.includes(j))); const n = $('#mcnt'); if (n) n.textContent = s.length;
}
function verdict(q) { // 單選＝選到的那個選項；複選＝整題的對錯與原因
  if (!q.multi) return q.opts[q.chosen];
  const s = q.chosen || [], x = q.opts.filter((o, j) => !o.correct && s.includes(j)), m = q.opts.filter((o, j) => o.correct && !s.includes(j)), t = l => l.map(o => `「${o.text}」`).join('、');
  return { text: s.map(j => `(${L[j]})`).join('') || '沒作答', correct: !x.length && !m.length, type: MISS, why: [x.length ? '多選了' + t(x) : '', m.length ? '漏選了' + t(m) : ''].filter(Boolean).join('；') + '。' };
}
function markOpts(q) {
  const s = [].concat(q.chosen); document.querySelectorAll('#app .opt').forEach((b, j) => { b.disabled = true; b.classList.remove('sel'); if (q.opts[j].correct) { b.classList.add('ok'); if (q.multi && !s.includes(j)) b.classList.add('miss'); } else if (s.includes(j)) b.classList.add('ng'); });
  const m = $('#msub'); if (m) m.remove();
}
// 技能檢定學科 80 題：官方題庫照工作項目比例抽（最大餘數法），單選 60（專業 44＋共同科目四科各 4）、複選 20；回傳 [{ u:單元, i:第幾題 }]
function offDraw(us) {
  const P = us.flatMap(k => CB[k].map((c, i) => ({ u: k, i, m: !!c.m })));
  const draw = (n, m) => {
    const w = us.map(u => ({ u, l: shuffle(P.filter(x => x.u === u && x.m === m)) })), T = w.reduce((a, x) => a + x.l.length, 0); w.forEach(x => { x.x = x.l.length / T * n; x.n = Math.floor(x.x); });
    let left = n - w.reduce((a, x) => a + x.n, 0); w.slice().sort((a, b) => b.x - b.n - (a.x - a.n)).forEach(x => { if (left > 0) { x.n++; left--; } }); return shuffle(w.flatMap(x => x.l.slice(0, x.n)));
  };
  const com = {}; (CB.com || []).forEach((c, i) => { (com[c.sec] = com[c.sec] || []).push({ u: 'com', i }); });
  return shuffle(draw(44, false).concat(Object.values(com).flatMap(l => shuffle(l).slice(0, 4)))).concat(draw(20, true));
}
