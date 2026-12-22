/* 平安收工共用埋點（GoatCounter 事件，匿名、只有次數）
 * 每個工具頁在 </body> 前加：<script src="../track.js" defer></script>（首頁用 track.js）
 * 事件路徑（儀表板 dash/ 會讀）：
 *   t-new/<工具>    這台裝置第一次開這個工具（新使用者）
 *   t-u/<工具>      這台裝置今天第一次開（每日使用者）
 *   t-start/<工具>  今天第一次開始練習（開始單元、模擬考、作答或送 AI 批改）
 *   t-done/<工具>   完成一題（選擇題作答一次、AI 批改成功一次）
 *   t-quota/<工具>  今天第一次遇到免費 AI 額度用完
 *   t-src-<來源>    這次進站的來源（fb／line／search／share／direct／other），每次瀏覽只算第一頁
 *                   LINE、FB 的內建瀏覽器常常不帶來源網址，所以也看瀏覽器標記（UA）與網址上的 utm_source
 *   t-sess/<工具>            每開一次頁面（一次瀏覽）
 *   t-time-<門檻>/<工具>     這次瀏覽「實際在看」的時間達到 10s／1m／3m／10m／30m（切到別的 App、閒置超過 5 分鐘不計）
 *   t-exit-<階段>/<工具>     離開時停在哪個階段（bounce 沒操作／browse 只有瀏覽／start 開始但沒做完一題／
 *                            answer 作答中／grade 看完 AI 批改／quota 額度用完／unlock 贊助解鎖頁／sponsor 點了贊助連結）
 *   t-exitd/<工具>/<按鈕>    離開前最後點的按鈕文字（只在 GoatCounter 後台看細節）
 *   上面三種另外各送一份不含工具名稱的（t-sess、t-time-1m、t-exit-bounce…），給儀表板看全站
 */
