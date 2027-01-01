/* ☁️ 小家教跨裝置同步（贊助者）：用贊助編號或解鎖碼登入，同步解鎖狀態與學習資料
 * - 同一網域（o4444.github.io）的小家教共用 localStorage，所以任一站同步就涵蓋全部
 * - 伺服器只存編號的雜湊、裝置代碼與學習資料；不收集 Email、姓名
 * - 不同步：解鎖權杖、每日免費額度、手寫圖、API 金鑰、統計用代碼
 */
(function () {
  const API = 'https://pingan.mrchenshenhao.workers.dev';
  const GID = '1087015336343-662d4os0icf5tag8pn9pv432vl5sppnr.apps.googleusercontent.com', INAPP = /\bLine\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(navigator.userAgent || '');
  const SKIP = /^(pe_pro|pe_tok|pe_code|pe_grade_api|sync_|pgt-|gc_|_|wk_day_|pk_mk_)|_draw:|_dv$|_ai_day$|_figv$|_dev$|_device$/;   // pk_mk_ 是寫到一半的考卷，一份就幾十 KB，留在原裝置接續就好
  // 總量有上限，滿了就塞不下；學習紀錄、錯題、收藏這類「重做不回來」的先放
  const IMPORTANT = /(_bk$|_fav$|_fc$|_fcrun$|_cw$|_note$|_srs$|stat|_pro_|plan|_wrong|_day)/;
  const MAXV = 120000, MAXALL = 290000;
  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) { } },
  };
  // 👑 贊助會員（含 12/25 前的創始會員）：功能全開，不再顯示贊助／改制提示，避免誤會（2026-12-20 使用者要求）
  //   隱藏：首頁贊助卡（換成一行會員狀態）、頁尾「☕ 贊助作者」、工具區「請作者喝杯咖啡」、改制公告、開通提醒
  (function proUi() {
    if (ls.get('pe_pro') !== '1') return;
    const root = document.documentElement; root.classList.add('pg-pro');
    const PP = window.PinganPlan, pe = PP && !PP.life() && PP.exp(PP.HERE);
    const msg = pe ? `✅ 已開通，有效到 ${new Date(pe).toLocaleDateString('zh-TW')}（到期前再付一次就往後延）` : ls.get('sync_tok') ? '👑 贊助會員（已綁定帳號）：所有功能都已解鎖，感謝支持！' : '👑 贊助會員：所有功能都已解鎖，感謝支持！';
    const st = document.createElement('style'); st.id = 'pg-pro-css';
    st.textContent = `html.pg-pro .ptl-s,html.pg-pro #subnotice,html.pg-pro #spremind,html.pg-pro .foot a[href*="portaly.cc"]{display:none!important}
html.pg-pro .spon{display:block!important;text-align:center}html.pg-pro .spon>*{display:none!important}html.pg-pro .spon::before{content:${JSON.stringify(msg)};font-weight:700;color:#7a5a00}`;
    (document.head || root).appendChild(st);
  })();
  const dev = () => { let d = ls.get('sync_dev'); if (!d) { d = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); ls.set('sync_dev', d); } return d; };
  function snapshot() {
    const o = {}; let n = 0;
    try {
      const all = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i); if (!k || SKIP.test(k)) continue;
        const v = localStorage.getItem(k); if (v == null || v.length > MAXV) continue;
        all.push([k, v]);
      }
      // 重要的排前面；同一組裡小的先放，才塞得下最多筆
      all.sort((a, b) => (IMPORTANT.test(b[0]) - IMPORTANT.test(a[0])) || (a[1].length - b[1].length));
      for (const [k, v] of all) { if (n + v.length > MAXALL) continue; o[k] = v; n += v.length + k.length; }
    } catch (e) { }
    return o;
  }
  const parse = (v) => { try { return JSON.parse(v); } catch (e) { return undefined; } };
  // 合併規則：物件取聯集、數字取大、同長度數字陣列逐格取大、文字陣列取聯集、其他陣列取較長的；文字以這台為主
  function merge(a, b) {
    if (a === undefined || a === null) return b;
    if (b === undefined || b === null) return a;
    if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
    if (Array.isArray(a) && Array.isArray(b)) {
      // 數字陣列（例如 [作答次數, 答對次數, 最近答錯]）：逐格取大；文字陣列（例如已練過的題號）：取聯集
      if (a.length === b.length && a.every((x) => typeof x === 'number') && b.every((x) => typeof x === 'number')) return a.map((x, i) => Math.max(x, b[i]));
      if (a.every((x) => typeof x === 'string') && b.every((x) => typeof x === 'string')) return Array.from(new Set(a.concat(b)));
      return b.length > a.length ? b : a;
    }
    if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      const o = Object.assign({}, b); for (const k of Object.keys(a)) o[k] = merge(a[k], b[k]); return o;
    }
    return a;
  }
  function applyRemote(remote) {
    let changed = 0;
    for (const k of Object.keys(remote || {})) {
      if (SKIP.test(k)) continue;
      const lv = ls.get(k), rv = remote[k];
      if (lv == null) { ls.set(k, rv); changed++; continue; }
      if (lv === rv) continue;
      const la = parse(lv), ra = parse(rv);
      if (la !== undefined && ra !== undefined && typeof la === 'object' && typeof ra === 'object') {
        const m = JSON.stringify(merge(la, ra)); if (m !== lv) { ls.set(k, m); changed++; }
      }
    }
    return changed;
  }
  async function call(path, body) {
    const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined });
    return r.json().catch(() => ({ ok: false, why: '伺服器回應有誤（' + r.status + '）' }));
  }
  const hashOf = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
  let lastPush = 0;
  async function push(force) {
    const tok = ls.get('sync_tok'); if (!tok) return;
    const data = JSON.stringify(snapshot()), h = String(hashOf(data));
    if (!force && h === ls.get('sync_h')) return;
    const j = await call('/sync', { tok, op: 'push', data }).catch(() => null);
    if (j && j.ok) { ls.set('sync_h', h); ls.set('sync_t', String(j.t || Date.now())); lastPush = Date.now(); }
    else if (j && j.why && /重新輸入/.test(j.why)) ls.del('sync_tok');
  }
  async function pull() {
    const tok = ls.get('sync_tok'); if (!tok) return 0;
    const j = await call('/sync', { tok, op: 'pull' }).catch(() => null);
    if (j && j.ok && window.PinganPlan && (j.pro !== undefined || j.plans)) PinganPlan.acct(j); // 方案在別台裝置續費也會同步過來
    if (!j || !j.ok || !j.data) return 0;
    if (String(j.t) === ls.get('sync_t')) return 0;
    const n = applyRemote(parse(j.data) || {}); ls.set('sync_t', String(j.t)); return n;
  }
  function gc(path, title) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'sync-' + path, title, event: true }); } catch (e) { } }
  const PS = window.PinganSync = {
    on: () => !!ls.get('sync_tok'),
    label: () => ls.get('sync_id') || '',
    /** 用贊助編號或解鎖碼登入：成功後解鎖、合併雲端資料、上傳這台的資料 */
    async login(id) {
      id = String(id || '').trim(); if (!id) return { ok: false, why: '請輸入贊助編號或解鎖碼' };
      const j = await call('/member', { id, dev: dev(), tok: ls.get('sync_tok') || undefined }).catch((e) => ({ ok: false, why: '連不上同步伺服器（' + (e.message || e) + '）。公司網路可能會擋，請改用手機網路再試' }));
      if (!j.ok) return j;
      ls.set('sync_tok', j.tok); if (window.PinganPlan) PinganPlan.acct(j); else { if (j.pro !== false) ls.set('pe_pro', '1'); if (j.token) ls.set('pe_tok', j.token); } ls.set('sync_pro', j.pro === false ? '0' : '1');
      ls.set('sync_id', '…' + id.replace(/\s/g, '').slice(-4)); if (j.g) ls.set('sync_g', '1'); else ls.del('sync_g');
      const n = j.data ? applyRemote(parse(j.data) || {}) : 0; ls.set('sync_t', String(j.t || 0)); ls.del('sync_h');
      await push(true); gc('login', '跨裝置同步登入');
      return { ok: true, merged: n, devices: j.n };
    },
    logout() { if (window.PinganPlan) PinganPlan.clear(); ['sync_tok', 'sync_id', 'sync_t', 'sync_h', 'sync_g', 'sync_pro'].forEach(ls.del); try { window.google && google.accounts.id.disableAutoSelect(); } catch (e) { } gc('logout', '跨裝置同步登出'); },
    async del() { const tok = ls.get('sync_tok'); if (tok) await call('/sync', { tok, op: 'delete' }).catch(() => null); PS.logout(); gc('delete', '刪除雲端資料'); },
    push: () => push(true), pull,
    /** Google 登入：已綁定 Google 的贊助者直接登入；已登入的裝置可綁定 Google */
    async glogin(cred) {
      const tok = ls.get('sync_tok');
      const j = await call('/gauth', tok ? { cred, tok } : { cred, dev: dev() }).catch((e) => ({ ok: false, why: '連不上同步伺服器（' + (e.message || e) + '）。公司網路可能會擋，請改用手機網路再試' }));
      if (!j.ok) return j;
      if (j.linked) { ls.set('sync_g', '1'); gc('glink', '綁定 Google'); return { ok: true, linked: true }; }
      ls.set('sync_tok', j.tok); if (window.PinganPlan) PinganPlan.acct(j); else { if (j.pro !== false) ls.set('pe_pro', '1'); if (j.token) ls.set('pe_tok', j.token); } ls.set('sync_pro', j.pro === false ? '0' : '1'); ls.set('sync_id', 'Google'); ls.set('sync_g', '1');
      const n = j.data ? applyRemote(parse(j.data) || {}) : 0; ls.set('sync_t', String(j.t || 0)); ls.del('sync_h');
      await push(true); gc('glogin', 'Google 登入');
      return { ok: true, merged: n, devices: j.n };
    },
    gmount(tries, id) {
      id = id || 'gbtn';
      const el = document.getElementById(id); if (!el) { if ((tries || 0) < 20) setTimeout(() => PS.gmount((tries || 0) + 1, id), 100); return; }
      if (INAPP) { el.innerHTML = '<span style="font-size:13px;color:#8a5300">⚠️ LINE／FB 內建瀏覽器不能用 Google 登入，請按右上角「⋯」改用 Chrome 或 Safari 開啟</span>'; return; }
      const go = () => { try {
        google.accounts.id.initialize({ client_id: GID, callback: (r) => PS.ui('g', r.credential), ux_mode: 'popup', auto_select: false, itp_support: true });
        el.innerHTML = ''; google.accounts.id.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: PS.on() ? 'continue_with' : 'signin_with', locale: 'zh-TW', width: Math.min(320, el.clientWidth || 300) });
      } catch (e) { el.textContent = 'Google 登入載入失敗'; } };
      if (window.google && google.accounts && google.accounts.id) return go();
      let sc = document.getElementById('gsi-js');
      if (!sc) { sc = document.createElement('script'); sc.id = 'gsi-js'; sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; document.head.appendChild(sc); }
      sc.addEventListener('load', go); sc.addEventListener('error', () => { el.textContent = 'Google 登入載入失敗（網路可能擋住了），請改用贊助編號'; });
    },
    /** 截圖解鎖成功後（2026-12-22 使用者要求盡量用 Google 登入）：先引導綁定 Google，解鎖碼／支持編號收進「備用」並可一鍵複製 */
    afterUnlock(j) {
      const e = (v) => String(v || '').replace(/[<>&"'\\]/g, ''), g = ls.get('sync_g');
      const top = g ? '<p class="glinkmsg" style="font-size:14px;margin:8px 0;color:#1e7b34">🔗 已綁定 Google 帳號：換手機、平板、電腦用 Google 登入就自動解鎖，學習紀錄也會同步。</p>'
        : `<div style="margin-top:10px;padding:12px;border-radius:12px;background:var(--bluebg);border:2px solid #2459c7"><b style="font-size:17px">👉 下一步（強烈建議）：綁定 Google 帳號</b><p style="font-size:14px;margin:4px 0">綁定後，換手機、平板、電腦只要用 Google 登入就自動解鎖，學習紀錄、錯題也會同步，<b>不用記任何碼</b>。</p><div id="gbtn2" style="min-height:44px"></div><div class="glinkmsg" style="font-size:14px;margin-top:4px"></div></div>`;
      const it = [];
      if (j && j.code) it.push(['跨裝置解鎖碼', j.code]);
      if (j && j.member) it.push(['贊助編號（支持編號）', j.member]);
      const bk = it.length ? `<details style="margin-top:8px;font-size:14px"><summary style="cursor:pointer;color:#555">沒有 Google 帳號？備用方法（點開）</summary>${it.map(([t, v]) => `<p style="margin:6px 0">${t}：<b style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:18px;letter-spacing:1px">${e(v)}</b> <button type="button" class="btn" style="padding:2px 10px;font-size:13px" onclick="PinganSync.copy(this,'${e(v)}')">📋 複製</button></p>`).join('')}<small style="color:#777">換裝置時在解鎖頁「③」貼上或輸入；建議用複製貼上，避免看錯字。</small></details>` : '';
      if (!g) setTimeout(() => PS.gmount(0, 'gbtn2'), 0);
      gc('after-unlock', '解鎖成功引導 Google');
      return top + bk;
    },
    copy(btn, v) {
      const done = () => { if (btn) { btn.textContent = '✅ 已複製'; setTimeout(() => { btn.textContent = '📋 複製'; }, 1500); } };
      try { navigator.clipboard.writeText(v).then(done, () => prompt('請長按複製', v)); } catch (e) { prompt('請長按複製', v); }
      gc('copy-code', '複製備用碼');
    },
    /** 解鎖狀態一行字（贊助會員／免費會員） */
    st() {
      const PP = window.PinganPlan, ps = PP && !PP.life() && PP.status();
      if (ps) return `<p class="psst" style="font-size:15px;margin:6px 0;padding:6px 10px;background:var(--okbg);border:2px solid #1e9e54;border-radius:8px">${ps}${ls.get('pe_pro') ? '' : '<br><small>這一個小家教不在你的方案裡，可以加購單項或改成全包。</small>'}</p>`;
      return ls.get('pe_pro') ? '<p class="psst" style="font-size:15px;margin:6px 0;padding:6px 10px;background:var(--hi2);border:2px solid #e0b100;border-radius:8px">👑 <b>已解鎖（贊助會員）</b>：所有贊助功能都能用。</p>'
        : '<p class="psst" style="font-size:15px;margin:6px 0;padding:6px 10px;background:var(--sub);border:2px solid #c9ced8;border-radius:8px">🙂 <b>目前是免費會員</b>（尚未解鎖）。已贊助的話，在下面 <b>② 上傳截圖</b> 或 <b>③ 輸入贊助碼／支持編號</b>，就會升級並綁定這個帳號。</p>';
    },
    /** 學習紀錄頁用：Google 登入（免費）讓紀錄跟著帳號走 */
    recCard() {
      const on = PS.on();
      if (on) return `<div class="panel" id="synccard" style="margin:0 0 12px;background:var(--bluebg);border:2px solid #2459c7;padding:12px"><b>☁️ 學習紀錄跟著帳號走</b>${PS.st()}<p style="font-size:14px;margin:4px 0">✅ 已登入（${PS.label() === 'Google' ? 'Google 帳號' : '編號 ' + PS.label()}）：手機、平板、電腦登入同一個帳號，紀錄自動同步，所有陪考小家教共用。</p><div class="row" style="margin-top:4px"><button class="btn" type="button" onclick="PinganSync.ui('sync')">立即同步</button><button class="btn ghost" type="button" onclick="PinganSync.ui('logout')">登出這台</button></div><div id="syncmsg" style="font-size:14px;margin-top:6px"></div></div>`;
      setTimeout(() => PS.gmount(), 0);
      return `<div class="panel" id="synccard" style="margin:0 0 12px;background:var(--bluebg);border:2px solid #2459c7;padding:12px"><b>☁️ 用 Google 登入，學習紀錄跟著你走（免費）</b><p style="font-size:14px;margin:4px 0">不登入的話，紀錄只存在這台裝置，換手機或清除瀏覽資料就會歸零。登入後手機、平板、電腦都看得到，所有陪考小家教共用；伺服器只存帳號代碼的雜湊，不存 Email。</p><div id="gbtn" style="min-height:44px"></div><div style="font-size:13px;margin-top:6px">已贊助？<a href="javascript:void 0" onclick="typeof unlockView==='function'?unlockView():0">用贊助編號登入 →</a>（會一起解鎖）</div><div id="syncmsg" style="font-size:14px;margin-top:6px"></div></div>`;
    },
    /** 解鎖頁用的小卡片 */
    card() {
      const on = PS.on();
      return `<div class="panel" id="synccard" style="margin:12px 0 0;background:var(--bluebg);border:2px solid #2459c7"><b style="font-size:18px">① 建議先用 Google 登入（免費）</b>
      ${PS.st()}
      <p style="font-size:14px;margin:4px 0"><b>先登入、再上傳截圖或輸入贊助碼</b>：解鎖會綁在你的 Google 帳號，換手機、平板、電腦只要用 Google 登入就自動解鎖，學習紀錄、錯題、進度也一起同步，不用再找編號。同時最多 5 台裝置，超過會自動換掉最久沒用的那台；伺服器只存帳號代碼的雜湊，不存 Email 或姓名。<a href="../privacy.html" target="_blank" style="color:#2459c7">隱私權說明</a></p>
      ${on ? `<p style="font-size:14px;margin:6px 0">✅ 已登入（${PS.label() === 'Google' ? 'Google 帳號' : '編號 ' + PS.label()}），練習紀錄會自動同步。</p>${ls.get('sync_g') ? '<p style="font-size:13px;margin:4px 0;color:#1e7b34">🔗 已綁定 Google 帳號：其他裝置直接按「使用 Google 帳戶登入」就好，不用再輸入編號。</p>' : '<p style="font-size:13px;margin:6px 0 4px">🔗 <b>綁定 Google 帳號</b>（選用）：綁定後，其他裝置按 Google 登入就能同步，不用再找贊助編號。</p><div id="gbtn" style="min-height:44px"></div>'}<div class="row"><button class="btn" type="button" onclick="PinganSync.ui('sync')">立即同步</button><button class="btn ghost" type="button" onclick="PinganSync.ui('logout')">登出這台</button><button class="btn ghost" type="button" onclick="PinganSync.ui('del')">刪除雲端資料</button></div>`
        : `<div style="margin-top:6px"><div id="gbtn" style="min-height:44px"></div><div style="font-size:12px;color:#666;margin-top:4px">LINE、FB 裡開的網頁不能用 Google 登入，請改用 Chrome 或 Safari 開啟。不想登入也可以，直接用下面的截圖或贊助碼解鎖這台裝置。</div></div>`}
      ${on && !ls.get('pe_pro') ? `<p style="font-size:14px;margin:8px 0 0;padding:8px;border:2px dashed #e0b100;border-radius:8px;background:var(--hi2)">已贊助？在下面 <b>② 上傳截圖</b> 或 <b>③ 輸入贊助碼／支持編號</b>，就會升級這個 Google 帳號。</p>` : ''}
      <div id="syncmsg" style="font-size:14px;margin-top:6px"></div></div>${(setTimeout(() => (on && ls.get('sync_g')) || PS.gmount(), 0), '')}`;
    },
    async ui(act, arg) {
      const m = document.getElementById('syncmsg'), say = (h) => { if (m) m.innerHTML = h; };
      if (act === 'g') {
        say('Google 驗證中…'); const r = await PS.glogin(arg);
        if (!r.ok) return say(`<span style="color:#c0392b">${String(r.why || '登入失敗').replace(/[<>&]/g, '')}</span>`);
        if (r.linked) { say('<span style="color:#1e7b34">✅ 已綁定 Google 帳號，其他裝置可直接用 Google 登入。</span>'); document.querySelectorAll('.glinkmsg').forEach((x) => { x.innerHTML = '<span style="color:#1e7b34">✅ 已綁定 Google 帳號！之後換裝置用 Google 登入就自動解鎖。</span>'; }); const g2 = document.getElementById('gbtn2'); if (g2) g2.innerHTML = ''; const c = document.getElementById('synccard'); if (c) setTimeout(() => { c.outerHTML = PS.card(); }, 1500); return; }
        say(`<span style="color:#1e7b34">✅ 登入成功，${ls.get('sync_pro') === '0' ? '學習紀錄會跟著 Google 帳號走' : '已解鎖並同步學習資料'}。頁面即將重新整理…</span>`); setTimeout(() => location.reload(), 1200); return;
      }
      if (act === 'login') {
        say('連線中…'); const r = await PS.login(arg || (document.getElementById('syncid') || {}).value);
        if (!r.ok) return say(`<span style="color:#c0392b">${String(r.why || '登入失敗').replace(/[<>&]/g, '')}</span>`);
        say(`<span style="color:#1e7b34">✅ ${ls.get('pe_pro') ? '已解鎖並同步學習資料' : '登入成功'}。頁面即將重新整理…</span>`); setTimeout(() => location.reload(), 1200);
      } else if (act === 'sync') { say('同步中…'); const n = await pull(); await push(true); say(n ? '✅ 已同步，重新整理後顯示其他裝置的紀錄。' : '✅ 已同步。'); if (n) setTimeout(() => location.reload(), 1200); }
      else if (act === 'logout') { if (!confirm('登出這台裝置？這台的解鎖狀態會保留，只是不再同步。')) return; PS.logout(); const c = document.getElementById('synccard'); if (c) c.outerHTML = PS.card(); }
      else if (act === 'del') { if (!confirm('確定刪除雲端上的學習資料與會員紀錄？這個動作無法復原；這台裝置上的資料不受影響。')) return; await PS.del(); const c = document.getElementById('synccard'); if (c) c.outerHTML = PS.card(); }
    },
  };
  // 👋 首次使用導覽：第一次來的人看 3 步驟（先 Google 登入 → 先練 10 題 → 看弱點），看過就不再出現
  PS.tour = function (force) {
    if (!force && (ls.get('pk_tour') || ls.get('sync_tok') || !/^zh/i.test(document.documentElement.lang || 'zh'))) return;
    if (document.getElementById('pktour')) return;
    const oshb = /\/oshb\//.test(location.pathname), essay = /\/(pe|ja)\//.test(location.pathname);
    const S = [
      ['👋 歡迎來到陪考小家教', `作者自己也是考生，這套工具是為了自己準備考試做的。<b>主打陪伴</b>：讓你每天練一點、不枯燥、不放棄。<br><br>3 個步驟，馬上上手 👉`],
      ['① 先用 Google 登入（免費）', `學習紀錄、錯題、進度會跟著帳號走，換手機、電腦都接得上。之後贊助解鎖也會綁在帳號上，<b>不用再找編號</b>。<div id="gbtn" style="min-height:44px;margin-top:10px"></div><div id="syncmsg" style="font-size:13px;margin-top:6px"></div>${INAPP ? '<div style="font-size:12px;color:#c0392b">LINE、FB 裡開的網頁不能用 Google 登入，請改用 Chrome 或 Safari。</div>' : ''}`],
      [oshb ? '② 先練 20 題，測測程度' : '② 先練幾題，測測程度', oshb ? '最後按「開始練習」就會直接出 20 題官方題庫。練完首頁就會出現<b>預估分數</b>和<b>最該補的科目</b>。也可以設定<b>考試日期</b>，每天幫你排好進度。' : essay ? '從首頁挑一題申論或數值題寫寫看，AI 會逐點批改、告訴你漏了哪些要點。設定<b>考試日期</b>後，每天幫你排好要寫哪一份考卷。' : '從首頁挑一個單元開始練，答錯的會自動進錯題本，下次優先出現。'],
      ['③ 看自己哪裡要加強', `${oshb ? '首頁「我的備考狀態」可以看<b>弱點心智圖</b>、<b>今日該複習</b>、<b>我的錯題</b>。' : '「學習紀錄」可以看每週進度和錯題。'}通勤可以開<b>行車模式</b>用聽的練${oshb || essay ? '，睡前可以聽<b>法規小故事</b>' : ''}。<br><br>有問題或想要的功能，頁面上都可以回報。加油，我們一起考上！`]
    ];
    let i = 0; const d = document.createElement('div'); d.id = 'pktour';
    d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(10,18,40,.6);display:flex;align-items:center;justify-content:center;padding:16px';
    // 「開始練習」：職安乙級直接出 20 題；其他站捲到可以開始練的地方
    const start = () => { try { if (oshb && typeof window.bkStart === 'function') return void window.bkLoad().then(() => window.bkStart('all', 'rand')).catch(() => window.bankHome()); const e = document.querySelector('#try1, #tttry, #app .bkhero, #app .ucard, #app .grid'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { } };
    const close = (k) => { ls.set('pk_tour', '1'); d.remove(); gc('tour-' + k, '首次導覽' + k); };
    const draw = () => {
      d.innerHTML = `<div style="background:var(--card,#fff);color:var(--ink,#14213d);max-width:420px;width:100%;border-radius:16px;padding:20px 18px;box-shadow:0 10px 40px rgba(0,0,0,.35);font-size:15px;line-height:1.7">
      <div style="font-size:12px;color:#888">${i + 1} / ${S.length}</div><div style="font-size:20px;font-weight:900;margin:4px 0 8px">${S[i][0]}</div><div>${S[i][1]}</div>
      <div style="display:flex;gap:8px;margin-top:14px"><button id="pkt-skip" style="flex:1;padding:10px;border-radius:10px;border:2px solid #d9dde6;background:var(--card,#fff);color:inherit;font-size:15px">${i ? '上一步' : '略過'}</button><button id="pkt-next" style="flex:2;padding:10px;border-radius:10px;border:0;background:#14213d;color:#fff;font-size:15px;font-weight:700">${i < S.length - 1 ? (i === 1 ? '先不登入，下一步' : '下一步') : '開始練習 🚀'}</button></div></div>`;
      d.querySelector('#pkt-skip').onclick = () => { if (i) { i--; draw(); } else close('skip'); };
      d.querySelector('#pkt-next').onclick = () => { if (i < S.length - 1) { i++; draw(); } else { close('done'); start(); } };
      if (i === 1) setTimeout(() => PS.gmount(), 0);
    };
    draw(); document.body.appendChild(d); gc('tour-open', '首次導覽開啟');
  };
  setTimeout(() => { try { if (document.body && !document.body.classList.contains('exam')) PS.tour(); } catch (e) { } }, 1500);
  // 💳 贊助一定要走開通頁（2026-12-19）：有人點頁面最下面「☕ 贊助作者／贊助支持」直接去 Portaly，付完不知道要回來上傳截圖 → 沒開通。
  //   開通頁裡「確認，前往贊助」（#ugo2／.uconf）與免責聲明的聯絡連結（.udisc）照常；已是贊助會員也照常（加碼贊助）；其餘 Portaly 連結一律先開開通頁。
  const SEG = location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean), SITE = SEG[SEG.length - 1] || 'other';
  const gcp = (path, title) => { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: path + location.pathname, title, event: true }); } catch (e) { } };
  const SPWHY0 = '💳 贊助後要<b>回到這一頁上傳 Portaly 感謝信截圖</b>（或輸入支持編號），才會開通贊助會員。請先勾選下方兩項，再按「選好方案，前往付款」。';
  const SPWHY = window.PGT ? PGT('spwhy', SPWHY0) : SPWHY0;
  PS.unlockGo = function () {
    if (typeof window.unlockView === 'function') { window.unlockView(SPWHY); return; }
    location.href = '../oshb/#unlock-' + SITE + '-sp';
  };
  window.addEventListener('click', function (e) {
    const a = e.target && e.target.closest && e.target.closest('a[href*="portaly.cc"]'); if (!a) return;
    if (a.closest('#ugo2, .uconf')) { setTimeout(() => { if (!e.defaultPrevented) ls.set('sync_spgo', String(Date.now())); }, 0); return; }
    if (a.closest('.udisc, [data-sp-ok]') || ls.get('pe_pro')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    gcp('sponsor-redirect', '贊助連結改走開通頁'); PS.unlockGo();
  }, true);
  // 💳 去過 Portaly 但還沒開通：14 天內（截圖驗證期限）每天提醒一次上傳截圖；回到開通頁時直接帶到上傳區
  function spRemind(force) {
    const t = +ls.get('sync_spgo') || 0, day = new Date().toISOString().slice(0, 10);
    if (!t || ls.get('pe_pro') || Date.now() - t > 14 * 864e5 || !document.body || document.getElementById('spremind')) return false;
    if (!force && ls.get('sync_spr') === day) return false;
    const b = document.createElement('div'); b.id = 'spremind';
    b.style.cssText = 'position:sticky;top:0;z-index:9991;background:#7a2e00;color:#fff;font-size:15px;line-height:1.55;padding:9px 36px 9px 12px;border-bottom:3px solid #f2b705';
    b.innerHTML = `💳 <b>已在 Portaly 贊助了嗎？</b>還要<b style="color:#ffd75e">上傳 Portaly 感謝信截圖</b>（或輸入支持編號）才會開通贊助會員。<br><a href="javascript:void 0" id="spremgo" style="color:#ffd75e;font-weight:800;white-space:nowrap">📷 上傳截圖開通 →</a>　<a href="javascript:void 0" id="spremno" style="color:#ddd;font-size:13px;white-space:nowrap">我還沒贊助</a>`;
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', '關閉提醒');
    x.style.cssText = 'position:absolute;right:6px;top:6px;background:none;border:0;color:#fff;font-size:18px;cursor:pointer';
    x.onclick = () => { ls.set('sync_spr', day); b.remove(); gc('spremind-close', '開通提醒關閉'); };
    b.appendChild(x); document.body.insertBefore(b, document.body.firstChild);
    document.getElementById('spremgo').onclick = () => { b.remove(); gc('spremind-go', '開通提醒→上傳截圖'); PS.unlockGo(); setTimeout(spShot, 300); };
    document.getElementById('spremno').onclick = () => { ls.del('sync_spgo'); b.remove(); gc('spremind-no', '開通提醒：還沒贊助'); };
    gc('spremind-show', '開通提醒顯示'); return true;
  }
  function spShot() { const u = document.getElementById('ushotbox'); if (!u) return false; u.scrollIntoView({ block: 'center', behavior: 'smooth' }); u.classList.add('uflash'); setTimeout(() => u.classList.remove('uflash'), 2500); return true; }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || ls.get('pe_pro') || Date.now() - (+ls.get('sync_spgo') || 0) > 3 * 36e5) return;
    if (!spShot()) spRemind(true);
  });
  try { spRemind(false); } catch (e) { }
  // 📢 改制預告：12/25 起改每月訂閱制（12/25 零點自動消失，和 Worker 認定創始會員的截止時間一致；每天可關閉一次）
  (function subNotice() {
    const END = (window.PinganPlan && PinganPlan.AT) || new Date('2026-12-25T00:00:00+08:00').getTime();
    if (Date.now() >= END || !document.body || document.getElementById('spremind')) return;
    const day = new Date().toISOString().slice(0, 10); if (ls.get('sync_ntc') === day) return;
    const pro = !!ls.get('pe_pro');
    if (pro) return; // 贊助會員不顯示改制公告（避免誤會要付月費）
    const b = document.createElement('div'); b.id = 'subnotice';
    b.style.cssText = 'position:sticky;top:0;z-index:9990;background:#14213d;color:#fff;font-size:14px;line-height:1.5;padding:8px 36px 8px 12px;border-bottom:3px solid #f2b705';

    b.innerHTML = pro
      ? `🏅 <b>你是陪考小家教創始會員！</b>12/25 起改為方案制（單項 100 元／月、全包 300 元／月），<b style="color:#f2b705">創始會員全部小家教永久免費、不用月費</b>。謝謝你的支持 🙏`
      : `📢 <b>12/25 起改為方案制：單項 100 元／月、全包 300 元／月（年繳 2,990）</b>。12/25 前贊助 200 元解鎖＝<b style="color:#f2b705">創始會員，全部小家教永久不用月費</b>。<span id="subntccd" role="timer" style="display:block;font-variant-numeric:tabular-nums;font-weight:700"></span><a href="javascript:void 0" id="subntcgo" style="color:#f2b705;font-weight:700;white-space:nowrap">現在解鎖 →</a>`;
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', '關閉公告');
    x.style.cssText = 'position:absolute;right:6px;top:6px;background:none;border:0;color:#fff;font-size:18px;cursor:pointer';
    x.onclick = () => { ls.set('sync_ntc', day); b.remove(); gc('notice-close', '改制預告關閉'); };
    b.appendChild(x); document.body.insertBefore(b, document.body.firstChild);
    // ⏰ 即時倒數到 12/25 零點（以付款時間為準），每秒更新，時間到公告自動消失
    const cd = document.getElementById('subntccd'), p2 = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const t = Math.ceil((END - Date.now()) / 1000);
      if (t <= 0 || !b.isConnected) { clearInterval(iv); b.remove(); if (t <= 0) wishNotice(); return; }
      const d = Math.floor(t / 86400);
      if (cd) cd.textContent = `⏰ 付款倒數 ${d ? d + ' 天 ' : ''}${p2(Math.floor(t % 86400 / 3600))} 時 ${p2(Math.floor(t % 3600 / 60))} 分 ${p2(t % 60)} 秒`;
    };
    const iv = setInterval(tick, 1000); tick();
    const a = document.getElementById('subntcgo'); if (a) a.onclick = () => { gc('notice-go', '改制預告點擊解鎖'); try { if (window.goatcounter) goatcounter.count({ path: 'sponsor' + location.pathname, title: '改制預告→贊助', event: true }); } catch (e) { } PS.unlockGo(); };
    gc(pro ? 'notice-pro' : 'notice-show', pro ? '改制預告（創始會員）' : '改制預告顯示');
  })();
  // 🎉 感謝公告（使用者 2026-12-30）：年底永久＋近期新增與修正。
  // 還沒解鎖的人：12/31 前看到 300 元永久＋倒數，每天可關閉一次；會員與 1/1 之後的人：只看近期更新（收合成一行），按 ✕ 就不再出現，NEWS_END 起停止
  const NEWS_ID = '0102', NEWS_END = Date.parse('2027-01-11T00:00:00+08:00');
  const NEWS = {
    add: [['✋ 職安乙級：先選、再按「確定」才對答案，可以改；想快可以開「點了就對答案」'], ['📜 職安乙級 AI 解析附上條文原文，馬上可以對照'], ['🛟 連續天數有補簽：連續 7 天送 1 次，漏一天也不歸零'], ['🖍 小畫家：一般練習、官方題庫、模擬考都能打草稿'], ['📐 公式總整理：遮住自己背，不熟的收起來', '../oshb/#fml'], ['🧮 計算題一步步帶你按計算機'], ['📝 甲安甲衛、技師紙筆練習：寫在紙上，直接看答案', '../ja/'], ['🤖 AI 應用規劃師官方試題', '../aiap/'], ['🌱 淨零碳規劃管理師官方試題', '../netzero/'], ['👂 甲安甲衛、技師行車模式可以只聽不答'], ['🌓 深色模式，晚上看不刺眼'], ['🔁 模擬考、行車模式接著上次練']],
    fix: ['AI 解析寫到不存在的法規，不再顯示', 'AI 解析、批改等太久會提示，可以重試', 'Google 登入換裝置，不再常被鎖', '甲級、技師免費題數用完，也看得到解析', '行車模式暫停、跳過都正常了', '甲安甲衛睡前故事打得開了', '甲安 112 年第 2 梯次第 4 題：玻璃製品製造業更正為第二類事業'],
  };
  function dealNotice() {
    const P = window.PinganPlan, now = Date.now(); if (!P || !P.deal || !P.on() || !document.body) return false;
    const mem = !!ls.get('pe_pro'), deal = P.deal() && !mem, id = deal ? 'dealntc' : 'newsntc';
    if (['spremind', 'subnotice', 'mthnotice', 'dealntc', 'newsntc'].some((i) => document.getElementById(i))) return false;
    const day = new Date(now + 288e5).toISOString().slice(0, 10); if (deal ? ls.get('sync_deal') === day : ls.get('sync_news') === NEWS_ID || now >= NEWS_END) return false;
    const b = document.createElement('div'); b.id = id; b.setAttribute('role', 'region'); b.setAttribute('aria-label', deal ? '年底永久方案公告' : '近期更新公告');
    b.style.cssText = 'position:relative;z-index:9990;background:#14213d;color:#fff;font-size:15px;line-height:1.6;padding:10px 48px 6px 14px;border-bottom:3px solid #f2b705';
    const Y = 'color:#f2b705;font-weight:700', month = '12/29 以前買月費的，也改成永久，不用再付。';
    const top = deal ? `🎉 <b>感謝大家的支持！沒趕上的，1/1 前 300 元就能<span style="color:#f2b705">永久解鎖</span>全部小家教</b>（付一次，不是月費）。${month}<br><span id="dealcd" role="timer" style="font-variant-numeric:tabular-nums">12/31 晚上 12 點前付款都算</span>　<a href="javascript:void 0" id="dealgo" style="${Y};display:inline-block;padding:4px 0">看怎麼開通 →</a>`
      : ''; // 使用者 2027-01-01：公告只留近期更新，不放方案與感謝文字
    const li = 'margin:5px 0;padding-left:1.5em;text-indent:-1.5em';
    b.innerHTML = `${top}<details id="newsmore"><summary style="${Y};cursor:pointer;padding:${deal ? 9 : 5}px 0">📋 ${deal ? '近期新增與修正' : '近期更新'}</summary><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:4px 28px;padding-bottom:10px"><div><b>新增</b>${NEWS.add.map(([t, u]) => `<div style="${li}">${u ? `<a href="${u}" style="color:#fff;text-decoration:underline;text-underline-offset:3px">${t}</a>` : t}</div>`).join('')}</div><div><b>大家回報，修好了</b>${NEWS.fix.map((t) => `<div style="${li}">✅ ${t}</div>`).join('')}</div></div></details>`;
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', '關閉公告');
    x.style.cssText = 'position:absolute;right:0;top:0;width:44px;height:44px;background:none;border:0;color:#fff;font-size:18px;cursor:pointer';
    x.onclick = () => { if (deal) ls.set('sync_deal', day); else ls.set('sync_news', NEWS_ID); b.remove(); gc(deal ? 'deal-close' : 'news-close', deal ? '年底永久公告關閉' : '近期更新公告關閉'); };
    b.appendChild(x); document.body.insertBefore(b, document.body.firstChild);
    let seen = 0; document.getElementById('newsmore').ontoggle = (e) => { if (e.target.open && !seen++) gc('news-open', '看近期新增與修正'); };
    if (deal) {
      const cd = document.getElementById('dealcd'), p2 = (n) => String(n).padStart(2, '0');
      const tick = () => { const t = Math.floor((P.LIFE_END - Date.now()) / 1000); if (!b.isConnected) return clearInterval(iv); if (t <= 0) { clearInterval(iv); if (!P.deal()) { b.remove(); if (!dealNotice()) wishNotice(); } return; } cd.textContent = `⏰ 剩 ${Math.floor(t / 3600)} 小時 ${p2(Math.floor(t % 3600 / 60))} 分`; };
      const iv = setInterval(tick, 5000); tick();
      document.getElementById('dealgo').onclick = () => { gc('deal-go', '年底永久公告點擊'); PS.unlockGo(); };
    }
    gc(deal ? 'deal-show' : 'news-show', deal ? '年底永久公告顯示' : '近期更新公告顯示'); return true;
  }
  // 🎁 許願池公告（2026-12-24 使用者要求）：12/25 零點接在改制倒數後面出現，會員也看得到；按 ✕ 或點進去就不再出現。結束日改 STOP
  function wishNotice() {
    const now = Date.now(), AT = (window.PinganPlan && PinganPlan.AT) || Date.parse('2026-12-25T00:00:00+08:00'), STOP = Date.parse('2027-02-01T00:00:00+08:00');
    if (now < AT || now >= STOP || !document.body || ls.get('sync_wish') || ['mthnotice', 'spremind', 'wishntc'].some((i) => document.getElementById(i))) return;
    const b = document.createElement('div'); b.id = 'wishntc'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', '許願池公告');
    b.style.cssText = 'position:relative;z-index:9990;background:#14213d;color:#fff;font-size:15px;line-height:1.6;padding:10px 48px 10px 14px;border-bottom:3px solid #f2b705';
    b.innerHTML = '🎁 <b>沒想到這麼多人大額贊助，謝謝你們！</b>大額贊助會員可以許願。<a href="../wish/" id="wishgo" style="color:#f2b705;font-weight:700;display:inline-block;padding:4px 0">去許願 →</a>';
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', '關閉公告');
    x.style.cssText = 'position:absolute;right:0;top:0;width:44px;height:44px;background:none;border:0;color:#fff;font-size:18px;cursor:pointer';
    x.onclick = () => { ls.set('sync_wish', 'x'); b.remove(); gc('wish-close', '許願池公告關閉'); };
    b.appendChild(x); document.body.insertBefore(b, document.body.firstChild);
    document.getElementById('wishgo').onclick = () => { ls.set('sync_wish', 'go'); gc('wish-go', '許願池公告點擊'); };
    gc('wish-show', '許願池公告顯示');
  }
  // 👑 12/25 零點起提醒創始會員：贊助時若選到 Portaly「每月定額」，要自己從信裡的連結取消（2026-12-23 使用者要求）
  // 只給創始會員看（方案會員可能是刻意選每月定額）；每台裝置只顯示一次（使用者 23:28 要求），出現過就不再顯示；2027/2/1 起停止
  (function founderMonthly() {
    const P = window.PinganPlan, now = Date.now(), AT = (P && P.AT) || Date.parse('2026-12-25T00:00:00+08:00');
    if (now < AT || now >= Date.parse('2027-02-01T00:00:00+08:00') || !document.body) return;
    const founder = P && P.life ? P.life() : ls.get('pe_pro') === '1' && !ls.get('sync_pm');
    if (!founder || ls.get('sync_mth')) return;
    const b = document.createElement('div'); b.id = 'mthnotice'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', '創始會員提醒');
    b.style.cssText = 'position:relative;z-index:9990;background:var(--hi2);color:#4a2c12;font-size:15px;line-height:1.6;padding:12px 14px;border-bottom:3px solid #b42318';
    b.innerHTML = `<div style="max-width:760px;margin:0 auto">👑 <b>永久會員提醒（只提醒這一次）</b><br>贊助時如果選到<b>「每月定額贊助」</b>，Portaly 每個月都會自動扣款。請到信箱找 <b>Portaly 寄的信</b>，點信裡的<b>取消連結</b>。取消後永久資格不變，一樣不用月費。選「單筆贊助」的人不用處理。
<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" id="mthok" style="background:#14213d;color:#fff;border:0;border-radius:10px;padding:10px 14px;font:inherit;font-weight:700;cursor:pointer">知道了</button></div></div>`;
    document.body.insertBefore(b, document.body.firstChild);
    ls.set('sync_mth', 'ok'); // 顯示過就算提醒過
    document.getElementById('mthok').onclick = () => { b.remove(); gc('founder-monthly-ok', '創始會員每月扣款提醒：知道了'); };
    gc('founder-monthly-show', '創始會員每月扣款提醒顯示');
  })();
  // 從其他小家教跳到 oshb/#unlock-… 時，解鎖頁比這支程式先畫好，Google 登入卡會空著 → 載入後補上（2026-12-29）
  try { const c = document.getElementById('synccard'); if (c && !c.firstChild) c.outerHTML = PS.card(); } catch (e) { }
  try { if (!dealNotice()) wishNotice(); } catch (e) { }
  // 已登入：開頁時拉一次雲端資料（每 10 分鐘最多一次），之後每 5 分鐘、離開頁面時上傳
  if (PS.on()) {
    const last = +ls.get('sync_pull') || 0;
    if (Date.now() - last > 6e5) { ls.set('sync_pull', String(Date.now())); pull().then((n) => { if (n) { const b = document.createElement('div'); b.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);background:#14213d;color:#fff;padding:10px 16px;border-radius:12px;font-size:14px;z-index:99999;box-shadow:0 6px 20px #0004'; b.innerHTML = '☁️ 已同步其他裝置的學習紀錄　<a href="javascript:location.reload()" style="color:#f2b705">重新整理</a>'; document.body.appendChild(b); setTimeout(() => b.remove(), 8000); } }).catch(() => { }); }
    setInterval(() => { if (Date.now() - lastPush > 3e5) push(false).catch(() => { }); }, 6e4);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push(false).catch(() => { }); });
  }
})();
