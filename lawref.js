/* 📖 條文原文（全系列共用）：文字裡寫到「某某法第幾條」，就帶出全國法規資料庫的那一條
 * 資料：lawtext/index.js（名稱→代碼、修正日期）＋lawtext/<代碼>.json（看到哪一部才載入），由 tools/lawcheck/build.py 產生。
 * 用法：LawRef.refs(文字, { alias, max }) → 清單；LawRef.slot(r) → 一條的框；LawRef.fold(文字, 選項) → 收合的「看條文原文」 */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const N = '[0-9０-９零〇一二三四五六七八九十百]+', DG = { 零: 0, 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  const ART = `第\\s*(${N})\\s*(?:[-－]\\s*(${N})\\s*)?(?:(?:[、，,~～及和至]|－)\\s*${N}(?:[-－]${N})?\\s*)*條(?:\\s*之\\s*(${N}))?(?:\\s*第\\s*(${N})\\s*項)?(?:\\s*第\\s*(${N})\\s*款)?`;
  const SEP = new RegExp(`^(?:\\s|[、，,及與和或至「」《》]|以及|第\\s*${N}\\s*[項款目]|（[^）]{0,18}）|\\([^)]{0,18}\\))*$`);
  function num(s) {
    s = String(s).replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248)); if (/^\d+$/.test(s)) return +s;
    let n = 0, c = 0; for (const h of s) { if (h in DG) c = DG[h]; else if (h === '十') { n += (c || 1) * 10; c = 0; } else if (h === '百') { n += (c || 1) * 100; c = 0; } else return NaN; } return n + c;
  }
  const laws = () => (window.LAWTEXT && LAWTEXT.laws) || null, REC = new Map();
  function names(alias) {   // 名稱＋簡稱的比對式；同一份簡稱表只建一次
    if (REC.has(alias)) return REC.get(alias);
    const T = laws(), map = {}; for (const n in T) map[n] = n; for (const a in alias || {}) if (T[alias[a]] && !map[a]) map[a] = alias[a];
    const all = Object.keys(map).sort((a, b) => b.length - a.length).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (x.endsWith('法') ? '(?![令規律]|施行細則)' : ''));
    const r = { map, re: new RegExp(`(${all.join('|')})|${ART}`, 'g') }; REC.set(alias, r); return r;
  }
  function refs(text, o) {
    o = o || {}; const out = [], seen = new Set(); if (!text || !laws()) return out;
    const { map, re } = names(o.alias || null), s = String(text).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/[\u200b-\u200f\u2060-\u206f\ufeff]/g, ''); let cur = null, end = 0, m; re.lastIndex = 0;
    while ((m = re.exec(s)) && out.length < (o.max || 4)) {
      if (m[1]) {   // 簡稱或很短的名稱前面還黏著別的字，可能是另一部法規（如「…機構管理辦法」）
        const full = map[m[1]] === m[1] && m[1].length > 4, p = s[m.index - 1] || ''; cur = full || !/[\u4e00-\u9fff]/.test(p) || '依據照按與及和或並見參違反於對在之的為合守循即如'.includes(p) ? map[m[1]] : null; end = re.lastIndex; continue;
      }
      if (!cur || !SEP.test(s.slice(end, m.index))) { cur = null; continue; }
      end = re.lastIndex; const a = num(m[2]), b = m[3] ? num(m[3]) : m[4] ? num(m[4]) : 0; if (!a || isNaN(a) || isNaN(b)) continue;
      const fl = b ? `${a}-${b}` : `${a}`, L = laws()[cur], x = m[5] ? num(m[5]) : 0, k = m[6] ? num(m[6]) : 0; if (seen.has(cur + fl)) continue; seen.add(cur + fl);
      out.push({ name: cur, fl, pc: L[0], ver: L[1], x, k, url: `https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=${L[0]}&flno=${fl}` });
    }
    return out;
  }
  const base = (document.currentScript && document.currentScript.src || '').replace(/lawref\.js.*$/, '') || '../', DOC = {};
  const get = (pc) => DOC[pc] || (DOC[pc] = fetch(`${base}lawtext/${pc}.json?v=${LAWTEXT.date}`).then((r) => { if (!r.ok) throw r.status; return r.json(); }).catch((e) => { delete DOC[pc]; throw e; }));
  const KUAN = /^\s*[一二三四五六七八九十]+、/, isK = (l) => KUAN.test(l);
  /** 條文 → 先看的重點與全文：有寫第幾款就只帶出那一款，沒寫就看整條（太長先收起來） */
  function pick(txt, x, k) {
    const G = []; txt.split('\n').forEach((l) => { if ((isK(l) || /^\s*[（(][一二三四五六七八九十]+[）)]/.test(l)) && G.length) G[G.length - 1].push(l); else G.push([l]); });   // 一項＝開頭那一行＋底下各款
    const fmt = (L, hit) => L.map((l) => `<p${isK(l) ? ' class="lawk"' : ''}>${l === hit ? `<mark>${esc(l)}</mark>` : esc(l)}</p>`).join('');
    const g = G[(x || 0) - 1] || (k ? G.find((a) => a.filter(isK).length >= k) : null) || null, hit = g && k ? g.filter(isK)[k - 1] : null, all = fmt(txt.split('\n'), hit);
    if (hit) { let i = g.indexOf(hit) + 1; const sub = []; while (i < g.length && !isK(g[i])) sub.push(g[i++]); return { top: fmt([g[0], hit, ...sub], hit), all: txt.length > g[0].length + hit.length + sub.join('').length + 10 ? all : '' }; }
    if (txt.length <= 260) return { top: all, all: '' };
    const first = (x && g ? g : G[0])[0]; return { top: `<p>${esc(first.length > 200 ? first.slice(0, 200) + '…' : first)}</p>`, all };
  }
  function fill(root) {
    (root || document).querySelectorAll('.lawt[data-pc]').forEach(async (el) => {
      if (el.closest('details:not([open])')) return;   // 收合的等打開才載入
      const { pc, fl, x, k } = el.dataset; delete el.dataset.pc;
      try {
        const d = await get(pc), t = d.a[fl]; if (!t) return void el.remove();
        const p = pick(t, +x, +k), today = new Date(Date.now() + 288e5).toISOString().slice(0, 10).replace(/-/g, ''), fut = d.e && d.e[0] > today && new RegExp(`(^|[^0-9-])${fl}([^0-9-]|$)`).test(d.e[1]);
        el.innerHTML = /^[（(]刪除[）)]$/.test(t) ? '<p class="lawe">⚠️ 現行法規這一條已經刪除，請查新的規定寫在哪一條。</p>' : `${fut ? `<p class="lawe">⚠️ 這一條有部分還沒施行：${esc(d.e[1])}</p>` : ''}${p.top}${p.all ? `<details><summary>看第 ${fl} 條全文</summary>${p.all}</details>` : ''}`;
      } catch (e) { el.innerHTML = '<small>條文沒有載入成功，請點上面的連結看官網。</small>'; }
    });
  }
  const slot = (r) => { setTimeout(fill, 0); return `<div class="lawt" data-pc="${r.pc}" data-fl="${r.fl}" data-x="${r.x || 0}" data-k="${r.k || 0}"><small>條文載入中…</small></div>`; };
  const date = () => `條文取自全國法規資料庫（${LAWTEXT.date} 的版本），之後若再修正以官網為準。`;
  /** 收合的一塊：📖 看條文原文（n 條） */
  function fold(text, o) {
    const R = refs(text, Object.assign({ max: 8 }, o)); if (!R.length) return '';
    return `<details class="lawfold" ontoggle="if(this.open)LawRef.fill(this)"><summary>📖 對照現行條文原文（${R.length} 條）</summary>${R.map((r) => `<a class="lawh" href="${r.url}" target="_blank" rel="noopener"><b>${esc(r.name)}</b> 第 ${r.fl} 條 ↗ <small>民國 ${r.ver} 修正</small></a>${slot(r)}`).join('')}<small>${(o && o.note) || ''}${date()}</small></details>`;
  }
  const st = document.createElement('style');
  st.textContent = '.lawt{margin:-2px 0 8px;padding:8px 12px;border-left:4px solid #7a3cd6;background:var(--card,#fff);color:var(--ink,#14213d);border-radius:0 8px 8px 0;font-size:15px;line-height:1.65;white-space:normal}.lawt p{margin:0 0 4px}.lawt p.lawk{padding-left:2em;text-indent:-2em}.lawt mark{background:#ffe89a;color:#14213d;padding:1px 2px}.lawt summary{cursor:pointer;font-size:14px;padding:8px 0;min-height:40px}.lawt .lawe{color:var(--ng,#b3261e);font-size:14px}' +
    '.lawfold{margin:10px 0;padding:4px 12px;border:1px solid var(--line,#ccd3df);border-radius:10px;background:var(--sub,#f6f8fc)}.lawfold>summary{cursor:pointer;font-weight:700;padding:10px 0;min-height:44px}.lawfold>small{display:block;color:var(--mute,#56607a);padding:0 0 8px}.lawh{display:block;padding:8px 2px 6px;color:inherit;text-decoration:none}.lawh small{color:var(--mute,#56607a)}';
  (document.head || document.documentElement).appendChild(st);
  window.LawRef = { refs, slot, fill, fold, date, num };
})();
