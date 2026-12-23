# 睡前故事配音工具（ZipVoice，聲音樣本＝oshb/sleep/triangle/0.mp3）

1. 工作資料夾 `/home/claude/tts`，把這裡的檔案複製過去；下載並解開（GitHub releases，k2-fsa/sherpa-onnx）：
   - `tts-models/sherpa-onnx-zipvoice-distill-zh-en-emilia.tar.bz2` → `zv/`
   - `asr-models/sherpa-onnx-paraformer-zh-small-2024-03-09.tar.bz2` → `asr/`
2. `pip install sherpa-onnx opencc-python-reimplemented soundfile numpy pypinyin`；聲音樣本轉檔：`ffmpeg -i oshb/sleep/triangle/0.mp3 -ac 1 -ar 24000 prompt.wav`
3. `node segs.js <站>` 把 stories.js 切成段（段號＝播放程式的 segs 索引）→ `segs.json`
4. `python3 lex.py` 產生發音字典；`python3 lint.py` 列出和 pypinyin 不同的讀音，**錄音前先看完**，念錯的加到 `custom.txt` 再跑一次 lex.py（聽寫抓不到聲調錯誤，例如「的卡」會念成「迪卡」、「做什麼」念成「石模」）。
   - 接著一定要跑 `python3 poly.py <站>`（先把 segs.json 存成 `segs_<站>.json`），**每個多音字的實際讀音逐一看過**：lint 只列和 pypinyin 不同的，兩邊一起錯就看不出來（便宜、長太多、因應、種樹、量測都抓過）。`python3 rd.py <站> <id> <段…>` 看某幾段會怎麼念。
5. 兩個行程一起錄：`python3 rec.py 0 2 & python3 rec.py 1 2`。逐句合成、逐句聽寫比對，念錯自動重錄（最多 5 次），成品在 `out/<id>/<段>.mp3`，過程在 `log0.txt`、`log1.txt`。10 篇約 40 分鐘（2 核心）。
6. 要重錄某一段：刪掉那個 mp3 再跑一次 rec.py。英文縮寫不能直接給字母（會漏念），在 rec.py 的 `spk()` 換成音近中文字（PPM→批批欸姆、WBGT→達不溜逼雞踢）。
7. 複製到 `<站>/sleep/`，stories.js 每篇加 `au: true`。
