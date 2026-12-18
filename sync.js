/* ☁️ 小家教跨裝置同步（贊助者）：用贊助編號或解鎖碼登入，同步解鎖狀態與學習資料
 * - 同一網域（o4444.github.io）的小家教共用 localStorage，所以任一站同步就涵蓋全部
 * - 伺服器只存編號的雜湊、裝置代碼與學習資料；不收集 Email、姓名
 * - 不同步：解鎖權杖、每日免費額度、手寫圖、API 金鑰、統計用代碼
 */
(function () {
  const API = 'https://pingan.mrchenshenhao.workers.dev';
  /* 月訂閱：作者下令上線前保持 false（測試時在主控台 localStorage.setItem('pg_sub_test','1')） */
  /* 月訂閱方式：'shot'＝Portaly 每月定額贊助＋每月上傳扣款截圖續期（免費方案）；'api'＝Portaly Payment 自動扣款（需頂級方案） */
  const SUB_MODE = 'shot', SPONSOR_URL = 'https://portaly.cc/o4444/support';
  const SUB_ON = false || (() => { try { return localStorage.getItem('pg_sub_test') === '1'; } catch (e) { return false; } })();
  const GID = '1087015336343-662d4os0icf5tag8pn9pv432vl5sppnr.apps.googleusercontent.com', INAPP = /\bLine\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(navigator.userAgent || '');
  const SKIP = /^(pe_pro|pe_tok|pe_code|pe_grade_api|sync_|pgt-|gc_|_|wk_day_)|_draw:|_dv$|_ai_day$|_figv$|_dev$|_device$/;
  const MAXV = 120000, MAXALL = 290000;
  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) { } },
  };
  const dev = () => { let d = ls.get('sync_dev'); if (!d) { d = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); ls.set('sync_dev', d); } return d; };
  function snapshot() {
    const o = {}; let n = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i); if (!k || SKIP.test(k)) continue;
        const v = localStorage.getItem(k); if (v == null || v.length > MAXV) continue;
        if (n + v.length > MAXALL) continue; o[k] = v; n += v.length + k.length;
      }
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
    if (j && j.ok) expApply(j.exp);
    if (!j || !j.ok || !j.data) return 0;
    if (String(j.t) === ls.get('sync_t')) return 0;
    const n = applyRemote(parse(j.data) || {}); ls.set('sync_t', String(j.t)); return n;
  }
  function gc(path, title) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'sync-' + path, title, event: true }); } catch (e) { } }
  /** 訂閱到期：exp 0＝永久；1＝尚未付款；其他＝到期時間 */
  function expApply(exp) {
    if (exp === undefined || exp === null) return;
    ls.set('sync_exp', String(exp));
    if (exp > 1 && exp < Date.now()) { ls.del('pe_pro'); ls.del('pe_tok'); gc('sub-expired', '訂閱到期'); }
  }
  const PS = window.PinganSync = {
    on: () => !!ls.get('sync_tok'),
    label: () => ls.get('sync_id') || '',
    /** 用贊助編號或解鎖碼登入：成功後解鎖、合併雲端資料、上傳這台的資料 */
    async login(id) {
      id = String(id || '').trim(); if (!id) return { ok: false, why: '請輸入贊助編號或解鎖碼' };
      const j = await call('/member', { id, dev: dev() }).catch((e) => ({ ok: false, why: '連不上同步伺服器（' + (e.message || e) + '）。公司網路可能會擋，請改用手機網路再試' }));
      if (!j.ok) return j;
      ls.set('sync_tok', j.tok); ls.set('pe_pro', '1'); if (j.token) ls.set('pe_tok', j.token);
      ls.set('sync_id', '…' + id.replace(/\s/g, '').slice(-4)); if (j.g) ls.set('sync_g', '1'); else ls.del('sync_g'); expApply(j.exp || 0);
      const n = j.data ? applyRemote(parse(j.data) || {}) : 0; ls.set('sync_t', String(j.t || 0)); ls.del('sync_h');
      await push(true); gc('login', '跨裝置同步登入');
      return { ok: true, merged: n, devices: j.n };
    },
    logout() { ['sync_tok', 'sync_id', 'sync_t', 'sync_h', 'sync_g', 'sync_exp'].forEach(ls.del); try { window.google && google.accounts.id.disableAutoSelect(); } catch (e) { } gc('logout', '跨裝置同步登出'); },
    async del() { const tok = ls.get('sync_tok'); if (tok) await call('/sync', { tok, op: 'delete' }).catch(() => null); PS.logout(); gc('delete', '刪除雲端資料'); },
    push: () => push(true), pull,
    subOn: () => SUB_ON,
    /** 月訂閱：建立 Portaly 付款頁並導過去；沒登入的人會拿到一組訂閱編號（換裝置用它登入） */
    async subscribe() {
      gc('sub-start', '開始月訂閱');
      const j = await call('/pay/checkout', { tok: ls.get('sync_tok') || '', back: location.href }).catch((e) => ({ ok: false, why: '連不上伺服器（' + (e.message || e) + '）' }));
      if (!j.ok) return j;
      if (j.code) ls.set('sync_subcode', j.code);
      location.href = j.url; return { ok: true };
    },
    async portal() {
      gc('sub-portal', '管理訂閱');
      const j = await call('/pay/portal', { tok: ls.get('sync_tok') || '', back: location.href }).catch((e) => ({ ok: false, why: '連不上伺服器（' + (e.message || e) + '）' }));
      if (!j.ok) return j; location.href = j.url; return { ok: true };
    },
    subCode: () => ls.get('sync_subcode') || '',
    exp: () => +ls.get('sync_exp') || 0,
    /** Google 登入：已綁定 Google 的贊助者直接登入；已登入的裝置可綁定 Google */
    async glogin(cred) {
      const tok = ls.get('sync_tok');
      const j = await call('/gauth', tok ? { cred, tok } : { cred, dev: dev() }).catch((e) => ({ ok: false, why: '連不上同步伺服器（' + (e.message || e) + '）。公司網路可能會擋，請改用手機網路再試' }));
      if (!j.ok) return j;
      if (j.linked) { ls.set('sync_g', '1'); gc('glink', '綁定 Google'); return { ok: true, linked: true }; }
      ls.set('sync_tok', j.tok); ls.set('pe_pro', '1'); if (j.token) ls.set('pe_tok', j.token); ls.set('sync_id', 'Google'); ls.set('sync_g', '1'); expApply(j.exp || 0);
      const n = j.data ? applyRemote(parse(j.data) || {}) : 0; ls.set('sync_t', String(j.t || 0)); ls.del('sync_h');
      await push(true); gc('glogin', 'Google 登入');
      return { ok: true, merged: n, devices: j.n };
    },
    gmount(tries) {
      const el = document.getElementById('gbtn'); if (!el) { if ((tries || 0) < 20) setTimeout(() => PS.gmount((tries || 0) + 1), 100); return; }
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
    subCard() {
      const exp = PS.exp(), code = PS.subCode(), d = (t) => new Date(t).toLocaleDateString('zh-TW');
      if (PS.on() && exp > 1 && SUB_MODE === 'api') return `<div style="margin-top:10px;padding:10px;border-radius:10px;background:#fff;border:1px solid #c9d6f2;font-size:14px">💳 <b>月訂閱</b>：${exp > Date.now() ? '有效至 ' + d(exp) + '（每月自動續扣，取消後用到這期結束）' : '已到期'}${code ? `<br>你的訂閱編號：<b style="user-select:all">${code}</b>（換裝置用它登入）` : ''}<div class="row" style="margin-top:6px">${exp > Date.now() ? '' : '<button class="btn pri" type="button" onclick="PinganSync.ui(\'sub\')">重新訂閱</button>'}<button class="btn ghost" type="button" onclick="PinganSync.ui('portal')">管理／取消訂閱</button></div></div>`;
      if (PS.on() && exp === 0) return '';
      if (SUB_MODE === 'shot') return `<div style="margin-top:10px;padding:10px;border-radius:10px;background:#fff7d6;border:1px solid #f2b705;font-size:14px">💳 <b>每月訂閱 NT$200</b>：到 Portaly 選「每月定額」200 元，扣款成功後在上方「上傳贊助截圖」，就解鎖 35 天；之後每月扣款通知再上傳一次就自動延長。不想續訂，到 Portaly 通知信按取消即可，到期自動恢復免費版。${exp > 1 ? `<br>📅 目前有效至 <b>${d(exp)}</b>` : ''}<div class="row" style="margin-top:6px"><a class="btn pri" href="${SPONSOR_URL}" target="_blank" rel="noopener" onclick="try{goatcounter.count({path:'sponsor'+location.pathname,title:'月訂閱贊助連結',event:true})}catch(e){}">前往每月定額贊助</a></div></div>`;
      return `<div style="margin-top:10px;padding:10px;border-radius:10px;background:#fff7d6;border:1px solid #f2b705;font-size:14px">💳 <b>每月訂閱 NT$200</b>：全系列小家教全部功能解鎖，可隨時取消（用到這期結束）。<div class="row" style="margin-top:6px"><button class="btn pri" type="button" onclick="PinganSync.ui('sub')">每月訂閱</button></div>${code && !PS.on() ? `<div style="margin-top:6px">已付款？用訂閱編號 <b style="user-select:all">${code}</b> 登入同步</div>` : ''}</div>`;
    },
    /** 解鎖頁用的小卡片 */
    card() {
      const on = PS.on();
      return `<div class="panel" id="synccard" style="margin:12px 0 0;background:#eef4ff;border:2px solid #2459c7"><b style="font-size:18px">☁️ 跨裝置同步（贊助者）</b>
      <p style="font-size:13px;margin:4px 0">手機、平板、電腦輸入同一組<b>贊助編號</b>（Portaly 贊助成功畫面或通知信上的編號）或作者給的<b>解鎖碼</b>，就會自動解鎖，學習紀錄、錯題、進度也會跟著同步。最多 5 台裝置；不需要 Email；用 Google 登入時伺服器也只存帳號代碼的雜湊，不存 Email 或姓名。<a href="../privacy.html" target="_blank" style="color:#2459c7">隱私權說明</a></p>
      ${on ? `<p style="font-size:14px;margin:6px 0">✅ 已登入（${PS.label() === 'Google' ? 'Google 帳號' : '編號 ' + PS.label()}），練習紀錄會自動同步。</p>${ls.get('sync_g') ? '<p style="font-size:13px;margin:4px 0;color:#1e7b34">🔗 已綁定 Google 帳號：其他裝置直接按「使用 Google 帳戶登入」就好，不用再輸入編號。</p>' : '<p style="font-size:13px;margin:6px 0 4px">🔗 <b>綁定 Google 帳號</b>（選用）：綁定後，其他裝置按 Google 登入就能同步，不用再找贊助編號。</p><div id="gbtn" style="min-height:44px"></div>'}<div class="row"><button class="btn" type="button" onclick="PinganSync.ui('sync')">立即同步</button><button class="btn ghost" type="button" onclick="PinganSync.ui('logout')">登出這台</button><button class="btn ghost" type="button" onclick="PinganSync.ui('del')">刪除雲端資料</button></div>`
        : `<div style="margin-top:6px"><div style="font-size:13px;margin-bottom:4px">已綁定 Google 的贊助者：</div><div id="gbtn" style="min-height:44px"></div><div style="font-size:13px;margin:8px 0 2px">或輸入贊助編號／解鎖碼（第一次請用這個）：</div></div><div class="row" style="margin-top:6px"><input id="syncid" class="ucode" placeholder="贊助編號或解鎖碼" autocomplete="off" style="flex:1;min-width:0"><button class="btn pri" type="button" onclick="PinganSync.ui('login')">登入同步</button></div>`}
      ${SUB_ON ? PS.subCard() : ''}
      <div id="syncmsg" style="font-size:14px;margin-top:6px"></div></div>${(setTimeout(() => (on && ls.get('sync_g')) || PS.gmount(), 0), '')}`;
    },
    async ui(act, arg) {
      const m = document.getElementById('syncmsg'), say = (h) => { if (m) m.innerHTML = h; };
      if (act === 'g') {
        say('Google 驗證中…'); const r = await PS.glogin(arg);
        if (!r.ok) return say(`<span style="color:#c0392b">${String(r.why || '登入失敗').replace(/[<>&]/g, '')}</span>`);
        if (r.linked) { say('<span style="color:#1e7b34">✅ 已綁定 Google 帳號，其他裝置可直接用 Google 登入。</span>'); const c = document.getElementById('synccard'); if (c) setTimeout(() => { c.outerHTML = PS.card(); }, 1500); return; }
        say('<span style="color:#1e7b34">✅ 登入成功，已解鎖並同步學習資料。頁面即將重新整理…</span>'); setTimeout(() => location.reload(), 1200); return;
      }
      if (act === 'sub') { say('前往付款頁…'); const r = await PS.subscribe(); if (!r.ok) say(`<span style="color:#c0392b">${String(r.why || '失敗').replace(/[<>&]/g, '')}</span>`); return; }
      if (act === 'portal') { say('開啟訂閱管理…'); const r = await PS.portal(); if (!r.ok) say(`<span style="color:#c0392b">${String(r.why || '失敗').replace(/[<>&]/g, '')}</span>`); return; }
      if (act === 'login') {
        say('連線中…'); const r = await PS.login((document.getElementById('syncid') || {}).value);
        if (!r.ok) return say(`<span style="color:#c0392b">${String(r.why || '登入失敗').replace(/[<>&]/g, '')}</span>`);
        say('<span style="color:#1e7b34">✅ 登入成功，已解鎖並同步學習資料。頁面即將重新整理…</span>'); setTimeout(() => location.reload(), 1200);
      } else if (act === 'sync') { say('同步中…'); const n = await pull(); await push(true); say(n ? '✅ 已同步，重新整理後顯示其他裝置的紀錄。' : '✅ 已同步。'); if (n) setTimeout(() => location.reload(), 1200); }
      else if (act === 'logout') { if (!confirm('登出這台裝置？這台的解鎖狀態會保留，只是不再同步。')) return; PS.logout(); const c = document.getElementById('synccard'); if (c) c.outerHTML = PS.card(); }
      else if (act === 'del') { if (!confirm('確定刪除雲端上的學習資料與會員紀錄？這個動作無法復原；這台裝置上的資料不受影響。')) return; await PS.del(); const c = document.getElementById('synccard'); if (c) c.outerHTML = PS.card(); }
    },
  };
  // 訂閱到期（離線也擋）
  { const e = +ls.get('sync_exp') || 0; if (e > 1 && e < Date.now() && ls.get('pe_pro')) { ls.del('pe_pro'); ls.del('pe_tok'); } }
  // 從 Portaly 付款完成回來：用訂閱編號自動登入（回呼可能晚幾秒，最多重試 8 次）
  if (/[?&]paid=1/.test(location.search) && !PS.on() && PS.subCode()) {
    let n = 0; const tip = (t) => { let b = document.getElementById('subtip'); if (!b) { b = document.createElement('div'); b.id = 'subtip'; b.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);background:#14213d;color:#fff;padding:10px 16px;border-radius:12px;font-size:14px;z-index:99999;max-width:92vw'; document.body.appendChild(b); } b.innerHTML = t; };
    const tryIn = async () => { const r = await PS.login(PS.subCode()); if (r.ok) { gc('sub-paid', '訂閱付款完成'); tip(`✅ 訂閱成功、已解鎖！你的訂閱編號 <b>${PS.subCode()}</b>（換裝置用它登入）`); setTimeout(() => location.replace(location.pathname), 4000); } else if (++n < 8) { tip('付款確認中…'); setTimeout(tryIn, 5000); } else tip('還沒收到付款確認，請稍後到解鎖頁用訂閱編號 ' + PS.subCode() + ' 登入'); };
    tryIn();
  }
  // 已登入：開頁時拉一次雲端資料（每 10 分鐘最多一次），之後每 5 分鐘、離開頁面時上傳
  if (PS.on()) {
    const last = +ls.get('sync_pull') || 0;
    if (Date.now() - last > 6e5) { ls.set('sync_pull', String(Date.now())); pull().then((n) => { if (n) { const b = document.createElement('div'); b.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);background:#14213d;color:#fff;padding:10px 16px;border-radius:12px;font-size:14px;z-index:99999;box-shadow:0 6px 20px #0004'; b.innerHTML = '☁️ 已同步其他裝置的學習紀錄　<a href="javascript:location.reload()" style="color:#f2b705">重新整理</a>'; document.body.appendChild(b); setTimeout(() => b.remove(), 8000); } }).catch(() => { }); }
    setInterval(() => { if (Date.now() - lastPush > 3e5) push(false).catch(() => { }); }, 6e4);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push(false).catch(() => { }); });
  }
})();
