# pingan 專案規則

## 新增工具時一定要做（使用者規定）
1. 頁面掛 GoatCounter（同其他頁的 `pingan.goatcounter.com/count`）。
2. `</body>` 前加 `<script src="../track.js" defer></script>`（共用埋點：新使用者、每日使用者、開始練習、完成題數、免費額度用完、流量來源）。
   - 選擇題家教沿用 `startXxx()`、`answer()` 函式名稱，AI 批改走 Worker `/grade`，埋點就會自動抓到；用別的名稱要在 track.js 補上。
3. 贊助連結（portaly.cc）要記錄點擊：事件路徑 `sponsor` + `location.pathname`。
4. 把工具加進 `dash/index.html` 的 `TOOLS` 清單（key＝資料夾名稱）。

## 儀表板
- https://o4444.github.io/pingan/dash/ ：流量（GoatCounter 公開計數）、使用漏斗、流量來源、技師 AI 用量（Worker `/usage?format=json`）。
