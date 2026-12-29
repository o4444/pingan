/* 陪考小家教：小老師帶你按計算機（2026-12-29，全系列共用）
   計算題答完後，解析裡多一張「計算機按法」卡：
   ・▶ 按給我看：老師一鍵一鍵示範，計算機上的那顆鍵會亮
   ・👆 換我按：自己按，按錯了老師會指出該按哪一顆
   按鍵順序不是手寫的：從題目的解題步驟（q.steps）抓出算式，轉成「這一站計算機」的按鍵，
   再用這一站的 cxEval() 實算。每一步都對得上步驟寫的數字、最後得到正確答案，才會出現這張卡。
   → 新增計算題時，步驟寫成「名稱 = 算式 = 結果」就會自動有按法；檢查用 tools/cxg_check.py。 */
(function () {
  if (window.CXG) return;
  const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9, '⁻': '−' }, SUPR = '[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+';
  const sup = (s) => [...s].map((c) => SUP[c]).join('');
  const strip = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

  /* ---------- 這一站的計算機有哪些鍵 ---------- */
  let KEYS = null;
  function keys() {
    if (KEYS) return KEYS;
    const d = document.createElement('div'); d.innerHTML = calcBox();
    KEYS = { list: [], lab: {} };
    d.querySelectorAll('.cxkeys .cxk').forEach((b) => {
      const m = /cxKey\('([^']+)'\)/.exec(b.getAttribute('onclick') || ''); if (!m) return;
      KEYS.list.push({ k: m[1], lab: b.textContent.trim(), cls: b.className, wide: /grid-column/.test(b.getAttribute('style') || '') }); KEYS.lab[m[1]] = b.textContent.trim();
    });
    return KEYS;
  }
  const has = (k) => k in keys().lab;

  /* ---------- 解題步驟 → 算式 ---------- */
  // 步驟裡寫的結果：1,234.5、2.50 × 10⁻⁴、1.259e+8、29.70%
  function val(s) {
    const m = /^\s*([−-]?)(\d[\d,]*(?:\.\d+)?|\.\d+)(?:e([+-]?\d+)|\s*×\s*10(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+))?\s*(%)?/.exec(s); if (!m) return null;
    const n = m[2].replace(/,/g, ''), ex = m[3] ? +m[3] : m[4] ? +sup(m[4]).replace('−', '-') : 0, dec = (n.split('.')[1] || '').length;
    if (/^\s*[×÷+−*/^(²³⁰¹⁴-⁹]\s*\S|^[²³⁰¹⁴-⁹]/.test(s.slice(m[0].length))) return null; // 後面還有運算，不是結果
    return { v: (m[1] ? -1 : 1) * parseFloat(n) * Math.pow(10, ex), ulp: Math.pow(10, ex - dec), pct: !!m[5], raw: m[0].trim() };
  }
  // 算式文字 → 計算機看得懂的字串；看不懂回傳 null
  function norm(s, pctOut) {
    s = s.replace(/[（][^（）]*[）]/g, ' ').replace(/[\[［]/g, '(').replace(/[\]］]/g, ')').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/[-–]/g, '−').replace(/[*·⋅]/g, '×').replace(/\//g, '÷');
    s = s.replace(/log₁₀/g, 'log').replace(/½/g, '0.5').replace(/e([+−])?(\d+)/g, (m, sg, d, i, a) => /\d/.test(a[i - 1] || '') ? 'E' + (sg === '−' ? '−' : '') + d : m);
    if (/log₂/.test(s)) s = s.replace(/log₂\s*(\([^()]*\)|[\d.]+)/g, (m, a) => 'log(' + a.replace(/^\(|\)$/g, '') + ')÷log(2)');
    s = s.replace(/e\^\(/g, 'exp(').replace(/e\^([\d.]+)/g, 'exp($1)').replace(new RegExp('([\\d)])(' + SUPR + ')', 'g'), (m, a, b) => a + '^' + (/⁻/.test(b) ? '(' + sup(b) + ')' : sup(b)));
    s = s.replace(/(log|ln|sin|cos|tan|√)\s*([\d.]+)\s*°?/g, '$1($2)');
    // 拿掉單位與說明文字；函式名稱留著
    const F = []; s = s.replace(/(log|ln|sin|cos|tan|exp|√)\s*\(/g, (m, f) => { F.push(f); return '\u0001'; }).replace(/Ans/g, '\u0002').replace(/(\d)E(−?\d)/g, '$1\u0003$2').replace(/π/g, '\u0004');
    s = s.replace(/[A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u024f\u0300-\u036f\u0e00-\u0e7f\u1e00-\u1effμΩ°℃\u3400-\u9fffλσΣᵢ₀-₉][A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u024f\u0300-\u036f\u0e00-\u0e7f\u1e00-\u1effμΩ°℃\u3400-\u9fffλσΣᵢ₀-₉²³¹⁻×·.÷]*(?=[\sA-Za-z)+−×÷^]|$)/g, (m) => { const t = /[×÷]$/.exec(m); return ' ' + (t ? t[0] : ''); }); s = s.replace(/\(\s*\)/g, '');
    s = s.replace(/[\s⚠]+/g, ''); let i = 0; s = s.replace(/\u0001/g, () => F[i++] + '(').replace(/\u0002/g, 'Ans').replace(/\u0003/g, 'E').replace(/\u0004/g, 'π');
    if (/[^0-9.+−×÷^()%!πE√a-zA]/.test(s)) return null;
    s = s.replace(/(^|[^a-z√])\((\d+(?:\.\d+)?)\)/g, '$1$2').replace(/\((\([^()]*\))\)/g, '$1'); // (0.5)^2 不用括號
    s = s.replace(/(\d)\(/g, '$1×(').replace(/\)\(/g, ')×(').replace(/\)(\d)/g, ')×$1').replace(/(\d)(log|ln|sin|cos|tan|exp|√|π)/g, '$1×$2');
    s = s.replace(/100%/g, '100').replace(/(\d+(?:\.\d+)?)%/g, (m, n) => has('%') ? m : String(+(n / 100).toPrecision(10)));
    s = s.replace(/\d+\.\d+/g, (n) => n.replace(/\.?0+$/, '')); // 2.00 只要按 2
    if (!has('!')) s = s.replace(/(\d+)!/g, (m, n) => { let r = 1; for (let k = 2; k <= +n; k++) r *= k; return r; });
    if (!has('E')) s = s.replace(/(\d+(?:\.\d+)?)E(−?)(\d+)/g, (m, a, g, b) => '(' + a + '×10^' + (g ? '(−' + b + ')' : b) + ')').replace(/\((\([^()]*(?:\([^()]*\))?[^()]*\))\)/g, '$1');
    if (!has('exp(')) s = s.replace(/exp\(/g, '2.71828^(');
    return s;
  }
  // 計算機字串 → 一顆一顆的鍵；這一站沒有的鍵回傳 null
  function toKeys(s) {
    const L = Object.keys(keys().lab).filter((k) => !/^(=|AC|CE|⌫|\^\(−?-?1\)|10\^\()$/.test(k)).sort((a, b) => b.length - a.length), out = [];
    while (s) {
      const k = L.find((x) => s.startsWith(x) && !(x === '^2' && /^\^2[\d.]/.test(s))); if (!k) return null;
      out.push(k); s = s.slice(k.length);
    }
    return out;
  }
  function run(s, ans) {
    const o = CX.ans, d = CX.deg; CX.ans = ans; CX.deg = true;
    try { return cxEval(s); } catch (e) { return NaN; } finally { CX.ans = o; CX.deg = d; }
  }
  // 按出來的數字和步驟寫的一不一樣：1＝四捨五入後一樣、2＝只差在前一步先進位、0＝不對
  function same(x, t) {
    if (!isFinite(x)) return 0; let best = 0;
    [[t.v, t.ulp]].concat(t.pct ? [[t.v / 100, t.ulp / 100]] : []).forEach(([v, u]) => {
      const e = Math.abs(x - v); if (e <= u * 0.5000001 + Math.abs(v) * 1e-9) best = 1; else if (!best && (e <= u * 1.5 || e <= Math.abs(v) * 0.004)) best = 2;
    }); return best;
  }
  const digits = (s) => s.replace(/E.*/, '').replace(/^0\.0*/, '').replace(/\D/g, '').length + (/E/.test(s) ? 9 : 0);

  /* 一題的按法：[{ lab, note, ks, src, r, res }]；湊不到正確答案回傳 null */
  function plan(q) {
    if (!q || !q.steps || !q.formula || !q.formula.expr || q.formula.expr === '—') return null;
    const raw = []; q.steps.forEach((s) => { s = strip(s).trim(); if (/^[=＝]/.test(s) && raw.length) raw[raw.length - 1] += ' ' + s; else raw.push(s); });
    const out = []; let prev = null, notes = [], last = '';
    raw.forEach((st) => {
      let hit = false; last = st;
      st.split(/[；]|→|，(?=[^，]*[=＝])/).forEach((cl) => {
        if (hit && !/[=＝]/.test(cl) && out.length) { if (/^\s*[\d,.]+/.test(cl)) out[out.length - 1].res += ' → ' + cl.trim(); return; } // 2.7056 → 2.70：取位也要講
        const g = cl.replace(/（[^（）]*）/g, '').split(/[=＝≈]/).map((x) => x.trim()); let lab = '';
        const nm = (x) => { if (!lab && (!/^[\d×÷+−√]/.test(x) || /^[\d]+ ?[\u4e00-\u9fff]/.test(x))) lab = x; };
        for (let i = 0; i < g.length - 1; i++) {
          let j = i + 1; while (j < g.length && !val(g[j])) j++; // 3.12 × 916 ÷ 1000 → √2.8579 → 1.69：第一個算式就能一次按到底
          const t = j < g.length ? val(g[j]) : null; let ex = g[i].replace(/^[^：]*：|^[^:]*: /, ''); const lead = /^[×÷+−]\s*/.test(ex) && !/^−\s*\d/.test(ex);
          if (!t || !/[×÷+−*/^√²³⁴-⁹½]|log|ln|sin|cos|tan/.test(ex)) { nm(g[i]); continue; }
          const c = []; // 候選算式：能用 Ans 就用（少按、也不會有進位誤差），不行再照步驟的數字按
          if (lead) { if (prev) { c.push('Ans' + ex); c.push(prev.t.raw.replace(/%$/, '') + ex); } }
          else {
            const n = norm(ex);
            if (n && prev) {
              const re = /\(?\d+(?:\.\d+)?×10\^(?:\(−\d+\)|\d+)\)?|\d+(?:\.\d+)?(?:E−?\d+)?/g; let m;
              while ((m = re.exec(n))) {
                let w = m[0]; const op = w[0] === '(' && !/\)\)$|\d\)$/.test(w.replace(/\(−\d+\)/, '')); if (op) w = w.slice(1); const at = m.index + (op ? 1 : 0);
                const x = /×/.test(w) ? run(w, 0) : parseFloat(w.replace('−', '-'));
                if (Math.abs(x - prev.t.v) > Math.abs(prev.t.v) * 1e-9 || /[.\dE^]/.test(n[at - 1] || '')) { if (/×/.test(m[0])) re.lastIndex = m.index + 1; continue; }
                const z = n.slice(0, at) + 'Ans' + n.slice(at + w.length); if (digits(w) >= 4 || /×/.test(w) || Math.abs(prev.r - prev.t.v) > Math.abs(prev.t.v) * 1e-9) c.unshift(z); else c.push(ex, z); break;
              }
            }
            if (n && prev && prev.t.v < 0 && n.startsWith('−' + String(-prev.t.v)) && /^[^\d.E]/.test(n.slice(String(-prev.t.v).length + 1) || '+')) c.unshift('Ans' + n.slice(String(-prev.t.v).length + 1)); // −1.61 ＋ 90 → Ans ＋ 90
            c.push(ex);
          }
          let ok = null;
          c.forEach((x) => { if (ok && ok.w === 1) return; const n = norm(x); if (!n || !/[×÷+−^√]|[a-z]\(/.test(n)) return; const ks = toKeys(n); if (!ks) return; const r = run(n, prev ? prev.r : 0), w = same(r, t); if (w && (!ok || w < ok.w)) ok = { ks, src: n, r, w }; });
          if (!ok) { nm(g[i]); continue; }
          if (!lab && lead && !/^[×÷+−]/.test(g[0])) lab = g[0];
          lab = (lab || (/：|: /.test(g[i]) ? g[i].split(/：|: /)[0] : '')).replace(/^[⚠\s①-⑨]+/, '').replace(/：.*/, '').trim(); if (lab.length > 12 && /[×÷+]/.test(lab)) lab = '';
          const res = g.slice(j).join(' ＝ ');
          out.push(Object.assign(ok, { lab, res, t, note: notes })); notes = []; prev = { t, r: ok.r }; hit = true; lab = '';
          i = j - 1; while (i < g.length - 2 && val(g[i + 2])) i++; // 0.0733 A = 73.3 mA：換單位，不是另一步
        }
      });
      if (!hit) notes.push(st);
    });
    if (!out.length) return null;
    // 最後要看得到正確答案（在最後一步的結果，或後面「無條件進位」這類說明裡）
    const co = (q.opts || []).find((o) => o.correct), a = co && /^(?:[^\d，]{0,4}[=＝]\s*)?(\d[\d,]*(?:\.\d+)?)/.exec(strip(co.text)), z = out[out.length - 1];
    z.after = notes;
    if (a) { // 只允許四捨五入、無條件進位／捨去、換單位（步驟結果後面接著寫的）；沒算式就跳出來的數字不算
      const A = val(a[1]), d = A.ulp, pickd = new RegExp('(?:取|→)[^\\d]{0,6}' + a[1].replace(/\./g, '\\.') + '(?![\\d.])').test(notes.join(' ')) && /取|不用加算/.test(notes.join('')), near = Math.abs(A.v - z.r) < d * 1.0000001 && /進位|捨|不計|整數|取/.test(notes.join('') + z.res);
      const conv = (z.res.replace(/（.*/, '').match(/\d[\d,]*(?:\.\d+)?/g) || []).some((x) => parseFloat(x.replace(/,/g, '')) === A.v);
      if (!same(z.r, A) && !near && !conv && !pickd) return null;
    }
    return out;
  }
  /* ---------- 畫面 ---------- */
  const T = {
    zh: { card: '計算機按法', sub: '老師一鍵一鍵帶你按，每題都不一樣', demo: '▶ 按給我看', try: '👆 換我按', step: '第 {i}／{n} 步', prev: '上一鍵', next: '下一鍵', play: '播放', pause: '暫停', slow: '慢', mid: '中', fast: '快', speed: '速度', close: '關閉', press: '按「{k}」', num: '輸入 {v}', here: '這裡要按「{k}」', start: '先算 {l}', start0: '開始第 {i} 步', got: '算出 {v}', shows: '計算機顯示 {v}', near: '跟詳解差一點點，是因為中間先四捨五入，選最接近的就對了', nextstep: '下一步 →', fin: '答案：{a}', again: '換你按一次看看', perfect: '全部按對！', miss: '按錯 {n} 次，再練一次會更順', redo: '再按一次', done: '完成', snd: '念出來', yours: '換你按：照上面的順序按下去', ans: '叫出上一步算的 {v}', clear: '重按這一步',
      tip: { '^': '次方鍵：先按底數，再按次方', '^2': '平方鍵', '(': '括號裡會先算，要先框起來', ')': '括號記得關', 'log(': '常用對數，不是 ln', 'ln(': '自然對數，不是 log', '√(': '開根號', 'exp(': 'e 的幾次方', E: '乘以 10 的幾次方', 'π': '圓周率，直接按這顆', '%': '百分比', '!': '階乘', '÷': '除以', '×': '乘以', '−': '減', '+': '加', 'sin(': '先確認是「度」（DEG）', 'cos(': '先確認是「度」（DEG）', 'tan(': '先確認是「度」（DEG）', '=': '算出來' } },
    en: { card: 'Calculator keys', sub: 'Press along, one key at a time', demo: '▶ Show me', try: '👆 My turn', step: 'Step {i}/{n}', prev: 'Back', next: 'Next', play: 'Play', pause: 'Pause', slow: 'Slow', mid: 'Normal', fast: 'Fast', speed: 'Speed', close: 'Close', press: 'Press “{k}”', num: 'Enter {v}', here: 'Press “{k}” here', start: 'First: {l}', start0: 'Step {i}', got: 'Result {v}', shows: 'Display: {v}', near: 'Slightly different because of rounding; pick the closest answer', nextstep: 'Next step →', fin: 'Answer: {a}', again: 'Now try it yourself', perfect: 'All correct!', miss: '{n} wrong keys. Try once more', redo: 'Again', done: 'Done', snd: 'Read aloud', yours: 'Your turn: follow the keys above', ans: 'Recalls the last result {v}', clear: 'Restart step', tip: {} },
    tl: { card: 'Pindot sa calculator', sub: 'Sundan, isa-isang pindot', demo: '▶ Ipakita', try: '👆 Ako naman', step: 'Hakbang {i}/{n}', prev: 'Balik', next: 'Susunod', play: 'I-play', pause: 'Hinto', slow: 'Mabagal', mid: 'Katamtaman', fast: 'Mabilis', speed: 'Bilis', close: 'Isara', press: 'Pindutin “{k}”', num: 'Ilagay {v}', here: 'Dito, pindutin “{k}”', start: 'Una: {l}', start0: 'Hakbang {i}', got: 'Resulta {v}', shows: 'Display: {v}', near: 'May kaunting diperensiya dahil sa rounding; piliin ang pinakamalapit', nextstep: 'Susunod na hakbang →', fin: 'Sagot: {a}', again: 'Ikaw naman', perfect: 'Tama lahat!', miss: '{n} maling pindot. Ulitin', redo: 'Ulitin', done: 'Tapos', snd: 'Basahin', yours: 'Ikaw naman: sundan ang nasa itaas', ans: 'Huling resulta {v}', clear: 'Ulitin ang hakbang', tip: {} },
    id: { card: 'Tombol kalkulator', sub: 'Ikuti, satu tombol tiap langkah', demo: '▶ Tunjukkan', try: '👆 Giliran saya', step: 'Langkah {i}/{n}', prev: 'Mundur', next: 'Lanjut', play: 'Putar', pause: 'Jeda', slow: 'Lambat', mid: 'Sedang', fast: 'Cepat', speed: 'Kecepatan', close: 'Tutup', press: 'Tekan “{k}”', num: 'Masukkan {v}', here: 'Di sini tekan “{k}”', start: 'Pertama: {l}', start0: 'Langkah {i}', got: 'Hasil {v}', shows: 'Layar: {v}', near: 'Sedikit berbeda karena pembulatan; pilih yang terdekat', nextstep: 'Langkah berikut →', fin: 'Jawaban: {a}', again: 'Sekarang giliran Anda', perfect: 'Semua benar!', miss: '{n} salah tekan. Coba lagi', redo: 'Ulangi', done: 'Selesai', snd: 'Bacakan', yours: 'Giliran Anda: ikuti urutan di atas', ans: 'Hasil terakhir {v}', clear: 'Ulangi langkah', tip: {} },
    vi: { card: 'Cách bấm máy tính', sub: 'Bấm theo từng phím', demo: '▶ Bấm mẫu', try: '👆 Đến lượt tôi', step: 'Bước {i}/{n}', prev: 'Lùi', next: 'Tiếp', play: 'Phát', pause: 'Dừng', slow: 'Chậm', mid: 'Vừa', fast: 'Nhanh', speed: 'Tốc độ', close: 'Đóng', press: 'Bấm “{k}”', num: 'Nhập {v}', here: 'Ở đây bấm “{k}”', start: 'Trước hết: {l}', start0: 'Bước {i}', got: 'Kết quả {v}', shows: 'Màn hình: {v}', near: 'Lệch một chút do làm tròn; chọn đáp án gần nhất', nextstep: 'Bước tiếp →', fin: 'Đáp án: {a}', again: 'Giờ đến lượt bạn', perfect: 'Đúng hết!', miss: 'Bấm sai {n} lần. Thử lại nhé', redo: 'Bấm lại', done: 'Xong', snd: 'Đọc to', yours: 'Đến lượt bạn: bấm theo thứ tự ở trên', ans: 'Gọi lại kết quả {v}', clear: 'Làm lại bước này', tip: {} },
    th: { card: 'วิธีกดเครื่องคิดเลข', sub: 'กดตามทีละปุ่ม', demo: '▶ กดให้ดู', try: '👆 ลองกดเอง', step: 'ขั้นที่ {i}/{n}', prev: 'ย้อน', next: 'ถัดไป', play: 'เล่น', pause: 'หยุด', slow: 'ช้า', mid: 'กลาง', fast: 'เร็ว', speed: 'ความเร็ว', close: 'ปิด', press: 'กด “{k}”', num: 'ใส่ {v}', here: 'ตรงนี้กด “{k}”', start: 'เริ่มที่ {l}', start0: 'ขั้นที่ {i}', got: 'ได้ {v}', shows: 'หน้าจอ: {v}', near: 'ต่างเล็กน้อยเพราะการปัดเศษ เลือกข้อที่ใกล้ที่สุด', nextstep: 'ขั้นต่อไป →', fin: 'คำตอบ: {a}', again: 'ลองกดเองดู', perfect: 'ถูกทั้งหมด!', miss: 'กดผิด {n} ครั้ง ลองอีกที', redo: 'อีกครั้ง', done: 'เสร็จ', snd: 'อ่านออกเสียง', yours: 'ตาคุณ: กดตามลำดับด้านบน', ans: 'เรียกผลลัพธ์ล่าสุด {v}', clear: 'เริ่มขั้นนี้ใหม่', tip: {} }
  };
  const lang = () => { try { return T[LANG] ? LANG : ['zh', 'en', 'tl', 'id', 'vi', 'th'][typeof LI === 'number' ? LI : 0] || 'zh'; } catch (e) { return 'zh'; } };
  const t = (k, v) => { let s = T[lang()][k] || T.zh[k]; Object.entries(v || {}).forEach(([a, b]) => { s = s.split('{' + a + '}').join(b); }); return s; };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const SITEK = location.pathname.split('/').filter(Boolean).slice(-1)[0] || 'site';
  const gc = (k, n) => { try { window.goatcounter && goatcounter.count && goatcounter.count({ path: SITEK + '-cxg-' + k, title: n, event: true }); } catch (e) { } };
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const lab = (k) => keys().lab[k] || k;
  const canTalk = () => !!(window.speechSynthesis && window.SpeechSynthesisUtterance && !(window.PinganTTS && PinganTTS.ok === false));

  const CSS = `
.cxgc{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;margin:12px 0;padding:10px 12px;border:2px solid var(--line,#e3e6ee);border-radius:14px;background:var(--hi2,#fff4cc)}
.cxgc img{width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:50% 0;background:var(--card,#fff);border:2px solid var(--ink,#14213d);flex:none}
.cxgc .t{flex:1 1 150px;min-width:0;line-height:1.35}.cxgc .t b{display:block;font-size:16px}.cxgc .t small{color:var(--ink2,#3d4a66);font-size:13px}
.cxgc .b{display:flex;gap:8px;flex:1 1 230px}
.cxgc button{flex:1;font:inherit;font-weight:700;font-size:15px;min-height:44px;padding:6px 10px;border-radius:10px;border:2px solid var(--ink,#14213d);background:var(--card,#fff);color:var(--ink,#14213d);cursor:pointer;white-space:nowrap}
.cxgc button.p{background:var(--solid,#14213d);border-color:var(--solid,#14213d);color:#fff}
body.cxg-on #tutor{display:none!important}
#cxg{--kh:clamp(31px,calc((100dvh - 500px)/7),40px);position:fixed;z-index:9990;left:0;right:0;bottom:0;margin:0 auto;max-width:520px;box-sizing:border-box;background:var(--card,#fff);color:var(--ink,#14213d);border:2px solid var(--ink,#14213d);border-bottom:0;border-radius:18px 18px 0 0;padding:8px 12px calc(10px + env(safe-area-inset-bottom));box-shadow:0 -10px 34px rgba(0,0,0,.28);font-size:15px;animation:cxgUp .25s ease-out}
@keyframes cxgUp{from{transform:translateY(40px);opacity:0}}
#cxg button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#cxg .who{position:absolute;right:2px;bottom:100%;height:clamp(96px,calc(100dvh - 560px),168px);max-width:42%;object-fit:contain;object-position:100% 100%;pointer-events:none;filter:drop-shadow(0 3px 5px rgba(0,0,0,.25))}
#cxg .say{position:absolute;left:8px;right:min(42%,170px);bottom:calc(100% + 14px);background:var(--card,#fff);border:2px solid var(--ink,#14213d);border-radius:14px;padding:9px 12px;line-height:1.4;box-shadow:0 4px 14px rgba(0,0,0,.18)}
#cxg .say b{font-size:20px;display:block;overflow-wrap:anywhere}#cxg .say small{display:block;font-size:14px;color:var(--ink2,#3d4a66);overflow-wrap:anywhere}#cxg .say small:empty{display:none}
#cxg .say::after{content:"";position:absolute;right:-9px;bottom:20px;width:14px;height:14px;background:inherit;border:solid var(--ink,#14213d);border-width:2px 2px 0 0;transform:rotate(45deg)}
#cxg .top{display:flex;gap:8px;align-items:center}
#cxg .seg{display:flex;flex:1;border:2px solid var(--ink,#14213d);border-radius:11px;overflow:hidden}
#cxg .seg button{flex:1;border:0;background:none;font-weight:700;min-height:36px;padding:2px 6px;white-space:nowrap}#cxg .seg button.on{background:var(--solid,#14213d);color:#fff}
#cxg .ic{width:40px;height:40px;border:1px solid var(--line,#e3e6ee);border-radius:10px;background:var(--sub,#f5f7fa);font-size:18px;flex:none;padding:0}#cxg .ic.on{background:var(--hi,#f2b705);color:var(--onhi,#14213d)}
#cxg .st{display:flex;gap:8px;align-items:baseline;margin:7px 2px 5px;font-size:14px;color:var(--mute,#6b7690);white-space:nowrap}#cxg .st b{color:var(--ink,#14213d);font-size:16px;overflow:hidden;text-overflow:ellipsis}
#cxg .ch{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;padding-bottom:6px;scroll-behavior:smooth}#cxg .ch::-webkit-scrollbar{display:none}
#cxg .ch span{flex:none;min-width:15px;text-align:center;padding:3px 6px;border-radius:7px;border:1px solid var(--line,#e3e6ee);background:var(--sub,#f5f7fa);font-weight:700;font-size:15px;line-height:1.3}
#cxg .ch span.ok{background:var(--okbg,#e6f5ec);border-color:var(--ok,#1f8a4c);color:var(--ok,#1f8a4c)}#cxg .ch span.on{background:var(--hi,#f2b705);border-color:var(--ink,#14213d);color:var(--onhi,#14213d)}
#cxg .lcd{background:#10181f;color:#e9f5ee;border-radius:10px;padding:5px 12px;text-align:right;font-family:"JetBrains Mono",ui-monospace,monospace;margin-bottom:7px}
#cxg .lcd div{white-space:nowrap;overflow-x:auto;scrollbar-width:none;min-height:21px;font-size:15px;opacity:.85}#cxg .lcd div::-webkit-scrollbar{display:none}#cxg .lcd strong{display:block;font-size:22px;line-height:1.25;white-space:nowrap}
#cxg .ks{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}
#cxg .ks button{height:var(--kh);border:1px solid var(--line,#cdd3df);border-radius:8px;background:var(--sub,#f5f7fa);font-weight:700;font-size:16px;padding:0;transition:transform .08s}
#cxg .ks button.n{background:var(--card,#fff)}#cxg .ks button.s{background:var(--solid,#14213d);color:#fff}
#cxg .ks button.on{background:var(--hi,#f2b705);color:var(--onhi,#14213d);border-color:var(--ink,#14213d);box-shadow:0 0 0 3px var(--ink,#14213d);transform:scale(.95);position:relative;z-index:1}
#cxg .ks button.bad{background:var(--ngbg,#fdecea);color:var(--ng,#c0392b);border-color:var(--ng,#c0392b);animation:cxgNo .3s}
@keyframes cxgNo{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
#cxg .ct{display:flex;gap:7px;margin-top:8px}#cxg .ct button{flex:1;min-height:42px;border:1px solid var(--line,#cdd3df);border-radius:10px;background:var(--sub,#f5f7fa);font-weight:700;padding:2px 4px;white-space:nowrap}
#cxg .ct button.p{flex:1.5;background:var(--solid,#14213d);color:#fff;border-color:var(--solid,#14213d)}#cxg .ct button:disabled{opacity:.4;cursor:default}
@media(max-width:360px){#cxg{font-size:14px}#cxg .say b{font-size:18px}}
@media(prefers-reduced-motion:reduce){#cxg,#cxg .ks button.bad{animation:none}#cxg .ks button{transition:none}}`;

  const REG = []; let X = null, tm = 0;
  function img(p) { // 對話框在左邊，所以挑「手往左比」的姿勢
    let I = null; try { I = IMG; } catch (e) { } if (!I) return '';
    const o = /\/o-/.test(I.think || ''); return p === 'point' ? (o ? I.present : I.pointup) : p === 'clap' ? (o ? I.clap : (/\/m-/.test(I.think || '') ? I.thumb : I.clap)) : I.think || '';
  }
  function face() { try { return IMG.face || IMG.think; } catch (e) { return ''; } }
  // 計算題答完後放進解析裡的卡片
  function card(q) {
    let p = null; try { p = plan(q); } catch (e) { p = null; } if (!p) return '';
    const i = REG.push({ q, p }) - 1; css();
    return `<div class="cxgc"><img src="${face()}" alt=""><div class="t"><b>🧮 ${t('card')}</b><small>${t('sub')}</small></div><div class="b"><button type="button" class="p" onclick="CXG.open(${i},'demo')">${t('demo')}</button><button type="button" onclick="CXG.open(${i},'try')">${t('try')}</button></div></div>`;
  }
  function css() { if (document.getElementById('cxgCss')) return; const s = document.createElement('style'); s.id = 'cxgCss'; s.textContent = CSS; document.head.appendChild(s); }

  function open(i, mode) {
    const r = REG[i]; if (!r) return; close(); css();
    X = { i, q: r.q, p: r.p, mode, s: 0, k: -1, play: mode === 'demo', miss: 0, end: false, spd: +(ls('pk_cxg_spd') || 1), snd: canTalk() && ls('pk_cxg_snd') === '1', ans: 0, back: document.activeElement };
    const d = document.createElement('div'); d.id = 'cxg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', t('card'));
    d.innerHTML = `<img class="who" alt=""><div class="say" aria-live="polite"><b></b><small></small></div>
<div class="top"><div class="seg"><button type="button" data-a="demo">${t('demo')}</button><button type="button" data-a="try">${t('try')}</button></div>${canTalk() ? `<button type="button" class="ic" data-a="snd" aria-label="${t('snd')}" title="${t('snd')}">🔊</button>` : ''}<button type="button" class="ic" data-a="close" aria-label="${t('close')}">✕</button></div>
<div class="st"><span></span><b></b></div><div class="ch"></div><div class="lcd"><div></div><strong>0</strong></div>
<div class="ks">${keys().list.map((x) => `<button type="button" data-k="${esc(x.k)}" class="${/cxs/.test(x.cls) ? 's' : /cxn/.test(x.cls) ? 'n' : ''}"${x.wide ? ' style="grid-column:1/-1"' : ''}>${esc(x.lab)}</button>`).join('')}</div><div class="ct"></div>`;
    document.body.appendChild(d); document.body.classList.add('cxg-on'); X.el = d; X.pad = document.body.style.paddingBottom; document.body.style.paddingBottom = d.offsetHeight + 'px';
    d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) press(b.dataset.k, b); else act(b.dataset.a); });
    // 公式留在畫面上方，邊看公式邊按
    const c = [...document.querySelectorAll('.cxgc')].find((x) => x.innerHTML.includes(`CXG.open(${i},`)), pb = c && c.closest('.panel'), pn = c && (c.previousElementSibling && c.previousElementSibling.querySelector('ol.steps') ? c.previousElementSibling : c.closest('.tscalc') || (pb && [...pb.querySelectorAll('.formula')].filter((x) => x.offsetHeight && !(c.compareDocumentPosition(x) & 4)).pop()) || c), hd = document.querySelector('header');
    if (pn) scrollTo({ top: Math.max(0, pn.getBoundingClientRect().top + scrollY - (hd && /sticky|fixed/.test(getComputedStyle(hd).position) ? hd.offsetHeight : 0) - 8), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const root = document.getElementById('app'); if (root && c && window.MutationObserver) { X.mo = new MutationObserver(() => { if (!c.isConnected) close(); }); X.mo.observe(root, { childList: true, subtree: true }); } // 換頁、下一題就收起來
    gc(mode, mode === 'demo' ? '計算機按法：按給我看' : '計算機按法：換我按'); draw(); tick();
  }
  function close() { clearTimeout(tm); if (!X) return; try { speechSynthesis.cancel(); } catch (e) { } if (X.mo) X.mo.disconnect(); X.el.remove(); document.body.classList.remove('cxg-on'); document.body.style.paddingBottom = X.pad || ''; try { X.back && X.back.focus({ preventScroll: true }); } catch (e) { } X = null; }

  const seq = (s) => X.p[s].ks.concat('=');
  const ansOf = (s) => s ? X.p[s - 1].r : 0;
  function numAt(ks, i) { // 正在輸入哪個數字：24.45
    if (!/^[\d.]$/.test(ks[i] || '')) return null; let a = i, b = i; while (/^[\d.]$/.test(ks[a - 1] || '')) a--; while (/^[\d.]$/.test(ks[b + 1] || '')) b++; return { v: ks.slice(a, b + 1).join(''), first: a === i, len: b - a + 1 };
  }
  const head = (s) => { const x = X.p[s]; return x.lab ? t('start', { l: x.lab }) : t('start0', { i: s + 1 }); };
  function word(k) { const n = numAt(seq(X.s), X.k); if (n && n.len > 1) return t('num', { v: n.v }); if (k === 'Ans') return t('ans', { v: cxFmt(ansOf(X.s)) }); return T[lang()].tip[k] || ''; }
  function draw(o) { // o：這次要說的話（換我按時按錯、按對）
    const s = X.p[X.s], ks = seq(X.s), el = X.el, Q = (c) => el.querySelector(c), done = X.k === ks.length - 1, demo = X.mode === 'demo'; let big = '', sm = '', pose = 'point', hl = null;
    if (X.end) { const c = X.q.opts.find((x) => x.correct); big = t('fin', { a: strip(c.text).trim() }); sm = demo ? t('again') : X.miss ? t('miss', { n: X.miss }) : t('perfect'); if (s.after.length) sm = s.after.map(strip).join('；').slice(0, 70) + '　' + sm; pose = 'clap'; }
    else if (X.k < 0) { big = head(X.s); sm = s.note.length ? strip(s.note.join('；')).slice(0, 80) : demo ? '' : t('yours'); if (!demo && s.note.length) sm += '　' + t('yours'); }
    else if (done) { const v = cxFmt(s.r); big = (s.lab ? s.lab + ' ＝ ' : '') + s.res.replace(/\s*→\s*$/, ''); sm = s.w === 2 ? t('shows', { v }) + '。' + t('near') : v.replace(/,/g, '') === s.t.raw.replace(/,/g, '') ? '' : t('shows', { v }); hl = '='; }
    else if (demo) { const k = ks[X.k]; hl = k; big = t('press', { k: lab(k) }); sm = word(k); }
    if (o) { if (o.big) big = o.big; if (o.sm !== undefined) sm = o.sm; if (o.hl) hl = o.hl; if (o.pose) pose = o.pose; }
    const im = img(pose); if (im && Q('.who').getAttribute('src') !== im) Q('.who').src = im;
    Q('.say b').textContent = big; Q('.say small').textContent = sm;
    el.querySelectorAll('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.a === X.mode)); const sb = Q('[data-a="snd"]'); if (sb) sb.classList.toggle('on', X.snd);
    Q('.st span').textContent = t('step', { i: X.s + 1, n: X.p.length }); Q('.st b').textContent = s.lab || '';
    Q('.ch').innerHTML = ks.map((k, i) => `<span class="${i < X.k || (i === X.k && (!demo || done)) ? 'ok' : (demo ? i === X.k : i === X.k + 1) ? 'on' : ''}">${esc(lab(k))}</span>`).join('');
    const cur = Q('.ch').children[Math.max(0, demo ? X.k : Math.min(X.k + 1, ks.length - 1))]; if (cur) Q('.ch').scrollLeft = cur.offsetLeft - Q('.ch').clientWidth / 2;
    Q('.lcd div').textContent = ks.slice(0, X.k + 1).join('') || '\u00a0'; Q('.lcd div').scrollLeft = 9999; Q('.lcd strong').textContent = done || X.end ? '= ' + cxFmt(s.r) : (X.k < 0 && X.s ? 'Ans = ' + cxFmt(ansOf(X.s)) : '0');
    el.querySelectorAll('.ks button').forEach((b) => { b.classList.toggle('on', b.dataset.k === hl); b.classList.remove('bad'); });
    const last = X.s === X.p.length - 1, C = [];
    if (X.end) C.push(['try', t(demo ? 'try' : 'redo'), 'p'], ['close', t('done')]);
    else if (demo) C.push(['prev', '‹ ' + t('prev'), '', X.s === 0 && X.k < 0], ['play', X.play ? '⏸ ' + t('pause') : '▶ ' + t('play'), 'p'], ['next', t('next') + ' ›'], ['spd', t(['slow', 'mid', 'fast'][X.spd])]);
    else C.push(['redo', '↺ ' + t('clear'), '', X.k < 0], ...(done ? [['next', last ? t('done') : t('nextstep'), 'p']] : []));
    Q('.ct').innerHTML = C.map((c) => `<button type="button" data-a="${c[0]}" class="${c[2] || ''}"${c[3] ? ' disabled' : ''}${c[0] === 'spd' ? ` aria-label="${t('speed')}"` : ''}>${c[0] === 'spd' ? '⏱ ' : ''}${esc(c[1])}</button>`).join('');
  }
  const SAY = { '÷': '除以', '×': '乘以', '−': '減', '+': '加', '(': '左括號', ')': '右括號', '^': '次方', '^2': '平方', '=': '等於', Ans: 'ANS', 'log(': 'log', 'ln(': 'L N', '√(': '根號', 'π': 'π', E: '乘以十的次方', '%': '百分比', 'exp(': 'E 的次方', '!': '階乘', 'sin(': 'sine', 'cos(': 'cosine', 'tan(': 'tangent' };
  function talk(cb) { // 念出來：數字整個念，念完才按下一鍵
    let s = ''; const ks = seq(X.s), k = ks[X.k], n = numAt(ks, X.k), zh = lang() === 'zh';
    if (X.end || X.k < 0 || k === '=') s = X.el.querySelector('.say b').textContent; else if (n) s = n.first ? n.v : ''; else s = zh ? SAY[k] || k : lab(k);
    if (!s) return cb(180);
    try {
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s.replace(/＝/g, zh ? '等於' : '=')); u.lang = { zh: 'zh-TW', en: 'en-US', tl: 'fil-PH', id: 'id-ID', vi: 'vi-VN', th: 'th-TH' }[lang()]; u.rate = [0.85, 1, 1.25][X.spd]; let f = 0; const go = () => { if (f++) return; clearTimeout(g); cb(120); }, g = setTimeout(go, 1500 + s.length * 260); u.onend = u.onerror = go; speechSynthesis.speak(u);
    } catch (e) { cb(600); }
  }
  function tick() { // 示範：自動往下按
    clearTimeout(tm); if (!X || X.mode !== 'demo' || !X.play || X.end) { if (X && X.end && X.snd) talk(() => { }); return; }
    const me = X, at = X.s + '/' + X.k, ks = seq(X.s), n = numAt(ks, X.k), b = [1.7, 1, 0.55][X.spd];
    const go = (d) => { if (X !== me || !X.play || at !== X.s + '/' + X.k) return; clearTimeout(tm); tm = setTimeout(() => { if (X === me && X.play) step(1); }, d); };
    if (X.snd) return talk(go);
    go(b * (X.k < 0 ? (X.p[X.s].note.length ? 3000 : 1500) : X.k === ks.length - 1 ? 2600 : n && !n.first ? 420 : 900));
  }
  function step(d) {
    if (!X) return; const n = seq(X.s).length;
    if (d > 0) { if (X.k < n - 1) X.k++; else if (X.s < X.p.length - 1) { X.s++; X.k = -1; } else { X.end = true; if (X.mode === 'try') gc('done', '計算機按法：自己按完'); } }
    else if (X.end) X.end = false; else if (X.k >= 0) X.k--; else if (X.s > 0) { X.s--; X.k = seq(X.s).length - 1; }
    draw(); tick();
  }
  function act(a) {
    if (!X) return; clearTimeout(tm); try { speechSynthesis.cancel(); } catch (e) { }
    if (a === 'close') return close();
    if (a === 'demo' || a === 'try') { const was = X.mode; X.mode = a; X.play = a === 'demo'; X.end = false; X.miss = 0; X.s = 0; X.k = -1; if (was !== a) gc(a, a === 'demo' ? '計算機按法：按給我看' : '計算機按法：換我按'); draw(); return tick(); }
    if (a === 'play') { X.play = !X.play; draw(); return X.play ? step(1) : undefined; }
    if (a === 'prev' || a === 'next') { X.play = false; step(a === 'next' ? 1 : -1); if (X && X.snd) talk(() => { }); return; }
    if (a === 'redo') { X.k = -1; X.end = false; return draw(); }
    if (a === 'spd') { X.spd = (X.spd + 1) % 3; ls('pk_cxg_spd', X.spd); draw(); return tick(); }
    if (a === 'snd') { X.snd = !X.snd; ls('pk_cxg_snd', X.snd ? '1' : '0'); draw(); return X.mode === 'demo' ? tick() : undefined; }
  }
  function press(k, b) { // 換我按
    if (!X || X.end) return; if (X.mode === 'demo') { X.play = false; return act('next'); }
    const ks = seq(X.s); if (X.k >= ks.length - 1) return step(1);
    if (k === 'AC' || k === 'CE') return act('redo'); if (k === '⌫') { if (X.k >= 0) { X.k--; draw({ big: t('press', { k: lab(ks[X.k + 1]) }), sm: '' }); } return; }
    const w = ks[X.k + 1];
    if (k !== w) { X.miss++; X.k0 = X.k; const n = numAt(ks, X.k + 1); draw({ big: t('here', { k: lab(w) }), sm: n && n.len > 1 ? t('num', { v: n.v }) : w === 'Ans' ? t('ans', { v: cxFmt(ansOf(X.s)) }) : T[lang()].tip[w] || '', hl: w, pose: 'think' }); if (b) { void b.offsetWidth; b.classList.add('bad'); } return; }
    X.k++; if (X.k === ks.length - 1) { draw(); if (X.snd) talk(() => { }); return; }
    X.k0 = null; const nx = ks[X.k + 1], n = numAt(ks, X.k + 1); draw({ big: '✔ ' + lab(k), sm: n && n.len > 1 ? t('num', { v: n.v }) : nx === 'Ans' ? t('ans', { v: cxFmt(ansOf(X.s)) }) : T[lang()].tip[nx] ? '「' + lab(nx) + '」' + T[lang()].tip[nx] : '' });
  }
  addEventListener('keydown', (e) => {
    if (!X || e.metaKey || e.ctrlKey || e.altKey) return; const m = { '*': '×', '/': '÷', '-': '−', Enter: '=', Backspace: '⌫' }[e.key] || e.key;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return close(); }
    if (e.key === 'Tab') return; const onBtn = e.target && e.target.closest && e.target.closest('#cxg button');
    if (onBtn && (e.key === 'Enter' || e.key === ' ')) { e.stopPropagation(); return; }
    e.stopPropagation();
    if (X.mode === 'demo') { if (e.key === 'ArrowRight') act('next'); else if (e.key === 'ArrowLeft') act('prev'); else if (e.key === ' ') { e.preventDefault(); act('play'); } }
    else if (m in keys().lab) { e.preventDefault(); press(m, X.el.querySelector(`[data-k="${CSS_esc(m)}"]`)); }
  }, true);
  const CSS_esc = (s) => s.replace(/["\\]/g, '\\$&');

  /* 接到各站的解析：feedback(q, i) 是全系列共用的函式名稱 */
  function hook() {
    if (typeof window.feedback !== 'function' || window.feedback._cxg || typeof calcBox !== 'function' || typeof cxEval !== 'function') return;
    const old = window.feedback;
    window.feedback = function (q) {
      const h = old.apply(this, arguments); let c = ''; try { c = card(q); } catch (e) { } if (!c) return h;
      let i = h.indexOf('<details class="more"'); // 職安乙級：放在「看完整解析」前面；其他站：接在步驟 3 後面
      if (i < 0) { i = h.indexOf('</div>', h.indexOf('🔎', h.indexOf('<ol class="steps">'))); if (i >= 0) i += 6; }
      return i < 0 ? h + c : h.slice(0, i) + c + h.slice(i);
    };
    window.feedback._cxg = 1;
  }
  window.CXG = { plan, norm, toKeys, keys, same, val, strip, open, close, card };
  hook();
})();
