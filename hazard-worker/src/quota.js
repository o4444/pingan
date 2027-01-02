/**
 * 技師小家教：伺服器端免費額度與贊助權杖（Durable Object，SQLite 儲存，免費方案可用）
 * - 部署時自動建立，不需到後台建 KV，也不需自己設金鑰（簽章密鑰由這裡亂數產生並保存，不會離開伺服器）
 * - 只存雜湊後的裝置代碼／IP 與當天次數，隔天 00:30（台灣時間）自動刪除
 */
import { DurableObject } from "cloudflare:workers";

/**
 * 會員裝置名單（devs＝JSON 陣列，越後面越近用過）：
 * - 用過的裝置再登入 → 移到最後（最近用過）
 * - 新裝置、未滿 max → 加入
 * - 新裝置、已滿 → 自動登出最久沒用的那台（30 天內最多 swapMax 次，避免一個帳號分給很多人）；超過才拒絕
 * rs＝JSON 時間陣列（自動替換的時間）。回傳的 devs／rs 字串沒變代表不用寫回。
 */
export function devPick(devsS, rsS, dev, max, swapMax, now) {
  let devs = [], rs = [];
  try { devs = JSON.parse(devsS || "[]"); } catch { } try { rs = JSON.parse(rsS || "[]"); } catch { }
  if (!Array.isArray(devs)) devs = []; if (!Array.isArray(rs)) rs = [];
  rs = rs.filter((t) => now - t < 30 * 864e5);
  const out = (ok, extra) => { const d = JSON.stringify(devs), r = rs.length ? JSON.stringify(rs) : null; return { ok, devs: d === (devsS || "[]") ? devsS : d, rs: r === (rsS || null) ? rsS : r, n: devs.length, swaps: rs.length, ...extra }; };
  if (!dev) return out(true, {});
  const i = devs.indexOf(dev);
  if (i >= 0) { if (i !== devs.length - 1) { devs.splice(i, 1); devs.push(dev); } return out(true, {}); }
  if (devs.length < max) { devs.push(dev); return out(true, {}); }
  if (rs.length >= swapMax) return out(false, {});
  devs = devs.slice(devs.length - max + 1); devs.push(dev); rs.push(now);
  return out(true, { swapped: true });
}

/* 老師出卷：每個網路每天最多出 30 份；每份最多 500 人交卷；同一網路每份每天最多 150 次（教室共用 Wi-Fi）；保存 180 天 */
export const BOARD_FREE_DAY = 1, BOARD_IP_FREE = 10; // 同學挑戰卷：免費每台裝置每天 1 份（同一網路最多 10 份）；方案／贊助會員不限；老師隨堂卷不限
export const EXAM_DAY_MAX = 30, EXAM_SUB_MAX = 500, EXAM_IP_MAX = 150, EXAM_KEEP = 180 * 864e5;
/** 交卷計分：單選 1 分、複選 2 分（全對才給分），換算 100 分；picks＝{題號: "13"} */
export function examScore(ids, ans, picks) {
  let got = 0, max = 0, right = 0; const res = {}, wrong = [], ansMap = {};
  ids.forEach((q, i) => {
    const a = String(ans[i] || ""), w = a.length > 1 ? 2 : 1;
    const p = [...new Set(String((picks && typeof picks === "object" && picks[q]) || "").replace(/[^1-4]/g, ""))].sort().join("");
    const ok = p !== "" && p === a; max += w; if (ok) { got += w; right++; } else wrong.push(q); res[q] = ok ? 1 : 0; ansMap[q] = a;
  });
  return { score: max ? Math.round((got * 100) / max) : 0, right, n: ids.length, res, wrong, ansMap };
}
/* 方案制（2026-12-25 起）：單項各站代號、全包 all */
export const CHG_GAP = 20 * 864e5, CHG_BASE = Date.parse("2027-01-02T00:00:00+08:00");
export const PLAN_KEYS = ["all", "oshb", "ja", "pe", "wem", "esb", "env", "netzero", "bcm", "ccm", "idm", "smr", "qcc", "qcm", "fse", "fsp", "fpm", "isoh", "isoe", "gov", "aiap", "eng"];
export function planParse(s) { let o = {}; try { o = JSON.parse(s || "{}") || {}; } catch { } const r = {}; for (const k of PLAN_KEYS) if (+o[k] > 0) r[k] = +o[k]; return r; }
/** 方案中最晚的有效到期日（0＝沒有有效方案） */
export function planLive(p, now = Date.now()) { return Math.max(0, ...Object.values(p || {}).filter((t) => t > now)); }
/**
 * 依付款金額與學員選的方案決定開通內容：
 * 2027-01-02 起（使用者 2027-01-01 決定）：單項 200＝1 個月、300＝考試季 90 天；全包只有 500＝1 個月（3 個月、1 年方案同日取消；一次付多個月的金額就照月數開，例：1,000＝2 個月）。都多給 5 天寬限，避免扣款日差幾天就斷
 * old＝付款日在調價前：照舊價，全包 300＝1 個月、749＝3 個月、2,990＝1 年；單項 100＝1 個月、200＝2 個月、249＝3 個月。舊價沒有「單項 300」，所以選單項付 300 一律當考試季
 */
