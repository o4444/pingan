# pingan 專案規則

## 新增工具時一定要做（使用者規定）
1. 頁面掛 GoatCounter（同其他頁的 `pingan.goatcounter.com/count`）。
2. `</body>` 前加 `<script src="../track.js" defer></script>`（共用埋點：新使用者、每日使用者、開始練習、完成題數、免費額度用完、流量來源）。
   - 選擇題家教沿用 `startXxx()`、`answer()` 函式名稱，AI 批改走 Worker `/grade`，埋點就會自動抓到；用別的名稱要在 track.js 補上。
3. 贊助連結（portaly.cc）要記錄點擊：事件路徑 `sponsor` + `location.pathname`。
4. 把工具加進 `dash/index.html` 的 `TOOLS` 清單（key＝資料夾名稱）。

## 改到共用 JS（cmap.js、sync.js、track.js、fb.js、plan.js、tts.js、pack.js、cxg.js、fml.js、pad.js）
跑 `python3 -B tools/bump.py`：用檔案內容雜湊當版本號補到所有頁面，順便換掉 Service Worker 的快取名。
沒有版本號的話，手機和已加到主畫面的 PWA 會一直用舊檔（職涯地圖加了新站卻看不到，就是這個原因）。
`tools/tutor/build.py` 跑完會自動補，手動改舊站的 index.html 才需要自己跑。

## 計算題與計算機按法（cxg.js）
- 計算題的解題步驟寫成「名稱 = 算式 = 結果」，中間算出來的數字都要有算式，答完題就會自動出現「小老師帶你按」。
- 新增或修改計算題後，開本機伺服器（8123）跑 `python3 -B tools/cxg_check.py 60 <站名>`，每一種都要有按法（查表題除外）。

## 公式總整理（fml.js）
- 內容直接取自各站計算題的 `formula`，新增計算題會自動出現；新站在 cxg.js 後面加一行 `fml.js` 就有。
- 新增或修改計算題後，開本機伺服器（8123）跑 `python3 -B tools/fml_check.py`；同一題型會換公式版本或標題的，要在 `FIX` 固定列出。

## 小畫家（pad.js）
- 有選擇題（`.opts`）或申論計算機的畫面會自動出現，不用改各站程式；新站在 fml.js 後面加一行 `pad.js` 就有。
- 同一題以題幹（`.stem`／`.ezq`）辨認，換題就是新的一張；只存在記憶體，不上傳、不計分。

## 法規名稱比對（lawcheck.js）
- AI 解析（Worker `/explain`）寫的法規名稱和條號，顯示前會跟現行法規清單比對，查不到的不顯示。
- 修法、新增條號或法規改名後跑 `python3 -B tools/lawcheck/build.py`（會重新下載全國法規資料庫的整理版）；只改比對程式（`tools/lawcheck/tpl.js`）加 `--tpl`。`oshb/lawcheck.js`、`hazard-worker/src/lawcheck.js` 是產生出來的，不要直接改。
- 只擋「不存在」的；引用錯條的要寫進 `oshb/explfix.js`。
- 同一支程式也會產生條文原文 `lawtext/`（法規＝Worker 的 `EXPL_LAWS`），解析下方的法規卡片會帶出那一條；`EXPL_LAWS` 加了法規要重跑。

## 甲級術科（ja）
- `ja/index.html` 由 `python3 -B tools/ja/build.py` 從 `pe/index.html` 產生（再跑 `tools/series.py`），不要直接改。

## 儀表板
- https://o4444.github.io/pingan/dash/ ：流量（GoatCounter 公開計數）、使用漏斗、流量來源、技師 AI 用量（Worker `/usage?format=json`）。
