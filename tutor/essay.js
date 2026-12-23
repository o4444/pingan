/* ✍️ 申論題練習（延遲載入；目前用在消防設備士 fse、消防設備師 fsp、公職國營 gov；室內裝修 idm 是自編術科卷，見 CFG.self）
 * 題目：tutor/pool/essay_*.js（原稿在 tools/tutor/raw/，由 tools/tutor/build.py 產生）。題目是考選部官方原題，參考答案與評分要點是本站自編。
 * 進入點是 site.js 的 startEssay()；批改走 Worker /grade（免費每天 5 題，和技師、甲級共用同一份額度 pe_ai_day）。
 * 紀錄：<站>_essay {題號:{n,best,last,at}}、<站>_essay_d_<題號> 草稿（sync.js 會自動同步）。 */
(function () {
  const API = 'https://pingan.mrchenshenhao.workers.dev', FREE = 5, CFG = SITE.essay, B = window.SITE_ESSAY, K = SITE.key + '_essay';
  const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const put = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) { } };
  const js = (k) => { try { return JSON.parse(get(k) || '{}') || {}; } catch (e) { return {}; } };
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const sup = s => esc(s).replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>').replace(/\^([\d.]+)/g, '<sup>$1</sup>');
  const ev = (k, t) => dvGc('essay-' + k, t);
  const day = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const used = () => { const o = js('pe_ai_day'); return o.d === day() ? +o.n || 0 : 0; };
  const left = () => dvPro() ? Infinity : Math.max(0, FREE - used());
  const setUsed = n => put('pe_ai_day', JSON.stringify({ d: day(), n }));
  const rnd = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
  const dev = () => { let d = get('pe_dev'); if (!d) put('pe_dev', d = rnd()); return d; };
  const fmtN = n => Math.round(n * 10) / 10;
  // 這一站的卷＝own；延伸練習＝ext（設備師站放設備士的題目）；年度新的在前；role＝卷別的名稱與批改考試別（build.py 的 ROLE）
  const PS = B.papers.filter(p => CFG.own.includes(p.r)).concat(B.papers.filter(p => (CFG.ext || []).includes(p.r)));
  const QS = PS.flatMap(p => p.q.map(q => Object.assign(q, { p })));
  const isExt = p => !CFG.own.includes(p.r);
  const ROLE = CFG.role, lvl = p => ROLE[p.r][0], kinds = CFG.own.length > 1, SF = CFG.self, // SF：整份都是自編題（12600 術科），文案與排版不同，並可抽新制 12 題
    MKK = K + '_mk', yrs = a => [...new Set(a.map(p => p.y))].sort().join('、') + ' 年';
  let LAST = 0, LASTR = '', CUR = null, T0 = 0, TM = 0, PICK = [], BUSY = false;

  const st = document.createElement('style');
  st.textContent = `.ezq{font-size:17px;line-height:1.75;margin:8px 0 12px;white-space:pre-line;overflow-wrap:anywhere}
.ezt{width:100%;box-sizing:border-box;font:inherit;font-size:16px;line-height:1.7;padding:12px;border-radius:10px;border:2px solid var(--line);min-height:240px;resize:vertical;background:#fff;color:inherit}
.ezbar{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px;color:var(--mute);margin:6px 0}
.ezit{display:flex;gap:10px;align-items:flex-start;width:100%;font:inherit;color:inherit;text-align:left;padding:12px 0;border:0;border-bottom:1px solid var(--line);background:none;cursor:pointer}
.ezit:last-child{border-bottom:0}.ezit>span:first-child{flex:none;font-size:20px}.ezit b{display:block;font-size:16px;line-height:1.55}.ezit small{color:var(--mute)}
.ezr{font-size:16px;line-height:1.75;overflow-wrap:anywhere}.ezr h4{margin:14px 0 4px;font-size:16.5px;color:var(--ink)}.ezr p{margin:3px 0}.ezr .s1{padding-left:1.4em;text-indent:-1.4em}.ezr .s2{padding-left:3em;text-indent:-1.9em}.ezr .fx{background:#f3f5fa;border-left:3px solid var(--ink);padding:4px 10px;margin:3px 0;border-radius:0 6px 6px 0}.ezr sup{font-size:.72em;line-height:0}
.ezp{padding:10px 0;border-bottom:1px solid var(--line);font-size:15px;line-height:1.6}.ezp:last-child{border-bottom:0}.ezp .n{color:var(--mute);display:block}.ezp .f{color:#9a4b00;display:block}
.ezpk{display:flex;gap:6px;margin-top:6px}.ezpk button{flex:1;font:inherit;font-size:15px;font-weight:700;min-height:44px;border:2px solid var(--line);border-radius:10px;background:#fff;color:inherit;cursor:pointer}.ezpk button.on{background:var(--ink);border-color:var(--ink);color:#fff}
.ezsum{position:sticky;bottom:0;background:var(--card);padding:10px 0;font-weight:900;font-size:18px;border-top:2px solid var(--ink)}
.ezfig{margin:0 0 12px}.ezfig svg{display:block;width:100%;max-width:440px;height:auto;margin:0 auto;background:#fff;border:1px solid var(--line);border-radius:10px}.ezfig figcaption,.eznote{font-size:14px;color:var(--mute);line-height:1.6}
.ezwarn{background:#fff8e1;border:1px solid #f0d980;border-radius:10px;padding:10px 12px;font-size:14.5px;line-height:1.6;margin:10px 0;color:#4a3b00}
.ezlaw a{display:block;padding:10px;margin:6px 0;border-radius:8px;background:#f4f7fd;border:1px solid #dbe3f1;text-decoration:none;color:var(--ink);font-size:15px}
details.ezx>summary{cursor:pointer;font-weight:700;font-size:17px;padding:4px 0}`;
  document.head.appendChild(st);

  // 附圖依原卷重畫（題目的文字與數字不變）
  const FIG = {
    part: `<svg viewBox="0 0 440 420" role="img" aria-label="輕鋼架石膏板隔間牆垂直剖面，標示 1 到 6 的位置"><g stroke="#333" stroke-width="2"><path d="M60 20H380V58H60z" fill="#d9d9d9"/><path d="M60 362H380V400H60z" fill="#d9d9d9"/></g><g stroke="#888" stroke-width="1"><path d="M75 55l20-32M125 55l20-32M175 55l20-32M225 55l20-32M275 55l20-32M325 55l20-32M75 397l20-32M125 397l20-32M175 397l20-32M225 397l20-32M275 397l20-32M325 397l20-32"/></g><path d="M196 82H244V338H196z" fill="#fff4c9"/><g stroke="#d9a400" stroke-width="2" fill="none"><path d="M200 100q10-12 20 0t20 0M200 130q10-12 20 0t20 0M200 160q10-12 20 0t20 0M200 190q10-12 20 0t20 0M200 220q10-12 20 0t20 0M200 250q10-12 20 0t20 0M200 280q10-12 20 0t20 0M200 310q10-12 20 0t20 0"/></g><g fill="none" stroke="#2459c7" stroke-width="5"><path d="M192 86V62H248V86"/><path d="M192 334V358H248V334"/></g><g stroke="#5a6b85" stroke-width="4"><path d="M196 72V350M244 72V350"/></g><g fill="#f0ece4" stroke="#333" stroke-width="1.5"><path d="M174 68H190V350H174z"/><path d="M250 68H266V350H250z"/></g><g fill="#c0392b"><path d="M174 58H190V68H174zM250 58H266V68H250zM174 350H190V362H174zM250 350H266V362H250z"/></g><g stroke="#333" stroke-width="1.3" fill="none"><path d="M205 62L118 88"/><path d="M205 358L118 332"/><path d="M196 230L118 230"/><path d="M262 170L330 170"/><path d="M226 262L330 262"/><path d="M262 63L330 96"/></g><g fill="#fff" stroke="#333" stroke-width="1.5"><circle cx="104" cy="90" r="15"/><circle cx="104" cy="330" r="15"/><circle cx="104" cy="230" r="15"/><circle cx="345" cy="170" r="15"/><circle cx="345" cy="262" r="15"/><circle cx="345" cy="98" r="15"/></g><g font-size="17" font-weight="700" fill="#222" text-anchor="middle" font-family="sans-serif"><text x="104" y="96">1</text><text x="104" y="336">2</text><text x="104" y="236">3</text><text x="345" y="176">4</text><text x="345" y="268">5</text><text x="345" y="104">6</text></g><g font-size="14" fill="#444" font-family="sans-serif"><text x="386" y="44">樓板</text><text x="386" y="386">地面</text></g></svg>`,
    vent: `<svg viewBox="0 0 440 260" role="img" aria-label="起火室單一開口的中性帶與氣流示意圖"><path d="M30 25H232V65H30z" fill="#ffe3d3"/><path d="M30 65H232V132H30z" fill="#fff1e8"/><g fill="none" stroke="#333" stroke-width="5"><path d="M30 235V25H232V60M232 210V235M30 235H420"/></g><path d="M130 132H330" stroke="#666" stroke-width="2" stroke-dasharray="7 5"/><g stroke="#c0392b" stroke-width="3" fill="#c0392b"><path d="M200 78H278M200 100H258" fill="none"/><path d="M278 71l14 7-14 7zM258 93l14 7-14 7z"/></g><g stroke="#2459c7" stroke-width="3" fill="#2459c7"><path d="M200 190H290M218 166H272" fill="none"/><path d="M200 183l-14 7 14 7zM218 159l-14 7 14 7z"/></g><g fill="none" stroke="#333" stroke-width="1.5"><path d="M348 60V132M342 60h12M342 132h12M348 132V210M342 210h12M400 60V210M394 60h12M394 210h12"/></g><g font-size="15" fill="#222" font-family="sans-serif"><text x="50" y="112">T<tspan dy="4" font-size="11">F</tspan><tspan dy="-4">, ρ</tspan><tspan dy="4" font-size="11">F</tspan></text><text x="44" y="52">起火室</text><text x="252" y="40">室外 T<tspan dy="4" font-size="11">0</tspan><tspan dy="-4">, ρ</tspan><tspan dy="4" font-size="11">0</tspan></text><text x="294" y="90" fill="#c0392b">ṁ<tspan dy="4" font-size="11">out</tspan></text><text x="150" y="210" fill="#2459c7">ṁ<tspan dy="4" font-size="11">in</tspan></text><text x="356" y="101">h<tspan dy="4" font-size="11">F</tspan></text><text x="356" y="176">h<tspan dy="4" font-size="11">0</tspan></text><text x="407" y="140">H</text><text x="66" y="152" font-size="13" fill="#555">中性帶</text></g></svg>`,
    wall: `<svg viewBox="0 0 440 250" role="img" aria-label="地面火源與牆面 A 點的位置圖"><g fill="none" stroke="#333" stroke-width="2"><path d="M30 205H400"/><path d="M340 205V25" stroke-width="6"/><path d="M90 205L337 55" stroke-dasharray="6 5" stroke="#c0392b"/><path d="M90 228H340M90 222v12M340 222v12" stroke-width="1.5"/><path d="M372 55V205M366 55h12M366 205h12" stroke-width="1.5"/></g><path d="M90 205c-26-18-14-40-4-58 4 12 8 12 10 4 14 14 24 40-6 54z" fill="#ff8a3d" stroke="#c0392b"/><circle cx="337" cy="55" r="6" fill="#c0392b"/><g font-size="16" fill="#222" font-family="sans-serif"><text x="312" y="46">A</text><text x="195" y="246">2 m</text><text x="382" y="136">1.5 m</text><text x="28" y="135">Q＝1000 kW</text><text x="352" y="24">牆壁</text></g></svg>`,
    flow: `<svg viewBox="0 0 440 210" role="img" aria-label="氣體由空間 1 經空間 2 流到空間 3 的示意圖"><g fill="none" stroke="#333" stroke-width="5"><path d="M20 30H420M20 180H420M150 30V85M150 125V180M290 30V85M290 125V180"/></g><g stroke="#2459c7" stroke-width="3" fill="#2459c7"><path d="M105 105H185M245 105H325" fill="none"/><path d="M185 97l14 8-14 8zM325 97l14 8-14 8z"/></g><g font-size="15" fill="#222" font-family="sans-serif" text-anchor="middle"><text x="82" y="58">空間 1</text><text x="82" y="78">T₁, ρ₁</text><text x="220" y="58">空間 2</text><text x="220" y="78">T₂, ρ₂</text><text x="357" y="58">空間 3</text><text x="357" y="78">T₃, ρ₃</text><text x="172" y="145">A₁, α</text><text x="312" y="145">A₂, α</text><text x="150" y="202">Δp₁</text><text x="290" y="202">Δp₂</text></g></svg>`
  };
  const refHtml = t => '<div class="ezr">' + t.split('\n').map(l => {
    const h = sup(l.trim());
    if (/^[一二三四五六七八九十]+、/.test(l)) return `<h4>${h}</h4>`;
    if (/^　/.test(l)) return `<p class="fx">${h}</p>`;
    if (/^（\d+）/.test(l)) return `<p class="s2">${h}</p>`;
    if (/^\d+\. /.test(l)) return `<p class="s1">${h}</p>`;
    return `<p>${h}</p>`;
  }).join('') + '</div>';
  const lawHtml = q => `<div class="ezlaw"><p class="eznote" style="margin:12px 0 0">出處：${esc(q.src)}</p>${(q.l || []).map(k => B.laws[k]).filter(x => x && x[1]).map(x => `<a href="${x[1]}" target="_blank" rel="noopener">📜 ${esc(x[0])} ↗</a>`).join('')}</div>`;
  const top = () => window.scrollTo(0, 0);
  const show = h => { $('#app').innerHTML = h; };
  function stop() { clearInterval(TM); TM = 0; }

  function row(q) {
    const r = js(K)[q.id], ok = r && r.best >= q.s * 0.6, d = get(K + '_d_' + q.id);
    return `<button class="ezit" onclick="EZ.ask('${q.id}')"><span>${r ? (ok ? '✅' : '🟠') : d ? '📝' : '⬜'}</span><span><b>第${q.no}題　${esc(q.q.replace(/\s+/g, ' ').slice(0, 44))}…</b><small>${q.s} 分${r ? `・最佳 ${r.best} 分・寫過 ${r.n} 次` : d ? '・有草稿' : '・還沒寫'}</small></span></button>`;
  }
  function paper(p) {
    const s = js(K), done = p.q.filter(q => s[q.id]), sum = fmtN(done.reduce((a, q) => a + s[q.id].best, 0)), full = p.q.reduce((a, q) => a + q.s, 0);
    return `<div class="panel"><h2 style="margin:0 0 2px">${esc(p.sub)}</h2><p class="eznote" style="margin:0">${SF ? `自編模擬題・${p.q.length} 題 ${full} 分・${p.min} 分鐘` : `${p.y} 年${lvl(p)}・代號 ${p.code}・${p.calc ? '可以用計算機' : '不能用計算機'}`}${done.length ? `・最佳合計 <b>${sum}</b>／${full} 分` : ''}</p>${p.q.map(row).join('')}</div>`;
  }
  const quota = () => dvPro() ? '已解鎖：AI 批改不限題數。' : `免費每天 AI 批改 ${FREE} 題（和技師、甲級共用），今天還剩 <b>${left()}</b> 題；自己對要點評分不限次數。`;
  // 舊年度收合成一組，標題寫已寫幾題；最近寫過這一年的題目就先展開
  const older = (own, s) => [...new Set(own.map(p => p.y))].slice(1).map(y => { const ps = own.filter(p => p.y === y), qs = ps.flatMap(p => p.q), d = qs.filter(q => s[q.id]).length; return `<div class="panel" style="padding:14px 20px"><details class="ezx"${d || LAST === y ? ' open' : ''} data-y="${y}"><summary>📜 ${y} 年官方原題 ${qs.length} 題${d ? `（已寫 ${d}）` : ''}</summary>${ps.map(paper).join('')}</details></div>`; }).join('');
  // 一站有好幾種考試（公職國營）：每種考試收成一組，寫過或剛寫過的那組先展開
  const byKind = (own, s) => CFG.own.map((r, i) => { const ps = own.filter(p => p.r === r), qs = ps.flatMap(p => p.q), d = qs.filter(q => s[q.id]).length; return ps.length ? `<div class="panel" style="padding:14px 20px"><details class="ezx"${d || LASTR === r || (!i && !LASTR) ? ' open' : ''} data-y="${r}"><summary>🏛️ ${yrs(ps)}${ROLE[r][0]} ${ps.length} 科 ${qs.length} 題${d ? `（已寫 ${d}）` : ''}</summary>${ps.map(paper).join('')}</details></div>` : ''; }).join('');
  // ---- 新制模擬卷：A、B、C 卷各抽 4 題，每題 20 分換算成 25 分（官方只公布總分 300、180 分及格，沒有公布每題配分）----
  const mk = () => { const m = js(MKK); return m.ids && m.ids.every(i => QS.some(q => q.id === i)) ? m : null; };
  function draw() {
    if (mk() && !confirm('重新抽 12 題？這一份的成績會清掉（各題的最佳成績不受影響）。')) return;
    const ids = 'abc'.split('').flatMap(c => QS.filter(q => q.p.k[1] === c).map(q => [Math.random(), q.id]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]));
    put(MKK, JSON.stringify({ ids, sc: {}, at: Date.now() })); ev('draw12', '抽新制 12 題'); list();
  }
  function mkPanel() {
    const m = mk(), h = '<h2 style="margin:0 0 4px">🎲 新制模擬卷（12 題）</h2>';
    if (!m) return `<div class="panel" style="border:2px solid var(--hi)">${h}<p class="eznote" style="margin:0 0 10px">116 年 7 月 1 日起報檢的人，術科是 1 卷 12 題、2 小時、總分 300 分，180 分及格。從下面的題目抽 12 題，照新制練一次。</p><button class="btn pri" onclick="EZ.draw()">抽 12 題</button></div>`;
    const v = m.ids.filter(i => m.sc[i] != null), sum = fmtN(v.reduce((a, i) => { const q = QS.find(x => x.id === i); return a + m.sc[i] / q.s * 25; }, 0)), end = v.length === m.ids.length;
    return `<div class="panel" style="border:2px solid var(--hi)">${h}<p class="eznote" style="margin:0">已寫 ${v.length}／12 題・目前 <b>${sum}</b>／300 分${end ? (sum >= 180 ? '，達到 180 分及格線 🎉' : '，還沒到 180 分') : ''}。每題約 10 分鐘。每題 25 分是本站換算，官方沒有公布每題配分。</p>${m.ids.map((i, n) => { const q = QS.find(x => x.id === i); return `<button class="ezit" onclick="EZ.ask('${i}')"><span>${m.sc[i] != null ? (m.sc[i] >= q.s * 0.6 ? '✅' : '🟠') : '⬜'}</span><span><b>${n + 1}. ${esc(q.q.replace(/\s+/g, ' ').slice(0, 40))}…</b><small>${esc(q.p.sub.slice(0, 3))}${m.sc[i] != null ? `・${fmtN(m.sc[i] / q.s * 25)}／25 分` : '・還沒寫'}</small></span></button>`; }).join('')}<div class="row"><button class="btn ghost" onclick="EZ.draw()">重新抽題</button></div></div>`;
  }
  // 自編術科卷：一卷收成一組，寫過或剛寫過的先展開
  const selfPapers = (own, s) => own.map((p, i) => { const d = p.q.filter(q => s[q.id]).length; return `<div class="panel" style="padding:14px 20px"><details class="ezx"${LASTR === p.k || (!LASTR && !i) ? ' open' : ''}><summary>📝 ${esc(p.sub.split('（')[0])}（${p.q.length} 題）${d ? `（已寫 ${d}）` : ''}</summary>${paper(p)}</details></div>`; }).join('');
  function list() {
    stop(); CUR = null; const own = PS.filter(p => !isExt(p)), ext = PS.filter(isExt), n = own.reduce((a, p) => a + p.q.length, 0), s = js(K), dn = own.flatMap(p => p.q).filter(q => s[q.id]).length;
    show(`<div class="panel"><h1 style="margin-top:0">✍️ ${SF ? SF.t : '申論題'}練習</h1><p class="sub" style="margin-bottom:8px">${SF ? '自編模擬題' : `考選部 ${yrs(own)}官方原題`} ${n} 題，已寫 ${dn} 題。寫完可以交給 AI 批改，也可以自己對評分要點打分數。</p>
    <div class="ezwarn">${SF ? SF.info : '考選部不公布申論題答案。這裡的<b>參考答案和評分要點是本站自編</b>，法條依 115 年 12 月現行規定整理，實際給分以閱卷委員為準。'}</div><p class="eznote" style="margin:0">${quota()}</p></div>
    ${SF ? mkPanel() + selfPapers(own, s) : kinds ? byKind(own, s) : own.filter(p => p.y === own[0].y).map(paper).join('') + older(own, s)}${ext.length ? `<div class="panel" style="padding:14px 20px"><details class="ezx"${ext.some(p => p.q.some(q => s[q.id])) ? ' open' : ''}><summary>📎 延伸：消防${ROLE[CFG.ext[0]][0]}申論題 ${ext.reduce((a, p) => a + p.q.length, 0)} 題</summary><p class="eznote">科目重疊，題目比較短，適合拿來暖身。</p>${ext.map(paper).join('')}</details></div>` : ''}` + sponsor() + foot());
    top(); ev('open', '申論題列表');
    say('present', dn ? `你已經寫了 <b>${dn}</b> 題${SF ? '術科' : '申論'}。先挑還沒寫的，再回頭補低於六成的。` : (SF ? '術科' : '申論題') + '最重要的是<b>動手寫</b>。先挑一題，不看答案寫完，再對評分要點。');
  }
  function ask(id) {
    const q = QS.find(x => x.id === id); if (!q) return list(); stop(); CUR = q; LAST = q.p.y; LASTR = SF ? q.p.k : q.p.r; PICK = []; BUSY = false; T0 = Date.now();
    const p = q.p, all = QS.filter(x => isExt(x.p) === isExt(p)), i = all.indexOf(q), d = get(K + '_d_' + id), mins = Math.round(p.min * q.s / 100);
    show(`<div class="panel"><div class="badges"><span class="bd lv">${SF ? '✍️ 自編模擬題' : '🏛️ 官方原題'}</span><span class="bd">${SF ? '' : p.y + ' 年' + lvl(p) + '　'}${esc(p.sub)}</span><span class="bd">第${q.no}題・${q.s} 分</span></div>
    <div class="ezq">${sup(q.q)}</div>${q.g ? `<figure class="ezfig">${FIG[q.g] || ''}<figcaption>${SF ? '自編示意圖，不照比例' : esc(q.gt)}</figcaption></figure>` : ''}
    <div class="ezbar"><span id="ezT">⏱ 00:00</span><span>建議 ${mins} 分鐘內寫完</span><span>評分要點 ${q.pt.length} 個</span></div>
    <textarea id="ezA" class="ezt" maxlength="3000" aria-label="作答區" placeholder="分點作答：一、… 二、…&#10;計算題寫出公式、代入、單位和答案；引用法規寫出名稱和條次。">${esc(d)}</textarea>
    <div class="ezbar"><span id="ezN">${d.length}／3000 字</span><span>草稿會自動存在這台裝置</span></div>
    ${p.calc ? calcBox().replace('<details class="cxbox" open>', '<details class="cxbox">') : ''}
    <div class="row"><button class="btn pri" id="ezB" onclick="EZ.grade()">📤 交卷・AI 批改${dvPro() ? '' : `（今天剩 ${left()} 題）`}</button><button class="btn yel" onclick="EZ.self()">✅ 自己對要點評分</button><button class="btn ghost" onclick="EZ.list()">回題目列表</button></div>
    <p class="eznote" style="margin:10px 0 0">按 AI 批改時，你寫的答案會送到批改服務，請不要寫姓名等個人資料。</p></div><div id="ezF"></div>
    <div class="row" style="justify-content:space-between">${i > 0 ? `<button class="btn ghost" onclick="EZ.ask('${all[i - 1].id}')">‹ 上一題</button>` : '<span></span>'}${i < all.length - 1 ? `<button class="btn ghost" onclick="EZ.ask('${all[i + 1].id}')">下一題 ›</button>` : ''}</div>` + foot());
    const a = $('#ezA'); let t = 0;
    a.addEventListener('input', () => { $('#ezN').textContent = a.value.length + '／3000 字'; clearTimeout(t); t = setTimeout(() => put(K + '_d_' + id, a.value), 400); });
    a.addEventListener('blur', () => put(K + '_d_' + id, a.value));
    a.addEventListener('focus', () => cxAway());
    TM = setInterval(() => { const e = $('#ezT'); if (!e || CUR !== q) return stop(); e.textContent = '⏱ ' + mmss((Date.now() - T0) / 1000); }, 1000);
    top(); ev('ask', '申論題作答'); tutorMin = true; document.getElementById('tutor').classList.add('min');
  }
  function record(q, total) {
    const s = js(K), r = s[q.id] = s[q.id] || { n: 0, best: 0 }; r.n++; r.last = total; r.best = Math.max(r.best, total); r.ok = r.best >= q.s * 0.6 ? 1 : 0; r.at = Date.now(); put(K, JSON.stringify(s));
    const m = SF && mk(); if (m && m.ids.includes(q.id)) { m.sc[q.id] = total; put(MKK, JSON.stringify(m)); }
    stuLog('w', total >= q.s * 0.6);
  }
  const next = q => { const all = QS.filter(x => isExt(x.p) === isExt(q.p)), s = js(K), i = all.indexOf(q); return all.slice(i + 1).concat(all.slice(0, i)).find(x => !s[x.id]) || all[i + 1]; };
  const refPanel = q => { const n = next(q); return `<div class="panel"><h2 style="margin-top:0">📖 參考答案</h2>${q.n ? `<div class="ezwarn">⚠️ ${sup(q.n)}</div>` : ''}${refHtml(q.a)}${lawHtml(q)}<p class="eznote">參考答案為本站自編，不是官方答案；法規請以全國法規資料庫現行條文為準。</p><div class="row"><button class="btn" onclick="EZ.ask('${q.id}')">再寫一次</button>${n ? `<button class="btn pri" onclick="EZ.ask('${n.id}')">下一題 ›</button>` : ''}<button class="btn ghost" onclick="EZ.list()">題目列表</button></div></div>`; };
  const feed = h => { const f = $('#ezF'); if (!f) return; f.innerHTML = h; const hh = e => { const x = document.querySelector(e); return x ? x.offsetHeight : 0; }; f.style.scrollMarginTop = Math.max(hh('header'), hh('#subnotice')) + 18 + 'px'; f.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; // 上方固定列會擋住，留出高度
  // 自己對要點給分：0／一半／滿分，離線也能用
  function self(why) {
    const q = CUR; if (!q) return; const a = $('#ezA'); if (a) put(K + '_d_' + q.id, a.value); clearInterval(TM); PICK = q.pt.map(() => null);
    feed(`${why ? `<div class="ezwarn">${why}</div>` : ''}<div class="panel"><h2 style="margin-top:0">✅ 對照評分要點</h2><p class="eznote" style="margin:0">看看自己的答案有沒有寫到，每一點選一個分數。</p>${q.pt.map((x, i) => `<div class="ezp">${sup(x[1])}（${x[0]} 分）<div class="ezpk" id="ezk${i}">${[[0, '沒寫到'], [x[0] / 2, '寫一半'], [x[0], '有寫到']].map(([v, t], j) => `<button onclick="EZ.pick(${i},${j})">${t} ${v}</button>`).join('')}</div></div>`).join('')}<div class="ezsum" id="ezS">0／${q.s} 分</div><div class="row"><button class="btn pri" id="ezD" onclick="EZ.done()">記錄這次分數</button></div></div>` + refPanel(q));
    ev('self', '申論題自己評分');
  }
  function pick(i, j) {
    const q = CUR; if (!q) return; PICK[i] = [0, q.pt[i][0] / 2, q.pt[i][0]][j]; document.querySelectorAll('#ezk' + i + ' button').forEach((b, k) => b.classList.toggle('on', k === j));
    const n = PICK.filter(x => x != null).length; $('#ezS').textContent = `${fmtN(PICK.reduce((a, x) => a + (x || 0), 0))}／${q.s} 分${n < PICK.length ? `（還有 ${PICK.length - n} 點沒選）` : ''}`;
  }
  function done() {
    const q = CUR, b = $('#ezD'); if (!q || !b || b.disabled) return; if (PICK.every(x => x == null)) { alert('先為每個評分要點選一個分數，再記錄。'); return; }
    const t = fmtN(PICK.reduce((a, x) => a + (x || 0), 0)); record(q, t); b.disabled = true; b.textContent = `已記錄 ${t}／${q.s} 分`; essayDone(); ev('selfdone', '申論題自評完成');
  }
  async function redeem() { // 已解鎖但這台裝置沒有批改權杖：有留解鎖碼就自動換發
    const code = get('pe_code'); if (!dvPro() || get('pe_tok') || !code) return;
    try { const r = await fetch(API + '/redeem', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, tok: get('sync_tok') }) }); const j = await r.json(); if (j.token) put('pe_tok', j.token); } catch (e) { }
  }
  async function grade() {
    const q = CUR, a = $('#ezA'), b = $('#ezB'); if (!q || !a || BUSY) return; const ans = a.value.trim(); put(K + '_d_' + q.id, a.value);
    if (ans.length < 20) { alert('答案太短了，先寫幾個重點再交卷。'); a.focus(); return; }
    if (left() <= 0) { ev('quota', '申論題免費額度用完'); return self(`今天免費 ${FREE} 題 AI 批改用完了，明天會恢復。先對照評分要點自己打分數。<br><a href="../oshb/#unlock-${SITE.key}">解鎖後不限題數 ›</a>`); }
    if (navigator.onLine === false) return self('現在沒有網路，AI 不能批改。答案已經存好，先對照評分要點自己打分數。');
    BUSY = true; b.disabled = true; b.textContent = '⏳ AI 批改中…（約 10～60 秒）'; feed('<div class="panel">⏳ 正在逐點批改，請稍等…</div>');
    try {
      await redeem();
      const title = q.q + (q.g && q.gt ? `\n（附圖：${q.gt}）` : '');
      const r = await fetch(API + '/grade', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout ? AbortSignal.timeout(120000) : undefined,
        body: JSON.stringify({ q: { title, score: q.s, points: q.pt.map(x => ({ t: x[1], s: x[0] })), ref: q.a + '\n出處：' + q.src, laws: (q.l || []).map(k => B.laws[k] && B.laws[k][0]).filter(x => x && x.length <= 60), exam: ROLE[q.p.r][1] }, answer: ans, dev: dev(), batch: rnd(), tok: get('pe_tok') || undefined })
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 429 && j.quota === 'device' && !dvPro()) setUsed(FREE);
      if (r.status === 429 && CUR !== q) return;
      if (r.status === 429 && j.quota) {
        if (dvPro()) { put('pe_tok', ''); return self(`這台裝置的解鎖資料要重新確認，請到<a href="../oshb/#unlock-${SITE.key}">解鎖頁</a>再輸入一次解鎖碼或登入。答案已經存好。`); }
        return self(esc(j.detail || '今天的免費 AI 次數已用完') + '，明天會恢復。先對照評分要點自己打分數。');
      }
      if (!r.ok || !Array.isArray(j.points)) throw new Error(j.detail || j.error || '伺服器忙碌');
      if (!dvPro()) setUsed(used() + 1);
      const pts = q.pt.map((x, i) => { const y = j.points.find(z => z.i === i) || {}; return { t: x[1], max: x[0], got: Math.min(x[0], Math.max(0, Number(y.got) || 0)), note: y.note || '', fix: y.fix || '' }; });
      const total = fmtN(pts.reduce((s, x) => s + x.got, 0)), ok = total >= q.s * 0.6; record(q, total); if (CUR !== q) return; clearInterval(TM);
      feed(`<div class="panel"><div class="verdict ${ok ? 'ok' : 'ng'}" style="margin-bottom:10px">${total}／${q.s} 分　${ok ? '達到六成' : '還沒到六成，照下面補上去'}</div>${j.comment ? `<p>${esc(j.comment)}</p>` : ''}${pts.map(x => `<div class="ezp"><b>${x.got}／${x.max}</b>　${sup(x.t)}${x.note ? `<span class="n">${esc(x.note)}</span>` : ''}${x.fix ? `<span class="f">→ ${esc(x.fix)}</span>` : ''}</div>`).join('')}${(j.tips || []).length ? `<p><b>💡 下次這樣寫：</b>${j.tips.map(esc).join('；')}</p>` : ''}<p class="eznote" style="margin-bottom:0">AI 批改可能有誤，只供練習參考。</p></div>` + refPanel(q));
      ev('graded', '申論題 AI 批改完成');
    } catch (e) {
      const late = e && e.name === 'TimeoutError'; // 逾時是這邊先放棄，後台可能已經批完並計了一次；其他錯誤後台會退回
      if (CUR === q) self(`這次 AI 沒有批改成功（${esc(late ? '等太久沒有回應' : (e && e.message) || e)}），${late ? '後台可能已經算一次' : '不會扣次數'}。答案已經存好，可以等一下再交卷，或先自己打分數。`); ev('fail', '申論題 AI 批改失敗');
    } finally { BUSY = false; const x = $('#ezB'); if (CUR === q && x) { x.disabled = false; x.textContent = `📤 再次交卷・AI 批改${dvPro() ? '' : `（今天剩 ${left()} 題）`}`; } }
  }
  window.EZ = { open: id => (id ? ask(id) : list()), list, draw, ask, self: () => self(), pick, done, grade, stop, _: { QS, PS } };
})();
