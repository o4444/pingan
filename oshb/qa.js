/* ✍️ 乙級術科問答練習＋AI 批改（延遲載入）
 * 題目是「依現行法規整理的練習題」，不是技檢中心公告原題；每題附評分要點、參考答案與法源。
 * 條號於 2026-12-19 對照全國法規資料庫現行條文（版本見 laws）。
 * 批改走 Worker /grade（exam: 'skillB'），免費每天 QA_FREE 題、贊助不限。 */
const QA_FREE = 5;
const QA_LAW = {
  act: ['職業安全衛生法（114.12.19 修正）', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060001'],
  rule: ['職業安全衛生法施行細則（115.06.26 修正）', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060002'],
  fac: ['職業安全衛生設施規則（115.06.30 修正）', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060009'],
  edu: ['職業安全衛生教育訓練規則（115.06.25 修正）', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060010'],
  ghs: ['危害性化學品標示及通識規則（115.08.26 修正）', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060054'],
  o2: ['缺氧症預防規則', 'https://laws.mol.gov.tw/']
};
const QA = [
  { id: 'q6', t: '依職業安全衛生法規定，雇主對哪些事項應有符合規定之必要安全衛生設備及措施？請列舉 5 項。', law: ['act'], src: '職業安全衛生法第 6 條第 1 項',
    pts: [['防止機械、設備或器具等引起之危害', 2], ['防止爆炸性或發火性等物質引起之危害', 2], ['防止電、熱或其他之能引起之危害', 2], ['防止墜落、物體飛落或崩塌等之虞之作業場所引起之危害', 2], ['防止原料、材料、氣體、蒸氣、粉塵、溶劑、化學品、含毒性物質或缺氧空氣等引起之危害（或其他第 6 條第 1 項所列任一款）', 2]],
    ref: '第 6 條第 1 項共 14 款，任答 5 款即可，例如：\n一、防止機械、設備或器具等引起之危害。\n二、防止爆炸性或發火性等物質引起之危害。\n三、防止電、熱或其他之能引起之危害。\n四、防止採石、採掘、裝卸、搬運、堆積或採伐等作業中引起之危害。\n五、防止有墜落、物體飛落或崩塌等之虞之作業場所引起之危害。\n六、防止高壓氣體引起之危害。\n七、防止原料、材料、氣體、蒸氣、粉塵、溶劑、化學品、含毒性物質或缺氧空氣等引起之危害。\n八、防止輻射、高溫、低溫、超音波、噪音、振動或異常氣壓等引起之危害。\n其餘尚有：監視儀表或精密作業、廢棄物、水患風災火災、動植物或微生物、通道地板階梯、通風採光照明保溫防濕不足等。' },
  { id: 'q37', t: '工作場所發生職業災害時，雇主應採取哪些措施？哪些職業災害雇主應於幾小時內通報勞動檢查機構？', law: ['act'], src: '職業安全衛生法第 37 條第 1、2 項',
    pts: [['應即採取必要之急救、搶救等措施', 2], ['會同勞工代表實施調查、分析及作成紀錄', 2], ['8 小時內通報勞動檢查機構', 2], ['發生死亡災害；罹災人數在 3 人以上', 2], ['罹災人數在 1 人以上，且需住院治療；其他經中央主管機關指定公告之災害', 2]],
    ref: '一、事業單位工作場所發生職業災害，雇主應即採取必要之急救、搶救等措施，並會同勞工代表實施調查、分析及作成紀錄。\n二、發生下列職業災害之一，雇主應於 8 小時內通報勞動檢查機構：\n(一)發生死亡災害。\n(二)發生災害之罹災人數在 3 人以上。\n(三)發生災害之罹災人數在 1 人以上，且需住院治療。\n(四)其他經中央主管機關指定公告之災害。' },
  { id: 'q18', t: '依職業安全衛生法規定，工作場所有立即發生危險之虞時，雇主與勞工各有何權利義務？雇主可否因此對勞工不利處分？', law: ['act'], src: '職業安全衛生法第 18 條',
    pts: [['雇主或工作場所負責人應即令停止作業，並使勞工退避至安全場所', 3], ['勞工執行職務發現有立即危險之虞，得在不危及其他工作者安全情形下，自行停止作業及退避至安全場所', 3], ['並立即向直屬主管報告', 2], ['雇主不得對其予以解僱、調職、不給付停止作業期間工資或其他不利之處分（勞工濫用經主管機關認定者除外）', 2]],
    ref: '一、雇主義務：工作場所有立即發生危險之虞時，雇主或工作場所負責人應即令停止作業，並使勞工退避至安全場所。\n二、勞工權利（退避權）：勞工執行職務發現有立即發生危險之虞時，得在不危及其他工作者安全情形下，自行停止作業及退避至安全場所，並立即向直屬主管報告。\n三、保護：雇主不得對前述行使退避權之勞工予以解僱、調職、不給付停止作業期間工資或其他不利之處分；但雇主證明勞工濫用停止作業權，經報主管機關認定，並符合勞動法令規定者，不在此限。' },
  { id: 'q27', t: '事業單位與承攬人、再承攬人分別僱用勞工共同作業時，原事業單位應採取哪些必要措施？請列舉 5 項。', law: ['act', 'rule'], src: '職業安全衛生法第 27 條第 1 項；職業安全衛生法施行細則第 37 條（共同作業定義）',
    pts: [['設置協議組織，並指定工作場所負責人，擔任指揮、監督及協調之工作', 2], ['工作之連繫與調整', 2], ['工作場所之巡視', 2], ['相關承攬事業間之安全衛生教育之指導及協助', 2], ['機械、設備、器具及人員之進場管制（或其他為防止職業災害之必要事項）', 2]],
    ref: '共同作業：指事業單位與承攬人、再承攬人之工作者，於同一期間、同一工作場所從事工作。原事業單位應採取下列措施：\n一、設置協議組織，並指定工作場所負責人，擔任指揮、監督及協調之工作。\n二、工作之連繫與調整。\n三、工作場所之巡視。\n四、相關承攬事業間之安全衛生教育之指導及協助。\n五、機械、設備、器具及人員之進場管制。\n六、其他為防止職業災害之必要事項。\n（114.12.19 修正後第 27 條第 1 項為 6 款，條文用字請以全國法規資料庫為準。）' },
  { id: 'q26', t: '事業單位以其事業之全部或一部分交付承攬時，依職業安全衛生法規定，原事業單位在交付承攬前與承攬期間應做哪些事？出租或出借工作場所、設備時又應如何？', law: ['act'], src: '職業安全衛生法第 26 條',
    pts: [['交付承攬前，應就交付承攬之事業實施風險評估', 3], ['將評估結果告知承攬人', 2], ['承攬期間使承攬人依評估結果確實執行', 2], ['承攬人再交付承攬（再承攬）時亦同', 1], ['出租或出借工作場所、設備時，應事前告知危害因素及安全衛生注意事項', 2]],
    ref: '一、交付承攬前：應就交付承攬之事業實施風險評估，並將評估結果告知承攬人。\n二、承攬期間：使承攬人依評估結果確實執行相關安全衛生措施。\n三、承攬人再交付承攬時，亦同。\n四、事業單位出租或出借工作場所、設備時，應於事前告知其危害因素及應採取之安全衛生注意事項。\n（本條於 114.12.19 修正，由「事前告知」擴大為「交付承攬前實施風險評估並告知」，條文用字請以全國法規資料庫為準。）' },
  { id: 'q20', t: '依職業安全衛生法規定，雇主於僱用勞工時及對在職勞工，應分別施行哪些健康檢查？', law: ['act'], src: '職業安全衛生法第 20 條第 1 項',
    pts: [['僱用勞工時，應施行體格檢查', 3], ['在職勞工應施行一般健康檢查', 2], ['從事特別危害健康作業者之特殊健康檢查', 3], ['經中央主管機關指定為特定對象及特定項目之健康檢查', 2]],
    ref: '一、僱用勞工時：施行體格檢查。\n二、對在職勞工應施行下列健康檢查：\n(一)一般健康檢查。\n(二)從事特別危害健康作業者之特殊健康檢查。\n(三)經中央主管機關指定為特定對象及特定項目之健康檢查。' },
  { id: 'q41', t: '依職業安全衛生法施行細則規定，安全衛生工作守則之內容應包括哪些事項？請列舉 5 項。', law: ['rule'], src: '職業安全衛生法施行細則第 41 條（依職業安全衛生法第 34 條）',
    pts: [['事業之安全衛生管理及各級之權責', 2], ['機械、設備或器具之操作規範、作業程序、維護及檢查', 2], ['工作安全及衛生標準', 2], ['教育及訓練；健康指導及管理措施', 2], ['急救及搶救；防護設備之準備、維持及使用；個人防護具之維護及使用；事故通報及報告（任一）', 2]],
    ref: '安全衛生工作守則內容，依下列事項定之（任答 5 項）：\n一、事業之安全衛生管理及各級之權責。\n二、機械、設備或器具之操作規範、作業程序、維護及檢查。\n三、工作安全及衛生標準。\n四、教育及訓練。\n五、健康指導及管理措施。\n六、急救及搶救。\n七、防護設備之準備、維持及使用。\n八、個人防護具之維護及使用。\n九、事故通報及報告。\n十、其他有關安全衛生事項。\n（115.06.26 修正後為 10 款，條文用字請以全國法規資料庫現行條文為準。）' },
  { id: 'q291', t: '雇主使勞工於局限空間從事作業前，應依作業可能引起之危害訂定危害防止計畫。請列舉該計畫應包括之事項 5 項。', law: ['fac'], src: '職業安全衛生設施規則第 29-1 條',
    pts: [['局限空間內危害之確認', 2], ['局限空間內氧氣、危險物、有害物濃度之測定', 2], ['通風換氣實施方式', 2], ['電能、高溫、低溫與危害物質之隔離措施及缺氧、中毒、感電、塌陷、被夾、被捲等危害防止措施', 2], ['作業方法及安全管制作法；進入作業許可程序；緊急應變處置措施（任一）', 2]],
    ref: '危害防止計畫應包括下列事項（任答 5 項）：\n一、局限空間內危害之確認。\n二、局限空間內氧氣、危險物、有害物濃度之測定。\n三、通風換氣實施方式。\n四、電能、高溫、低溫與危害物質之隔離措施及缺氧、中毒、感電、塌陷、被夾、被捲等危害防止措施。\n五、作業方法及安全管制作法。\n六、進入作業許可程序。\n七、提供之測定儀器、通風換氣、防護與救援設備之檢點及維護方法。\n八、作業控制設施及作業安全檢點方法。\n九、緊急應變處置措施。' },
  { id: 'q296', t: '局限空間作業有危害勞工之虞時，雇主應簽署作業許可後始得使勞工進入。請列舉作業許可應載明之事項 5 項，並說明勞工進出之管理與紀錄保存年限。', law: ['fac'], src: '職業安全衛生設施規則第 29-6 條',
    pts: [['作業場所、作業種類、作業時間及期限', 2], ['作業場所氧氣、危害物質濃度測定結果及測定人員簽名', 2], ['作業場所可能之危害；能源或危害隔離措施', 2], ['作業人員與外部連繫之設備及方法；準備之防護設備、救援設備及使用方法；許可進入之人員及現場監視人員（任一）', 2], ['勞工進出應確認、點名登記，紀錄保存 3 年', 2]],
    ref: '一、許可由雇主、工作場所負責人或現場作業主管簽署後，始得使勞工進入作業。\n二、作業許可應載明下列事項（任答 5 項）：作業場所；作業種類；作業時間及期限；作業場所氧氣、危害物質濃度測定結果及測定人員簽名；作業場所可能之危害；作業場所之能源或危害隔離措施；作業人員與外部連繫之設備及方法；準備之防護設備、救援設備及使用方法；其他維護作業人員之安全措施；許可進入之人員及其簽名；現場監視人員及其簽名。\n三、勞工進出局限空間，應予確認、點名登記，並作成紀錄保存 3 年。\n四、涉及動火作業時，另應指定專人確認無危害之虞並簽署動火許可。' },
  { id: 'q5ghs', t: '依危害性化學品標示及通識規則，雇主對裝有危害性化學品之容器，應明顯標示哪些事項？容積在 100 毫升以下者得如何簡化？', law: ['ghs'], src: '危害性化學品標示及通識規則第 5 條',
    pts: [['危害圖式', 2], ['名稱、危害成分', 2], ['警示語、危害警告訊息', 2], ['危害防範措施；製造者、輸入者或供應者之名稱、地址及電話', 2], ['容積 100 毫升以下得僅標示名稱、危害圖式及警示語', 2]],
    ref: '一、危害圖式。\n二、內容：(一)名稱；(二)危害成分；(三)警示語；(四)危害警告訊息；(五)危害防範措施；(六)製造者、輸入者或供應者之名稱、地址及電話。\n所用文字以中文為主，必要時輔以作業勞工所能瞭解之外文。\n三、容器之容積在 100 毫升以下者，得僅標示名稱、危害圖式及警示語。' },
  { id: 'qo2', t: '何謂「缺氧」？雇主使勞工從事缺氧危險作業時，應採取哪些措施？請列舉 4 項。', law: ['o2', 'fac'], src: '缺氧症預防規則第 3、4、5、16、18、20、21 條；職業安全衛生設施規則第 295 條',
    pts: [['缺氧：空氣中氧氣濃度未滿 18% 之狀態', 2], ['置備測定儀器，作業開始前等時機確認氧氣、硫化氫等有害氣體濃度並記錄（保存 3 年）', 2], ['適當換氣保持氧氣濃度 18% 以上，換氣不得使用純氧', 2], ['每一班次指定缺氧作業主管監督；指派 1 人以上監視人員隨時監視', 2], ['於入口公告注意事項，禁止非作業勞工擅自進入', 2]],
    ref: '一、缺氧：指空氣中氧氣濃度未滿百分之十八之狀態。\n二、措施（任答 4 項）：\n(一)置備測定空氣中氧氣濃度之必要測定儀器，並隨時可確認氧氣、硫化氫等有害氣體濃度。\n(二)當日作業開始前、所有勞工離開後再次開始作業前及身體或換氣裝置有異常時，確認氧氣與有害氣體濃度，紀錄保存 3 年。\n(三)予以適當換氣，保持氧氣濃度在 18% 以上；換氣時不得使用純氧。\n(四)每一班次指定缺氧作業主管從事監督。\n(五)指派 1 人以上之監視人員隨時監視作業狀況。\n(六)於作業場所入口公告注意事項，並禁止非從事缺氧危險作業之勞工擅自進入。' },
  { id: 'q17edu', t: '雇主對新僱勞工或在職勞工於變更工作前，應使其接受一般安全衛生教育訓練。請說明其最低時數，並列舉訓練課程 4 項。', law: ['edu'], src: '職業安全衛生教育訓練規則第 17 條、附表十四',
    pts: [['新僱或變更工作前應接受一般安全衛生教育訓練，時數不得少於 3 小時', 2], ['從事營造、缺氧（含局限空間）、電焊、生產性機械操作等作業或處置危害性化學品者應各增列 3 小時', 2], ['課程：作業安全衛生有關法規概要；職業安全衛生概念及安全衛生工作守則', 2], ['課程：作業前、中、後之自動檢查；標準作業程序', 2], ['課程：緊急事故應變處理；消防及急救常識暨演練', 2]],
    ref: '一、時數：新僱勞工或在職勞工於變更工作前，依實際需要排定時數，不得少於 3 小時；從事使用生產性機械或設備、營造作業、缺氧作業（含局限空間作業）、電焊作業等應各增列 3 小時；製造、處置或使用危害性化學品者應增列 3 小時。\n二、課程（以與該勞工作業有關者）：\n(一)作業安全衛生有關法規概要。\n(二)職業安全衛生概念及安全衛生工作守則。\n(三)作業前、中、後之自動檢查。\n(四)標準作業程序。\n(五)緊急事故應變處理。\n(六)消防及急救常識暨演練。\n(七)其他與勞工作業有關之安全衛生知識。\n（附表十四時數與增列項目請以全國法規資料庫現行附表為準。）' },
  { id: 'q224', t: '請依職業安全衛生設施規則說明：高度 2 公尺以上之工作場所邊緣及開口部分有墜落之虞時，雇主應採取哪些措施？另高差超過多少公尺之場所作業時應設置安全上下設備？', law: ['fac'], src: '職業安全衛生設施規則第 224、225、228 條',
    pts: [['高度 2 公尺以上之工作場所邊緣及開口部分，應設置適當強度之護欄、護蓋等防護設備', 3], ['設置有困難或作業需要臨時拆除時，應採取使勞工使用安全帶等防止墜落措施', 3], ['高度 2 公尺以上處所作業有墜落之虞時，應以架設施工架等方法設置工作台；設置困難時應採張掛安全網、使用安全帶等措施', 2], ['高差超過 1.5 公尺之場所作業，應設置能使勞工安全上下之設備', 2]],
    ref: '一、第 224 條：高度在 2 公尺以上之工作場所邊緣及開口部分，勞工有遭受墜落危險之虞者，應設有適當強度之護欄、護蓋等防護設備；設置顯有困難或作業需要臨時將護欄、護蓋等拆除時，應採取使勞工使用安全帶等防止因墜落而致勞工遭受危險之措施。\n二、第 225 條：在高度 2 公尺以上之處所進行作業，勞工有墜落之虞者，應以架設施工架或其他方法設置工作台；設置困難時，應採取張掛安全網或使勞工使用安全帶等防止墜落措施。\n三、第 228 條：使勞工於高差超過 1.5 公尺以上之場所作業時，應設置能使勞工安全上下之設備。' }
];
QA.forEach(q => { q.score = q.pts.reduce((a, p) => a + p[1], 0); });

function qaStat() { try { return JSON.parse(localStorage.getItem('oshb_qa') || '{}'); } catch (e) { return {}; } }
function qaSave(o) { try { localStorage.setItem('oshb_qa', JSON.stringify(o)); } catch (e) { } }
function qaDay() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function qaUsed() { try { const o = JSON.parse(localStorage.getItem('oshb_qa_day') || '{}'); return o.d === qaDay() ? (o.n || 0) : 0; } catch (e) { return 0; } }
function qaUse() { if (isPro()) return; try { localStorage.setItem('oshb_qa_day', JSON.stringify({ d: qaDay(), n: qaUsed() + 1 })); } catch (e) { } }
function qaLeft() { return isPro() ? Infinity : Math.max(0, QA_FREE - qaUsed()); }
const qaEsc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const qaNl = s => qaEsc(s).replace(/\n/g, '<br>');
let QA_CUR = null;

function qaList() {
  setNav('home'); const st = qaStat(), left = qaLeft();
  const cards = QA.map((q, i) => { const r = st[q.id]; return `<button class="ucard" onclick="qaAsk(${i})" style="text-align:left"><span class="ic">${r ? (r.best >= 6 ? '✅' : '🟠') : '📝'}</span><b>${i + 1}. ${qaEsc(q.t.length > 46 ? q.t.slice(0, 46) + '…' : q.t)}</b><small>${q.src}${r ? `・最佳 ${r.best}／${q.score} 分` : '・尚未作答'}</small></button>`; }).join('');
  $('#app').innerHTML = `<div class="panel"><h1 style="margin-top:0">✍️ 術科問答・AI 批改</h1><p class="sub">把法規條文寫成答案，是術科問答題的基本功。寫完交卷，AI 閱卷老師會依評分要點逐點給分，告訴你漏了什麼。</p>
  <p class="enote" style="margin-top:0">⚠️ 這裡是<b>依現行法規整理的練習題</b>，不是技能檢定中心公告原題；條號已於 115 年 12 月對照全國法規資料庫現行條文，正式作答仍以考試當時有效法規為準。</p>
  <p style="font-size:14px;margin:6px 0">${isPro() ? '已贊助解鎖：AI 批改不限題數。' : `免費每天 AI 批改 ${QA_FREE} 題，今天還剩 <b>${left}</b> 題；用完一樣可以對照參考答案自己評分。`}</p></div>
  <div class="grid comp list1">${cards}</div>` + sponsor() + foot();
  window.scrollTo(0, 0); gcEv('qa-open', '乙級術科問答列表');
}
function qaDraft(id, v) { try { if (v === undefined) return localStorage.getItem('oshb_qa_d_' + id) || ''; localStorage.setItem('oshb_qa_d_' + id, v); } catch (e) { return ''; } }
function qaAsk(i) {
  const q = QA[i]; if (!q) return qaList(); QA_CUR = q; setNav('home');
  const d = qaDraft(q.id);
  $('#app').innerHTML = `<div class="panel"><div style="font-size:13px;color:var(--mute)">第 ${i + 1} / ${QA.length} 題・配分 ${q.score} 分・依法規整理的練習題</div>
  <h2 style="margin:6px 0 10px;line-height:1.5">${qaEsc(q.t)}</h2>
  <textarea id="qaAns" maxlength="1500" rows="9" style="width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px;border-radius:10px;border:1px solid #c9d2e3" placeholder="建議分點作答：一、… 二、…；有法源就寫出法規名稱與條次。" oninput="clearTimeout(window._qaT);window._qaT=setTimeout(()=>qaDraft('${q.id}',this.value),400)">${qaEsc(d)}</textarea>
  <div style="font-size:13px;color:var(--mute);margin:4px 0 10px">草稿會自動存在這台裝置。${isPro() ? '' : `今天免費 AI 批改還剩 ${qaLeft()} 題。`}</div>
  <div class="row"><button class="btn pri" id="qaBtn" onclick="qaGrade()">📤 交卷・AI 批改</button><button class="btn" onclick="qaSelf()">📖 直接看參考答案</button><button class="btn ghost" onclick="qaList()">回題目列表</button></div></div><div id="qaFb"></div>` + foot();
  window.scrollTo(0, 0); gcEv('qa-ask-' + q.id, '乙級術科問答作答');
}
function qaRefHtml(q) {
  return `<div class="panel"><h3 style="margin-top:0">📖 參考答案</h3><div style="font-size:15px;line-height:1.7">${qaNl(q.ref)}</div>
  <h3>🎯 評分要點</h3><ol style="font-size:14px;padding-left:20px">${q.pts.map(p => `<li>${qaEsc(p[0])}（${p[1]} 分）</li>`).join('')}</ol>
  <p style="font-size:13px;color:var(--mute)">法源：${qaEsc(q.src)}　${q.law.map(k => `<a href="${QA_LAW[k][1]}" target="_blank" rel="noopener">${qaEsc(QA_LAW[k][0])}</a>`).join('、')}</p>
  <div class="row"><button class="btn" onclick="qaAsk(${QA.indexOf(q)})">再寫一次</button>${QA.indexOf(q) + 1 < QA.length ? `<button class="btn pri" onclick="qaAsk(${QA.indexOf(q) + 1})">下一題 ›</button>` : ''}<button class="btn ghost" onclick="qaList()">題目列表</button></div></div>`;
}
function qaSelf(why) {
  const q = QA_CUR; if (!q) return; const t = $('#qaAns'); if (t) qaDraft(q.id, t.value);
  $('#qaFb').innerHTML = (why ? `<div class="panel"><p class="enote" style="margin:0">${why}</p></div>` : '') + qaRefHtml(q);
  $('#qaFb').scrollIntoView({ behavior: 'smooth' }); gcEv('qa-self', '乙級術科問答看參考答案');
}
function qaRec(q, total) {
  const st = qaStat(), r = st[q.id] = st[q.id] || { n: 0, best: 0 };
  r.n++; r.last = total; r.best = Math.max(r.best, total); r.at = Date.now(); qaSave(st);
  if (typeof dayAdd === 'function') dayAdd('q');
}
async function qaGrade() {
  const q = QA_CUR, t = $('#qaAns'); if (!q || !t) return;
  const ans = t.value.trim(); qaDraft(q.id, t.value);
  if (ans.length < 15) { alert('答案太短了，至少寫幾個重點再交卷喔！'); t.focus(); return; }
  if (qaLeft() <= 0) { gcEv('qa-quota', '乙級術科問答免費額度用完'); return qaSelf(`今天免費 ${QA_FREE} 題 AI 批改已用完（明天恢復），先對照參考答案自己評分。<a onclick="unlockView('贊助解鎖後，術科問答 AI 批改不限題數。')" style="cursor:pointer">贊助解鎖不限題數 ›</a>`); }
  const btn = $('#qaBtn'); btn.disabled = true; btn.textContent = '⏳ AI 批改中…（約 10～60 秒）';
  $('#qaFb').innerHTML = '<div class="panel">⏳ AI 閱卷老師正在逐點批改…</div>';
  try {
    const r = await fetch(gradeApi() + '/grade', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout ? AbortSignal.timeout(120000) : undefined,
      body: JSON.stringify({ q: { title: q.t, score: q.score, points: q.pts.map(p => ({ t: p[0], s: p[1] })), ref: q.ref + '\n法源：' + q.src, laws: q.law.map(k => QA_LAW[k][0]), exam: 'skillB' }, answer: ans, dev: devId(), tok: localStorage.getItem('pe_tok') || undefined })
    });
    const j = await r.json().catch(() => ({}));
    if (r.status === 429 && j.quota) { btn.disabled = false; btn.textContent = '📤 交卷・AI 批改'; return qaSelf((j.detail || '今天的免費 AI 次數已用完') + '，先對照參考答案自己評分。'); }
    if (!r.ok || !j.points) throw new Error(j.detail || j.error || ('HTTP ' + r.status));
    qaUse();
    const pts = q.pts.map((p, i) => { const x = j.points.find(y => y.i === i) || {}; return { t: p[0], max: p[1], got: Math.min(p[1], Math.max(0, Number(x.got) || 0)), note: x.note || '', fix: x.fix || '' }; });
    const total = Math.round(pts.reduce((a, p) => a + p.got, 0) * 10) / 10; qaRec(q, total);
    $('#qaFb').innerHTML = `<div class="panel"><h2 style="margin-top:0">${total >= q.score * 0.6 ? '✅' : '🟠'} ${total}／${q.score} 分</h2>${j.comment ? `<p>${qaEsc(j.comment)}</p>` : ''}
    <ol style="padding-left:20px;font-size:14px">${pts.map(p => `<li style="margin-bottom:6px"><b>${p.got}／${p.max}</b>　${qaEsc(p.t)}${p.note ? `<br><span style="color:var(--mute)">${qaEsc(p.note)}</span>` : ''}${p.fix ? `<br><span style="color:#b25b00">→ ${qaEsc(p.fix)}</span>` : ''}</li>`).join('')}</ol>
    ${(j.tips || []).length ? `<p style="font-size:14px"><b>💡 建議：</b>${j.tips.map(qaEsc).join('；')}</p>` : ''}<p style="font-size:12px;color:var(--mute)">AI 批改僅供練習參考，正式評分以技能檢定中心為準。</p></div>` + qaRefHtml(q);
    gcEv('qa-graded', '乙級術科問答 AI 批改完成');
  } catch (e) {
    qaSelf(`這次 AI 沒有順利批改（${qaEsc(e.message || e)}），答案已保留，可以稍後再按「交卷」重試，先看參考答案。`); gcEv('qa-fail', '乙級術科問答 AI 批改失敗');
  }
  btn.disabled = false; btn.textContent = '📤 交卷・AI 批改';
  $('#qaFb').scrollIntoView({ behavior: 'smooth' });
}
