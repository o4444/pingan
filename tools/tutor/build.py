"""產生「共用引擎」的小家教頁面（營造、品管、消防、稽核 11 站）。
改站名、單元、配分、配色 → 改下面的 SITES，再執行：python3 tools/tutor/build.py（圖示、分享圖另外跑 icons.py）
改功能 → tutor/site.js；改題目 → tutor/pool/*.js；改完不用重跑這支（除非要換 ?v= 版本號）。
官方題庫：原稿放 tools/tutor/raw/*.txt（一行一題，格式見檔頭），在下面 BANKS 登記，重跑這支就會轉成 <站>/bank.js 並排在單元最前面。
申論題：原稿 tools/tutor/raw/essay_*.txt（格式見第一支檔頭），在下面 ESSAY 登記 → tutor/pool/<檔名>.js；作答介面在 tutor/essay.js。
"""
import glob, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
V = 11  # tutor/ 下新檔案的版本號，改了 site.js／lib.js／pool 就加 1
BUILD = dict(ink='#4a2c12', hi='#ffb020', hi2='#fff4dc'); QC = dict(ink='#1f3a5f', hi='#6cc5ff', hi2='#e6f5ff')
PMG = dict(ink='#2c3e70', hi='#8fb0ff', hi2='#eaf0ff')
BOSS = dict(ink='#5a3a0e', hi='#f0b43c', hi2='#fff6e2')
SUP = dict(ink='#6b3410', hi='#ffa552', hi2='#fff1e3')
SCI = dict(ink='#14453a', hi='#6fd3ae', hi2='#e6f7f1')
SCI = dict(ink='#14453a', hi='#6fd3ae', hi2='#e6f7f1')
FIRE = dict(ink='#5c1414', hi='#ff9a6c', hi2='#fff0ea'); AUDIT = dict(ink='#2b2a5a', hi='#b9a7ff', hi2='#f1edff')
U = dict(bl=['bl', '📜', '營建法規'], pc=['pc', '📑', '採購與契約'], tr=['tr', '🏛️', '建築技術規則'], dw=['dw', '📐', '圖說與測量'], gt=['gt', '⛏️', '土方與基礎'], rc=['rc', '🧱', '混凝土・鋼筋・模板'],
  st=['st', '🔩', '鋼構・瀝青・防水・泥作'], sc=['sc', '📅', '進度・成本・施工計畫'], sf=['sf', '🦺', '營造安全衛生'], gm=['gm', '👷', '工地管理與應變'], rn=['rn', '📜', '室內裝修法規'], mt=['mt', '🪵', '裝修材料與工法'],
  qs=['qs', '✅', '品質管理制度'], qt=['qt', '📊', '品管統計'], el=['el', '⚡', '電氣與弱電'], hv=['hv', '🚰', '給排水・空調・電梯'], com=['com', '📚', '共同科目（官方題庫）'],
  ff=['ff', '🔥', '火災學'], fl=['fl', '📜', '消防法規'], fw=['fw', '💧', '水系統'], fc=['fc', '🧪', '化學系統'], fa=['fa', '🔔', '警報系統'], fe=['fe', '🚪', '避難與搶救設備'], fm=['fm', '🧯', '防火管理實務'],
  ig=['ig', '🧩', '管理系統共同架構'], ia=['ia', '🔎', '稽核實務'], ih=['ih', '🦺', 'ISO 45001 職安衛'], ie=['ie', '🌿', 'ISO 14001 環境'],
  qa=['qa', '📜', '公寓大廈管理條例'], qb=['qb', '📋', '管理服務人辦法與規約'], qc=['qc', '🏢', '建築物管理維護技術'],
  qd=['qd', '🚪', '防火避難設施'], qe=['qe', '⚙️', '設備安全與公安申報'], qf=['qf', '🗳️', '事務管理專業'],
  ma=['ma', '📜', '法規與通識'], mb=['mb', '🗂️', '管理制度'], mc=['mc', '🦺', '安全管理實務'], md=['md', '🧪', '衛生與健康管理實務'],
  me=['me', '🏗️', '營造業專章'], mf=['mf', '📊', '職災調查與統計'],
  ua=['ua', '🪪', '作業主管共通'], ub=['ub', '⛽', '高壓氣體作業主管'], uc=['uc', '🏗️', '營造作業主管'],
  ud=['ud', '🧪', '有機溶劑・特化・鉛・粉塵'], ue=['ue', '🫁', '缺氧・高壓室內・潛水'],
  xu=['xu', '📏', '單位與換算'], xg=['xg', '💨', '濃度與氣體'], xp=['xp', '⚙️', '力、功與電'], xc=['xc', '⚗️', '化學反應與燃燒'])