(function () {
  var m = location.pathname.match(/\/pingan\/([^\/]+)\//);
  var key = m ? m[1] : "home";
  if (key === "dash") return;

  function day() { try { return new Date().toLocaleDateString("sv"); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function load() { try { return JSON.parse(localStorage.getItem("pgt-" + key)) || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem("pgt-" + key, JSON.stringify(o)); } catch (e) {} }

  var queue = [];
  function hit(path) {
    var gc = window.goatcounter;
    if (gc && gc.count) { try { gc.count({ path: path, title: path, event: true }); } catch (e) {} }
    else queue.push(path);
  }
  var tries = 0, iv = setInterval(function () {
    var gc = window.goatcounter;
    if (gc && gc.count) { clearInterval(iv); queue.splice(0).forEach(hit); }
    else if (++tries > 60) clearInterval(iv);
  }, 500);

  function send(name) { hit("t-" + name + "/" + key); }
  // 每台裝置每天只送一次
  function daily(name) {
    var o = load(), d = day();
    if (o.d !== d) { o.d = d; o.t = {}; }
    o.t = o.t || {};
    if (o.t[name]) return;
    o.t[name] = 1; save(o); send(name);
  }

  // 新使用者／每日使用者
  var st = load();
  if (!st.n) { st.n = day(); save(st); send("new"); }
  daily("u");

  // ====== 使用時間與離開點 ======
  var stage = "bounce", lastBtn = "", sentT = {}, secs = 0, lastAct = Date.now(), exited = false;
  hit("t-sess/" + key); hit("t-sess");
  ["pointerdown", "keydown", "scroll", "touchstart"].forEach(function (ev) {
    addEventListener(ev, function () { lastAct = Date.now(); }, { passive: true, capture: true });
  });
  addEventListener("click", function (e) {
    var el = e.target && e.target.closest && e.target.closest("a,button,[onclick],summary,label,select,input");
    if (!el) return;
    var t = (el.innerText || el.textContent || el.value || el.getAttribute("aria-label") || el.title || "").replace(/\s+/g, " ").trim().slice(0, 16).replace(/\d+/g, "#");
    if (t) lastBtn = t;
    var href = el.getAttribute && (el.getAttribute("href") || "");
    if (/portaly\.cc/.test(href)) stage = "sponsor";
    else if (/贊助|解鎖/.test(t)) stage = stage === "sponsor" ? "sponsor" : "unlock";
    else if (stage === "bounce") stage = "browse";
  }, true);
  var T = [[10, "10s"], [60, "1m"], [180, "3m"], [600, "10m"], [1800, "30m"]];
  setInterval(function () {
    if (document.visibilityState !== "visible" || Date.now() - lastAct > 300000) return; // 閒置 5 分鐘以上不計
    secs++;
    for (var i = 0; i < T.length; i++) if (secs >= T[i][0] && !sentT[T[i][1]]) { sentT[T[i][1]] = 1; hit("t-time-" + T[i][1] + "/" + key); hit("t-time-" + T[i][1]); }
  }, 1000);
  function exit() {
    if (exited) return;
    exited = true;
    hit("t-exit-" + stage + "/" + key); hit("t-exit-" + stage);
    if (lastBtn) hit("t-exitd/" + key + "/" + lastBtn);
  }
  // 手機切走常常不會觸發 pagehide，所以「切到背景」也算離開（業界做法）；GoatCounter 用 sendBeacon 送出
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") exit(); });
  addEventListener("pagehide", exit);

  // 流量來源：每次瀏覽（分頁工作階段）只算第一頁，站內互連不算
  try {
    if (!sessionStorage.getItem("pgt-src")) {
      sessionStorage.setItem("pgt-src", "1");
      var qs = new URLSearchParams(location.search), us = (qs.get("utm_source") || qs.get("ref") || qs.get("src") || "").toLowerCase();
      var ref = "", src, ua = navigator.userAgent || "";
      try { ref = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ""; } catch (e) {}
      if (ref && ref === location.hostname) src = "";
      else if (/^line/.test(us) || / Line\//.test(ua) || /(^|\.)(line\.me|lin\.ee)$/.test(ref)) src = "line";
      else if (qs.has("fbclid") || /FBAN|FBAV|FB_IAB|Instagram|Barcelona/.test(ua) || /^(fb|facebook|ig|instagram|threads|meta)/.test(us) || /(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|threads\.net|threads\.com)$/.test(ref)) src = "fb";
      else if (/^(google|bing|yahoo|search)/.test(us) || /(^|\.)(google\.[a-z.]+|bing\.com|yahoo\.[a-z.]+|duckduckgo\.com|baidu\.com|yandex\.[a-z.]+|ecosia\.org|search\.brave\.com)$/.test(ref)) src = "search";
      else if (/^(share|qr|dcard|ptt|x|twitter|telegram|discord|messenger|copy)/.test(us) || /(^|\.)(t\.co|x\.com|twitter\.com|dcard\.tw|ptt\.cc|t\.me|discord\.com|messenger\.com|youtube\.com|linkedin\.com|plurk\.com|reddit\.com)$/.test(ref)) src = "share";
      else if (!ref && !us) src = "direct";
      else src = "other";
      if (src) hit("t-src-" + src);
    }
  } catch (e) {}

  // 包住頁面原有的函式：先記錄，再照原本執行
  function wrap(name, fn) {
    var orig = window[name];
    if (typeof orig !== "function" || orig.__pgt) return;
    var w = function () { try { fn.apply(this, arguments); } catch (e) {} return orig.apply(this, arguments); };
    w.__pgt = 1;
    window[name] = w;
  }
  // 選擇題小家教：開始單元／模擬考／綜合練習＝開始練習；每作答一次＝完成一題
  for (var k in window) {
    try {
      if (/^start[A-Z]\w*$/.test(k) && !/voice|listen|rec|tts|timer|speak/i.test(k) && typeof window[k] === "function") wrap(k, function () { daily("start"); stage = "start"; });
    } catch (e) {}
  }
  wrap("answer", function () { daily("start"); send("done"); stage = "answer"; });
  wrap("ttAnswer", function () { daily("start"); send("done"); stage = "answer"; }); // 共用模組 tutor/core.js 的作答
  wrap("essayDone", function () { daily("start"); send("done"); stage = "grade"; }); // 申論題自己對要點評分（tutor/essay.js）
  wrap("ttExamDone", function () { stage = "answer"; }); // 共用模組 tutor/social.js：考卷交卷
  // 技師／甲安甲衛：本機判斷免費次數用完時也會經過 aiMsg
  wrap("aiMsg", function (e) { if (e && (e.quota === "device" || e.quota === "full")) { daily("quota"); stage = "quota"; } });
  ["unlockView", "proView", "sponsorView"].forEach(function (n) { wrap(n, function () { stage = "unlock"; }); });

  // AI 批改：/grade 成功＝完成一題；伺服器回額度用完＝額度用完
  if (window.fetch && !window.fetch.__pgt) {
    var of = window.fetch;
    var nf = function (input, init) {
      var url = "";
      try { url = typeof input === "string" ? input : (input && input.url) || ""; } catch (e) {}
      var p = of.apply(this, arguments);
      if (/workers\.dev\/grade(\?|$)/.test(url)) {
        p.then(function (r) {
          try {
            if (r.ok) { daily("start"); send("done"); stage = "grade"; }
            else if (r.status === 429) r.clone().json().then(function (j) { if (j && (j.quota === "device" || j.quota === "full")) { daily("quota"); stage = "quota"; } }).catch(function () {});
          } catch (e) {}
        }).catch(function () {});
      }
      return p;
    };
    nf.__pgt = 1;
    window.fetch = nf;
  }
})();
