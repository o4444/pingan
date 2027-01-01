/* 💳 陪考小家教・方案制（2026-12-25 00:00 起；使用者 12/22 決定）
 * - 2027-01-01 使用者調價：單項 200 元／月、考試季 300 元／90 天；全包 500 元／月（749 元／3 個月、2,990 元／年不變）。金額只改下面的 PR，後台對照在 hazard-worker/src/quota.js 的 planGrant；1/1（含）以前付款的照舊價開通
 * - 單項（乙員、甲安衛、技師、作業環境監測、就服、空水廢毒、淨零碳、營造、品管、消防、稽核各站，任選一個）
 * - 全包（全部小家教＋甲級、技師 AI 批改）
 * - 年底永久（使用者 2026-12-30 決定）：12/31 前（含）付款滿 300 元＝全部小家教永久，跟創始會員同一種資格；1/1 零點自動恢復上面的價目表。日期要跟 Worker 的 LIFE_END 一致
 * - 12/25 前贊助解鎖＝創始會員，永久不用付費（sync_life）；工安做什麼免費
 * - 實作包（案例工具箱 toolbox、工法圖解 method、製程圖解 psm、賈維斯 jarvis）只含在全包（使用者 12/23 決定），各頁開放少量試看；用 PinganPlan.pack() 判斷
 * 這支要在各小家教「主程式之前」同步載入：各頁原本只看 pe_pro／pe_tok，所以每次開頁依「這一站」有沒有有效方案設定這兩個值。
 * 伺服器（Worker /unlock、/member、/sync）回傳 plans＝{all／各站代號: 到期毫秒} 與方案權杖（到期失效）。
 * 測試：localStorage.setItem('pg_sub_test','1') 可提前看到 12/25 後的畫面；pg_deal_test＝1／0 可強制看到年底永久／恢復後的畫面。
 */
