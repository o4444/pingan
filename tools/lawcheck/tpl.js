/* 法規名稱、條號比對（由 tools/lawcheck/build.py 產生，不要直接改；程式改 tools/lawcheck/tpl.js）
 * AI 解析會編出不存在的法規名稱，所以顯示前先跟現行法規清單比對：
 *   【法規依據】有查不到的名稱或條號 → 只留下查得到的；一個都沒有 → 整段不顯示
 *   其他段落的「依《查不到的法規》規定」→ 改成「依相關法規規定」
 *   已改名的舊法規 → 換成現行名稱，舊條號不沿用
 * 只能擋「不存在」的；名稱、條號都存在但引用錯條的，仍要靠回報後人工校正（explfix.js）。
 * 兩份相同：oshb/lawcheck.js（網頁）、hazard-worker/src/lawcheck.js（Worker）。*/
(function (g) {
  // laws：名稱 → "最大條號;之幾的條;已刪除的條"（空字串＝只比對名稱）；old：舊名稱 → 現行名稱
  const DATA = /*DATA*/;
  const L = new Map(Object.entries(DATA.laws)), OLD = new Map(Object.entries(DATA.old));
  // 簡稱 → 全名
  const AL = new Map(Object.entries(/*ALIAS*/));
  const plain = (s) => s.replace(/（(.)）/g, '$1'), SHOW = new Map();   // 廢（污）水 → 廢污水
  for (const k of [...L.keys()]) if (k.includes('（')) { const p = plain(k); SHOW.set(p, k); L.set(p, L.get(k)); }
  const find = (w) => L.has(w) ? { n: w } : AL.has(w) ? { n: AL.get(w) } : OLD.has(w) ? { n: OLD.get(w), old: 1 } : null;
  const MAX = Math.max(...[L, OLD, AL].map((m) => Math.max(...[...m.keys()].map((k) => k.length))));
  const N = '[0-9０-９零〇一二三四五六七八九十百]+', SUB = `(?:\\s*(?:[-－]|之)\\s*${N})?`;
  const ART = `第\\s*${N}${SUB}(?:\\s*(?:[、,，~～至到及與和-])\\s*(?:第\\s*)?${N}${SUB})*\\s*條(?:\\s*之\\s*${N})?(?:\\s*第\\s*${N}\\s*[項款目])*`;
  const num = (s) => {
    s = s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248)); if (/^\d+$/.test(s)) return +s;
    const D = { 零: 0, 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }; let t = 0, c = 0;
    for (const h of s) { if (h in D) c = D[h]; else if (h === '十') { t += (c || 1) * 10; c = 0; } else if (h === '百') { t += (c || 1) * 100; c = 0; } else return NaN; } return t + c;
  };
  /** 條號存在嗎（沒有條號資料就當作存在） */
  function artOk(name, art) {
    const d = L.get(name); if (!d) return true;
    const [mx, sub, del] = d.split(';'), S = new Set(sub ? sub.split(',') : []), X = new Set(del ? del.split(',') : []);
    const body = art.replace(/條[\s\S]*$/, (t) => { const m = t.match(new RegExp(`^條\\s*之\\s*(${N})`)); return m ? '之' + m[1] : ''; });
    return [...body.matchAll(new RegExp(`(${N})(?:\\s*(?:[-－]|之)\\s*(${N}))?`, 'g'))].every((m) => { const a = num(m[1]), b = m[2] ? num(m[2]) : 0, k = b ? a + '-' + b : '' + a; return b ? S.has(k) : a >= 1 && a <= +mx && !X.has(k); });
  }
  const LEFT = /(?:^|[依據照按與及和或並且見參考閱為係如即屬循合反於在有從是對之的含括等到由跟同兼另因故外屬用非就達自入事生取應指實明此]|現行|我國|台灣|臺灣|[勞動環境內政經濟衛生福利交通]{2,4}部|主要|相關|例如|以及|規定|修正|公布|最新|本題|中央|國內)$/;
  const GEN = /國家標準|國際標準|團體標準|作業標準|判定標準|相關(?:法規|規則|標準|辦法|準則)|標準作業|主管機關/g;
  const SUF = /條例|規則|標準|辦法|準則|細則|規程|通則|要點|指引|指導原則|注意事項|須知|手冊|[^方無作違合依非守設想手做看用工療書語文司立執修本新舊該母子同此各技活辦]法(?![規令律定院官則學])/;
  /** 一段連續中文字裡的法規：good＝查得到的、bad＝有像法規但查不到的 */
  function resolve(run) {
    const good = []; let rest = '', bad = null, i = 0, end = null;
    const flush = () => { const t = rest.replace(GEN, ''); if (SUF.test(t)) bad = bad || rest; rest = ''; };
    while (i < run.length) {
      let hit = null, n = Math.min(MAX, run.length - i);
      for (; n >= 2; n--) { hit = find(run.slice(i, i + n)); if (hit) break; }
      if (hit && /法$/.test(run.slice(i, i + n)) && /^[規令律定院官則學治]/.test(run.slice(i + n))) hit = null;
      if (!hit) { rest += run[i++]; end = null; continue; }
      const tail = run.slice(i + n).match(/^(?:施行)?(?:細則|辦法|標準|規則|準則|條例)/);
      if (!LEFT.test(rest) || tail) { const stop = i + n + (tail ? tail[0].length : 0); bad = bad || rest + run.slice(i, stop); rest = ''; i = stop; end = null; continue; }
      flush(); good.push(hit); i += n; end = hit;
    }
    flush(); return { good, bad, end };
  }
  const show = (n) => SHOW.get(n) || n;
  /** 【法規依據】的內容 → null＝沒問題、字串＝只留查得到的（可能是空字串） */
  function section(s, log) {
    const t = plain(s), parts = t.split(new RegExp(`(${ART})`)), refs = []; let cur = null, wrong = false;
    const add = (h) => { let r = refs.find((x) => x.n === h.n); if (!r) refs.push(r = { n: h.n, a: [] }); return r; };
    parts.forEach((p, k) => {
      if (k % 2) { if (!cur) return; if (cur.old || !artOk(cur.n, p)) { wrong = true; log.push(cur.n + ' ' + p.replace(/\s/g, '')); } else { const r = add(cur); if (!r.a.includes(p)) r.a.push(p); } return; }
      for (const m of p.matchAll(/[\u4e00-\u9fff]+/g)) {
        // 「職業安全衛生法第 5 條、施行細則第 8 條」「同法第 6 條」：接著前一部法規
        const sm = m[0].match(/^(?:及|與|和|或|另|並)?(?:其|同法|本法|該法)?(施行細則)?(?:規定)?$/); if (sm && cur && !cur.old && /施行細則|[同本該]法/.test(m[0])) { const k = sm[1] && !/施行細則$/.test(cur.n) ? cur.n + '施行細則' : cur.n; if (L.has(k)) { cur = { n: k }; add(cur); continue; } }
        const r = resolve(m[0]); if (r.bad) { wrong = true; log.push(r.bad); } r.good.forEach((h) => { add(h); if (h.old) wrong = true; }); if (r.good.length) cur = r.good[r.good.length - 1]; else if (r.bad) cur = null; }
    });
    return wrong ? refs.map((r) => show(r.n) + (r.a.length ? ' ' + r.a.join('、') : '')).join('、') : null;
  }
  /** 其他段落：只處理明確在引用法規的寫法，不動一般句子 */
  function body(s, log) {
    const name = '[\\u4e00-\\u9fff（）]{3,40}?(?:條例|規則|標準|辦法|準則|細則|法)';
    return s.replace(new RegExp(`《([^》]{3,40})》(\\s*${ART})?`, 'g'), (all, n, a) => fix(all, n, a, '《', '》', log))
      .replace(new RegExp(`(依據|依照|根據|違反|依|按)(${name})(\\s*${ART})?(?=\\s*(?:之?規定|${ART}|[，。；、）]|$))`, 'g'), (all, p, n, a, at, src) => (a || /^\s*之?規定/.test(src.slice(at + all.length))) ? p + fix(all.slice(p.length), n, a, '', '', log) : all)
      .replace(/相關法規(?:之|的)?規定/g, '相關法規規定');
  }
  function fix(all, n, a, l, r, log) {
    const x = resolve(plain(n));
    if (x.bad || !x.good.length) { if (!x.bad && !SUF.test(n)) return all; log.push(x.bad || n); return '相關法規'; }
    const h = x.end; if (!h) return all; if (h.old) { log.push(n); return l + show(h.n) + r; }
    if (a && !artOk(h.n, a)) { log.push(h.n + a.replace(/\s/g, '')); return l + n + r; } return all;
  }
  /** 整篇解析。log（選填陣列）會收到被拿掉的名稱 */
  function clean(text, log = []) {
    if (typeof text !== 'string' || !text) return text;
    try {
      return text.split(/(?=【)|(?=⚠️)/).map((p) => {
        const m = p.match(/^(【法規依據】)([\s\S]*?)(\s*)$/); if (!m) return body(p, log);
        const r = section(m[2], log); return r === null ? p : r ? m[1] + r + '。' + m[3] : '';
      }).join('').replace(/\s+$/, '');
    } catch (e) { return text; }
  }
  /** 示範答案、批改建議這類整篇文章：拿掉查不到的條號；「依○○規定」的○○查不到就改成「相關法規」。評語可能在引用考生寫錯的內容，不要用這支 */
  function prose(text, log = []) {
    if (typeof text !== 'string' || !text) return text;
    try {
      return body(text, log).replace(new RegExp(`([\\u4e00-\\u9fff（）]{2,40})((?:（[^）]{0,18}(?:修正|公布|發布|施行)[^）]{0,6}）)?》?\\s*)(${ART})`, 'g'), (all, run, mid, a) => {
        const r = resolve(plain(run)), h = r.end; if (!h || r.bad) return all;
        if (h.old || !artOk(h.n, a)) { log.push(h.n + a.replace(/\s/g, '')); return run + mid.replace(/\s+$/, ''); } return all;
      });
    } catch (e) { return text; }
  }
  g.LAWCHK = { date: DATA.date, clean, prose, artOk, resolve, has: (n) => !!find(n), size: L.size };
})(globalThis);
