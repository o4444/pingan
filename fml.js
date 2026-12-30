/* 📐 公式總整理（全系列共用）：考前查公式、背公式的一頁。
 * - 資料直接取自各站計算題的 formula（公式、符號、使用時機、口訣），新增計算題就會自動出現，不用另外維護。
 * - 同一種題型會隨機出不同版本公式的（有日曬／無日曬、點音源／線音源…），固定列在 FIX，一次看完整；
 *   改到這類計算題後跑 python3 -B tools/fml_check.py，會抓出沒列到的版本。
 * - EXTRA：站上沒有計算題型、但官方題庫考得到的公式。
 * - 入口：首頁「綜合隨機」前的卡片（自動加）、技師與甲級的計算題頁、每題計算題解析下面、網址加 #fml。
 */
(function () {
  const T = {
    zh: { title: '公式總整理', card: '考前查公式、遮住自己背，不熟的收在一起', sub: '考前把公式看過一遍。不熟的按 ☆ 收起來，考前只看那幾條就好。', find: '找公式，例如：噪音、換氣', all: '全部', star: '⭐ 不熟的', hide: '🙈 遮住公式自己背', show: '👀 顯示公式', print: '🖨 列印／存 PDF', reveal: '先自己想，再點這裡看公式', know: '✔ 背得出來', no: '✘ 還不熟', vars: '符號', cond: '使用時機', plain: '白話', mn: '口訣', more: '符號、使用時機', fig: '示意圖', go: '練這題', add: '☆ 不熟，收起來', del: '⭐ 已收在不熟', wrong: '答錯過，還沒練熟', none: '找不到這條公式，換個關鍵字試試。', empty: '還沒有收藏。看到不熟的公式按「☆ 不熟」，就會收在這裡。', back: '← 回上一頁', fadd: '☆ 這條公式不熟，收起來', fdel: '⭐ 已收進不熟的公式', link: '📐 看公式總整理', n: '{n} 條', done: '背過 {n} 條', inapp: '這個畫面不能列印，請用瀏覽器開啟網頁後再按' },
    en: { title: 'Formula sheet', card: 'Look up, cover and memorise formulas', sub: 'Review every formula before the exam. Tap ☆ on the ones you keep forgetting.', find: 'Search a formula', all: 'All', star: '⭐ Not sure', hide: '🙈 Cover formulas', show: '👀 Show formulas', print: '🖨 Print / PDF', reveal: 'Think first, then tap to see', know: '✔ I know it', no: '✘ Not yet', vars: 'Symbols', cond: 'When to use', plain: 'In plain words', mn: 'Memory tip', more: 'Symbols & when to use', fig: 'Diagram', go: 'Practise', add: '☆ Save as not sure', del: '⭐ Saved', wrong: 'Missed before', none: 'No match. Try another word.', empty: 'Nothing saved yet. Tap ☆ on a formula to keep it here.', back: '← Back', fadd: '☆ Save this formula', fdel: '⭐ Saved to formula sheet', link: '📐 Formula sheet', n: '{n} formulas', done: '{n} recalled', inapp: 'Printing is not available here. Open the page in a browser.' },
    fil: { title: 'Listahan ng formula', card: 'Hanapin, takpan at kabisaduhin ang formula', sub: 'Balikan ang lahat ng formula bago ang pagsusulit. Pindutin ang ☆ sa mga hindi pa kabisado.', find: 'Maghanap ng formula', all: 'Lahat', star: '⭐ Hindi pa sigurado', hide: '🙈 Takpan ang formula', show: '👀 Ipakita ang formula', print: '🖨 I-print / PDF', reveal: 'Isipin muna, saka pindutin', know: '✔ Alam ko na', no: '✘ Hindi pa', vars: 'Mga simbolo', cond: 'Kailan gagamitin', plain: 'Sa simpleng salita', mn: 'Tip', more: 'Simbolo at gamit', fig: 'Larawan', go: 'Magsanay', add: '☆ I-save', del: '⭐ Naka-save', wrong: 'Nagkamali na rito', none: 'Walang nakita. Subukan ang ibang salita.', empty: 'Wala pang naka-save. Pindutin ang ☆ sa formula.', back: '← Bumalik', fadd: '☆ I-save ang formula na ito', fdel: '⭐ Naka-save na', link: '📐 Listahan ng formula', n: '{n} formula', done: '{n} nabalikan', inapp: 'Hindi makapag-print dito. Buksan sa browser.' },
    id: { title: 'Daftar rumus', card: 'Cari, tutup, dan hafalkan rumus', sub: 'Tinjau semua rumus sebelum ujian. Ketuk ☆ pada rumus yang belum hafal.', find: 'Cari rumus', all: 'Semua', star: '⭐ Belum hafal', hide: '🙈 Tutup rumus', show: '👀 Tampilkan rumus', print: '🖨 Cetak / PDF', reveal: 'Pikirkan dulu, lalu ketuk', know: '✔ Sudah hafal', no: '✘ Belum', vars: 'Simbol', cond: 'Kapan dipakai', plain: 'Dengan kata sederhana', mn: 'Kiat', more: 'Simbol & penggunaan', fig: 'Gambar', go: 'Latihan', add: '☆ Simpan', del: '⭐ Tersimpan', wrong: 'Pernah salah', none: 'Tidak ditemukan. Coba kata lain.', empty: 'Belum ada yang disimpan. Ketuk ☆ pada rumus.', back: '← Kembali', fadd: '☆ Simpan rumus ini', fdel: '⭐ Sudah disimpan', link: '📐 Daftar rumus', n: '{n} rumus', done: '{n} diulang', inapp: 'Tidak bisa mencetak di sini. Buka di browser.' },
    vi: { title: 'Bảng công thức', card: 'Tra cứu, che lại và học thuộc công thức', sub: 'Xem lại mọi công thức trước kỳ thi. Bấm ☆ ở công thức chưa thuộc.', find: 'Tìm công thức', all: 'Tất cả', star: '⭐ Chưa thuộc', hide: '🙈 Che công thức', show: '👀 Hiện công thức', print: '🖨 In / PDF', reveal: 'Tự nhớ trước rồi bấm để xem', know: '✔ Đã thuộc', no: '✘ Chưa thuộc', vars: 'Ký hiệu', cond: 'Khi nào dùng', plain: 'Nói đơn giản', mn: 'Mẹo nhớ', more: 'Ký hiệu và cách dùng', fig: 'Hình minh họa', go: 'Luyện tập', add: '☆ Lưu lại', del: '⭐ Đã lưu', wrong: 'Từng làm sai', none: 'Không tìm thấy. Thử từ khác.', empty: 'Chưa lưu công thức nào. Bấm ☆ ở công thức để lưu.', back: '← Quay lại', fadd: '☆ Lưu công thức này', fdel: '⭐ Đã lưu', link: '📐 Bảng công thức', n: '{n} công thức', done: 'Đã ôn {n}', inapp: 'Không in được ở đây. Hãy mở bằng trình duyệt.' },
    th: { title: 'รวมสูตร', card: 'ค้นหา ปิดสูตร แล้วท่องเอง', sub: 'ทบทวนทุกสูตรก่อนสอบ แตะ ☆ ที่สูตรที่ยังจำไม่ได้', find: 'ค้นหาสูตร', all: 'ทั้งหมด', star: '⭐ ยังไม่แม่น', hide: '🙈 ปิดสูตร', show: '👀 แสดงสูตร', print: '🖨 พิมพ์ / PDF', reveal: 'ลองนึกก่อน แล้วแตะเพื่อดู', know: '✔ จำได้แล้ว', no: '✘ ยังไม่ได้', vars: 'สัญลักษณ์', cond: 'ใช้เมื่อไร', plain: 'อธิบายง่าย ๆ', mn: 'เคล็ดจำ', more: 'สัญลักษณ์และการใช้', fig: 'ภาพประกอบ', go: 'ฝึกทำ', add: '☆ บันทึก', del: '⭐ บันทึกแล้ว', wrong: 'เคยตอบผิด', none: 'ไม่พบ ลองคำอื่น', empty: 'ยังไม่มีรายการ แตะ ☆ ที่สูตรเพื่อบันทึก', back: '← กลับ', fadd: '☆ บันทึกสูตรนี้', fdel: '⭐ บันทึกแล้ว', link: '📐 รวมสูตร', n: '{n} สูตร', done: 'ทบทวนแล้ว {n}', inapp: 'พิมพ์จากหน้านี้ไม่ได้ กรุณาเปิดในเบราว์เซอร์' }
  };
  const lang = () => { try { return T[LANG] ? LANG : 'zh'; } catch (e) { return 'zh'; } };
  const t = (k, n) => (T[lang()][k] || T.zh[k]).replace('{n}', n);
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const SITEK = location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean).slice(-1)[0] || 'site';
  const KEY = SITEK + '_fml';
  const gc = (k, n) => { try { window.goatcounter && goatcounter.count && goatcounter.count({ path: SITEK + '-fml-' + k, title: '公式總整理・' + n, event: true }); } catch (e) { } };
  const mine = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const keep = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
  const blank = (s) => !s || s === '—' || s === '-';

  /* 同一題型的所有公式版本：v＝[標籤, 公式, 口訣?]；其餘欄位沒寫就用題目裡的 */
  const HOOD = { t: '外裝型氣罩排氣量', v: [['沒有凸緣', 'Q = 60 × V × (10X² + A)'], ['有凸緣（省 25%）', 'Q = 60 × 0.75 × V × (10X² + A)']] };
  const PPM = { t: 'ppm 與 mg/m³ 互換', v: [['ppm → mg/m³', 'mg/m³ = ppm × M ÷ 24.45'], ['mg/m³ → ppm', 'ppm = mg/m³ × 24.45 ÷ M']], mn: '「ppm 變 mg：乘 M 除 24.45；mg 變 ppm：乘 24.45 除 M」' };
  const WB = { t: '綜合溫度熱指數 WBGT', v: [['戶外有日曬', 'WBGT = 0.7 Tnwb + 0.2 Tg + 0.1 Ta'], ['室內，或戶外無日曬', 'WBGT = 0.7 Tnwb + 0.3 Tg']] };
  const SIO2 = { t: '結晶型游離二氧化矽（116 年新制）', v: [['粉塵的容許濃度', 'C粉塵 = 0.1 ÷ SiO₂比例'], ['二氧化矽的濃度', 'C(SiO₂) = C粉塵 × SiO₂比例']], mn: '「容許值：零點一除比例；實測值：粉塵乘比例，再跟零點一比」', plain: '粉塵裡的二氧化矽越多，整體粉塵就要壓得越低。' };
  const DTWA = { t: '噪音劑量與日時量平均音壓級互換', v: [['劑量 → 音壓級', 'TWA = 16.61 × log(D) + 90'], ['音壓級 → 劑量', 'D = 10^((TWA − 90) ÷ 16.61)']], vars: 'TWA：8 小時日時量平均音壓級（dBA）；D：劑量（以小數代入，100% = 1）；16.61 = 5 ÷ log 2', cond: '劑量以 8 小時為基準；D = 1 時 TWA = 90 dBA。', mn: '「16.61 log D 加 90；反過來先減 90、除 16.61，再 10 的次方」', plain: '劑量每加倍，TWA 多 5 dBA：50% → 85、100% → 90、200% → 95。' };
  const EVM = { t: '實獲值指標 SPI／CPI', v: [['進度', 'SPI = EV ÷ PV'], ['成本', 'CPI = EV ÷ AC']], vars: 'EV：實獲值（完成工作的預算價值）；PV：計畫值；AC：實際成本' };
  const FIX = {
    ventQ: { t: '開口面風量' },
    ventHood: HOOD, hHood: HOOD,
    chemPPM: Object.assign({}, PPM, { cond: '只適用氣體、蒸氣；先圈出題目的溫度，再選莫耳體積。', plain: 'ppm 是體積比，mg/m³ 是重量濃度，靠分子量和莫耳體積互換。24.45 是 25°C 的莫耳體積，20°C 換成 24.04、0°C 換成 22.4。' }),
    iPpm: PPM, cPpm: PPM, tPpm: Object.assign({}, PPM, { t: 'ppm 與 mg/m³ 互換（25°C）' }),
    aPpm: { t: 'ppm 與 mg/Nm³ 互換（0°C）', v: [['ppm → mg/Nm³', 'mg/Nm³ = ppm × M ÷ 22.4'], ['mg/Nm³ → ppm', 'ppm = mg/Nm³ × 22.4 ÷ M']] },
    solventAllow: { v: [['第一種', '容許消費量（g）= 1/15 × 作業場所氣積（m³）'], ['第二種', '容許消費量（g）= 2/5 × 作業場所氣積（m³）'], ['第三種', '容許消費量（g）= 3/2 × 作業場所氣積（m³）']] },
    heat: WB, iWBGT: WB, pWBGT: WB,
    wbgt: { t: '綜合溫度熱指數 WBGT', v: [['戶外有日曬', 'WBGT = 0.7×自然濕球 + 0.2×黑球 + 0.1×乾球'], ['室內，或戶外無日曬', 'WBGT = 0.7×自然濕球 + 0.3×黑球']], plain: '有日曬用 7、2、1；沒有日曬用 7、3，不看乾球。' },
    iDust: SIO2, cDust: SIO2, iDTWA: DTWA, pTWA: DTWA, evm: EVM,
    pDist: { t: '噪音距離衰減', v: [['點音源', 'L₂ = L₁ − 20 log(r₂/r₁)'], ['線音源', 'L₂ = L₁ − 10 log(r₂/r₁)']], cond: '點音源以球面擴散，線音源以柱面擴散。', plain: '距離加倍：點音源少 6 dB，線音源少 3 dB。' },
    pSPL: { t: '音壓與音壓級互換', v: [['音壓 → 音壓級', 'Lp = 20 log(P ÷ P₀)'], ['音壓級 → 音壓', 'P = P₀ × 10^(Lp ÷ 20)']], mn: '「音壓 20 log，能量 10 log；反過來除 20，再 10 的次方」', cond: '音壓用 20 log；能量（音強、聲功率）用 10 log。', plain: '音壓每 10 倍增加 20 dB；1 Pa 約 94 dB。' },
    hFan: { t: '排氣機定律（轉速改變時）', v: [['風量，跟轉速成正比', 'Q₂/Q₁ = N₂/N₁'], ['全壓，跟轉速平方成正比', 'P₂/P₁ = (N₂/N₁)²'], ['動力，跟轉速三次方成正比', 'W₂/W₁ = (N₂/N₁)³']] },
    eJones: { t: '理論混合比估算爆炸上下限（Jones）' },
    aEff: { t: '串聯除塵總效率與出口濃度', v: [['總效率', '總效率 η = 1 − (1 − η₁)(1 − η₂)'], ['出口濃度', '出口濃度 = 進口濃度 × (1 − 總效率 η)']] },
    aRate: { t: '排放速率與年排放量', v: [['每小時', '排放量（kg/hr）= C（mg/Nm³）× Q（Nm³/min）× 60 × 10⁻⁶'], ['每年', '年排放量（t/yr）= 排放量（kg/hr）× 年操作時數 ÷ 1,000']] },
    wHRT: { t: '水力停留時間與容積負荷', v: [['水力停留時間', 'HRT = V ÷ Q', '「容積除流量，天乘 24 變小時」'], ['BOD 容積負荷', '容積負荷 = Q × BOD ÷ 1,000 ÷ V', '「mg/L 乘 m³/d 除千得公斤」']], vars: 'V：槽體有效容積（m³）；Q：處理水量（m³/d）；Q × BOD ÷ 1,000：每日 BOD 量（kg/d）', cond: 'Q 用 m³/d 時，HRT 算出來是天，× 24 換小時。', plain: 'HRT 是水平均待在槽裡的時間；容積負荷是每 1 m³ 槽體每天要處理的 BOD。' },
    wRem: { t: '處理去除率', v: [['實際去除率', '去除率 = (Cin − Cout) ÷ Cin × 100%'], ['要符合放流水標準', '所需去除率 = (Cin − 限值) ÷ Cin × 100%']], vars: 'Cin：進流濃度；Cout：放流濃度；限值：放流水標準', cond: '分母永遠是「進流」。', plain: '去掉的量占原本的幾成。', mn: '「去掉的除原本的」' },
    dMoist: { t: '乾基換算與乾燥後重量', v: [['濕基換乾基', '乾基 % = 濕基 % ÷ (100 − 水分) × 100', '「乾基要除 (100 − 水分)」'], ['乾燥後重量', 'W₂ = W₁ × (100 − m₁) ÷ (100 − m₂)', '「乾物守恆：100 減前、除 100 減後」']], vars: '三成分：水分 + 灰分 + 可燃分 = 100%；m：含水率（濕基 %）', cond: '乾燥只蒸發水分，乾物重量不變。', plain: '乾基就是把水分拿掉後重新算比例。' },
    dComp: { t: '壓縮比與減容率', v: [['壓縮比', '壓縮比 = V₁ ÷ V₂ = ρ₂ ÷ ρ₁', '「前體積除後體積 = 後密度除前密度」'], ['減容率', '減容率 = (V₁ − V₂) ÷ V₁ × 100% = (1 − ρ₁/ρ₂) × 100%', '「1 減前密度除後密度」']], vars: 'V₁、ρ₁：壓縮前；V₂、ρ₂：壓縮後', cond: '壓縮前後重量不變，體積與密度成反比。', plain: '壓縮比看縮成幾分之一，減容率看體積少掉幾成。' },
    tDil: { t: '稀釋配製', v: [['取多少原液', 'C₁V₁ = C₂V₂'], ['要加多少水', '加水量 = V₂ − V₁']] },
    quota: { v: [['公家單位（34 人以上）', '應進用 = 員工總人數 × 3%（小數點以下不計）'], ['民間單位（67 人以上）', '應進用 = 員工總人數 × 1%（小數點以下不計，至少 1 人）']] },
    jobRatio: { t: '求供倍數、求職就業率、求才利用率', v: [['求供倍數', '求供倍數 = 求才人數 ÷ 求職人數'], ['求職就業率', '求職就業率 = 求職就業人數 ÷ 求職人數 × 100%'], ['求才利用率', '求才利用率 = 求才僱用人數 ÷ 求才人數 × 100%']], cond: '分母要與分子同一邊（求職配求職、求才配求才）；求供倍數大於 1 表示工作機會多於求職者。', mn: '「求職配求職、求才配求才；倍數是求才在上」' }
  };

  /* 站上沒有計算題型、但官方學科題庫（116 年版）考得到的公式 */
  const EXTRA = {
    oshb: [
      { g: 'x_pt', t: '通風｜全壓、靜壓、動壓', v: [['', '全壓 = 靜壓 + 動壓']], vars: '單位都用 mmH₂O；靜壓可以是負值', plain: '靜壓 −30、動壓 18，全壓就是 −12 mmH₂O。', mn: '「全壓等於靜加動，負號要帶著算」' },
      { g: 'x_pl', t: '通風｜直管壓力損失與風量', v: [['', '壓損₂ ÷ 壓損₁ = (風量₂ ÷ 風量₁)²']], cond: '同一段直管，管徑、長度不變。', plain: '風量變 3 倍，壓力損失約變 9 倍。', mn: '「壓損跟風量平方走」' },
      { g: 'x_hv', t: '通風｜抽氣口外的風速', v: [['', '控制點風速 ÷ 開口風速 = A ÷ (10X² + A)']], vars: 'A：開口面積；X：離開口中心的距離', plain: '離開 1 倍邊長，風速只剩約十分之一，所以氣罩要盡量靠近污染源。', mn: '「離一倍邊長，剩一成」' },
      { g: 'x_same', t: '噪音｜相同機器一起運轉', v: [['', 'L總 = L + 10 × log₁₀(n)']], vars: 'n：相同機器的台數', plain: '兩台一樣吵的機器，總共只多 3 dB；10 台多 10 dB。', mn: '「加倍加 3，十倍加 10」' },
      { g: 'x_nrr', t: '噪音｜耳塞、耳罩的實際減音值', v: [['', '實際減音值 = (NRR − 7) × 50%']], vars: 'NRR：包裝上標示的減音值（dB）；50%：安全係數', cond: '以 A 權衡（dBA）量測的噪音；題目說「考量 50% 安全係數」時使用。', plain: '想少 5 dB，就要選 NRR 17 的耳塞：(17 − 7) × 50% = 5。', mn: '「先減七，再打對折」' },
      { g: 'x_stel', t: '化學｜短時間時量平均容許濃度', v: [['', '短時間容許濃度 = 8 小時容許濃度 × 變量係數']], vars: '未滿 1 → 3；1 以上未滿 10 → 2；10 以上未滿 100 → 1.5；100 以上未滿 1,000 → 1.25；1,000 以上 → 1', cond: '勞工作業場所容許暴露標準第 3 條；註有「高」字的是最高容許濃度，不能乘。', plain: '容許濃度 200 ppm，短時間就是 200 × 1.25 = 250 ppm。', mn: '「一、十、百、千 → 3、2、1.5、1.25、1」' },
      { g: 'x_lel', t: '火災爆炸｜測爆計讀值與稀釋', v: [['測爆計讀值', '%LEL = 氣體濃度 ÷ 爆炸下限 × 100%'], ['加空氣稀釋後', '稀釋後濃度 = 原濃度 × 原體積 ÷ (原體積 + 空氣體積)']], plain: '濃度剛好等於爆炸下限，再加 4 倍空氣，體積變 5 倍，讀值就是 100% ÷ 5 = 20%。', mn: '「加四倍是除以五，別忘了自己那一份」' },
      { g: 'x_pf', t: '防護具｜呼吸防護具的防護係數', v: [['', '可以用到的濃度上限 = 防護係數 × 容許濃度']], vars: '防護係數 = 面體外濃度 ÷ 面體內濃度', plain: '防護係數 20 的口罩，只能用在容許濃度 20 倍以下的場所。', mn: '「係數幾，就擋幾倍」' },
      { g: 'x_avg', t: '職災統計｜失能傷害平均損失日數', v: [['', '平均損失日數 = 總損失日數 ÷ 失能傷害人次數 = SR ÷ FR']], vars: 'SR：失能傷害嚴重率；FR：失能傷害頻率', plain: '平均每一次失能傷害，損失幾天。', mn: '「嚴重除頻率，等於平均幾天」' },
      { g: 'x_part', t: '職災統計｜機能損失的損失日數', v: [['', '損失日數 = 該部位截斷的損失日數 × 機能損失百分比']], plain: '食指第二骨節截斷是 200 日，僵直 50% 就算 100 日。', mn: '「截斷日數乘百分比」' }
    ]
  };

  const split = (s) => { const o = []; let d = 0, c = ''; for (const ch of String(s || '')) { if ('（(['.includes(ch)) d++; if ('）)]'.includes(ch)) d--; if (ch === '；' && d <= 0) { o.push(c); c = ''; } else c += ch; } o.push(c); return o.map((x) => x.trim()).filter(Boolean); };
  const CACHE = {};
  function item(g) {
    const ck = lang() + ':' + g; if (ck in CACHE) return CACHE[ck];
    if (/^(c_|memo$|concept$)/.test(g)) return (CACHE[ck] = null);
    let q = null; try { q = makeQuestion(g); } catch (e) { } const f = (q && q.formula) || {};
    if (blank(f.expr)) return (CACHE[ck] = null);
    const x = (lang() === 'zh' && FIX[g]) || {};
    let v = x.v;
    if (!v) { const S = [f.expr]; if (FIX[g] && lang() !== 'zh') for (let i = 0; i < 40; i++) { try { const e = makeQuestion(g).formula.expr; if (!S.includes(e)) S.push(e); } catch (e) { } } v = S.map((e) => ['', e]); }
    const own = v.some((y) => y[2]);
    return (CACHE[ck] = { g, t: x.t ? x.t : String(q.title || g).replace(/^[^｜|]*[｜|]\s*/, ''), v, vars: x.vars || f.vars, cond: x.cond || f.cond, plain: x.plain || f.plain, mn: own ? '' : x.mn || f.mnemonic });
  }
  function units() {
    let us = null; try { if (typeof calcUnits === 'function') us = calcUnits(); } catch (e) { }
    if (!us) { let c = null; try { c = curCert; } catch (e) { } try { us = Object.entries(UNITS).filter(([, u]) => !c || c === 'all' || !u.cert || u.cert === c || u.cert === 'com'); } catch (e) { us = []; } }
    const o = us.map(([k, u]) => ({ k, n: u.name || u.n || k, ic: u.icon || '', it: (u.gens || []).map(item).filter(Boolean) })).filter((u) => u.it.length);
    if (o.length && lang() === 'zh' && EXTRA[SITEK]) o.push({ k: 'x', n: '官方學科題庫也考的公式', ic: '📚', it: EXTRA[SITEK].map((x) => Object.assign({ x: 1 }, x, { t: x.t.replace('｜', '・') })) });
    return o;
  }
  const weak = (g) => { try { const s = S.gens[g]; return !!(s && s.w && (s.st || 0) < 2); } catch (e) { return false; } };
  const expr = (e) => split(e.replace(/｜/g, '；')).map(esc).join('\n');

  const CSS = `
.fmlb{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.fmlb input{flex:1 1 100%;box-sizing:border-box;font:inherit;font-size:16px;min-height:46px;padding:8px 12px;border:2px solid var(--line,#e3e6ee);border-radius:12px;background:var(--card,#fff);color:var(--ink,#14213d)}
.fmlb button,.fmlc button,.fmlr button{font:inherit;font-weight:700;font-size:15px;min-height:44px;padding:6px 12px;border-radius:10px;border:2px solid var(--line,#cdd3df);background:var(--card,#fff);color:var(--ink,#14213d);cursor:pointer}
.fmlb button[aria-pressed=true]{background:var(--solid,#14213d);border-color:var(--solid,#14213d);color:#fff}
.fmlu>summary{font-weight:700;font-size:18px;padding:10px 0;cursor:pointer}.fmlu>summary small{font-weight:400;color:var(--mute,#6b7690);font-size:14px}
.fmlg{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:12px;align-items:start}
.fmlc{background:var(--card,#fff);border:1px solid var(--line,#e3e6ee);border-radius:14px;padding:12px 14px;min-width:0}
.fmlc h3{font-size:17px;margin:0 0 6px;line-height:1.4}.fmlc .wr{display:inline-block;font-size:12.5px;font-weight:700;color:var(--ng,#c0392b);background:var(--ngbg,#fdecea);border-radius:999px;padding:2px 9px;margin-bottom:6px}
.fmlc .lb{font-size:14px;font-weight:700;margin:8px 0 0;color:var(--ink2,#3d4a66)}.fmlc .formula{margin:4px 0 6px}
.fmlc .mn{margin:6px 0;font-size:15px}.fmlc .pl{margin:6px 0;font-size:15px;color:var(--ink2,#3d4a66)}
.fmlc details{margin:6px 0}.fmlc details summary{font-size:14px;color:var(--blue,#2459c7);cursor:pointer;padding:6px 0}.fmlc ul{margin:2px 0 6px;padding-left:20px;font-size:14.5px}.fmlc li{margin:2px 0}.fmlc .cd{font-size:14.5px;margin:4px 0}
.fmlc .bt{display:flex;gap:8px;margin-top:8px}.fmlc .bt button{flex:1}.fmlc .st.on{border-color:#e0a800;background:var(--hi2,#fff4cc)}
.fmlc .rv0,.fmlc .kn{display:none}
.fmlhide .fmlc:not(.op) .fmlx{display:none}.fmlhide .fmlc:not(.op) .rv0{display:block;width:100%;border-style:dashed;min-height:56px;color:var(--ink2,#3d4a66)}
.fmlhide .fmlc.op .kn{display:flex;gap:8px;margin-top:8px}.fmlhide .fmlc.op .kn button{flex:1}.fmlhide .fmlc.op .bt{display:none}
.fmlhide .fmlc.fmld{border-color:var(--ok,#1f8a4c)}.fmlhide .fmlc.fmld h3::after{content:" ✔";color:var(--ok,#1f8a4c)}
.fmlr{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.fmlr button{flex:1 1 200px}
#fmlprint{display:none}
@media print{body.fmlp>*{display:none!important}body.fmlp>#fmlprint{display:block!important;color:#000;background:#fff;font-size:9.5pt;line-height:1.36}
#fmlprint h1{font-size:15pt;margin:0 0 2pt}#fmlprint h2{font-size:11.5pt;margin:6pt 0 3pt;border-bottom:1.5pt solid #000;break-after:avoid}#fmlprint .c{columns:2;column-gap:14pt}#fmlprint .i{break-inside:avoid;margin:0 0 5pt}#fmlprint b.f{display:block;font-size:10.5pt;white-space:pre-wrap}#fmlprint small{display:block;font-size:8.5pt;line-height:1.3}}`;
  function css() { if (document.getElementById('fmlCss')) return; const s = document.createElement('style'); s.id = 'fmlCss'; s.textContent = CSS; document.head.appendChild(s); }

  let ST = { q: '', star: false, hide: false }, US = [];
  const app = () => document.getElementById('app');
  function cardHtml(x, my) {
    const on = !!my[x.g], fig = !x.x && typeof calcFig === 'function' && typeof CALC_T !== 'undefined' && CALC_T[x.g], more = !blank(x.vars) || !blank(x.cond);
    return `<div class="fmlc" id="fml_${esc(x.g)}" data-g="${esc(x.g)}"><h3>${esc(x.t)}</h3>${weak(x.g) ? `<span class="wr">${t('wrong')}</span>` : ''}
<button type="button" class="rv0" onclick="PinganFml.reveal(this)">${t('reveal')}</button><div class="fmlx">${x.v.map((v) => `${v[0] ? `<p class="lb">${esc(v[0])}</p>` : ''}<div class="formula">${expr(v[1])}</div>${v[2] ? `<p class="mn">💡 ${esc(v[2])}</p>` : ''}`).join('')}
${blank(x.mn) ? '' : `<p class="mn">💡 ${t('mn')}：<b>${esc(x.mn)}</b></p>`}${blank(x.plain) ? '' : `<p class="pl">${esc(x.plain)}</p>`}
${more ? `<details><summary>${t('more')}</summary>${blank(x.vars) ? '' : `<ul>${split(x.vars).map((y) => `<li>${esc(y)}</li>`).join('')}</ul>`}${blank(x.cond) ? '' : `<p class="cd"><b>${t('cond')}：</b>${esc(x.cond)}</p>`}</details>` : ''}${fig ? `<details ontoggle="PinganFml.fig(this,'${esc(x.g)}')"><summary>📐 ${t('fig')}</summary><div></div></details>` : ''}</div>
<div class="bt"><button type="button" class="st${on ? ' on' : ''}" aria-pressed="${on}" onclick="PinganFml.star('${esc(x.g)}',this)">${t(on ? 'del' : 'add')}</button>${x.x ? '' : `<button type="button" onclick="PinganFml.go('${esc(x.g)}')">✏️ ${t('go')}</button>`}</div>
<div class="kn"><button type="button" onclick="PinganFml.know('${esc(x.g)}',1,this)">${t('know')}</button><button type="button" onclick="PinganFml.know('${esc(x.g)}',0,this)">${t('no')}</button></div></div>`;
  }
  const isStar = (g, my) => !!my[g] || weak(g);
  function open(o) {
    if (typeof makeQuestion !== 'function' || !app()) return;
    US = units(); if (!US.length) return; css(); ST = Object.assign({ q: '', star: false, hide: false }, o || {});
    try { setNav('fml'); } catch (e) { } const my = mine(), n = US.reduce((a, u) => a + u.it.length, 0), fold = n > 45;
    app().innerHTML = `<div id="fml"><h1>📐 ${t('title')}</h1><p class="sub">${t('sub')}</p>
<div class="fmlb"><input type="search" id="fmlq" placeholder="${t('find')}" aria-label="${t('find')}" oninput="PinganFml.find(this.value)"><button type="button" id="fmla" onclick="PinganFml.only(false)"></button><button type="button" id="fmls" onclick="PinganFml.only(true)"></button><button type="button" id="fmlh" onclick="PinganFml.hide()"></button><button type="button" onclick="PinganFml.print()">${t('print')}</button></div><p id="fmlm" class="sub" style="margin:0 0 6px" aria-live="polite"></p>
${US.map((u, i) => `<details class="fmlu" ${!fold || !i ? 'open' : ''}><summary>${u.ic} ${esc(u.n)} <small>${t('n', u.it.length)}</small></summary><div class="fmlg">${u.it.map((x) => cardHtml(x, my)).join('')}</div></details>`).join('')}
<div class="row" style="margin-top:16px"><button class="btn ghost" onclick="PinganFml.back()">${t('back')}</button></div></div>` + (typeof foot === 'function' ? foot() : '');
    apply(); scrollTo(0, 0); gc('open', '開啟'); try { if (lang() === 'zh') say('pointup', '考前先按「🙈 遮住公式」自己背一遍，背不出來的收進 ⭐，最後只看那幾條。'); } catch (e) { }
  }
  function apply() {
    const root = document.getElementById('fml'); if (!root) return; const my = mine(), ks = ST.q.toLowerCase().split(/\s+/).filter(Boolean), all = US.flatMap((u) => u.it); let show = 0;
    root.classList.toggle('fmlhide', ST.hide);
    root.querySelectorAll('.fmlu').forEach((d, i) => {
      let k = 0; d.querySelectorAll('.fmlc').forEach((c, j) => { const x = US[i].it[j], s = [US[i].n, x.t, x.vars, x.cond, x.plain, x.mn, ...x.v.flat()].join(' ').toLowerCase(), ok = (!ST.star || isStar(x.g, my)) && ks.every((y) => s.includes(y)); c.hidden = !ok; if (ok) k++; });
      d.hidden = !k; show += k; if (k && (ks.length || ST.star)) d.open = true;
    });
    const b = (id, on, s) => { const e = document.getElementById(id); e.setAttribute('aria-pressed', on); e.textContent = s; };
    b('fmla', !ST.star, `${t('all')} ${all.length}`); b('fmls', ST.star, `${t('star')} ${all.filter((x) => isStar(x.g, my)).length}`); b('fmlh', ST.hide, t(ST.hide ? 'show' : 'hide'));
    const dn = root.querySelectorAll('.fmlc.fmld').length;
    document.getElementById('fmlm').textContent = !show ? t(ST.star && !ks.length ? 'empty' : 'none') : ST.hide && dn ? t('done', dn) : '';
  }
  const P = {
    open, units, item, FIX, EXTRA,
    find(v) { ST.q = v; apply(); },
    only(v) { ST.star = v; apply(); if (v) gc('star', '只看不熟'); },
    hide() { ST.hide = !ST.hide; document.querySelectorAll('.fmlc').forEach((c) => c.classList.remove('op', 'fmld')); apply(); if (ST.hide) gc('hide', '遮住公式'); },
    reveal(b) { b.parentNode.classList.add('op'); },
    star(g, b) { const m = mine(); if (m[g]) delete m[g]; else m[g] = Date.now(); keep(m); if (b) { const on = !!m[g]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = t(on ? 'del' : 'add'); } apply(); if (m[g]) gc('add', '收進不熟'); },
    know(g, ok, b) { const m = mine(), c = b.closest('.fmlc'); if (ok) delete m[g]; else m[g] = Date.now(); keep(m); const s = c.querySelector('.st'); s.classList.toggle('on', !ok); s.setAttribute('aria-pressed', !ok); s.textContent = t(ok ? 'add' : 'del'); c.classList.remove('op'); c.classList.toggle('fmld', !!ok); apply(); },
    fig(d, g) { const e = d.querySelector('div'); if (d.open && !e.innerHTML) e.innerHTML = calcFig({ gen: g }); },
    go(g) { gc('go', '練這題'); if (typeof calcOne === 'function') calcOne(g); else if (typeof startGen === 'function') startGen(g); scrollTo(0, 0); },
    back() { if (typeof calcHtml === 'function' && typeof essaySetView === 'function') essaySetView('calc'); else home(); scrollTo(0, 0); },
    fav(g, b) { const m = mine(); if (m[g]) delete m[g]; else m[g] = Date.now(); keep(m); b.textContent = t(m[g] ? 'fdel' : 'fadd'); b.setAttribute('aria-pressed', !!m[g]); if (m[g]) gc('add', '收進不熟'); },
    btn: () => `<button class="btn" onclick="PinganFml.open()">📐 ${t('title')}</button>`,
    print() {
      if (/FBAN|FBAV|FB_IAB|Line\/|Instagram/i.test(navigator.userAgent)) { try { toast(t('inapp')); } catch (e) { alert(t('inapp')); } return; }
      const my = mine(); let e = document.getElementById('fmlprint'); if (!e) { e = document.createElement('div'); e.id = 'fmlprint'; document.body.appendChild(e); }
      const vis = (x) => { const c = document.getElementById('fml_' + x.g); return c && !c.hidden; };
      e.innerHTML = `<h1>${esc((document.querySelector('header .tag') || {}).textContent || document.title.split(/[｜|]/)[0].trim())}・${t('title')}</h1><small>陪考小家教　o4444.github.io/pingan/${SITEK}/#fml</small>` + US.map((u) => ({ u, it: u.it.filter(vis) })).filter((y) => y.it.length).map(({ u, it }) => `<h2>${esc(u.n)}</h2><div class="c">${it.map((x) => `<div class="i">${my[x.g] ? '★ ' : ''}${esc(x.t)}${x.v.map((v) => `<b class="f">${v[0] ? esc(v[0]) + '：' : ''}${expr(v[1])}</b>`).join('')}${blank(x.vars) ? '' : `<small>${esc(x.vars)}</small>`}${blank(x.mn) ? '' : `<small>${esc(x.mn)}</small>`}</div>`).join('')}</div>`).join('');
      document.body.classList.add('fmlp'); gc('print', '列印'); const off = () => { document.body.classList.remove('fmlp'); removeEventListener('afterprint', off); }; addEventListener('afterprint', off); window.print();
    }
  };
  window.PinganFml = P;

  /* 首頁：在「綜合隨機」前面放一張卡片 */
  function inject() {
    const a = app(), at = a && a.querySelector('[onclick="startUnit(\'all\')"]'); if (!at || a.querySelector('.fmlcard')) return;
    try { if (typeof noCalc === 'function' && noCalc()) return; } catch (e) { }
    if (!units().length) return;
    const b = document.createElement('button'); b.className = 'ucard fmlcard'; b.style.border = '2px solid var(--blue,#2459c7)'; b.onclick = () => open();
    b.innerHTML = `<span class="ic">📐</span><b>${t('title')}</b><small>${t('card')}</small>`; at.parentNode.insertBefore(b, at);
  }
  /* 計算題解析下面：收進不熟、看總整理 */
  function row(q) {
    if (!q || !q.gen || !q.formula || blank(q.formula.expr) || !item(q.gen)) return ''; css(); const on = !!mine()[q.gen];
    return `<div class="fmlr"><button type="button" aria-pressed="${on}" onclick="PinganFml.fav('${esc(q.gen)}',this)">${t(on ? 'fdel' : 'fadd')}</button><button type="button" onclick="PinganFml.open()">${t('link')}</button></div>`;
  }
  function hook() {
    if (typeof makeQuestion !== 'function') return;
    if (typeof window.home === 'function' && !window.home._fml) { const h0 = window.home; window.home = function () { const r = h0.apply(this, arguments); try { inject(); } catch (e) { } return r; }; window.home._fml = 1; }
    if (typeof window.feedback === 'function' && !window.feedback._fml) { const f0 = window.feedback; window.feedback = function (q) { let h = f0.apply(this, arguments); try { h += row(q); } catch (e) { } return h; }; window.feedback._cxg = f0._cxg; window.feedback._fml = 1; }
    try { inject(); } catch (e) { }
    if (location.hash === '#fml') open();
    addEventListener('hashchange', () => { if (location.hash === '#fml') open(); });
  }
  hook();
})();