(function () {
  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) { } },
  };
  const PR = { m: 200, s: 300, am: 500, aq: 749, ay: 2990 }, N = (n) => n.toLocaleString('en-US'); // 單項月／單項考試季 90 天／全包月／全包 3 個月／全包 1 年
  const ONE = `單項 ${PR.m} 元／月、考試季 ${PR.s} 元／90 天`, ALL = `全包 ${PR.am} 元／月`;
  const AT = Date.parse('2026-12-25T00:00:00+08:00');
  const LIFE_END = Date.parse('2027-01-01T00:00:00+08:00');
  const NAME = { all: '全包（全部小家教＋實作包）', oshb: '職安乙級（乙員）', ja: '甲安・甲衛', pe: '工安／職衛技師', wem: '作業環境監測乙級', esb: '就業服務乙級', env: '空水廢毒（環保專責）', netzero: '淨零碳規劃管理師',
    bcm: '建築工程管理（甲乙）', ccm: '營造工程管理（甲乙）', idm: '室內裝修工程管理乙級', smr: '營造業工地主任', qcc: '品管人員（土木）', qcm: '品管人員（機電）', fse: '消防設備士', fsp: '消防設備師', fpm: '防火管理人', isoh: 'ISO 45001 稽核員', isoe: 'ISO 14001 稽核員', gov: '公職・國營職安類', aiap: 'iPAS AI 應用規劃師' };
  const SINGLE = ['oshb', 'ja', 'pe', 'wem', 'esb', 'env', 'netzero', 'bcm', 'ccm', 'idm', 'smr', 'qcc', 'qcm', 'fse', 'fsp', 'fpm', 'isoh', 'isoe', 'gov', 'aiap']; // 新增小家教：這裡、NAME、hazard-worker/src/quota.js 的 PLAN_KEYS 都要加
  const seg = location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean), HERE = SINGLE.includes(seg[seg.length - 1]) ? seg[seg.length - 1] : '';
  const esc = (s) => String(s == null ? '' : s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
  const day = (t) => new Date(t).toLocaleDateString('zh-TW');
  const P = {
    PR, AT, LIFE_END, NAME, SINGLE, HERE,
    /** 年底永久方案進行中（300 元＝全部小家教永久） */
    deal: () => { const t = ls.get('pg_deal_test'); return t ? t === '1' : P.on() && Date.now() < LIFE_END; },
    on: () => Date.now() >= AT || ls.get('pg_sub_test') === '1',
    life: () => ls.get('sync_life') === '1',
    /** 實作包是否可用：12/25 前全部開放；之後創始會員或全包有效 */
    pack: () => !P.on() || P.life() || P.exp('all') > 0,
    plans() { try { return JSON.parse(ls.get('sync_plans') || '{}') || {}; } catch (e) { return {}; } },
    /** 這一站（或全包）有效方案的到期日；0＝沒有 */
    exp(site) { const p = P.plans(), now = Date.now(); return Math.max(p.all > now ? p.all : 0, site && p[site] > now ? p[site] : 0); },
    apply() {
      // 這台裝置的 pe_pro 只要不是方案制自己設的（sync_pset），就是 12/25 前解鎖的創始會員，永遠不收回
      if (ls.get('pe_pro') === '1' && !P.life() && !ls.get('sync_pset')) ls.set('sync_life', '1');
      if (P.life() || !ls.get('sync_pm')) return;
      if (P.exp(HERE)) { ls.set('pe_pro', '1'); ls.set('sync_pset', '1'); const t = ls.get('sync_ptok'); if (t) ls.set('pe_tok', t); }
      else if (ls.get('sync_pset')) { ls.del('pe_pro'); ls.del('pe_tok'); }
    },
    set(plans, token) { ls.set('sync_plans', JSON.stringify(plans || {})); ls.set('sync_pm', '1'); if (token) ls.set('sync_ptok', token); P.apply(); },
    /** 伺服器回傳（截圖開通、登入、拉資料）→ 設定解鎖狀態 */
    acct(j) {
      if (!j) return;
      if (j.pro === true) { ls.set('sync_life', '1'); ls.set('pe_pro', '1'); if (j.token) ls.set('pe_tok', j.token); return; }
      if (j.plans) P.set(j.plans, j.token);
    },
    /** 登出：清掉方案（保留創始會員本機解鎖，跟以前一樣） */
    clear() { if (ls.get('sync_pm')) { ls.set('sync_plans', '{}'); ls.del('sync_ptok'); P.apply(); } },
    /** 目前方案的文字（沒有就空字串） */
    status() {
      if (P.life()) return '👑 創始／永久會員：全部小家教永久解鎖';
      const p = P.plans(), now = Date.now(), on = Object.keys(p).filter((k) => p[k] > now).sort((a, b) => (a === 'all' ? -1 : b === 'all' ? 1 : 0));
      return on.length ? on.map((k) => `✅ ${NAME[k] || k}：有效到 ${day(p[k])}`).join('<br>') : '';
    },
    msg(j) {
      const g = j && j.granted, p = (j && j.plans) || {};
      const head = g ? `✅ 已開通「${NAME[g.key] || g.key}」，有效到 <b>${day(p[g.key])}</b>。` : '✅ 這筆付款之前已經開通過，已把方案帶到這台裝置（不會重複延長）。';
      return `<span style="color:var(--ok,#1e7b34)">${head}</span><br><small>到期前再付一次，會從到期日往後延。${P.status() ? '<br>' + P.status() : ''}</small>`;
    },
    /** 價格表（開通頁最上方） */
    table() {
      const st = P.status();
      // 創始會員不用再付，價目表上方先講清楚，免得以為權益沒了
      const fd = P.life() ? `<p style="margin:6px 0;padding:8px 10px;border-radius:8px;background:var(--okbg);border:2px solid #1e9e54;font-size:15px"><b>👑 你是創始／永久會員</b>，全部小家教永久解鎖，<b>不用再付任何費用</b>。下面的價格是給還沒贊助的人看的。</p>` : '';
      const deal = P.deal();
      const top = deal ? `<div id="dealbox" style="margin:8px 0;padding:12px;border-radius:12px;background:#14213d;color:#fff;border:3px solid #f2b705;font-size:15px;line-height:1.6"><b style="font-size:20px;color:#f2b705">🎉 年底限定：300 元，全部小家教永久解鎖</b><br>付一次就好，不是月費，之後不用再付。權益和創始會員一樣。<br><b>12/31 晚上 12 點前付款都算</b>，1/1 起恢復月費。12/29 以前已經買月費的，也會自動改成永久，不用再付。<br><span style="display:block;margin-top:6px;padding:6px 10px;border-radius:8px;background:#fff;color:#7a1c12"><b>⚠️ Portaly 付款頁要改點「單筆贊助」</b>，一打開的「每月定額」會每個月扣款。</span></div>` : '';
      const allRow = deal ? `<tr><td style="padding:6px;text-align:left"><b>全包永久</b><br><small>全部小家教＋甲級、技師 AI 批改＋實作包</small></td><td colspan="3"><b style="font-size:20px">300</b><br><small style="color:var(--ng,#c0392b)">付一次・到 12/31 止</small></td></tr>`
        : `<tr><td style="padding:6px;text-align:left"><b>全包</b><br><small>全部小家教＋甲級、技師 AI 批改</small></td><td><b>${PR.am}</b></td><td><b>${PR.aq}</b></td><td><b>${N(PR.ay)}</b></td></tr>`;
      const sea = deal ? '' : `<div id="seabox" style="margin:8px 0;padding:10px 12px;border-radius:12px;background:#14213d;color:#fff;border:3px solid #f2b705;font-size:15px;line-height:1.6"><b style="font-size:19px;color:#f2b705">🎯 單項考試季</b><b style="display:block;font-size:24px;line-height:1.35;color:#fff">${PR.s} 元／90 天</b>只考一科選這個最划算，從報名練到考試，平均每月 ${Math.round(PR.s / 3)} 元。</div>`;
      return `<div id="planbox" style="margin:10px 0;padding:12px 14px;border-radius:12px;border:2px solid #2459c7;background:var(--bluebg)">
<b style="font-size:18px">💳 方案與價格</b>${fd}${st && !P.life() ? `<p style="margin:6px 0;font-size:14px">${st}</p>` : ''}${P.life() ? '' : top + sea}
<table style="width:100%;border-collapse:collapse;margin:8px 0;font-size:15px;text-align:center"><tr style="background:var(--bluebg)"><th style="padding:6px;text-align:left">方案</th><th style="white-space:nowrap;padding:6px 4px">1 個月</th><th style="white-space:nowrap;padding:6px 4px">3 個月</th><th style="white-space:nowrap;padding:6px 4px">1 年</th></tr>
<tr style="border-bottom:1px solid #cbd7ee"><td style="padding:6px;text-align:left"><b>單項</b><br><small>任選一個小家教</small></td>${deal ? '<td><b>100</b></td><td><b>249</b></td>' : `<td><b>${PR.m}</b></td><td><b>${PR.s}</b><br><small style="color:var(--ng,#c0392b)"><span style="white-space:nowrap">考試季</span> <span style="white-space:nowrap">90 天</span></small></td>`}<td>—</td></tr>
${allRow}</table>
<p style="font-size:13px;margin:4px 0">單項可選：${SINGLE.map((k) => NAME[k]).join('、')}。工安做什麼免費；實作包（案例工具箱、工法圖解、製程圖解、賈維斯）含在全包。</p>
<ol style="font-size:14px;margin:6px 0;padding-left:22px"><li>按下方按鈕到 Portaly，選「<b>自訂支持的金額</b>」輸入方案金額${deal ? '（永久 300；單項 100 或 249）；<b>永久一定要用「單筆贊助」</b>，單項月費才可以選每月定額' : `（單項 ${PR.m} 或 ${PR.s}；全包 ${PR.am}、${PR.aq} 或 ${N(PR.ay)}）；月費可選<b>每月定額</b>自動扣款，<b>考試季、3 個月、1 年用單筆</b>`}</li><li>到 Email 打開 Portaly 的<b>感謝信</b></li><li>回到這一頁，在「②」<b>選方案</b>、上傳感謝信截圖，馬上開通</li></ol>
<p style="font-size:14px;margin:6px 0;padding:8px 10px;border-radius:8px;background:var(--hi2);border:2px solid #f0c040">❓ 付完款不知道下一步？看 <a href="../unlock.html" style="color:#8a5300"><b>贊助後怎麼開通（圖文說明）</b></a>：找感謝信、上傳截圖、換手機怎麼辦。</p>
<p style="font-size:13px;margin:4px 0;color:#555">${deal ? '單項到期前再付一次就從到期日往後延；不續就自動回到免費版。' : '到期前再付一次就從到期日往後延；不續就自動回到免費版。'}12/25 前贊助的創始會員${deal ? '、年底付 300 元的永久會員' : ''}永久不用付。</p>
<p style="font-size:14px;margin:6px 0">🎁 想要的新功能、題庫或考試，可以寫到<a href="../wish/">許願池</a>，會先做大額贊助會員的願望。</p></div>`;
    },
    /** 上傳截圖前選方案（預設：從哪一站來就選哪一站） */
    pick() {
      const h = /#unlock-([a-z]+)/.exec(location.hash || ''), def = h && (SINGLE.includes(h[1]) || h[1] === 'all') ? h[1] : HERE || 'all';
      const o = (k, t) => `<option value="${k}" ${k === def ? 'selected' : ''}>${t}</option>`;
      return `<label style="display:block;margin:8px 0;font-size:15px"><b>這筆付款要開通：</b><select id="uplan" style="display:block;width:100%;margin-top:4px;padding:10px;border-radius:10px;border:1px solid #9aa5b8;font:inherit">${o('all', P.deal() ? '全包永久（300 元，到 12/31 止）' : `全包（${PR.am}／月、${PR.aq}／3 個月、${N(PR.ay)}／年）`)}${SINGLE.map((k) => o(k, '單項：' + NAME[k] + (P.deal() ? '（100／月、249／3 個月）' : `（${PR.m}／月、考試季 ${PR.s}／90 天）`))).join('')}</select><small style="color:#555">${P.deal() ? '金額會自動對應：12/31 前（含）付滿 300 元就是全部永久，選哪一個都一樣；單項 100 元是 1 個月、249 元是 3 個月。' : `金額會自動對應：單項 ${PR.m} 元是 1 個月、${PR.s} 元是考試季 90 天；全包 ${PR.am} 元是 1 個月。1/1（含）以前付款的，照原本的價格開通。`}</small></label>`;
    },
    /** 各頁價格文字：12/25 前顯示原文字，之後換成方案制 */
    t(k, d) {
      if (!P.on()) return d == null ? '' : d;
      const T = {
        spon: `${ONE}；${ALL}。`+'已付款請到開通頁上傳 Portaly 感謝信或輸入支持編號。',
        disc: `依所選方案付款（單項 ${PR.m} 元／月起）`,
        uconf: `依方案開通：<b>單項 ${PR.m} 元／月、考試季 ${PR.s} 元／90 天</b>；<b>全包 ${PR.am} 元／月</b>（3 個月 ${PR.aq}、1 年 ${N(PR.ay)}），到期前再付一次就往後延`,
        uconf2: '依方案的有效期限使用；Portaly 每月定額可隨時取消，到期自動回到免費版。',
        tab: '<div id="utab" style="margin:8px 0;background:var(--ngbg);border:2px solid #b42318;border-radius:10px;padding:8px 12px;font-size:16px;line-height:1.6;color:#7a1c12">⚠️ <b>Portaly 付款頁一打開是「每月定額贊助」，每個月都會自動扣款。</b><br>付考試季、3 個月、1 年方案，或只想先付一個月，<b>一定要改點「單筆贊助」</b>。</div>',
        tabw: '單筆贊助」或「每月定額',
        uprice: `<div class="up1"><b>${PR.s} 元</b><span>90 天</span></div><div class="up2"><b>單項考試季，只考一科最划算</b><br>也可選單項 ${PR.m} 元／月、全包 ${PR.am} 元／月，看下方價格表</div>`,
        ugo: '🔓 選好方案，前往付款',
        dvall: '（單項：這一科；全包：全部小家教）',
        gift: '🎁 全包方案：也包含<b>工安／職衛技師、甲安甲衛</b>的歷屆考卷與 AI 批改不限次',
        jagift: '',
        once: `💡 <b>方案制</b>：${ONE}；${ALL}<br><small style="font-size:13px">全包 3 個月、1 年另有優惠（看下方價格表）；創始會員、永久會員不用再付。</small>`,
        up2: `在 Portaly 付款（單項 ${PR.m}、全包 ${PR.am} 元起）`,
        dv: `開通這一科（${PR.m} 元／月，考試季 ${PR.s} 元／90 天）或全包（${PR.am} 元／月）後不限題數`,
        dvq: `開通這一科（${PR.m} 元／月，考試季 ${PR.s} 元／90 天）或全包（${PR.am} 元／月）後不限次數`,
        spwhy: '💳 付款後要<b>回到這一頁上傳 Portaly 感謝信截圖</b>（或輸入支持編號）並選方案，才會開通。請先勾選下方兩項，再按「選好方案，前往付款」。',
        table: P.table(), pick: P.pick(),
      };
      if (P.deal()) Object.assign(T, {
        spon: '🎉 <b>贊助 300 元，全部小家教永久解鎖</b>（付一次，不是月費，到 12/31 止）；也可選單項 100 元／月。已付款請到開通頁上傳 Portaly 感謝信或輸入支持編號。',
        disc: '依所選方案付款（永久 300 元付一次，到 12/31 止；單項 100 元／月起）',
        uconf: '依方案開通：<b>全包永久 300 元</b>（付一次，到 12/31 止）、<b>單項 100 元／月</b>（3 個月 249）',
        uconf2: '永久方案不用續費；單項依有效期限使用，到期自動回到免費版。',
        tab: '<div id="utab" style="margin:8px 0;background:var(--ngbg);border:2px solid #b42318;border-radius:10px;padding:8px 12px;font-size:16px;line-height:1.6;color:#7a1c12">⚠️ <b>Portaly 付款頁一打開是「每月定額贊助」，每個月都會自動扣款。</b><br>300 元永久只要付一次，<b>一定要改點「單筆贊助」</b>。</div>',
        tabw: '單筆贊助',
        uprice: '<div class="up1"><b>300 元</b><span>永久</span></div><div class="up2"><b>全部小家教一次解鎖，付一次就好</b><br>12/31 晚上 12 點前付款都算，1/1 起恢復月費</div>',
        once: '🎉 <b>年底限定</b>：300 元，全部小家教永久解鎖（付一次，不是月費）<br><small style="font-size:13px">12/31 晚上 12 點前付款都算；只要一科也可選單項 100 元／月。</small>',
        up2: '在 Portaly 付款（永久 300、單項 100 元起）',
        dv: '贊助 300 元永久解鎖（到 12/31 止），或開通這一科（100 元／月）後不限題數',
        dvq: '贊助 300 元永久解鎖（到 12/31 止），或開通這一科（100 元／月）後不限次數',
      });
      return k in T ? T[k] : (d == null ? '' : d);
    },
  };
  window.PinganPlan = P;
  window.PGT = (k, d) => P.t(k, d);
  P.apply();
  // 頁尾工具清單的價格是寫死的，活動期間換成永久方案
  if (P.deal()) document.addEventListener('DOMContentLoaded', () => { document.querySelectorAll('.ptl-d').forEach((e) => { e.textContent = e.textContent.replace(ALL, '全包 300 元永久（到 12/31 止）'); }); });
})();
