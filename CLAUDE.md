# pingan 專案規則

## 新增工具時一定要做（使用者規定）
1. 頁面掛 GoatCounter（同其他頁的 `pingan.goatcounter.com/count`）。
2. `</body>` 前加 `<script src="../track.js" defer></script>`（共用埋點：新使用者、每日使用者、開始練習、完成題數、免費額度用完、流量來源）。
   - 選擇題家教沿用 `startXxx()`、`answer()` 函式名稱，AI 批改走 Worker `/grade`，埋點就會自動抓到；用別的名稱要在 track.js 補上。
3. 贊助連結（portaly.cc）要記錄點擊：事件路徑 `sponsor` + `location.pathname`。
4. 把工具加進 `dash/index.html` 的 `TOOLS` 清單（key＝資料夾名稱）。

## 改到共用 JS（cmap.js、sync.js、track.js、fb.js、plan.js、tts.js、pack.js、cxg.js、fml.js、pad.js、pick.js、lawref.js）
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

## 先選再確定（pick.js）
- 選擇題點選項只是選起來，按「確定」或再點一次同一個選項才判分；`pk_quick`＝1 是「點了就對答案」。
- pick.js 攔的是 `onclick="answer(數字)"`、`onclick="ttPick(數字)"`，新站沿用這兩個名稱就會自動有；職安乙級（oshb）自己有一份（`pickA`、`bkPick`），不載入 pick.js。
- 新站在 pad.js 後面加 `pick.js`、`../lawtext/index.js`、`lawref.js` 三行（從 netzero 頁尾帶過去的站會自動有）。

## 條文原文（lawref.js）
- 文字裡寫到「某某法第幾條」就帶出全國法規資料庫的原文：`LawRef.slot(r)`（直接顯示）、`LawRef.fold(文字, {alias})`（收合）。

## 法規名稱比對（lawcheck.js）
- AI 解析（Worker `/explain`）寫的法規名稱和條號，顯示前會跟現行法規清單比對，查不到的不顯示。
- 修法、新增條號或法規改名後跑 `python3 -B tools/lawcheck/build.py`（會重新下載全國法規資料庫的整理版）；只改比對程式（`tools/lawcheck/tpl.js`）加 `--tpl`。`oshb/lawcheck.js`、`hazard-worker/src/lawcheck.js` 是產生出來的，不要直接改。
- 只擋「不存在」的；引用錯條的要寫進 `oshb/explfix.js`。
- 同一支程式也會產生條文原文 `lawtext/`（法規＝Worker 的 `EXPL_LAWS`、`tutor/law.js` 的 `LAWS`、技師的 `LAW_VER`）；這幾張表加了法規要重跑。
- 示範答案、批改的「怎麼改」也會過濾（`LAWCHK.prose`）；評語可能在引用考生寫錯的內容，所以不過濾。

## 甲級術科（ja）
- `ja/index.html` 由 `python3 -B tools/ja/build.py` 從 `pe/index.html` 產生（再跑 `tools/series.py`），不要直接改。

## 外商職安英文（eng）
- 題目原稿在 `tools/eng/*.txt`，改完跑 `python3 -B tools/eng/build.py`；改到要念的英文要重錄音檔，做法見 `tools/eng/README.md`。
- 重點是外商職安工作用的英文（使用者 2027-01-02 指示），測驗題型排在後面打底。
- 站名不能用「多益」或「TOEIC」（ETS 商標規定），內文可以寫「準備 TOEIC® 測驗」；題目一律自編，不收官方或坊間試題。
- 共用引擎多了幾個設定（其他站也能用）：`SITE.words` 換用語、`goal` 沒有及格線、`seq` 模擬考照順序不打散、`drv` 行車模式可選的單元；題目欄位 `gp` 題組、`au` 音檔、`nf` 不進閃卡。

## 儀表板
- https://o4444.github.io/pingan/dash/ ：流量（GoatCounter 公開計數）、使用漏斗、流量來源、技師 AI 用量（Worker `/usage?format=json`）。