C1 = ['k1', '📈', '進度與成本計算', ['cpm', 'tf', 'pert', 'crash', 'evm']]
C2 = ['k2', '🧮', '測量與數量計算', ['level', 'scale', 'earth', 'compact', 'rebar', 'vol', 'form', 'fc', 'wc']]
LAW = ['全國法規資料庫', 'https://law.moj.gov.tw/', '查現行條文']
WDA = ['技能檢定中心', 'https://www.wdasec.gov.tw/', '學科測試參考資料、術科參考資料、簡章']
PCC = ['行政院公共工程委員會', 'https://www.pcc.gov.tw/', '品質管理作業要點、品管人員訓練、施工綱要規範']
NLMA = ['內政部國土管理署', 'https://www.nlma.gov.tw/', '營造業工地主任評定、室內裝修、建築法規']
MOEX = ['考選部', 'https://www.moex.gov.tw/', '消防設備人員考試公告、歷屆試題與答案']
NFA = ['內政部消防署', 'https://www.nfa.gov.tw/', '消防法規、檢修基準、防火管理']
SAFE = ['營造安全衛生設施標準', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060014', '全文']
FSTD = ['各類場所消防安全設備設置標準', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0120029', '全文與附表']
SKILL = '學科 80 題：單選 60 題各 1 分、複選 20 題各 2 分，60 分及格，其中共同科目 16 題。專業各工作項目的比重是本站估計。'
FT = '題目為作者自編練習題，不是官方題庫；'
FO = '標示「官方原題」的題目與答案取自技能檢定中心公告題庫，其他為作者自編練習題；本站非官方網站。'
def ex(short, rule, papers): return dict(short=short, rule=rule, papers=[dict(t=t, **{'pass': p}, secs=[dict(u=k, w=w) for k, w in s.items()]) for t, p, s in papers])
def mk(n, mn, w, note, ps=60): return dict(n=n, min=mn, **{'pass': ps}, w=w, note=note)

# 💼 認真工作模式的偽裝內容（說明見 tutor/work.js；假資料不寫法規數字）
W_BUILD = dict(sys='工程管理系統', crumb='工務管理 › 施工日報 › 現場查核', form='現場施工查核紀錄表', no='CON-R-0', f=['查核日期', '施工區域', '查核人', '查核項目'], res=['符合', '待改善'],
  file='工區查核統計', tabs=['查核紀錄', '缺失追蹤', '廠商名冊'], meet='工務協調會議', chair='工地主任', gantt='施工進度表',
  **{'from': ['工務所', '工程部', '品管組', '安衛組', '測量組', '採購部', '機電組', '總公司工務處']}, area=['A 棟', 'B 棟', '地下室', '一樓大廳', '標準層', '屋頂', '東側圍籬', '材料堆置區'],
  job=['放樣', '基礎開挖', '鋼筋綁紮', '模板組立', '混凝土澆置', '砌磚', '水電配管', '外牆打底', '防水施作', '門窗安裝', '地坪鋪貼', '油漆粉刷', '清潔整理'],
  pool=[['放樣尺寸複核', '與圖說相符', '一處偏差，已重新放樣'], ['鋼筋進場點收', '數量正確', '一批標籤脫落，待確認'], ['模板清潔', '表面乾淨', '殘留水泥，已清除'], ['預埋管線位置', '已核對', '一處移位，修正中'], ['混凝土澆置準備', '人員機具到齊', '備用振動棒待補'], ['磚牆砌築', '灰縫整齊', '一段平整度不足，修整中'], ['材料堆置', '整齊並標示', '通道旁有餘料，已移除'], ['施工圖版次', '現場為最新版', '一份舊版已回收'], ['送審資料', '已核定', '型錄缺一頁，補件中'], ['樣品確認', '業主已簽認', '顏色待確認'], ['水電套圖', '已完成', '一處高程衝突，協調中'], ['防水試水', '無滲漏', '角落滲水，補強中'], ['門窗安裝', '開關順暢', '一樘五金鬆動，已調整'], ['工區清潔', '已清掃', '廢料未分類，已改善'], ['協力廠商出工', '人數與日報相符', '一家缺工，已聯繫'], ['吊料時段安排', '已公告', '兩家時段重疊，已協調'], ['竣工文件整理', '已歸檔', '照片說明待補'], ['前次缺失改善', '已複查', '一項改善中']])
W_QC = dict(sys='品質管理系統', crumb='品質管理 › 自主檢查 › 抽查紀錄', form='自主檢查抽查紀錄表', no='QC-R-0', f=['抽查日期', '工項', '抽查人', '檢查項目'], res=['合格', '不合格'],
  file='品質抽查統計', tabs=['抽查紀錄', '試驗報告', '缺失追蹤'], meet='品質檢討會議', chair='專案經理', gantt='檢試驗進度表',
  **{'from': ['品管組', '工務所', '監造單位', '試驗室', '採購部', '機電組', '工程部', '文管中心']}, area=['結構工程', '裝修工程', '電氣工程', '給排水工程', '空調工程', '消防工程', '弱電工程', '景觀工程'],
  job=['品質計畫修訂', '材料送審', '材料進場點收', '取樣送驗', '試驗報告彙整', '自主檢查', '缺失改善', '內部稽核', '統計分析', '功能測試', '文件整理', '月報撰寫', '教育訓練'],
  pool=[['材料送審進度', '依時程送出', '一項待補型錄'], ['進場點收紀錄', '數量相符', '一批包裝破損，已拍照'], ['取樣會同簽名', '簽名完整', '漏簽一欄，已補'], ['試驗報告歸檔', '編號連續', '一份報告未回，已催'], ['自主檢查表', '填寫完整', '漏填位置，已退回補正'], ['檢查照片', '有日期與說明', '兩張模糊，重拍'], ['缺失改善追蹤', '已結案', '一項逾期，已通知'], ['施工圖版次', '現場為最新版', '舊版一份已回收'], ['設備型號核對', '與核定相符', '一台銘牌待確認'], ['管線標示', '標示清楚', '一段漏貼，已補'], ['配電盤清潔', '內部乾淨', '有線頭殘留，已清除'], ['水壓試驗紀錄', '紀錄完整', '接頭滴水，已更換'], ['風管吊架', '固定牢固', '一處鬆動，已鎖緊'], ['協力廠自主檢查', '每日繳交', '一家遲交，已提醒'], ['量測儀器', '標籤清楚', '一台送校中'], ['會議決議追蹤', '全數回覆', '一項待回覆'], ['文件借閱', '已歸還', '一冊未歸還'], ['前次稽核意見', '已改善', '一項改善中']])
W_FIRE = dict(sys='大樓設備管理系統', crumb='設備管理 › 消防設備 › 巡檢紀錄', form='消防設備巡檢紀錄表', no='FM-R-0', f=['巡檢日期', '樓層區域', '巡檢人', '巡檢項目'], res=['正常', '待修繕'],
  file='設備巡檢統計', tabs=['巡檢紀錄', '修繕單', '廠商聯絡'], meet='大樓管理會議', chair='總務經理', gantt='年度維護進度表',
  **{'from': ['總務部', '管理中心', '機電組', '保全組', '清潔組', '維護廠商', '人資部', '各樓層窗口']}, area=['地下停車場', '一樓大廳', '辦公樓層', '員工餐廳', '機房', '安全梯間', '屋頂', '倉庫'],
  job=['年度維護計畫', '設備清點', '廠商詢價', '外觀巡檢', '功能測試', '缺失修繕', '修繕複查', '檢修資料整理', '演練規劃', '演練通知', '演練檢討', '標示更新', '教育訓練'],
  pool=[['滅火器外觀', '外觀良好', '一支標籤破損，已更換'], ['滅火器前方淨空', '無雜物', '紙箱擋住，已移除'], ['消防栓箱', '水帶整齊', '箱門卡住，已修復'], ['受信總機', '無異常顯示', '一區故障燈亮，報修中'], ['緊急照明', '測試正常', '兩盞不亮，已報修'], ['出口標示', '燈具正常', '一盞變暗，待更換'], ['安全梯間', '通道淨空', '有腳踏車停放，已勸離'], ['防火門', '可自動關閉', '門弓器漏油，待更換'], ['廣播測試', '聲音清楚', '一樓層音量偏小，調整中'], ['機房清潔', '已清潔', '有雜物，已清除'], ['幫浦室', '無漏水', '壓力表玻璃霧化，待換'], ['停車場管線', '無滲漏', '一處保溫脫落，修補中'], ['鑰匙管理', '借還紀錄完整', '一把未登記，已補'], ['廠商進出登記', '已登記', '漏簽離場時間，已補'], ['樓層平面圖', '張貼最新版', '一樓層隔間變更，更新中'], ['演練名單', '已更新', '兩人異動，修正中'], ['修繕單', '已結案', '一件待料'], ['前次巡檢缺失', '已改善', '一項改善中']])
W_AUDIT = dict(sys='管理系統文件平台', crumb='文件管理 › 程序文件 › 年度審閱', form='文件審閱紀錄表', no='DOC-R-0', f=['審閱日期', '權責單位', '審閱人', '文件名稱'], res=['現行有效', '待修訂'],
  file='文件審閱清單', tabs=['審閱清單', '修訂紀錄', '單位窗口'], meet='管理系統推動會議', chair='管理代表', gantt='年度推動進度表',
  **{'from': ['管理部', '環安衛室', '品保部', '生產部', '廠務部', '人資部', '採購部', '文管中心']}, area=['管理部', '生產一課', '生產二課', '廠務課', '倉儲課', '研發部', '採購部', '人資部'],
  job=['年度計畫', '文件盤點', '程序修訂', '目標追蹤', '法規資料更新', '教育訓練', '單位訪談', '資料彙整', '會議資料準備', '改善追蹤', '供應商資料更新', '表單整併', '年度總結'],
  pool=[['文件管制程序', '內容現行', '附件編號待更新'], ['教育訓練程序', '內容現行', '表單改版，修訂中'], ['採購管理程序', '內容現行', '組織名稱待更新'], ['溝通程序', '內容現行', '窗口異動，更新中'], ['緊急應變程序', '內容現行', '聯絡電話待更新'], ['目標管理表', '進度已填', '一單位未回覆'], ['法規清單', '已更新', '兩項待確認適用性'], ['設備清冊', '與現場相符', '新設備待登錄'], ['承攬商名冊', '已更新', '一家資料待補'], ['會議紀錄', '已發布', '簽名頁待補'], ['訓練紀錄', '簽到完整', '測驗卷待歸檔'], ['改善通知單', '已結案', '一件待佐證'], ['校正紀錄', '已歸檔', '一份待回傳'], ['廢棄物單據', '已歸檔', '一張待核對'], ['化學品清單', '已更新', '一項待補登'], ['職務說明書', '已審閱', '新增職務待編寫'], ['意見箱彙整', '已回覆', '一件待回覆'], ['前次會議決議', '已完成', '一項進行中']])

SITES = [
 dict(key='bcm', name='建築工程管理（甲級、乙級）', tag='建築工程管理 甲・乙', short='建築工管', icon='🏢', badge='技術士技能檢定', og=['建築工程管理', '法規・施工・進度・職安 一次練', '甲級、乙級官方學科題庫全收錄'], c=BUILD, common=1,
  units=['bl', 'tr', 'dw', 'gt', 'rc', 'st', 'sc', 'qs', 'sf', 'com'], calc=[C1, C2], tools=['rebar', 'conc', 'evm'],
  mock=mk(50, 60, dict(bl=5, tr=4, dw=4, gt=4, rc=6, st=3, sc=4, qs=4, sf=5, com=8, k1=2, k2=3), '比照學科單選題型出題；正式學科 80 題含複選 20 題，要照正式考法請選上面的「學科 80 題」。'),
  exam=ex('建築工管<br>學科', SKILL, [('學科', 60, dict(bl=9, tr=8, dw=8, gt=8, rc=13, st=6, sc=8, qs=7, sf=9, k1=4, k2=4, com=16))]),
  links=[WDA, NLMA, SAFE, LAW], foot=FO + '正式考試範圍請以<a href="https://www.wdasec.gov.tw/" target="_blank" rel="noopener">技能檢定中心</a>公告為準，法規以全國法規資料庫現行條文為準。'),
 dict(key='ccm', name='營造工程管理（甲級、乙級）', tag='營造工程管理 甲・乙', short='營造工管', icon='🌉', badge='技術士技能檢定', og=['營造工程管理', '土方・混凝土・鋼構・進度・品管', '甲級、乙級官方學科題庫全收錄'], c=BUILD, common=1,
  units=['bl', 'pc', 'dw', 'gt', 'rc', 'st', 'sc', 'qs', 'qt', 'sf', 'com'], calc=[C1, C2], tools=['rebar', 'conc', 'evm'],
  mock=mk(50, 60, dict(bl=5, pc=3, dw=4, gt=5, rc=6, st=3, sc=4, qs=3, qt=2, sf=5, com=8, k1=2, k2=3), '比照學科單選題型出題；正式學科 80 題含複選 20 題，要照正式考法請選上面的「學科 80 題」。'),
  exam=ex('營造工管<br>學科', SKILL, [('學科', 60, dict(bl=8, pc=5, dw=8, gt=10, rc=13, st=6, sc=8, qs=6, qt=3, sf=9, k1=4, k2=4, com=16))]),
  links=[WDA, PCC, SAFE, LAW], foot=FO + '正式考試範圍請以<a href="https://www.wdasec.gov.tw/" target="_blank" rel="noopener">技能檢定中心</a>公告為準，法規以全國法規資料庫現行條文為準。'),
 dict(key='idm', name='建築物室內裝修工程管理乙級', tag='室內裝修工程管理 乙級', short='室內裝修', icon='🛋️', badge='技術士技能檢定', og=['室內裝修工程管理', '裝修法規・材料工法・防火・估算', '乙級官方學科題庫全收錄'], c=BUILD, common=1,
  units=['rn', 'mt', 'tr', 'sc', 'qs', 'sf', 'com'], calc=[['k3', '🧮', '裝修估算與進度', ['tile', 'paint', 'lux', 'scale', 'cpm', 'crash']]], tools=['conc', 'evm'],
  mock=mk(50, 60, dict(rn=9, mt=12, tr=6, sc=4, qs=3, sf=5, com=8, k3=3), '比照學科單選題型出題；正式學科 80 題含複選 20 題，要照正式考法請選上面的「學科 80 題」。'),
  exam=ex('室內裝修<br>學科', SKILL, [('學科', 60, dict(rn=17, mt=25, tr=12, sc=8, qs=6, sf=10, k3=6, com=16))]),
  links=[WDA, NLMA, ['建築物室內裝修管理辦法', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070148', '全文'], LAW], foot=FO + '正式考試範圍請以<a href="https://www.wdasec.gov.tw/" target="_blank" rel="noopener">技能檢定中心</a>公告為準，法規以全國法規資料庫現行條文為準。'),
 dict(key='smr', name='營造業工地主任', tag='營造業工地主任', short='工地主任', icon='👷', badge='國土管理署評定考試', og=['營造業工地主任', '法規・契約・施工・職安・應變', '220 小時訓練後的評定考試陪你練'], c=BUILD,
  units=['bl', 'pc', 'gm', 'sf', 'sc', 'qs', 'dw', 'gt', 'rc', 'st', 'el', 'hv'], calc=[C1, C2], tools=['rebar', 'conc', 'evm'],
  mock=mk(50, 90, dict(zc=3, zd=3, ze=2, zf=2, za=2, zb=2, zg=2, zh=2, zi=2, zj=2, zk=2, zl=2, zm=1, zn=1, zo=1, zp=1, zq=1, zr=1, bl=2, pc=2, gm=2, sf=2, sc=2, qs=2, dw=1, gt=1, rc=1, st=1, k1=1, k2=1), '評定考試分兩類科，每一類科 50 題、60 分及格，不能互相平均。完整模擬考是兩類科混合出題；要照正式考法，請選上面的官方原卷，一次考一個類科。'),
  exam=ex('工地主任<br>評定', '評定考試分兩類科，各 60 分及格，不能用平均抵補。本站以官方原題為主、加上同範圍的自編題估分，比重是估計。', [('第一類科', 60, dict(zc=15, ze=12, za=10, zg=9, zi=8, zk=8, zm=5, zo=5, zq=4, gt=7, sf=6, sc=6, k1=5)), ('第二類科', 60, dict(zd=15, zf=12, zb=10, zh=9, zj=8, zl=8, zn=5, zp=5, zr=4, bl=7, pc=6, rc=4, gm=3, el=2, hv=2))]),
  links=[NLMA, SAFE, PCC, LAW], foot='題目分兩種：標示「官方原題」的是國土管理署 113～115 年評定考試試題，答案用官方公告（更正）版、解析為本站自編；其他是作者自編練習題。' + '評定考試、訓練時數與執業證規定請以<a href="https://www.nlma.gov.tw/" target="_blank" rel="noopener">內政部國土管理署</a>公告為準。'),
 dict(key='qcc', name='公共工程品管人員（土木建築）', tag='公共工程品管・土木', short='品管土木', icon='📐', badge='工程會品管訓練', og=['公共工程品管人員', '土木建築｜三級品管・統計・材料試驗', '品管班結訓測驗陪你練'], c=QC,
  units=['qs', 'qt', 'pc', 'gt', 'rc', 'st', 'hv', 'sf'], calc=[['k4', '📈', '品管統計計算', ['sd', 'cv', 'cp', 'cpk', 'ucl', 'fcr']], ['k5', '🧪', '材料試驗與進度', ['fc', 'wc', 'compact', 'rebar', 'evm']]], tools=['cpk', 'evm', 'conc'],
  mock=mk(50, 45, dict(qs=13, qt=7, pc=6, gt=4, rc=7, st=4, hv=2, sf=4, k4=2, k5=1), '結訓測驗為 100 題選擇題、90 分鐘；本站一回 50 題、45 分鐘，節奏相同。'),
  exam=ex('品管土木<br>結訓測驗', '結訓測驗 100 題選擇題、每題 1 分、90 分鐘，60 分及格；總成績另含統計與品質分析習作 15%、品質或監造計畫習作 35%、期末測驗 50%。單元比重是本站估計。', [('期末測驗', 60, dict(qs=26, qt=14, pc=12, gt=8, rc=14, st=8, hv=4, sf=8, k4=4, k5=2))]),
  links=[PCC, SAFE, LAW], foot=FT + '訓練、測驗與回訓規定請以<a href="https://www.pcc.gov.tw/" target="_blank" rel="noopener">行政院公共工程委員會</a>公告為準。'),
 dict(key='qcm', name='公共工程品管人員（機電）', tag='公共工程品管・機電', short='品管機電', icon='⚡', badge='工程會品管訓練', og=['公共工程品管人員', '機電｜三級品管・電氣・空調・功能測試', '品管班結訓測驗陪你練'], c=QC,
  units=['qs', 'qt', 'pc', 'el', 'hv', 'fw', 'fa', 'sf'], calc=[['k4', '📈', '品管統計計算', ['sd', 'cv', 'cp', 'cpk', 'ucl']], ['k6', '🔌', '機電計算', ['p3', 'pfc', 'vd', 'pump', 'rt', 'lux']]], tools=['p3', 'pump', 'cpk'],
  mock=mk(50, 45, dict(qs=13, qt=6, pc=6, el=8, hv=7, fw=2, fa=2, sf=3, k4=1, k6=2), '結訓測驗為 100 題選擇題、90 分鐘；本站一回 50 題、45 分鐘，節奏相同。'),
  exam=ex('品管機電<br>結訓測驗', '結訓測驗 100 題選擇題、每題 1 分、90 分鐘，60 分及格；總成績另含統計與品質分析習作 15%、品質或監造計畫習作 35%、期末測驗 50%。單元比重是本站估計。', [('期末測驗', 60, dict(qs=26, qt=12, pc=12, el=16, hv=14, fw=4, fa=4, sf=6, k4=3, k6=3))]),
  links=[PCC, SAFE, LAW], foot=FT + '訓練、測驗與回訓規定請以<a href="https://www.pcc.gov.tw/" target="_blank" rel="noopener">行政院公共工程委員會</a>公告為準。'),
 dict(key='fse', name='消防設備士（專技普考）', tag='消防設備士 普考', short='消防士', icon='🧯', badge='專技普通考試', og=['消防設備士', '火災學・消防法規・水化・警報避難', '測驗題、計算題，還有 114、115 年申論題'], c=FIRE,
  units=['ff', 'fl', 'fw', 'fc', 'fa', 'fe'], calc=[['k7', '🔥', '火災學計算', ['lel', 'air', 'vent', 'hrr']], ['k8', '💧', '水與化學系統計算', ['spw', 'hyw', 'head', 'ta', 'co2', 'dry3']], ['k9', '🔔', '警報與避難計算', ['zone', 'det', 'smk', 'ext']]], tools=['fire', 'ext', 'pump'],
  mock=mk(50, 60, dict(xf=4, xl=4, xw=4, xa=4, vf=2, vl=2, vw=2, va=2, ff=6, fl=5, fw=4, fc=3, fa=3, fe=2, k7=1, k8=1, k9=1), '正式考試四科，各科是 2 題申論題（50 分）＋40 題測驗題（每題 1.25 分）；這裡的模擬考只有測驗題與計算題，申論題請到上面的「申論題練習」動手寫。'),
  exam=ex('消防設備士<br>測驗題', '四科平均 60 分及格；及格人數未達全程到考 16% 時，另有依排名錄取的規定（總成績須滿 50 分、無一科零分）。各科含申論題，本站只估測驗題與計算題的部分，科內比重是估計。',
   [('火災學概要', 60, dict(xf=35, vf=15, ff=40, k7=10)), ('消防法規概要', 60, dict(xl=35, vl=15, fl=50)), ('水與化學系統概要', 60, dict(xw=35, vw=15, fw=25, fc=15, k8=10)), ('警報與避難系統概要', 60, dict(xa=35, va=15, fa=22, fe=20, k9=8))]),
  links=[MOEX, NFA, FSTD, LAW], foot='題目分兩種：標示「官方原題」的是考選部 114、115 年試題，答案用官方公告（更正）版、解析為本站自編；申論題的題目是官方原題，參考答案與評分要點為本站自編（考選部不公布申論題答案）；其他是作者自編練習題。' + '考試科目、題型與及格方式請以<a href="https://www.moex.gov.tw/" target="_blank" rel="noopener">考選部</a>公告為準；設置標準的附表請看全國法規資料庫。'),
 dict(key='fsp', name='消防設備師（專技高考）', tag='消防設備師 高考', short='消防師', icon='🚒', badge='專技高等考試', og=['消防設備師', '六科觀念＋計算題打底', '114、115 年申論題 44 題＋評分要點'], c=FIRE,
  units=['ff', 'fl', 'fa', 'fe', 'fw', 'fc'], calc=[['k7', '🔥', '火災學計算', ['lel', 'air', 'vent', 'hrr']], ['k8', '💧', '水與化學系統計算', ['spw', 'hyw', 'head', 'ta', 'co2', 'dry3', 'pump']], ['k9', '🔔', '警報與避難計算', ['zone', 'det', 'smk', 'ext']]], tools=['fire', 'ext', 'pump'],
  mock=mk(50, 60, dict(yl=6, ul=4, xf=2, xw=3, xa=3, vf=2, vw=2, va=2, ff=5, fl=5, fa=4, fe=3, fw=3, fc=3, k7=1, k8=1, k9=1), '高考以申論與計算為主，「消防法規」有 40 題測驗題；選擇題與計算題用來把數字和觀念背熟，申論題請到上面的「申論題練習」動手寫。'),
  exam=ex('消防設備師<br>觀念', '六科平均 60 分及格；及格人數未達全程到考 10% 時，另有依排名錄取的規定（總成績須滿 50 分、無一科零分）。高考以申論題為主，這裡的分數只代表觀念與計算的熟練度，不是預測考試分數。',
   [('火災學', 60, dict(ff=70, k7=30)), ('消防法規', 60, dict(yl=35, ul=15, fl=50)), ('警報系統', 60, dict(fa=85, k9=15)), ('避難系統', 60, dict(fe=100)), ('水系統', 60, dict(fw=70, k8=30)), ('化學系統', 60, dict(fc=70, k8=30))]),
  links=[MOEX, NFA, FSTD, LAW], foot='題目分兩種：標示「官方原題」的是考選部 114、115 年試題，答案用官方公告（更正）版、解析為本站自編；申論題的題目是官方原題，參考答案與評分要點為本站自編（考選部不公布申論題答案）；其他是作者自編練習題。' + '考試科目、題型與及格方式請以<a href="https://www.moex.gov.tw/" target="_blank" rel="noopener">考選部</a>公告為準；設置標準的附表請看全國法規資料庫。'),
 dict(key='fpm', name='防火管理人（初訓、複訓測驗）', tag='防火管理人', short='防火管理', icon='🚨', badge='初訓・複訓', og=['防火管理人', '消防防護計畫・自衛編組・初期應變', '初訓、複訓測驗前快速複習'], c=FIRE,
  units=['fm', 'fl', 'fe', 'fa', 'ff'], calc=[['k9', '🧮', '數量估算', ['ext', 'det', 'zone']]], tools=['ext'],
  mock=mk(30, 30, dict(fm=14, fl=4, fe=4, fa=3, ff=4, k9=1), '初訓至少 12 小時、複訓至少 6 小時，結訓前要通過測驗；題數與及格標準以訓練機構公告為準，本站以 70 分當練習目標。', 70),
  exam=ex('防火管理人<br>測驗', '測驗題數與及格標準以訓練機構公告為準；本站以 70 分當練習目標，單元比重是估計。', [('測驗', 70, dict(fm=50, fl=14, fe=13, fa=8, ff=12, k9=3))]),
  links=[NFA, ['消防法施行細則', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0120002', '消防防護計畫、訓練規定'], FSTD, LAW], foot=FT + '訓練與測驗規定請以<a href="https://www.nfa.gov.tw/" target="_blank" rel="noopener">內政部消防署</a>及訓練機構公告為準。'),
 dict(key='isoh', name='ISO 45001 稽核員', tag='ISO 45001 稽核員', short='45001', icon='📋', badge='職安衛管理系統', og=['ISO 45001 稽核員', '條款・風險評估・稽核技巧', '內部稽核員、主導稽核員課程陪你練'], c=AUDIT,
  units=['ih', 'ia', 'ig', 'sf'], calc=[['ka', '📈', '績效與抽樣計算', ['fr', 'sr', 'site']]], tools=['frsr'],
  mock=mk(40, 50, dict(ih=16, ia=13, ig=7, sf=2, ka=2), '各訓練機構的考試題型、及格標準不同；本站以 70 分當練習目標。', 70),
  exam=ex('ISO 45001<br>觀念', '各訓練機構的考試題型與及格標準不同；本站以 70 分當練習目標，單元比重是估計。', [('觀念測驗', 70, dict(ih=42, ia=33, ig=17, sf=4, ka=4))]),
  links=[['ISO 官方網站', 'https://www.iso.org/', '標準現況與出版資訊'], ['職業安全衛生署', 'https://www.osha.gov.tw/', 'TOSHMS 與職安法規'], LAW], foot=FT + '內容以作者自己的話整理，標準原文請向 ISO 或經濟部標準檢驗局購買。ISO 45001 新版預計 2027 年發布，發布後會更新題目。'),
 dict(key='isoe', name='ISO 14001 稽核員', tag='ISO 14001 稽核員', short='14001', icon='🌿', badge='環境管理系統', og=['ISO 14001 稽核員', '2026 新版重點・環境考量面・稽核技巧', '內部稽核員、主導稽核員課程陪你練'], c=AUDIT,
  units=['ie', 'ia', 'ig'], calc=[['kb', '📈', '環境績效與抽樣計算', ['rate', 'cod', 'site']]], tools=['load'],
  mock=mk(40, 50, dict(ie=17, ia=14, ig=7, kb=2), '各訓練機構的考試題型、及格標準不同；本站以 70 分當練習目標。', 70),
  exam=ex('ISO 14001<br>觀念', '各訓練機構的考試題型與及格標準不同；本站以 70 分當練習目標，單元比重是估計。', [('觀念測驗', 70, dict(ie=45, ia=33, ig=18, kb=4))]),
  links=[['ISO：14001:2026 改了什麼', 'https://www.iso.org/climate-change/iso-14001-2026', '官方說明（英文）'], ['環境部', 'https://www.moenv.gov.tw/', '環保法規與許可'], LAW], foot=FT + '內容以作者自己的話整理，標準原文請向 ISO 或經濟部標準檢驗局購買。ISO 14001:2026 於 2026 年 4 月 15 日發布，轉版期限以驗證機構公告為準。'),
 dict(key='phch', name='基礎物理化學（非本科補帖）', intro='🧪 非本科、看到公式就卡住的人先來這裡。從公尺公分、ppm、莫耳開始，一步一步補到看得懂職安考題的計算。每題解析都寫出算式，不是只給答案。高中學力鑑定的自然學科也考物理化學，這裡一樣能拿來打底。', tag='基礎物理化學 入門', short='物理化學', icon='🧪', badge='非本科入門・學分班打底', og=['基礎物理化學（非本科補帖）', '學力鑑定自然科・職安計算一起打底', '單位換算・濃度氣體・力功電・化學燃燒，沒修過也看得懂'], c=SCI,
  extra=['edu.html', '🎓', '非本科怎麼進職安？', '學分怎麼算、能考哪張證照、要補哪些科目'],
  units=['xu', 'xg', 'xp', 'xc'], calc=[['kx', '🧮', '基礎計算練習', ['vol', 'vent', 'lel', 'co2', 'air']]], tools=[],
  mock=mk(30, 30, dict(xu=9, xg=9, xp=6, xc=5, kx=1), '這不是任何一種考試的題型，是用來檢查基礎補到什麼程度：答對 70% 以上，再去寫職安證照的計算題會順很多。', 70),
  exam=ex('基礎物理化學<br>自我檢測', '這裡沒有正式考試，分數只代表基礎熟練度。練到 80 分以上，再回去練職安乙級、甲安甲衛、技師或公職的計算題。', [('基礎 60 題', 70, dict(xu=18, xg=18, xp=13, xc=11, kx=2))]),
  links=[['教育部國教署 學力鑑定考試', 'https://www.k12ea.gov.tw/Tw/SingleWindow/Quiz?filter=A0503775-E519-4E63-8B56-7D1C427A28B1', '沒有高中職學歷先考這個；自然學科考物理、化學'], ['技能檢定中心', 'https://www.wdasec.gov.tw/', '報名簡章與附件：工業安全相關科目及學分數認定一覽表'], ['職業安全衛生管理辦法', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060027', '第 7 條：管理員、管理師的資格'], ['勞工作業場所容許暴露標準', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060004', '容許濃度與變量係數'], LAW],
  foot=FT + '學分認定與報考資格，請以<a href="https://www.wdasec.gov.tw/" target="_blank" rel="noopener">技能檢定中心</a>當梯次簡章與附件公告為準。'),
 dict(key='pmg', name='公寓大廈管理服務人（大樓總幹事）', intro='🏢 事務管理人員（俗稱大樓總幹事）、防火避難設施管理人員、設備安全管理人員一站練完。題目照管理服務人管理辦法第 20 條的共同科目與專業科目編寫；講習至少 30 小時（共同 14＋專業 16），測驗合格領結業證書後再申請認可證。', tag='公寓大廈管理服務人', short='總幹事', icon='🏢', badge='事務・防火避難・設備安全', og=['公寓大廈管理服務人', '大樓總幹事・防火避難設施・設備安全', '照官方講習科目出題，測驗前快速複習'], c=PMG,
  units=['qa', 'qb', 'qc', 'qd', 'qe', 'qf'], calc=[], tools=[],
  mock=mk(40, 40, dict(qa=9, qb=8, qc=8, qd=6, qe=5, qf=4), '綜合三類人員的科目出題，用來抓弱點；正式講習測驗的題數與及格標準由講習機構公告，本站以 70 分當練習目標。', 70),
  exam=ex('管理服務人<br>講習測驗', '講習測驗由中央主管機關或受委託的講習機構辦理，題數與及格標準以其公告為準；本站以 70 分當練習目標，配分依共同科目 14 小時、專業科目 16 小時換算。', [
    ('事務管理人員（總幹事）', 70, dict(qa=25, qb=15, qc=7, qf=43, qd=5, qe=5)),
    ('防火避難設施管理人員', 70, dict(qa=20, qb=13, qc=14, qd=43, qe=10)),
    ('設備安全管理人員', 70, dict(qa=20, qb=13, qc=14, qe=43, qd=10))]),
  links=[['公寓大廈管理條例', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070118', '全文'], ['公寓大廈管理服務人管理辦法', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070132', '第 2 條分類、第 20 條講習科目、第 5 條認可證換發'], ['內政部國土管理署', 'https://www.nlma.gov.tw/', '講習機構清冊、認可證申請'], ['建築物公共安全檢查簽證及申報辦法', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070121', '檢查項目與申報'], LAW],
  foot=FT + '講習測驗題庫不公開，本站題目依管理服務人管理辦法第 20 條的共同科目與專業科目自編。「總幹事」是俗稱，法規上對應「事務管理人員認可證」，不是國家考試也不是技術士技能檢定；講習、測驗與認可證申請，請以<a href="https://www.nlma.gov.tw/" target="_blank" rel="noopener">內政部國土管理署</a>及講習機構公告為準。'),
 dict(key='boss', name='職業安全衛生業務主管（甲乙丙丁、營造甲乙丙）', intro='🦺 七種業務主管訓練一站練完：一般甲種 42 小時、乙種 35、丙種 21、丁種 6；營造業甲種 42、乙種 35、丙種 26。題目照教育訓練規則附表一、附表二的課程大項編寫，法規以 115 年新制為準。', tag='職安業務主管 甲乙丙丁', short='業務主管', icon='🦺', badge='結訓測驗・七種類別', og=['職業安全衛生業務主管', '一般甲乙丙丁・營造業甲乙丙', '照官方課程大綱出題，結訓測驗前快速複習'], c=BOSS,
  units=['ma', 'mb', 'mc', 'md', 'me', 'mf'], calc=[['kb', '📈', '職災統計計算', ['fr', 'sr', 'site']]], tools=['frsr'],
  mock=mk(40, 40, dict(ma=13, mb=8, mc=8, md=7, me=2, mf=2, kb=1), '綜合七種類別出題，用來抓弱點；各類別的正式測驗題數與及格標準由訓練單位與測驗機構公告，本站以 70 分當練習目標。', 70),
  exam=ex('業務主管<br>結訓測驗', '結訓測驗為電腦測驗，題數與及格標準以訓練單位及測驗機構公告為準；本站以 70 分當練習目標，單元比重依教育訓練規則附表一、附表二的課程時數換算。', [
    ('一般甲種（42 小時）', 70, dict(ma=24, mb=28, mc=24, md=18, mf=6)),
    ('一般乙種（35 小時）', 70, dict(ma=29, mb=23, mc=23, md=19, mf=6)),
    ('一般丙種（21 小時）', 70, dict(ma=29, mb=19, mc=24, md=23, mf=5)),
    ('丁種（6 小時・微型企業雇主）', 70, dict(ma=34, mb=33, mc=22, md=11)),
    ('營造業甲種（42 小時）', 70, dict(ma=24, me=33, mb=19, mc=14, md=5, mf=5)),
    ('營造業乙種（35 小時）', 70, dict(ma=23, me=34, mb=17, mc=14, md=6, mf=6)),
    ('營造業丙種（26 小時）', 70, dict(ma=23, me=35, mb=15, mc=15, md=6, mf=6))]),
  links=[['職業安全衛生教育訓練規則', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060010', '第 3 條附表一、第 4 條附表二：課程與時數'], ['職業安全衛生管理辦法', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060027', '業務主管的設置、職責與資格'], ['職業安全衛生法', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060001', '115 年新制全文'], SAFE, LAW],
  foot=FT + '結訓測驗為電腦測驗，題庫不公開；本站題目依教育訓練規則附表一、附表二的課程大項自編。訓練時數、測驗方式與結業證書核發，請以訓練單位及<a href="https://www.mol.gov.tw/" target="_blank" rel="noopener">勞動部</a>公告為準。'),
 dict(key='sup', name='作業主管（高壓氣體、營造、有害）', intro='🪪 十九種作業主管訓練一站練完：高壓氣體 3 種（22／21／21 小時）、營造 8 種（各 18 小時）、有害 8 種（潛水 36 小時、其餘各 18 小時）。題目照教育訓練規則第 9～11 條與附表七、八、九的課程大項編寫。', tag='作業主管 三大類', short='作業主管', icon='🪪', badge='高壓氣體・營造・有害', og=['作業主管（高壓氣體、營造、有害）', '十九種作業主管訓練一站練完', '照官方課程大綱出題，結訓測驗前快速複習'], c=SUP,
  units=['ua', 'ub', 'uc', 'ud', 'ue'], calc=[], tools=[],
  mock=mk(30, 30, dict(ua=5, ub=6, uc=8, ud=7, ue=4), '綜合三大類出題，用來抓弱點；各類別的正式測驗題數與及格標準由訓練單位公告，本站以 70 分當練習目標。', 70),
  exam=ex('作業主管<br>結訓測驗', '結訓測驗由訓練單位辦理，題數與及格標準以其公告為準；本站以 70 分當練習目標，配分依各類課程大項估算。', [
    ('高壓氣體（22／21 小時）', 70, dict(ua=20, ub=70, ue=10)),
    ('營造八種（各 18 小時）', 70, dict(ua=20, uc=75, ue=5)),
    ('有機溶劑・特化・鉛・粉塵（各 18 小時）', 70, dict(ua=20, ud=75, ue=5)),
    ('缺氧・高壓室內・潛水（18／36 小時）', 70, dict(ua=20, ue=75, ud=5))]),
  links=[['職業安全衛生教育訓練規則', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060010', '第 9～11 條與附表七、八、九：種類、課程與時數'], ['缺氧症預防規則', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060028', '缺氧作業主管的職責與測定'], ['特定化學物質危害預防標準', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060015', '第 37 條作業主管應執行事項'], ['有機溶劑中毒預防規則', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060018', '第 19 條作業主管應執行事項'], SAFE, LAW],
  foot=FT + '結訓測驗題庫不公開，本站題目依教育訓練規則第 9～11 條與附表七、八、九的課程大項自編。訓練種類、時數與結業證書核發，請以訓練單位及<a href="https://www.mol.gov.tw/" target="_blank" rel="noopener">勞動部</a>公告為準。'),
]
# 官方試題：站 → [(原稿, 來源說明, {單元: (圖示, 單元名稱, 原卷名稱)}, 收合標題〔可省略，同標題的卡片在首頁和模擬考頁收成一組〕)]；設備師也放設備士同年試題（科目重疊，拿來打底）
FSE115 = ('fse115', '考選部 115 年專技普考消防設備士試題', dict(xf=('🏛️', '115 年試題｜火災學概要', '115 年設備士 火災學概要'), xl=('🏛️', '115 年試題｜消防法規概要', '115 年設備士 消防法規概要'),
  xw=('🏛️', '115 年試題｜水與化學系統概要', '115 年設備士 水與化學系統概要'), xa=('🏛️', '115 年試題｜警報與避難系統概要', '115 年設備士 警報與避難系統概要')))
FSE114 = ('fse114', '考選部 114 年專技普考消防設備士試題', dict(vf=('📜', '114 年試題｜火災學概要', '114 年設備士 火災學概要'), vl=('📜', '114 年試題｜消防法規概要', '114 年設備士 消防法規概要'),
  vw=('📜', '114 年試題｜水與化學系統概要', '114 年設備士 水與化學系統概要'), va=('📜', '114 年試題｜警報與避難系統概要', '114 年設備士 警報與避難系統概要')))
FORP = lambda b: (b[0], b[1], {k: (v[0], v[1].replace(' 年試題', ' 年設備士試題'), v[2]) for k, v in b[2].items()}, '🧯 設備士試題（科目重疊，拿來打底）')
BANKS = dict(
  fse=[FSE115, FSE114],
  fsp=[('fsp115', '考選部 115 年專技高考消防設備師試題', dict(yl=('🏛️', '115 年試題｜消防法規', '115 年設備師 消防法規'))),
       ('fsp114', '考選部 114 年專技高考消防設備師試題', dict(ul=('📜', '114 年試題｜消防法規', '114 年設備師 消防法規'))), FORP(FSE115), FORP(FSE114)],
  smr=[('smr1153', '內政部國土管理署 115 年度第三次工地主任評定考試', dict(zc=('🏛️', '115 年第 3 次｜第一類科', '115 年第 3 次 第一類科'), zd=('🏛️', '115 年第 3 次｜第二類科', '115 年第 3 次 第二類科'))),
       ('smr1152', '內政部國土管理署 115 年度第二次工地主任評定考試', dict(ze=('🏛️', '115 年第 2 次｜第一類科', '115 年第 2 次 第一類科'), zf=('🏛️', '115 年第 2 次｜第二類科', '115 年第 2 次 第二類科'))),
       ('smr1151', '內政部國土管理署 115 年度第一次工地主任評定考試', dict(za=('🏛️', '115 年第 1 次｜第一類科', '115 年第 1 次 第一類科'), zb=('🏛️', '115 年第 1 次｜第二類科', '115 年第 1 次 第二類科'))),
       ('smr1143', '內政部國土管理署 114 年度第三次工地主任評定考試', dict(zg=('📜', '114 年第 3 次｜第一類科', '114 年第 3 次 第一類科'), zh=('📜', '114 年第 3 次｜第二類科', '114 年第 3 次 第二類科')), '📜 114 年試題'),
       ('smr1142', '內政部國土管理署 114 年度第二次工地主任評定考試', dict(zi=('📜', '114 年第 2 次｜第一類科', '114 年第 2 次 第一類科'), zj=('📜', '114 年第 2 次｜第二類科', '114 年第 2 次 第二類科')), '📜 114 年試題'),
       ('smr1141', '內政部國土管理署 114 年度第一次工地主任評定考試', dict(zk=('📜', '114 年第 1 次｜第一類科', '114 年第 1 次 第一類科'), zl=('📜', '114 年第 1 次｜第二類科', '114 年第 1 次 第二類科')), '📜 114 年試題'),
       ('smr1133', '內政部國土管理署 113 年度第三次工地主任評定考試', dict(zm=('📜', '113 年第 3 次｜第一類科', '113 年第 3 次 第一類科'), zn=('📜', '113 年第 3 次｜第二類科', '113 年第 3 次 第二類科')), '📜 113 年試題'),
       ('smr1132', '內政部國土管理署 113 年度第二次工地主任評定考試', dict(zo=('📜', '113 年第 2 次｜第一類科', '113 年第 2 次 第一類科'), zp=('📜', '113 年第 2 次｜第二類科', '113 年第 2 次 第二類科')), '📜 113 年試題'),
       ('smr1131', '內政部國土管理署 113 年度第一次工地主任評定考試', dict(zq=('📜', '113 年第 1 次｜第一類科', '113 年第 1 次 第一類科'), zr=('📜', '113 年第 1 次｜第二類科', '113 年第 1 次 第二類科')), '📜 113 年試題')])

# 技能檢定官方學科題庫：站 → [(檔名, 級別, 代號, 收合組名)]。資料由 tools/bank/pdf2bank.py tech 產生；修法加註放 tools/bank/law/<檔名>.txt（題號|說明）
OFF = dict(
  bcm=[('069001A11', '建築工程管理甲級', 'a', '🏛️ 甲級官方題庫'), ('069002A11', '建築工程管理乙級', 'b', '🏛️ 乙級官方題庫')],
  ccm=[('180001A14', '營造工程管理甲級', 'a', '🏛️ 甲級官方題庫'), ('180002A14', '營造工程管理乙級', 'b', '🏛️ 乙級官方題庫')],
  idm=[('126002A12', '室內裝修工程管理乙級', 'b', '🏛️ 乙級官方題庫')])
OFFW = dict(wem=[('224002A15', '化學性因子作業環境監測乙級', 'c', '化學性'), ('223002A14', '物理性因子作業環境監測乙級', 'p', '物理性')])  # 環測不是用 site.js，但題庫格式一樣
SECN = {('223002A14', 1): '監測法規', ('223002A14', 2): '熱環境測定', ('223002A14', 3): '噪音測定', ('224002A15', 1): '監測法規', ('069001A11', 5): '高層建築與廠房'}
def off(f): return json.load(open(os.path.join(ROOT, 'tools/bank/out', f + '.json'), encoding='utf-8'))
def offn(key): return sum(len(off(f)['q']) for f, *_ in OFF.get(key, []))
def laws(f):
    p = os.path.join(ROOT, 'tools/bank/law', f + '.txt')
    return dict(l.rstrip('\n').split('|', 1) for l in open(p, encoding='utf-8') if '|' in l and l[0] != '#') if os.path.exists(p) else {}
def offbank(key):
    out, seen = [], {}
    for f, lv, p, fold in {**OFF, **OFFW}[key]:
        B = off(f); X = laws(f); q = []
        assert not set(X) - {r[0] for r in B['q']}, (f, '加註的題號不存在', set(X) - {r[0] for r in B['q']})
        for r in B['q']:
            t = r[2]; seen[t] = seen.get(t, 0) + 1
            if seen[t] > 1: t += f'<!--{p}{r[0]}-->'  # 題目文字相同、選項不同的題：加一個看不見的記號，複習紀錄才不會混在一起
            q.append([f"{p}{r[0]}", r[1], t, *r[3:7], *([X[r[0]]] if r[0] in X else [])])
        out.append(dict(src=f"技能檢定中心公告{lv}學科題庫（{B['meta']['date'].split('年')[0].strip()} 年 {re.search(r'年 *0?([0-9]+) *月', B['meta']['date'])[1]} 月版）", all=1, lv=lv, fold=fold,
                        units=[[f'{p}{n}', '🏛️', f"{(re.search('[甲乙]', fold) or [''])[0]}{n:02d} {SECN.get((f, n), nm)}"] for n, nm in B['secs']], q=q))
    return '/* 由 tools/tutor/build.py 產生，原始資料在 tools/bank/out/ */\n// 依著作權法第 9 條，依法令舉行之各類考試試題不受著作權保護；答案以技能檢定中心公告為準。\nwindow.SITE_BANK = [\n' + ',\n'.join('{"src":%s,"all":1,"lv":%s,"fold":%s,"units":%s,"q":[\n%s\n]}' % (*(json.dumps(b[k], ensure_ascii=False) for k in ('src', 'lv', 'fold', 'units')), ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in b['q'])) for b in out) + '\n];\n'

def offexam(key, ex):
    """及格預測的比重：官方題庫各工作項目照題庫比例（單選 44 分、複選 40 分），占專業科目七成；自編單元占三成；共同科目 16 分"""
    base = {x['u']: x['w'] for x in ex['papers'][0]['secs']}; com = base.pop('com'); bs = sum(base.values()); P = []
    for f, lv, p, _ in OFF[key]:
        B = off(f); c = {n: [0, 0] for n, _ in B['secs']}
        for r in B['q']: c[int(r[0].split('-')[0])][len(r[1]) > 1] += 1
        S, M = (sum(v[i] for v in c.values()) for i in (0, 1))
        secs = {f'{p}{n}': round((44 * a / S + 40 * b / M) * .7, 1) for n, (a, b) in c.items()}
        secs.update({u: round(w / bs * 84 * .3, 1) for u, w in base.items()}, com=com)
        P.append(dict(t=lv[-2:] + '學科', secs=[dict(u=u, w=w) for u, w in secs.items()], **{'pass': 60}))
    return dict(ex, papers=P, rule='學科 80 題：單選 60 題各 1 分、複選 20 題各 2 分，60 分及格，其中共同科目 16 題。各工作項目的比重照官方題庫題數估計。')

def bank(key):
    if key in OFF: return offbank(key)
    out = []
    for raw, src, us, *fold in BANKS[key]:
        u, q = None, []
        for l in open(os.path.join(ROOT, 'tools/tutor/raw', raw + '.txt'), encoding='utf-8'):
            l = l.strip()
            if not l or l[0] == '#': continue
            if l[0] == '@': u = l[1:]; continue
            p = l.split('|'); assert len(p) == 8 and p[1] in 'ABCD' and len(set(p[3:7])) == 4, l
            if u in us: q.append([f'{u}-{p[0]}', str('ABCD'.index(p[1]) + 1), *p[2:7], *([p[7]] if p[7] else [])])
        out.append(dict(src=src, units=[[k, *v] for k, v in us.items()], q=q, fold=fold[0] if fold else ''))
    return '/* 由 tools/tutor/build.py 產生，原稿在 tools/tutor/raw/ */\nwindow.SITE_BANK = [\n' + ',\n'.join('{"src":%s,%s"units":%s,"q":[\n%s\n]}' % (json.dumps(b['src'], ensure_ascii=False), '"fold":%s,' % json.dumps(b['fold'], ensure_ascii=False) if b['fold'] else '', json.dumps(b['units'], ensure_ascii=False), ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in b['q'])) for b in out) + '];\n'

POOLS = dict(build='bl pc tr dw gt rc st sc sf gm rn mt'.split(), qc='qs qt el hv'.split(), fire='ff fl fw fc fa fe fm'.split(), iso='ig ia ih ie'.split(), iso2='ig ia ih ie'.split(), phch='xu xg xp xc'.split(), pmg='qa qb qc qd qe qf'.split(), boss='ma mb mc md me mf'.split(), sup='ua ub uc ud ue'.split())
WORK = {BUILD['ink']: W_BUILD, QC['ink']: W_QC, FIRE['ink']: W_FIRE, AUDIT['ink']: W_AUDIT, SCI['ink']: W_QC, PMG['ink']: W_AUDIT, BOSS['ink']: W_BUILD, SUP['ink']: W_BUILD}
NOTE = {1: '標示「官方原題」的是技能檢定中心公告的學科題庫；其他為作者自編練習題。', 0: '作者自編練習題，不是官方題庫。',
  'fse': '標示「官方原題」的是考選部 114、115 年試題與更正後答案；其他為作者自編練習題。', 'fsp': '標示「官方原題」的是考選部 114、115 年試題與更正後答案；其他為作者自編練習題。',
  'smr': '標示「官方原題」的是國土管理署 113～115 年評定考試試題與公告答案；其他為作者自編練習題。'}

# 申論題：站 → (原稿開頭, 本站的卷別, 延伸練習的卷別)；P＝設備師（高考）、S＝設備士（普考）。原稿檔名＝開頭＋年度＋_a、_b…，年度新的排前面
ESSAY = dict(fse=('essay_fire', ['S'], []), fsp=('essay_fire', ['P'], ['S']))
_S = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode='; _K = 'https://law.moj.gov.tw/Law/LawSearchResult.aspx?ty=ONEBAR&kw='; _N = 'https://www.nfa.gov.tw/'
# 法規版本只寫查證過的（2026-12-23 讀全國法規資料庫、消防署原文）；沒查到修正日期的不寫
ELAW = dict(
  std=['各類場所消防安全設備設置標準（113.04.24 修正）', _S + 'D0120029'], act=['消防法（113.11.29 修正）', _S + 'D0120001'], rule=['消防法施行細則（113.01.22 修正）', _S + 'D0120002'],
  per=['消防設備人員法（112.06.21 公布）', _S + 'D0120068'], perr=['消防設備人員法施行細則（112.12.20 發布）', _S + 'D0120070'],
  show=['明火表演安全管理辦法', _K + '明火表演安全管理辦法'], lpg=['經營家用液化石油氣零售事業者資料申報作業辦法', _K + '經營家用液化石油氣零售事業者'],
  bld=['建築技術規則建築設計施工編', _K + '建築技術規則建築設計施工編'], haz=['公共危險物品及可燃性高壓氣體製造儲存處理場所設置標準暨安全管理辦法', _K + '公共危險物品及可燃性高壓氣體'],
  chk=['消防安全設備及必要檢修項目檢修基準', _N], det=['火警探測器認可基準', _N], wsp=['水道連結型自動撒水設備設置基準', _N], rpt=['消防安全設備測試報告書測試方法及判定要領', _N], exl=['出口標示燈及避難方向指示燈認可基準', _N], bess=['提升儲能系統消防安全管理指引', _N], hpg=['高壓氣體勞工安全規則', _K + '高壓氣體勞工安全規則'],
  cln=['潔淨區消防安全設備設置要點（115.04.08 修正）', _N], cns=['CNS 15030 化學品分類及標示', 'https://www.cnsonline.com.tw/'])

# 判斷申論題是不是「要算的題目」：想快速複習觀念的人可以跳過（學員 2026-12-24 回報）
_CALC_WORD = re.compile(r'計算|試求|求出|求算|試算|若干|為多少|幾公尺|幾分貝|幾 ?ppm|濃度為|換算')
_CALC_MATH = re.compile(r'[0-9０-９]\s*[×x\*÷/＋+－\-]\s*[0-9０-９]|[＝=]\s*[0-9０-９]|√|\^|log|ln\s*\(')
def is_calc(q, a):
    """題目在問數字，而且題目或參考答案裡真的有算式，才算計算題。"""
    if not _CALC_WORD.search(q or ''):
        return False
    body = (q or '') + (a or '')
    return len(_CALC_MATH.findall(body)) >= 2

def essay(name):
    """原稿 → 題目資料，順便檢查：配分加總、批改服務的長度上限、有沒有漏段落"""
    papers = []; yr = lambda f: int(re.search(r'(\d{3})_\w+\.txt$', f)[1])
    for f in sorted(glob.glob(os.path.join(ROOT, 'tools/tutor/raw', name + '[0-9]*_*.txt')), key=lambda f: (-yr(f), f)):
        cur, sec = None, None
        for l in open(f, encoding='utf-8').read().split('\n'):
            if l.startswith('#') and sec is None: continue
            if l.startswith('=== '):
                k, r, sub, code, mn, calc = l[4:].split('|'); assert k not in [p['k'] for p in papers], f'卷代號重複 {k}'; papers.append(dict(k=k, y=yr(f), r=r, sub=sub, code=code, min=int(mn), calc=int(calc), q=[])); sec = None; continue
            if l.startswith('--- '):
                p = l[4:].split('|'); cur = dict(no=p[0], s=int(p[1]), g=p[2] if len(p) > 2 else ''); papers[-1]['q'].append(cur); sec = None; continue
            m = re.fullmatch(r'\[([QPRSLNG])\]', l)
            if m: sec = m[1]; cur[sec] = []; continue
            if sec: cur[sec].append(l)
            elif l.strip(): raise SystemExit(f'{f}：看不懂這一行 {l[:40]}')
    for p in papers:
        for i, q in enumerate(p['q']):
            t = {k: '\n'.join(q.pop(k, [])).strip() for k in 'QRSLNG'}; pts = [x.split('|', 1) for x in q.pop('P') if x.strip()]
            pts = [[float(a) if '.' in a else int(a), b.strip()] for a, b in pts]; w = f"{p['k']} 第{q['no']}題"
            assert all(t[k] for k in 'QRS'), w + ' 缺題目、答案或出處'
            assert sum(x[0] for x in pts) == q['s'], (w + ' 配分加總不對', sum(x[0] for x in pts))
            assert len(pts) <= 12 and all(len(x[1]) <= 200 for x in pts), w + ' 評分要點太多或太長'
            assert len(t['Q'] + t['G']) <= 780 and len(t['R'] + t['S']) <= 2950, (w + ' 太長', len(t['Q']), len(t['R'] + t['S']))
            assert set(t['L'].split()) <= set(ELAW) and all(len(ELAW[x][0]) <= 60 for x in t['L'].split()), w + ' 法規代號不對'
            assert bool(q['g']) == bool(t['G']), w + ' 有附圖就要寫 [G] 圖的文字說明'
            p['q'][i] = {k: v for k, v in dict(id=f"{p['k']}-{i + 1}", no=q['no'], s=q['s'], q=t['Q'], g=q['g'], gt=t['G'], pt=pts, a=t['R'], src=t['S'], l=t['L'].split(), n=t['N'], c=1 if is_calc(t['Q'], t['R']) else 0).items() if v}
    return papers

def essay_js(papers):
    d = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    ps = ',\n'.join('{' + d({k: v for k, v in p.items() if k != 'q'})[1:-1] + ',"q":[\n' + ',\n'.join(map(d, p['q'])) + '\n]}' for p in papers)
    return '/* 由 tools/tutor/build.py 產生，原稿在 tools/tutor/raw/essay_*.txt；題目為考選部試題，參考答案與評分要點為本站自編 */\nwindow.SITE_ESSAY = {"laws":' + d(ELAW) + ',"papers":[\n' + ps + ']};\n'

def page(s, tail):
    c, k = s['c'], s['key']; url = f'https://o4444.github.io/pingan/{k}/'
    n = f'{offn(k):,}'; yr = '114、115 年' if k in ('fse', 'fsp') else '113～115 年共九次'
    desc = f"{s['name']}免費陪考網頁：{f'收錄 {yr}官方試題與原卷模擬考；' if k in BANKS else f'收錄官方學科題庫 {n} 題（含複選與看圖題）與 80 題模擬考；' if k in OFF else ''}{s['og'][1]}。{'申論題附參考答案、評分要點與 AI 批改；' if k in ESSAY else ''}觀念題、法規數字速記表、隨機計算題、模擬考、行車模式，答錯會告訴你錯在哪。"
    site = dict(key=k, name=s['name'], intro=s.get('intro') or (f'收錄 {yr}官方試題，也能整份照原卷作答。' if k in BANKS else f'🏛️ 收錄官方學科題庫 <b>{n} 題</b>（含複選與看圖題）、共同科目，還有照考試格式的 80 題模擬考。' if k in OFF else ''), units=[U[x] for x in s['units']], calc=s['calc'], tools=s['tools'], **({'essay': s['essay']} if 'essay' in s else {}), common=s.get('common', 0), mock=s['mock'], links=s['links'], foot=s['foot'])
    pools = [p for p, us in POOLS.items() if any(x in us for x in s['units'])]
    js = ''.join(f'<script src="../tutor/pool/{p}.js?v={V}"></script>\n' for p in pools)
    ex_ = json.dumps(offexam(k, s['exam']) if k in OFF else s['exam'], ensure_ascii=False)
    return f'''<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- 這頁由 tools/tutor/build.py 產生：站別設定改那支；功能在 tutor/site.js；題目在 tutor/pool/ -->
<meta name="description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:title" content="{s['name']} 陪考小家教">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{url}og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icon-192.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-192.png">
<title>陪考小家教｜{s['name']}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;900&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<link rel="stylesheet" href="../tutor/site.css?v={V}">
<link rel="stylesheet" href="../tutor/off.css?v={V}">
<style>:root{{--ink:{c['ink']};--hi:{c['hi']};--hi2:{c['hi2']}}}</style>
</head>
<body>
<header><div class="hwrap"><div class="logo" onclick="go('home')">{s['icon']} <b class="brand">陪考小家教</b> <span class="tag">{s['tag']}</span></div>
<nav><button data-v="home" onclick="go('home')">練習</button><button data-v="mock" onclick="startMock()">模擬考</button><button data-v="drive" onclick="driveHome();dvGc('nav-drive','導覽列行車模式')">🚗 行車</button><button data-v="work" onclick="wkHome();dvGc('nav-work','導覽列認真工作')">💼 認真工作</button><button data-v="tools" onclick="go('tools')">📏 速記</button><button data-v="rec" onclick="go('rec')">紀錄</button></nav></div><div class="stripe"></div></header>
<main id="app"></main>
<div class="tutor" id="tutor"><div class="tbub" id="tbub"></div><div class="tcol"><img id="timg" alt="安安老師" title="點我收合／展開"><div class="tsw" role="group" aria-label="選擇老師"><button data-g="f" onclick="setTeacher('f')">女老師</button><button data-g="m" onclick="setTeacher('m')">男老師</button></div></div></div>
<script src="../plan.js?v=1"></script>
<script src="../tts.js?v=1"></script>
<script>window.PGT = window.PGT || function (k, d) {{ return d == null ? "" : d; }};
const SITE = {json.dumps(site, ensure_ascii=False)};</script>
<script src="../tutor/teacher.js?v=2"></script>
<script src="../tutor/lib.js?v={V}"></script>
{'<script src="../oshb/bank116.js"></script>' + chr(10) if s.get('common') else ''}{js}<script src="../tutor/pool/calc.js?v={V}"></script>{chr(10) + '<script src="bank.js?v=' + str(V) + '"></script>' if os.path.exists(os.path.join(ROOT, k, 'bank.js')) else ''}
<script src="../tutor/law.js?v=1"></script>
<script src="../tutor/off.js?v={V}"></script>
<script src="../tutor/site.js?v={V + 1}"></script>
<script src="../tutor/stat.js?v=1"></script>
<script src="../tutor/work.js?v=2"></script>
<script src="../tutor/social.js?v=1"></script>
<script src="../tutor/core.js?v=7"></script>
<script>TT.init({{
  P: SITE.key, name: SITE.name, note: '{NOTE.get(s['key']) or NOTE[s.get('common', 0)]}',
  bank: () => SITE.units.filter(([k]) => UNITS[k]).map(([k]) => [k, 'c_' + k, CB[k]]), src: (q) => (q.isCon ? q.stem : null),
  work: {json.dumps(WORK[s['c']['ink']], ensure_ascii=False)},
  social: {json.dumps(dict([('pass', s['mock']['pass']), ('short', s['name'].split('（')[0]), ('note', NOTE.get(s['key']) or NOTE[s.get('common', 0)])]), ensure_ascii=False)},
  exam: () => ({ex_}),
}});</script>
{tail}'''

def main():
    nz = open(os.path.join(ROOT, 'netzero/index.html'), encoding='utf-8').read()
    tail = nz[nz.index('<!-- pingan-fb-card start -->'):]
    for name in {v[0] for v in ESSAY.values()}:
        papers = essay(name); open(os.path.join(ROOT, 'tutor/pool', name + '.js'), 'w', encoding='utf-8').write(essay_js(papers))
        for k, (n, own, ext) in ESSAY.items():
            if n == name: next(s for s in SITES if s['key'] == k)['essay'] = dict(file=name, own=own, ext=ext, n=sum(len(p['q']) for p in papers if p['r'] in own), yr='、'.join(map(str, sorted({p['y'] for p in papers}))) + ' 年', v=V)
    for k in OFFW: open(os.path.join(ROOT, k, 'bank.js'), 'w', encoding='utf-8').write(offbank(k))
    for s in SITES:
        d = os.path.join(ROOT, s['key']); os.makedirs(d, exist_ok=True)
        if s['key'] in BANKS or s['key'] in OFF: open(os.path.join(d, 'bank.js'), 'w', encoding='utf-8').write(bank(s['key']))
        open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(page(s, tail))
        m = dict(name='陪考小家教｜' + s['name'], short_name='陪考・' + s['short'], description=s['name'] + '陪考：觀念題庫、數字速記表、今日該複習、口訣閃卡、模擬考、行車模式', start_url='./?src=pwa', scope='./', display='standalone',
                 background_color='#f6f4ee', theme_color=s['c']['ink'], lang='zh-Hant-TW', icons=[dict(src=f'icon-{n}.png', sizes=f'{n}x{n}', type='image/png', purpose='any maskable') for n in (192, 512)])
        open(os.path.join(d, 'manifest.webmanifest'), 'w', encoding='utf-8').write(json.dumps(m, ensure_ascii=False, indent=2))
        open(os.path.join(d, 'sw.js'), 'w', encoding='utf-8').write(f"/* 陪考小家教｜{s['name']} 離線備援 */\nconst SITE = '{s['key']}';\nimportScripts('../tutor/sw-base.js');\n")
        print('ok', s['key'])

if __name__ == '__main__': main()
