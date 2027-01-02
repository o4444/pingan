# 外商職安英文小家教（eng）題庫與錄音

題目全部自編，不可放官方試題或坊間題本的題目（TOEIC 試題是 ETS 的版權，不是依法令舉行的考試）。

## 改題目
1. 改 `tools/eng/*.txt`（格式寫在各檔開頭）：p1 照片、p2 應答、p3 對話、p4 獨白、p5 句子填空、p6 段落填空、p7 閱讀、vocab 單字；職安英文：ew 開口說、os 工地應答、od 現場對話、ot 工具箱會議、or 職安文件、oe 報告用句。
2. `python3 -B tools/eng/build.py` → 產生 `tutor/pool/eng.js` 與要錄的清單 `au.json`，會列出還沒錄幾個。
3. 有改到要念的英文就重錄（見下）；只改中譯、解析、對話題的選項不用。
4. `python3 -B tools/tutor/build.py`（版本號 V 加 1）。

注意：
- 正解是「唯一最長選項」的比例要在三成以下，加題時把誘答寫長一點。
- 同一個單字主題裡不能有意思太接近的字（誘答從同主題挑）。
- 改到英文，音檔代號會變，那一題的學習紀錄會重新開始。

## 錄音
- 語音：Kokoro-82M v1.0（Apache 2.0），美式、英式男女聲。聽寫比對：Whisper base.en。
- 第一次：`uv venv --python 3.12 v`，`uv pip install "misaki[en]" onnxruntime sherpa-onnx soundfile num2words`，再裝 GitHub 的 `en_core_web_sm-3.8.0`；裝完把 `torch`、`spacy-curated-transformers` 移除（版本不合會啟動失敗）。模型從 k2-fsa/sherpa-onnx 的 GitHub releases 下載：`kokoro-multi-lang-v1_0`、`sherpa-onnx-whisper-base.en`，放 `/home/claude/eng/model/`。
- `v/bin/python tools/eng/rec.py 0 2 & v/bin/python tools/eng/rec.py 1 2`：只錄缺的；每段錄完自動聽寫比對，相似度低於 0.93 會換速度重錄，結果在 `/home/claude/eng/log*.txt`。
- 念錯的專有名詞加到 `tts.py` 的 `FIX`，單念時重音不對的動詞加到 `ONE`。

## 插圖
`python3 tools/eng/fig.py` → `eng/fig/*.svg`（自繪）。

## 命名
ETS 的商標規定：TOEIC 和它的中文名不能放進產品名、網址、社群帳號；第一次出現要加 ®，每頁底部要有聲明（`.en-tm`）。所以站名是「外商職安英文」，不要改成「多益小家教」。