export function planGrant(amount, plan, old = false) {
  const a = Number(amount) || 0, one = PLAN_KEYS.includes(plan) && plan !== "all" ? plan : "";
  if (old && a >= 2990) return { key: "all", days: 370 };
  if (old && a >= 749) return { key: "all", days: 95 };
  if (a >= 500) return { key: "all", days: old ? 35 : Math.min(12, Math.floor(a / 500)) * 30 + 5 };
  if (a >= 300 && one) return { key: one, days: 95 };
  if (old) {
    if (a >= 300) return { key: "all", days: 35 };
    if (a >= 249 && one) return { key: one, days: 95 };
    if (a >= 200 && one) return { key: one, days: 65 };
    if (a >= 100 && one) return { key: one, days: 35 };
    if (a >= 100) return { err: `這筆 ${a} 元可以開通一個單項（${a >= 249 ? 3 : a >= 200 ? 2 : 1} 個月），請在上方選擇要開通哪一個小家教` };
    return { err: `金額需達 100 元（讀到 ${a || "無"}）` };
  }
  if (a >= 200 && one) return { key: one, days: 35 };
  if (a >= 200) return { err: `全包是 500 元／月，這筆 ${a} 元可以開通一個單項（${a >= 300 ? "考試季 90 天" : "1 個月"}），請在上方選擇要開通哪一個小家教` };
  return { err: `單項是 200 元／月（讀到 ${a || "無"}）。1/1 以前付款的照舊價開通，請改傳看得到付款日期的感謝信；調價前就訂每月定額的人，請按頁面最下面的「回報給作者」，會幫你處理` };
}
export const FREE_USES = 5; // 免費版每台裝置每天可批改幾題（須與 pe/index.html 的 FREE_AI 一致）
export const FREE_PHOTOS = 20; // 免費版每台裝置每天可讀幾張照片（一題最多 4 張）
export const FREE_STOP = 500; // 全站當天 AI 用到幾次後暫停免費使用者，其餘留給贊助者（後台變數 AI_FREE_STOP 可調，0＝不保留）
const DAY = 864e5, TZ = 8 * 36e5;
/** Gemini 額度日：太平洋時間午夜換日（台灣夏天 15:00、冬天 16:00） */
const aiDay = (t = Date.now()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(t);
const today = () => new Date(Date.now() + TZ).toISOString().slice(0, 10);
const hex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, "0")).join("");

export class PeQuota extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS batch (day TEXT, dev TEXT, id TEXT, n INTEGER, PRIMARY KEY (day, dev, id)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS ip (day TEXT, ip TEXT, n INTEGER, PRIMARY KEY (day, ip)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS used (k TEXT PRIMARY KEY) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS usage (day TEXT, k TEXT, n INTEGER, PRIMARY KEY (day, k)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS report (at INTEGER, ip TEXT, site TEXT, exam TEXT, round TEXT, result TEXT, months TEXT, feats TEXT, text TEXT, nick TEXT, ok INTEGER);
      CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS member (h TEXT PRIMARY KEY, devs TEXT, data TEXT, t INTEGER, src TEXT) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS gmap (g TEXT PRIMARY KEY, h TEXT) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS expl (qid TEXT PRIMARY KEY, text TEXT, t INTEGER) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS bug (id TEXT PRIMARY KEY, at INTEGER, ip TEXT, site TEXT, kind TEXT, text TEXT, contact TEXT, page TEXT, ctx TEXT, url TEXT, vw TEXT, ua TEXT, err TEXT, st INTEGER DEFAULT 0) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS exam (id TEXT PRIMARY KEY, k TEXT, title TEXT, ids TEXT, ans TEXT, show INTEGER, site TEXT, t INTEGER, ip TEXT) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS exsub (eid TEXT, at INTEGER, name TEXT, score INTEGER, ok INTEGER, n INTEGER, wrong TEXT, ip TEXT);
      CREATE INDEX IF NOT EXISTS exsub_e ON exsub (eid);`);
    // 免費 Google 會員：pro=0（只同步學習紀錄、不解鎖）；既有會員都是贊助者 pro=1
    try { this.sql.exec("ALTER TABLE member ADD COLUMN pro INTEGER DEFAULT 1"); } catch { }
    try { this.sql.exec("ALTER TABLE member ADD COLUMN plans TEXT"); } catch { } // 方案制（12/25 起）：{全包 all／各站代號: 到期毫秒}
    // 裝置自動替換紀錄（JSON 時間陣列）：滿額時自動登出最久沒用的裝置，30 天內最多 MEMBER_SWAP 次
    try { this.sql.exec("ALTER TABLE member ADD COLUMN rs TEXT"); } catch { }
    try { this.sql.exec("ALTER TABLE member ADD COLUMN c INTEGER"); } catch { } // 開通時間（這版之後才記；更早的會員是 null）
    // 使用者 2026-12-30 決定：這之前買月費的會員全部改成永久。只跑一次；改了哪些記在 meta，要還原時查得到
    try {
      if (!this.one("SELECT 1 AS x FROM meta WHERE k='life1230'")) {
        const hs = this.planMembers().map((m) => m.h); this.planMembersSetPro();
        this.sql.exec("INSERT INTO meta VALUES ('life1230', ?)", JSON.stringify({ at: Date.now(), n: hs.length, hs }));
      }
    } catch { /* 失敗不影響服務，下次啟動再試 */ }
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0]; }

  /** 上榜回報：同一個 IP（雜湊）每天最多 3 筆 */
  addReport(r) {
    const day0 = Date.now() - DAY;
    if (this.one("SELECT COUNT(*) AS c FROM report WHERE ip=? AND at>?", r.ip, day0).c >= 3) return false;
    this.sql.exec("INSERT INTO report VALUES (?,?,?,?,?,?,?,?,?,?,?)", Date.now(), r.ip, r.site, r.exam, r.round, r.result, r.months, r.feats, r.text, r.nick, r.ok ? 1 : 0);
    return true;
  }
  reportStats() {
    const c = {}; for (const x of this.sql.exec("SELECT result, COUNT(*) AS n FROM report GROUP BY result")) c[x.result] = x.n;
    return { by: c, ok: this.one("SELECT COUNT(*) AS n FROM report WHERE ok=1").n };
  }
  /** 錯誤回報：同一個 IP（雜湊）每天最多 10 筆；保留最近 2,000 筆 */
  addBug(r) {
    if (this.one("SELECT COUNT(*) AS c FROM bug WHERE ip=? AND at>?", r.ip, Date.now() - DAY).c >= 10) return false;
    const at = Date.now(), id = at.toString(36) + crypto.randomUUID().replace(/-/g, "").slice(0, 8); // 亂數 8 碼：學員用來查處理狀態，別人猜不到
    this.sql.exec("INSERT INTO bug (id, at, ip, site, kind, text, contact, page, ctx, url, vw, ua, err, st) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0)", id, at, r.ip, r.site, r.kind, r.text, r.contact, r.page, r.ctx, r.url, r.vw, r.ua, r.err);
    this.sql.exec("DELETE FROM bug WHERE id IN (SELECT id FROM bug ORDER BY at DESC LIMIT -1 OFFSET 2000)");
    return id;
  }
  /** 學員查自己回報的處理狀態：只回 id、狀態、類型、時間（不含內容） */
  bugStatus(ids) {
    const out = [];
    for (const id of ids) { const r = this.one("SELECT id, st, kind, at FROM bug WHERE id=?", id); if (r) out.push(r); }
    return out;
  }
  bugs(limit = 300) { return this.sql.exec("SELECT id, at, site, kind, text, contact, page, ctx, url, vw, ua, err, st FROM bug ORDER BY at DESC LIMIT ?", limit).toArray(); }
  bugSet(id, st) { this.sql.exec("UPDATE bug SET st=? WHERE id=?", st, id); return true; }
  /* 👩‍🏫 老師出卷：考卷（含答案，只在伺服器）＋學生交卷紀錄；保存 180 天 */
  /** 同學互考（2026-12-22）：考卷加 board（公開排行榜）、交卷加 sec（作答秒數，同分比快） */
  examCols() { if (this._exc) return; this._exc = 1; for (const q of ["ALTER TABLE exam ADD COLUMN board INTEGER DEFAULT 0", "ALTER TABLE exsub ADD COLUMN sec INTEGER", "ALTER TABLE exam ADD COLUMN dv TEXT", "ALTER TABLE exam ADD COLUMN fr INTEGER DEFAULT 0"]) { try { this.sql.exec(q); } catch { } } }
  /** 排行榜：每個名字取最好的一次，分數高、用時短、先交的排前面 */
  examRank(id) {
    const rows = this.sql.exec("SELECT name, score, sec, at FROM exsub WHERE eid=? ORDER BY score DESC, COALESCE(sec, 999999) ASC, at ASC LIMIT ?", id, EXAM_SUB_MAX).toArray(), seen = new Set(), top = [];
    for (const r of rows) { if (seen.has(r.name)) continue; seen.add(r.name); top.push({ name: r.name, score: r.score, sec: r.sec || 0 }); }
    return top;
  }
  examBoard(id) {
    this.examCols(); const e = this.one("SELECT title, ids, board FROM exam WHERE id=?", id); if (!e || !e.board) return null;
    const top = this.examRank(id); return { title: e.title, n: JSON.parse(e.ids).length, players: top.length, top: top.slice(0, 50) };
  }
  examAdd(e) {
    this.examCols(); const now = Date.now();
    if (this.one("SELECT COUNT(*) AS c FROM exam WHERE ip=? AND t>?", e.ip, now - DAY).c >= EXAM_DAY_MAX) return null;
    const fr = e.board && !e.pro ? 1 : 0;
    if (fr && ((e.dv && this.one("SELECT COUNT(*) AS c FROM exam WHERE fr=1 AND dv=? AND t>?", e.dv, now - DAY).c >= BOARD_FREE_DAY)
      || this.one("SELECT COUNT(*) AS c FROM exam WHERE fr=1 AND ip=? AND t>?", e.ip, now - DAY).c >= (e.dv ? BOARD_IP_FREE : BOARD_FREE_DAY))) return { limit: "board" };
    this.sql.exec("DELETE FROM exam WHERE t<?", now - EXAM_KEEP); this.sql.exec("DELETE FROM exsub WHERE at<?", now - EXAM_KEEP);
    const abc = "abcdefghjkmnpqrstuvwxyz23456789", rnd = (n) => { const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map((x) => abc[x % abc.length]).join(""); };
    let id = rnd(8); while (this.one("SELECT id FROM exam WHERE id=?", id)) id = rnd(8);
    const k = hex(crypto.getRandomValues(new Uint8Array(8)));
    this.sql.exec("INSERT INTO exam (id, k, title, ids, ans, show, site, t, ip, board, dv, fr) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", id, k, e.title, JSON.stringify(e.ids), JSON.stringify(e.ans), e.show ? 1 : 0, e.site, now, e.ip, e.board ? 1 : 0, e.dv || "", fr);
    return { id, key: k };
  }
  examGet(id) {
    this.examCols(); const r = this.one("SELECT title, ids, show, site, t, board FROM exam WHERE id=?", id); if (!r) return null;
    const ids = JSON.parse(r.ids); return { title: r.title, ids, n: ids.length, show: !!r.show, site: r.site, board: !!r.board };
  }
  examSubmit({ id, name, picks, ip, sec }) {
    this.examCols(); const e = this.one("SELECT ids, ans, show, board FROM exam WHERE id=?", id); if (!e) return { ok: false, why: "找不到這份考卷（可能已過期）", code: 404 };
    if (this.one("SELECT COUNT(*) AS c FROM exsub WHERE eid=?", id).c >= EXAM_SUB_MAX) return { ok: false, why: "這份考卷交卷人數已達上限", code: 429 };
    if (this.one("SELECT COUNT(*) AS c FROM exsub WHERE eid=? AND ip=? AND at>?", id, ip, Date.now() - DAY).c >= EXAM_IP_MAX) return { ok: false, why: "同一個網路交卷次數太多，請稍後再試", code: 429 };
    const r = examScore(JSON.parse(e.ids), JSON.parse(e.ans), picks);
    this.sql.exec("INSERT INTO exsub (eid, at, name, score, ok, n, wrong, ip, sec) VALUES (?,?,?,?,?,?,?,?,?)", id, Date.now(), name, r.score, r.right, r.n, JSON.stringify(r.wrong), ip, sec || null);
    const out = { ok: true, score: r.score, right: r.right, n: r.n, res: r.res, ans: e.show ? r.ansMap : undefined };
    if (e.board) { const top = this.examRank(id); out.board = { players: top.length, rank: top.findIndex((x) => x.name === name) + 1, best: (top.find((x) => x.name === name) || {}).score, top: top.slice(0, 50) }; }
    return out;
  }
  examResult(id, key) {
    const e = this.one("SELECT k, title, ids, show, t FROM exam WHERE id=?", id); if (!e || !key || e.k !== key) return null;
    this.examCols(); const subs = this.sql.exec("SELECT name, score, ok, n, wrong, at, sec FROM exsub WHERE eid=? ORDER BY at DESC LIMIT ?", id, EXAM_SUB_MAX).toArray().map((x) => ({ name: x.name, score: x.score, ok: x.ok, n: x.n, at: x.at, sec: x.sec || 0, wrong: JSON.parse(x.wrong || "[]") }));
    return { title: e.title, ids: JSON.parse(e.ids), show: !!e.show, t: e.t, subs };
  }
  reports() { return this.sql.exec("SELECT at, site, exam, round, result, months, feats, text, nick, ok FROM report ORDER BY at DESC LIMIT 500").toArray(); }

  /** 全站用量統計：只有次數，沒有個人資料 */
  note(keys) {
    const day = aiDay();
    for (const k of keys) this.sql.exec("INSERT INTO usage VALUES (?,?,1) ON CONFLICT DO UPDATE SET n=n+1", day, k);
  }
  used() { return (this.one("SELECT n FROM usage WHERE day=? AND k='all'", aiDay()) || {}).n || 0; }
  stats(span = 14) {
    const days = {};
    span = Math.min(60, Math.max(1, span | 0));
    for (const r of this.sql.exec("SELECT day, k, n FROM usage WHERE day>=? ORDER BY day DESC", aiDay(Date.now() - (span - 1) * DAY))) (days[r.day] = days[r.day] || {})[r.k] = r.n;
    return { today: aiDay(), days, freeDevices: this.one("SELECT COUNT(DISTINCT dev) AS c FROM batch WHERE day=?", today()).c };
  }

  /** 扣一次 AI 呼叫；kind："#use" 批改一題、"#ocr" 讀一張照片；batch 是同一次交卷的代碼 */
  async take({ dev, batch, kind, ip, ipLimit, stop }) {
    const day = today();
    // 全站額度快用完：先暫停免費使用者，留給贊助者；已經開始批改的同一份考卷讓它批完
    if (stop && this.used() >= stop && !(dev && this.one("SELECT 1 AS x FROM batch WHERE day=? AND dev=? AND id=?", day, dev, batch))) {
      this.note(["stop"]);
      return { ok: false, why: "full" };
    }
    if (((this.one("SELECT n FROM ip WHERE day=? AND ip=?", day, ip) || {}).n || 0) >= ipLimit) return { ok: false, why: "ip" };
    if (dev) {
      // 一題算一次：每次批改（或示範答案）扣 1；讀照片不扣題數，但每天有張數上限
      const n = (id) => (this.one("SELECT n FROM batch WHERE day=? AND dev=? AND id=?", day, dev, id) || {}).n || 0;
      if (n("#use") >= FREE_USES) return { ok: false, why: "device" };
      if (kind === "#ocr" && n("#ocr") >= FREE_PHOTOS) return { ok: false, why: "photo" };
      for (const id of [kind, batch]) this.sql.exec("INSERT INTO batch VALUES (?,?,?,1) ON CONFLICT DO UPDATE SET n=n+1", day, dev, id);
    }
    this.sql.exec("INSERT INTO ip VALUES (?,?,1) ON CONFLICT DO UPDATE SET n=n+1", day, ip);
    if ((await this.ctx.storage.getAlarm()) === null) {
      await this.ctx.storage.setAlarm((Math.floor((Date.now() + TZ) / DAY) + 1) * DAY - TZ + 30 * 6e4);
    }
    return { ok: true, day };
  }
  /** AI 服務失敗時退回，不算使用者的次數 */
  refund({ dev, batch, kind, ip, day }) {
    if (dev) for (const id of [kind, batch]) {
      this.sql.exec("UPDATE batch SET n=n-1 WHERE day=? AND dev=? AND id=?", day, dev, id);
      this.sql.exec("DELETE FROM batch WHERE day=? AND dev=? AND id=? AND n<=0", day, dev, id);
    }
    this.sql.exec("UPDATE ip SET n=n-1 WHERE day=? AND ip=? AND n>0", day, ip);
  }
  alarm() {
    this.sql.exec("DELETE FROM batch WHERE day<?", today());
    this.sql.exec("DELETE FROM ip WHERE day<?", today());
    this.sql.exec("DELETE FROM usage WHERE day<?", aiDay(Date.now() - 60 * DAY));
  }

  /** 會員（贊助編號／解鎖碼的雜湊）：跨裝置同步解鎖與學習資料；最多 MEMBER_DEVS 台裝置 */
  /** 官方題庫 AI 解析：快取（同一題全站共用）＋免費每台裝置每天 n 題 */
  explGet(qid) { return (this.one("SELECT text FROM expl WHERE qid=?", qid) || {}).text || null; }
  explRows(after, n) { return this.sql.exec("SELECT qid, text FROM expl WHERE qid>? ORDER BY qid LIMIT ?", after, n).toArray(); }
  explPut(qid, text) { this.sql.exec("INSERT INTO expl VALUES (?, ?, ?) ON CONFLICT(qid) DO UPDATE SET text=excluded.text, t=excluded.t", qid, text, Date.now()); return true; }
  explTake(dev, ip, n, ipN) {
    const day = today(), c = (d, id) => (this.one("SELECT n FROM batch WHERE day=? AND dev=? AND id=?", day, d, id) || {}).n || 0;
    if (c(dev, "#expl") >= n) return { ok: false, left: 0 };
    if (c("ip:" + ip, "#expl") >= ipN) return { ok: false, left: 0, ip: true };
    for (const d of [dev, "ip:" + ip]) this.sql.exec("INSERT INTO batch VALUES (?,?,?,1) ON CONFLICT DO UPDATE SET n=n+1", day, d, "#expl");
    return { ok: true, left: n - c(dev, "#expl") };
  }
  explBack(dev, ip) { const day = today(); for (const d of [dev, "ip:" + ip]) this.sql.exec("UPDATE batch SET n=MAX(0,n-1) WHERE day=? AND dev=? AND id='#expl'", day, d); return true; }
  /* 申報小幫手「一次講完自動分欄」的每日免費次數；與 #expl 分開計，考生的解析額度不會被工程行吃掉 */
  fillTake(dev, ip, n, ipN) {
    const day = today(), c = (d, id) => (this.one("SELECT n FROM batch WHERE day=? AND dev=? AND id=?", day, d, id) || {}).n || 0;
    if (c(dev, "#fill") >= n) return { ok: false, left: 0 };
    if (c("ip:" + ip, "#fill") >= ipN) return { ok: false, left: 0, ip: true };
    for (const d of [dev, "ip:" + ip]) this.sql.exec("INSERT INTO batch VALUES (?,?,?,1) ON CONFLICT DO UPDATE SET n=n+1", day, d, "#fill");
    return { ok: true, left: n - c(dev, "#fill") };
  }
  fillBack(dev, ip) { const day = today(); for (const d of [dev, "ip:" + ip]) this.sql.exec("UPDATE batch SET n=MAX(0,n-1) WHERE day=? AND dev=? AND id='#fill'", day, d); return true; }
  memberAdd(h, src) { this.sql.exec("INSERT INTO member (h, devs, data, t, src, c) VALUES (?, '[]', NULL, 0, ?, ?) ON CONFLICT DO NOTHING", h, src || "", Date.now()); return true; }
  memberAddFree(h) { this.sql.exec("INSERT INTO member (h, devs, data, t, src, pro, c) VALUES (?, '[]', NULL, 0, 'gfree', 0, ?) ON CONFLICT DO NOTHING", h, Date.now()); return true; }
  memberPro(h) { const r = this.one("SELECT pro FROM member WHERE h=?", h); return r ? r.pro !== 0 : null; }
  memberSetPro(h) { this.sql.exec("UPDATE member SET pro=1, src=CASE WHEN src='gfree' THEN 'gfree+shot' ELSE src END WHERE h=?", h); return true; }
  memberHas(h) { return !!this.one("SELECT 1 AS x FROM member WHERE h=?", h); }
  /** 方案制：帳號是否永久會員（12/25 前贊助）與各方案到期日 */
  /** 方案制開通但還不是永久會員的名單。方案制 2026-12-25 零點才上線，所以有方案又 pro=0 的一定是上線後開通的。
   *  回傳各方案的到期時間，呼叫端用「到期日減今天」反推當初給了幾天（65＝付 200、35＝付 100 或 300…），
   *  好把「付了創始會員價卻被判成方案制」的人挑出來。 */
  planMembers() {
    return this.sql.exec("SELECT h, src, plans, t FROM member WHERE pro=0 AND plans IS NOT NULL AND plans<>'' AND plans<>'{}' ORDER BY t DESC LIMIT 500").toArray()
      .map((r) => ({ h: r.h, src: r.src || "", t: r.t || 0, plans: planParse(r.plans) }));
  }
  /** 把目前所有「方案制開通但還不是永久會員」的人一次改成創始會員（永久）。
   *  方案制 12/25 零點才上線，所以這批就是今天開通的；原本的方案到期日保留，不影響。
   *  回傳改了幾個。 */
  planMembersSetPro() {
    const rows = this.sql.exec("SELECT h FROM member WHERE pro=0 AND plans IS NOT NULL AND plans<>'' AND plans<>'{}'").toArray();
    for (const r of rows) this.sql.exec("UPDATE member SET pro=1, src=CASE WHEN src='gfree' THEN 'gfree+shot' ELSE src END WHERE h=?", r.h);
    return rows.length;
  }
  /** 會員清單（儀表板管理用）：f = all／founder（永久）／plan（方案制）／free（都沒有）。
   *  t 是最後同步時間，沒登入同步過的是 0，所以排序把有同步的排前面。 */
  memberList(f, limit) {
    const where = f === "founder" ? "WHERE pro=1"
      : f === "plan" ? "WHERE pro=0 AND plans IS NOT NULL AND plans<>'' AND plans<>'{}'"
      : f === "free" ? "WHERE pro=0 AND (plans IS NULL OR plans='' OR plans='{}')" : "";
    const n = Math.min(Math.max(parseInt(limit, 10) || 300, 1), 1000);
    return this.sql.exec(`SELECT h, src, pro, plans, t, c FROM member ${where} ORDER BY COALESCE(c, 0) DESC, t DESC LIMIT ${n}`).toArray()
      .map((r) => ({ h: r.h, src: r.src || "", pro: r.pro !== 0, t: r.t || 0, c: r.c || 0, plans: planParse(r.plans) }));
  }
  memberCounts() {
    const g = (w) => { const r = this.one(`SELECT COUNT(*) AS c FROM member ${w}`); return r ? +r.c : 0; };
    return { all: g(""), founder: g("WHERE pro=1"), plan: g("WHERE pro=0 AND plans IS NOT NULL AND plans<>'' AND plans<>'{}'"), free: g("WHERE pro=0 AND (plans IS NULL OR plans='' OR plans='{}')") };
  }
  /** 取消永久資格（按錯時改回來）。原本的方案到期日保留，所以改回去還是方案制會員。 */
  memberUnsetPro(h) { this.sql.exec("UPDATE member SET pro=0 WHERE h=?", h); return true; }
  /** 用贊助編號（或解鎖碼）的雜湊查一位會員。儀表板拿 Portaly 後台的支持編號來對。 */
  memberOne(h) {
    const r = this.one("SELECT h, src, pro, plans, t, c FROM member WHERE h=?", h);
    return r ? { h: r.h, src: r.src || "", pro: r.pro !== 0, t: r.t || 0, c: r.c || 0, plans: planParse(r.plans) } : null;
  }
  memberPlans(h) { const r = this.one("SELECT pro, plans FROM member WHERE h=?", h); return r ? { pro: r.pro !== 0, plans: planParse(r.plans) } : null; }
  /** 加購方案：沒有帳號就開一個（非永久會員）；從「現在」或「目前到期日」較晚者往後延 days 天 */
  memberPlanAdd(h, key, days, src) {
    this.sql.exec("INSERT INTO member (h, devs, data, t, src, pro, c) VALUES (?, '[]', NULL, 0, ?, 0, ?) ON CONFLICT DO NOTHING", h, src || "plan", Date.now());
    const p = planParse((this.one("SELECT plans FROM member WHERE h=?", h) || {}).plans), now = Date.now();
    p[key] = Math.max(now, p[key] || 0) + days * 864e5;
    this.sql.exec("UPDATE member SET plans=? WHERE h=?", JSON.stringify(p), h); return p;
  }
  usedHas(k) { return !!this.one("SELECT 1 AS x FROM used WHERE k=?", k); }
  memberLogin(h, dev, max, swapMax) {
    const r = this.one("SELECT devs, data, t, pro, rs, plans FROM member WHERE h=?", h); if (!r) return { ok: false };
    const p = devPick(r.devs, r.rs, dev, max, swapMax == null ? 3 : swapMax, Date.now());
    if (p.devs !== r.devs || p.rs !== r.rs) this.sql.exec("UPDATE member SET devs=?, rs=? WHERE h=?", p.devs, p.rs, h);
    if (!p.ok) return { ok: false, full: true, n: p.n, swaps: p.swaps };
    return { ok: true, data: r.data, t: r.t, n: p.n, pro: r.pro !== 0, swapped: p.swapped, plans: planParse(r.plans) };
  }
  memberGet(h) { const r = this.one("SELECT data, t FROM member WHERE h=?", h); return r ? { ok: true, data: r.data, t: r.t } : { ok: false }; }
  memberPut(h, data) { if (!this.memberHas(h)) return false; const t = Date.now(); this.sql.exec("UPDATE member SET data=?, t=? WHERE h=?", data, t, h); return t; }
  memberDevReset(h) { const r = this.one("SELECT devs FROM member WHERE h=?", h); if (!r) return { ok: false }; let n = 0; try { n = JSON.parse(r.devs || "[]").length; } catch { } this.sql.exec("UPDATE member SET devs='[]', rs=NULL WHERE h=?", h); return { ok: true, n }; }
  memberDel(h) { this.sql.exec("DELETE FROM member WHERE h=?", h); this.sql.exec("DELETE FROM gmap WHERE h=?", h); return true; }
  /** Google 帳號（sub 的雜湊）綁定到會員 */
  gGet(g) { return (this.one("SELECT h FROM gmap WHERE g=?", g) || {}).h || null; }
  gSet(g, h) { this.sql.exec("INSERT INTO gmap VALUES (?, ?) ON CONFLICT(g) DO UPDATE SET h=excluded.h", g, h); return true; }
  gHas(h) { return !!this.one("SELECT 1 AS x FROM gmap WHERE h=?", h); }
  async memberSig(h) { return hex(new Uint8Array(await crypto.subtle.sign("HMAC", await this.key(), new TextEncoder().encode("mem." + h)))).slice(0, 32); }

  /** 同一張贊助截圖／同一筆贊助編號（雜湊）最多可解鎖 max 次（第 1 次記 k，之後記 k#2、k#3…） */
  claim(keys, max = 3) {
    const uses = (k) => { let n = 0; while (n < 50 && this.one("SELECT 1 AS x FROM used WHERE k=?", n ? k + "#" + (n + 1) : k)) n++; return n; };
    const n = Math.max(0, ...keys.map(uses));
    if (n >= max) return false;
    for (const k of keys) this.sql.exec("INSERT INTO used VALUES (?) ON CONFLICT DO NOTHING", n ? k + "#" + (n + 1) : k);
    return n + 1; // 第幾次使用（方案制只有第 1 次延長期限）
  }
  /**
   * 方案制的防重複：每月定額每個月的通知信，支持編號可能都一樣，所以改看「支持編號＋付款日期」。
   * 付款日期比這個編號上次算過的晚 20 天以上＝下一期扣款，當成新的一筆（回 1，可以延長）；
   * 日期差不多＝同一張截圖在別台裝置再傳一次（不延長）。讀不到日期時照舊，只認第 1 次。
   * 2027-01-02 以前開通的沒有記日期，用 CHG_BASE 當上次日期（最早的第二期約 1/25）
   */
  claimPlan(img, ord, d, max = 3, base = CHG_BASE) {
    if (!ord) return this.claim([img], max);
    const k = "chg:" + ord, rec = String((this.one("SELECT v FROM meta WHERE k=?", k) || {}).v || "").split(","), last = +rec[0] || 0, seq = +rec[1] || 1;
    const key = (n) => (n > 1 ? ord + "@" + n : ord), put = (t, n) => this.sql.exec("INSERT INTO meta VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, t + "," + n);
    if (d && (last || this.usedHas(ord)) && d - (last || base) >= CHG_GAP && !this.usedHas(img)) { const n = this.claim([img, key(seq + 1)], max); if (n) put(d, seq + 1); return n; }
    const n = this.claim([img, key(seq)], max); if (n && d && !last) put(d, seq); return n;
  }

  async key() {
    if (!this._key) {
      this.sql.exec("INSERT INTO meta VALUES ('secret', ?) ON CONFLICT DO NOTHING", hex(crypto.getRandomValues(new Uint8Array(32))));
      const s = this.one("SELECT v FROM meta WHERE k='secret'").v;
      this._key = await crypto.subtle.importKey("raw", new TextEncoder().encode(s), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
    }
    return this._key;
  }
  /** 贊助權杖 pro.<亂數>.<簽章>：贊助為永久解鎖，所以沒有到期日 */
  /** 跨裝置解鎖碼的簽章（用自己保存的密鑰，不依賴後台變數） */
  async codeSig(nonce, abc) {
    abc = abc || "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await this.key(), new TextEncoder().encode("code." + nonce)));
    return [...sig.slice(0, 6)].map((b) => abc[b % abc.length]).join("");
  }
  /** 一次算多組（輸入容錯用），abc＝簽章字元表 */
  async codeSigs(nonces, abc) { const out = []; for (const n of (nonces || []).slice(0, 64)) out.push(await this.codeSig(String(n), abc)); return out; }

  async issue() {
    const id = hex(crypto.getRandomValues(new Uint8Array(9)));
    const sig = await crypto.subtle.sign("HMAC", await this.key(), new TextEncoder().encode("pro." + id));
    return "pro." + id + "." + hex(new Uint8Array(sig));
  }
  /** 方案權杖 pln.<到期秒 36 進位>.<亂數>.<簽章>：到期後失效 */
  async issueExp(exp) {
    const id = "pln." + Math.floor(exp / 1000).toString(36) + "." + hex(crypto.getRandomValues(new Uint8Array(9)));
    const sig = await crypto.subtle.sign("HMAC", await this.key(), new TextEncoder().encode(id));
    return id + "." + hex(new Uint8Array(sig));
  }
  async verify(token) {
    const t = String(token || ""), e = /^pln\.([0-9a-z]{1,10})\.[0-9a-f]{18}\.[0-9a-f]{64}$/.exec(t);
    if (e && parseInt(e[1], 36) * 1000 < Date.now()) return false;
    const m = /^((?:pro|pln\.[0-9a-z]{1,10})\.[0-9a-f]{18})\.([0-9a-f]{64})$/.exec(t);
    if (!m) return false;
    return crypto.subtle.verify("HMAC", await this.key(), Uint8Array.from(m[2].match(/../g), (x) => parseInt(x, 16)), new TextEncoder().encode(m[1]));
  }
}

/** 作者發的 200 組解鎖碼（只存雜湊，與 pe/index.html 的 PRO_H 相同） */
const PRO_H = new Set("3016851b03e7ef40769ac799 b4f6f39ff25048740209701e 10cc4587078be34f8100013d b424e148e906680ad38768fa 7782bd06a4e60a4fbfc386c3 e8263d94bc26acd0a25a7b25 b239e17995ce317df559f07f c3eb36fcbc2aef3a0d090c92 7f09056515744bf4f8248f9f 308c2ec70e99b99be13975c0 ca1e69d07e7639df852ca8e1 0fb78c7a15326a2922cb53fc de389ae69190558f82c8083d 65a967ee85c83fd1d9f8a6e9 fdf1873e20194cc2af4c8f87 61b305de8993e282979da06b 609d4468550d7101d32b1143 c5d9c189a76d7f50d172e255 8f2d9f54ce4ad8c208b2c07f 0a6a33757f0660e4fa064211 7083f7090b6dd38898d8913c e531dfd543558412c7c0d4fd 48d410482450719e266a3164 9fbc8ee2b8e68b643a14738a 58bdb0cf869fddc2b4dd446c 82ba3783f1af87bfd74623e3 39dc142c06ad2af1b1395b40 77583234be0e9323835bba1a 05a45da47a6b1247663c852b ae2c4f135c6d9a3996d2415c 36426910418dfd057384591d 648abf60b82f7d87e8c1ea7a a41bc7faa1fc9432e3702285 8f7669bfcbc5fe3ffe0ab0a3 1e936674efddfa7e013b0ec5 6786f37a2b43c18b77c80357 6f13f6eb3d8f7cc614cdbc33 5a3509b773053928dba19ab0 14e9af0254b8a537a49ef76d dcc32aca399a310ccf572366 4d267da1548cc1a5b67e6232 f75fc0af037d6de1565a25cc d8280441bdac4ef6a5ac8912 bf7dcb356a1f32eb120d2494 ca257aef39a95c768a6b140a 186a0d89ba98142239f6b1e0 de360aee671c751cbc78b7a3 3bdf052cf051d19159a0cc6a 7b4174d5696a182fe558ede2 5bdc6373eef2ec0f09870e62 3f75e55999e14db7673e7b0a 8c17e91dee68dd60ce0e7add 666507d9590a2e3dd27b395e 5ea607e392f5b6d635229b7d ad7e880dbc1c77d0dd0f1097 4d44459579d7329dbb8f6ba4 53a20f9a6908e7b30b135cd6 ad9b808eedca8fd0097884b4 2223e0ad5998a64bad8db5e2 bed00988c0e3f6cf1771bb5e 094d018f468c9d0354454e59 90cb32e120a14d3e4c53502c 2cbc4ee08119a8437c9aed98 e7096add995dcfc6bc083f2d dd8b17a447395153d13e237f 842bf2e97ef4c02ed241d100 099106348de7201915613c16 3ec53d2f5571a6c18b4a9ede cf6c4bfe60f23d965840e4a8 6b8fa25a8a2b34eefe88c42c b21198d3a3b3697baafe2e98 a8bb3c60a398e12d966338ff 51e7d3114191417d8fde8823 9ea3bed10a49e1fd0e07d625 f2b54fdfc726faed4896cf76 7558cde29d3858ec7fb05498 213f3aed9346ffca2acf5ed7 621f9e805f39d3a1f9d19e08 31614e9101184a90263b0140 ec226bd7b689b0ec41901803 0bf5d6bcfc689b89cd51eb1b 90eb70af919ccb4a4dbcc15c ec468f4c64bb89ab3a5702fc efaf5f3031d5e46159cb6fcc f37ae2f90f9c065bba93023e 996d9e200d49df319638bcc7 fd45226b565d5a65740e595f 1f574e11296b20e8277b0f70 18925d28a83ad2f2d10644b7 8ed0334b3bc0dd30b0fef32a 09c2a9403bf169a36fad434d 00a6d5f4d50370150d025346 1903b58181ebd39cc0c43040 49f11bc76cd387602475be7f f47022fd27842e32364204b1 8013a04aa906550d4bff3530 b5c059ac27f905d03f4da0ce 944843e4584dd6aa1b62bc8e 4af759253414dad03716b17f b5955dca7a5a5a051eb87ebc 7798c75a790d2225299c4681 72a37c96935871cf662c33b7 c89f3faa082a2be0d61c7e22 63cdace99b09035c5c4ddbce 624bdcf8b8bcdaa2f489da2c 159c0d177a97cfa6b8b6ebe7 4d00cd0819e48f50446beda3 aff19a159c39a19d3a106073 7a5a0c8d2263c442144744bb 2021510950d35a171ad690b8 57de3c77ccf75ad4c0fce1a0 58866c65a802fa08f29222bc 9a27815b5fe8af452207888e ac0dd50008a4653cff82ce99 8a33d9c8255f0223dfc20471 20142ddefb180d68233d6296 72fbfa928cfb19ee4c3acd46 a3dd49d1b9b10a7aef14c68a d5871c09c14e645f8595fb6d 968fa4b05c5146d704406b6c 63e6dbfbcf61720da384e20f 95232d7ab912553446b422a6 21b4df4acab0ae75f5b5bb9a a37b411a96a62f959a227d13 9db34df9a0f800d982542e10 8a0fc61cd8f83216d9561bf7 64781a2a751224cbbe39191c a307ee79d930916cc966de41 677748ce6c7fdb96d499e365 96e73d921af3b3c7c5a8baab 1c54dc5941306a74f92110bc b4d0188c3ae327082450cc12 f69bec0c2c17958218213025 f26b2e447230936c087fbea5 805053e88fffa818a86d71ff 63364f621e1d000ab2a11b63 0ea9dd5e15d873f326fcad84 0da3d6b2ac53d728f4d0ab21 274e5be9ede0ef3e3521079c 470d5545c79cbef528597699 3a0a1e102612cfbf1ec70ab7 54345c230f6c080aef55e717 00ef870f15286b9173c8a423 d92cccf6f93351849dadda9c 26d24e6d3e0abd419cdac908 65877a010ae34b93868c92fe 71cc6e9b7355504f7108f857 b8582bcbf035983d28b5b251 95c3d741b85cccefe2acde6f 8f791d70d57d64262715153f 425505790144d7ca3a3e268a 88e188265bcf7dff318695c6 3850c1da4005d9d9fc13b0c2 b761fe6f2bfdb796cdd5d81e 25ab81e8cf396a9091578d94 dd04667f9b9cdc3998b8d0f2 48fcdeeacfd6fd2a7da8acee 7c2a4510ec2897e066052617 cb0e89026697ef8ea157b675 ce4e56f1abed51d6508211cd 2596099b91474480afbd4cba fa72f6f46bd68b106568b2e3 1e8a5728ff5871741da99496 7019ba5c604d71b4a9b90ba0 fe04c261890177ebfae3fdff ac4540506d5c935c234f28d7 1f0bd3377a72e8d286ad01c9 808e24770e54b24d545130c4 ace578408621ba911fe112a0 77136e318924458632c98c13 6c73d81d67d115be931d353b 0d1544a2cc553bf5e897118a 3b5963cbb35b52328a220fea 8612b0fd71888e54f3ee0804 328c3ab1bd014a10fc52c1e6 4974cd253cf3912718aaaccc 7e24b8ccff784ff3d0709d1d 7ed498fe4ccb811e468e1c3d 33e0add05e33f0bfb4e76fa6 a93cc08dc2debf88df9caa84 99057613fee0b80d9e8713e1 57a8401a5a6348b128635d06 2fdcbfa80147698c1053a89a 738b48dd04f7e7cb80204431 59f8f5c5ba839629e9aa08ac 9cc8aa650cfdbbc4c54677aa 1e8f60d174a8d83eb97498f4 f5f15b542ba1f416b4be5dd9 aa9c1adc4e399294c25b8fbd 971ec6026d55b2af9a62acaa fa8a5bb95db35865280c091a 9e1d366360ff8784dc56a764 9e363da300894c27d0b7c317 ad551c432f111ef196419fde 9500a06e68f554d845ce3bd8 9b7111af35f2ccceb88cda9c a22c233f2d9ff306d101f69f 52e69f50a45b75aecbc6af5f 00e255e413b517a42b7c294f 3c92e278d3ee37b303575f78".split(" "));
export async function isAuthorCode(code) {
  const raw = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (raw.length < 10 || raw.length > 20) return false;
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("pe-unlock:" + raw));
  return PRO_H.has(hex(new Uint8Array(b)).slice(0, 24));
}
/** IPv6 以 /64 計（同一支手機會一直換後半段位址） */
export function ipKey(ip) {
  if (!ip.includes(":")) return ip;
  const [a, b] = ip.split("::"), h = a ? a.split(":") : [];
  if (b !== undefined) { const t = b ? b.split(":") : []; while (h.length + t.length < 8) h.push("0"); h.push(...t); }
  return h.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":");
}
