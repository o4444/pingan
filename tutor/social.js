/* 陪考小家教・共用社群模組：📤 考考朋友（單題圖卡）、🏆 出考卷・同學挑戰
 * 在 core.js 之前載入；TT.init({ social: { ... } }) 有給 social 才會啟用。規則比照職安乙級（oshb/plus.js）。
 *   social: { pass 及格分數（沒給就 60）, short 考卷預設名稱用的簡稱（沒給就用站名）, note 題目來源說明 }
 * 考考朋友：把一題畫成 1080×1350 圖卡（只有題目和選項，沒有答案），右下角 QR Code＝<站>/?q=題號，朋友掃了直接作答看解析。
 * 出考卷：Worker /exam、/exam-submit、/exam-board、/exam-result（和職安乙級共用，伺服器計分）。
 *   網址：<站>/?ex=考卷代碼（作答）、?exr=代碼.金鑰（出卷人看成績）、#exam（貼文分享用，直接開出卷頁）
 *   題號：Worker 只收「英文開頭最多 4 碼-數字最多 4 碼」，所以 xid() 把題目雜湊值換成這個格式；題目文字改了，舊考卷就對不到那一題（作答頁會提醒）。
 *   選項：考卷和圖卡的選項順序固定（core.js 的 view(it, true)），全班看到的都一樣；答案用 1～4 傳，畫面顯示 A～D。
 * 額度：老師隨堂測驗不限；同學挑戰卷免費每台裝置每天 1 份（伺服器認 oshb_dev，全系列小家教合計），方案／贊助會員不限；作答、看排行不限。
 * 紀錄：<P>_tex {考卷代碼:{key,title,n,t,board}}（物件，兩台裝置同步時取聯集）、<P>_texname 上次填的名字、oshb_txb 今天用掉的挑戰卷（全系列共用）
 *       作答到一半存在 sessionStorage <P>_ttx，重新整理或不小心離開都能接著寫。
 * GoatCounter（前面加站別）：share-q、share-q-send／save／link、q-in；exam-open、exam-create、exam-create-board、exam-limit、exam-unlock、exam-share、exam-take、exam-submit、exam-board、exam-result
 */
window.TTSoc = (function () {
  const FREE = 1, NUM = 'ABCD', SITES = ['oshb', 'wem', 'esb', 'env', 'netzero', 'bcm', 'ccm', 'idm', 'smr', 'qcc', 'qcm', 'fse', 'fsp', 'fpm', 'isoh', 'isoe', 'gov', 'aiap'], API = 'https://pingan.mrchenshenhao.workers.dev';
  let X = null, C = null, MK = null, TX = null, CSV = null, CARD = null, routed = false, tick = 0;
  const $id = (i) => document.getElementById(i), E = (s) => X.esc(s);
  const app = (h) => { document.getElementById('app').innerHTML = h; scrollTo(0, 0); };
  const ls = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const lsJ = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const zh = () => X.lang() === 'zh';

  /* ---------- 介面文字（就服六種語言：作答的人會看到的都有；出卷、看成績頁只用中文） ---------- */
  const TXT = {
    exam: ['出考卷・同學挑戰', 'Exams & challenges', 'Exam at hamon', 'Ujian & tantangan', 'Đề thi & thách đấu', 'ข้อสอบและคำท้า'],
    share: ['📤 考考朋友', '📤 Quiz a friend', '📤 Tanungin ang kaibigan', '📤 Tantang teman', '📤 Đố bạn bè', '📤 ทายเพื่อน'],
    can: ['你會這題嗎？', 'Can you answer this?', 'Kaya mo ba itong sagutin?', 'Bisakah kamu menjawab ini?', 'Bạn trả lời được không?', 'ตอบข้อนี้ได้ไหม?'],
    one: ['單選', 'One answer', 'Isang sagot', 'Satu jawaban', 'Một đáp án', 'คำตอบเดียว'],
    multi: ['複選', 'Select all correct', 'Piliin lahat ng tama', 'Pilih semua yang benar', 'Chọn tất cả ý đúng', 'เลือกทุกข้อที่ถูก'],
    scan: ['掃碼看答案和解析', 'Scan for the answer', 'I-scan para sa sagot', 'Pindai untuk jawaban', 'Quét mã xem đáp án', 'สแกนเพื่อดูคำตอบ'],
    friend: ['📤 朋友考你一題', '📤 A question from a friend', '📤 Tanong mula sa kaibigan', '📤 Soal dari teman', '📤 Câu hỏi từ bạn bè', '📤 คำถามจากเพื่อน'],
    info: ['共 {n} 題。單選 1 分、複選 2 分（全對才給分），換算成 100 分。', '{n} questions, scored out of 100. Multiple-answer questions count double and must be fully correct.', '{n} tanong, 100 puntos ang kabuuan. Doble ang puntos ng tanong na maraming sagot at dapat tama lahat.', '{n} soal, nilai maksimal 100. Soal dengan beberapa jawaban bernilai dua kali dan harus benar semua.', '{n} câu, thang điểm 100. Câu nhiều đáp án tính gấp đôi và phải đúng hết.', '{n} ข้อ คะแนนเต็ม 100 ข้อที่มีหลายคำตอบได้คะแนนสองเท่าและต้องถูกทั้งหมด'],
    info1: ['共 {n} 題，滿分 100 分。', '{n} questions, scored out of 100.', '{n} tanong, 100 puntos ang kabuuan.', '{n} soal, nilai maksimal 100.', '{n} câu, thang điểm 100.', '{n} ข้อ คะแนนเต็ม 100'],
    pub: ['交卷後會公開你填的<b>暱稱</b>、分數和用時。同分比誰快，同一個暱稱只算最好的一次。', 'After you submit, your <b>nickname</b>, score and time are public. Ties go to the faster player; only your best attempt counts.', 'Pagkapasa, makikita ng lahat ang <b>palayaw</b>, iskor at oras mo. Kung tabla, mas mabilis ang panalo; pinakamataas na iskor lang ang bibilangin.', 'Setelah dikumpulkan, <b>nama panggilan</b>, nilai, dan waktumu akan terlihat oleh semua. Jika seri, yang lebih cepat menang; hanya hasil terbaik yang dihitung.', 'Sau khi nộp, <b>biệt danh</b>, điểm và thời gian của bạn sẽ được công khai. Bằng điểm thì ai nhanh hơn xếp trên; chỉ tính lần tốt nhất.', 'หลังส่งคำตอบ <b>ชื่อเล่น</b> คะแนน และเวลาของคุณจะแสดงต่อทุกคน ถ้าคะแนนเท่ากันคนที่เร็วกว่าชนะ และนับเฉพาะครั้งที่ดีที่สุด'],
    priv: ['不用登入、不用安裝。交卷後只會把姓名、分數和答錯題號給老師。', 'No login needed. Your teacher only sees your name, score and which questions you missed.', 'Hindi kailangang mag-login. Pangalan, iskor at mga maling sagot mo lang ang makikita ng guro.', 'Tidak perlu login. Guru hanya melihat nama, nilai, dan soal yang salah.', 'Không cần đăng nhập. Giáo viên chỉ thấy tên, điểm và các câu bạn làm sai.', 'ไม่ต้องล็อกอิน ครูจะเห็นเฉพาะชื่อ คะแนน และข้อที่ตอบผิด'],
    nick: ['暱稱（會顯示在排行榜）', 'Nickname (shown on the leaderboard)', 'Palayaw (makikita sa leaderboard)', 'Nama panggilan (tampil di papan peringkat)', 'Biệt danh (hiện trên bảng xếp hạng)', 'ชื่อเล่น (แสดงในตารางอันดับ)'],
    name: ['姓名或座號（老師看成績用）', 'Name or seat number (for your teacher)', 'Pangalan o numero ng upuan (para sa guro)', 'Nama atau nomor absen (untuk guru)', 'Họ tên hoặc số thứ tự (cho giáo viên)', 'ชื่อหรือเลขที่ (สำหรับครู)'],
    need: ['請先填這一欄', 'Please fill this in first', 'Punan muna ito', 'Isi dulu bagian ini', 'Vui lòng điền mục này trước', 'กรุณากรอกช่องนี้ก่อน'],
    begin: ['開始作答 ▶', 'Start ▶', 'Simulan ▶', 'Mulai ▶', 'Bắt đầu ▶', 'เริ่ม ▶'],
    cont: ['接著寫（已答 {n} 題）', 'Continue ({n} answered)', 'Ituloy ({n} nasagot)', 'Lanjutkan ({n} terjawab)', 'Làm tiếp (đã trả lời {n})', 'ทำต่อ (ตอบแล้ว {n})'],
    undone: ['有一份考卷還沒交', 'You have an unfinished exam', 'May exam kang hindi pa naipapasa', 'Ada ujian yang belum dikumpulkan', 'Bạn có bài thi chưa nộp', 'มีข้อสอบที่ยังไม่ได้ส่ง'],
    did: ['已答', 'Answered', 'Nasagot', 'Terjawab', 'Đã trả lời', 'ตอบแล้ว'],
    all: ['題號總覽（灰色＝未答）', 'All questions (grey = not answered)', 'Lahat ng tanong (abo = walang sagot)', 'Semua soal (abu-abu = belum dijawab)', 'Tất cả câu hỏi (xám = chưa trả lời)', 'ข้อทั้งหมด (สีเทา = ยังไม่ตอบ)'],
    submit: ['交卷', 'Submit', 'Ipasa', 'Kumpulkan', 'Nộp bài', 'ส่งคำตอบ'],
    left: ['還有 {n} 題沒作答，確定交卷？', '{n} questions are not answered. Submit anyway?', '{n} tanong ang walang sagot. Ipasa pa rin?', '{n} soal belum dijawab. Tetap kumpulkan?', 'Còn {n} câu chưa trả lời. Vẫn nộp bài?', 'ยังไม่ได้ตอบ {n} ข้อ ต้องการส่งหรือไม่?'],
    sure: ['確定交卷？交卷後就不能修改。', 'Submit now? You cannot change your answers afterwards.', 'Ipasa na? Hindi na mababago ang sagot.', 'Kumpulkan sekarang? Jawaban tidak bisa diubah lagi.', 'Nộp bài? Sau khi nộp không thể sửa.', 'ส่งคำตอบเลยไหม? ส่งแล้วแก้ไขไม่ได้'],
    sent: ['✅ 已交卷', '✅ Submitted', '✅ Naipasa na', '✅ Terkumpul', '✅ Đã nộp bài', '✅ ส่งแล้ว'],
    pts: ['分', 'points', 'puntos', 'poin', 'điểm', 'คะแนน'],
    right: ['答對題數', 'Correct', 'Tama', 'Benar', 'Số câu đúng', 'ข้อที่ถูก'],
    miss: ['答錯或未答（{n} 題）', 'Wrong or skipped ({n})', 'Mali o walang sagot ({n})', 'Salah atau kosong ({n})', 'Sai hoặc bỏ trống ({n})', 'ตอบผิดหรือไม่ได้ตอบ ({n})'],
    yours: ['你的答案', 'Your answer', 'Sagot mo', 'Jawabanmu', 'Bạn chọn', 'คำตอบของคุณ'],
    key: ['正確答案', 'Correct answer', 'Tamang sagot', 'Jawaban benar', 'Đáp án đúng', 'คำตอบที่ถูก'],
    none: ['未答', 'Not answered', 'Walang sagot', 'Tidak dijawab', 'Chưa trả lời', 'ไม่ได้ตอบ'],
    board: ['排行榜', 'Leaderboard', 'Leaderboard', 'Papan peringkat', 'Bảng xếp hạng', 'ตารางอันดับ'],
    rank: ['你目前是第 <b>{r}</b> 名（共 {n} 人）', 'You are <b>#{r}</b> of {n}', 'Pang-<b>{r}</b> ka sa {n}', 'Kamu peringkat <b>{r}</b> dari {n}', 'Bạn đang hạng <b>{r}</b> trên {n} người', 'คุณอยู่อันดับ <b>{r}</b> จาก {n} คน'],
    cols: ['名次|暱稱|分數|用時', 'Rank|Nickname|Score|Time', 'Ranggo|Palayaw|Iskor|Oras', 'Peringkat|Nama|Nilai|Waktu', 'Hạng|Biệt danh|Điểm|Thời gian', 'อันดับ|ชื่อเล่น|คะแนน|เวลา'],
    empty: ['還沒有人交卷，搶第一個！', 'No one has finished yet. Be the first!', 'Wala pang nakatapos. Mauna ka na!', 'Belum ada yang selesai. Jadilah yang pertama!', 'Chưa có ai nộp bài. Hãy là người đầu tiên!', 'ยังไม่มีใครส่ง มาเป็นคนแรกกัน!'],
    go: ['✍️ 我要挑戰', '✍️ Take the challenge', '✍️ Sumali sa hamon', '✍️ Ikut tantangan', '✍️ Nhận thách đấu', '✍️ รับคำท้า'],
    again: ['🔁 再挑戰一次', '🔁 Try again', '🔁 Subukan muli', '🔁 Coba lagi', '🔁 Thử lại', '🔁 ลองอีกครั้ง'],
    brag: ['📤 分享成績、挑戰同學', '📤 Share my score', '📤 Ibahagi ang iskor ko', '📤 Bagikan nilaiku', '📤 Chia sẻ điểm của tôi', '📤 แชร์คะแนนของฉัน'],
    load: ['考卷載入中…', 'Loading the exam…', 'Nilo-load ang exam…', 'Memuat ujian…', 'Đang tải đề thi…', 'กำลังโหลดข้อสอบ…'],
    fail: ['打不開考卷', 'Could not open the exam', 'Hindi mabuksan ang exam', 'Ujian tidak bisa dibuka', 'Không mở được đề thi', 'เปิดข้อสอบไม่ได้'],
    more: ['想考前多練幾題？', 'Want more practice?', 'Gusto mo pa bang magsanay?', 'Mau latihan lagi?', 'Muốn luyện thêm?', 'อยากฝึกเพิ่มไหม?'],
  };
  const T = (k, v) => { let s = TXT[k][X.LG.indexOf(X.lang()) + 1] || TXT[k][0]; if (v) s = s.replace(/\{(\w+)\}/g, (m, n) => (v[n] != null ? v[n] : m)); return s; };

  /* ---------- 共用小工具 ---------- */
  const base = () => (window.Capacitor || /github\.io$/.test(location.hostname) ? 'https://o4444.github.io/pingan/' + C.P + '/' : location.origin + location.pathname.replace(/index\.html$/, ''));
  const api = () => (ls('pe_grade_api') || API).trim().replace(/\/+$/, '');
  const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const pass = () => (C.social.pass || 60);
  const abc = (a) => String(a || '').split('').map((n) => NUM[n - 1]).join('');
  const shown = (it) => X.view(it, true); // 選項順序固定
  const key = (it) => shown(it).o.map((x, j) => (x.ok ? j + 1 : '')).join('');
  const mt = (it, q) => it.multi && !/複選/.test(q); // 題目自己寫了（複選）就不再標一次
  const xid = (id) => { const n = parseInt(id.slice(1), 36), a = Math.floor(n / 10000); return String.fromCharCode(97 + Math.floor(a / 46656)) + (a % 46656).toString(36).padStart(3, '0') + '-' + (n % 10000); };
  const byX = () => { const m = {}; X.items().forEach((it) => { m[xid(it.id)] = it; }); return m; };
  const dev = () => { let d = ls('oshb_dev'); if (!d) { d = 'd' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); try { localStorage.setItem('oshb_dev', d); } catch (e) { } } return d; }; // 和職安乙級共用同一個裝置代號，額度才會合計
  const today = () => new Date().toLocaleDateString('sv');
  const used = () => { const o = lsJ('oshb_txb', {}); return o.d === today() ? o.n || 0 : 0; };
  const use = (n) => { try { localStorage.setItem('oshb_txb', JSON.stringify({ d: today(), n })); } catch (e) { } };
  async function call(path, body) {
    let r; try { r = await fetch(api() + path, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch (e) { throw new Error('連不上伺服器，請檢查網路；公司或學校網路可能會擋，可以改用手機網路再試。'); }
    const j = await r.json().catch(() => ({})); if (!j.ok && !j.limit) throw Object.assign(new Error(j.why || j.detail || '伺服器忙線中（' + r.status + '），請稍後再試'), { code: r.status }); return j;
  }
  function qrLib() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    return new Promise((ok, ng) => { const s = document.createElement('script'); s.src = '../oshb/qrcode.js?v=1'; s.onload = () => (window.qrcode ? ok(window.qrcode) : ng()); s.onerror = ng; document.head.appendChild(s); });
  }
  const qr = (Q, url) => { const q = Q(0, 'M'); q.addData(url); q.make(); return q; };
  function copy(v, btn) {
    const done = () => { if (btn) { const t = btn.textContent; btn.textContent = '✅ 已複製'; setTimeout(() => { btn.textContent = t; }, 1500); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(done, () => prompt('請長按複製：', v)); else prompt('請長按複製：', v);
  }
  function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }

  /* ===================== 📤 考考朋友：單題圖卡 ===================== */
  const btn = (id) => `<button class="btn ghost ttfav" onclick="TTSoc.share('${id}')">${T('share')}</button>`;
  /* 斷行：中文逐字（數字、英文不拆開）；其他語言照單字。句尾標點不放到下一行開頭 */
  function wrap(g, t, w) {
    const tk = zh() ? t.match(/[A-Za-z0-9.,%/\-~²³µμ°℃]+|[\s\S]/g) || [] : window.Intl && Intl.Segmenter ? [...new Intl.Segmenter(X.lang(), { granularity: 'word' }).segment(t)].map((x) => x.segment) : t.split(/(?<=\s)/);
    const out = []; let l = '';
    const put = (s) => { if (l && !/^[，。、；：？！）」』》,.;:?!)%]/.test(s) && g.measureText(l + s).width > w) { out.push(l.trimEnd()); l = s.trimStart(); } else l += s; };
    tk.forEach((s) => (g.measureText(s).width > w ? [...s].forEach(put) : put(s))); if (l.trim()) out.push(l); return out;
  }
  async function draw(it) {
    const W = 1080, H = 1350, BAND = 300, cs = getComputedStyle(document.documentElement), col = (k, d) => cs.getPropertyValue(k).trim() || d, ink = col('--ink', '#14213d'), hi = col('--hi', '#f2b705'), ff = getComputedStyle(document.body).fontFamily || 'sans-serif';
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), v = shown(it), F = (s, b) => `${b ? '700 ' : ''}${s}px ${ff}`;
    try { await document.fonts.load(F(40, 1), v.q); } catch (e) { }
    const fit = (t, x, y, s, w, b, color) => { do { g.font = F(s, b); s -= 2; } while (g.measureText(t).width > w && s > 20); g.fillStyle = color; g.fillText(t, x, y); };
    const box = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); };
    g.textBaseline = 'alphabetic'; g.fillStyle = ink; g.fillRect(0, 0, W, H); g.fillStyle = hi; g.fillRect(0, 0, W, 16);
    fit('📚 陪考小家教・' + C.name, 60, 98, 40, 960, 1, '#fff');
    fit(T('can') + (mt(it, v.q) ? `（${T('multi')}）` : ''), 60, 176, 48, 960, 1, hi);
    // 題目＋選項：從大字往下找，直到放得進中間這一塊
    const top = 216, room = H - BAND - 36 - top; let s = 56, L;
    for (; ; s -= 2) {
      g.font = F(s, 1); const q = wrap(g, X.txt(v.q), 945); const os = Math.max(24, s - 8); g.font = F(os); const o = v.o.map((x) => wrap(g, X.txt(x.t), 820));
      L = { q, o, os, qh: q.length * s * 1.4, oh: o.map((a) => a.length * os * 1.35 + 34) }; L.h = L.qh + 26 + L.oh.reduce((a, b) => a + b + 14, 0); if (L.h <= room || s <= 26) break;
    }
    let y = top + Math.max(0, (room - L.h) / 2.4); g.fillStyle = '#fff'; g.font = F(s, 1); L.q.forEach((l) => { g.fillText(l, 60, y + s); y += s * 1.4; }); y += 26;
    L.o.forEach((a, i) => { g.fillStyle = 'rgba(255,255,255,.11)'; box(60, y, 960, L.oh[i], 20); g.fillStyle = hi; g.font = F(L.os, 1); g.fillText(NUM[i], 90, y + 17 + L.os); g.fillStyle = '#fff'; g.font = F(L.os); a.forEach((l, k) => g.fillText(l, 150, y + 17 + L.os + k * L.os * 1.35)); y += L.oh[i] + 14; });
    g.fillStyle = hi; g.fillRect(0, H - BAND, W, BAND);
    const url = base() + '?q=' + it.id; let has = true;
    try { const q = qr(await qrLib(), url), n = q.getModuleCount(), u = Math.floor(256 / (n + 4)), sz = u * (n + 4), x0 = W - 44 - sz, y0 = H - BAND + (BAND - sz) / 2; g.fillStyle = '#fff'; g.fillRect(x0, y0, sz, sz); g.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(x0 + (k + 2) * u, y0 + (r + 2) * u, u, u); } catch (e) { has = false; }
    fit(has ? T('scan') + ' 👉' : '搜尋「陪考小家教」看答案', 60, H - BAND + 130, 54, 690, 1, ink); fit('o4444.github.io/pingan/' + C.P, 60, H - BAND + 200, 34, 690, 0, ink);
    return { c, url };
  }
  async function share(id) {
    const it = X.items().find((x) => x.id === id); if (!it) return; X.ev('share-q', '考考朋友圖卡');
    const { c, url } = await draw(it), blob = await new Promise((ok) => c.toBlob(ok, 'image/png')), file = new File([blob], '陪考小家教_考你一題.png', { type: 'image/png' });
    let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { }
    CARD = { blob, file, url, text: `${T('can')}${C.name}：` }; close();
    const d = document.createElement('div'); d.id = 'ttxcard'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '考考朋友圖卡');
    d.innerHTML = `<div class="ttxbox"><img src="${c.toDataURL('image/png')}" alt="題目圖卡：${E(X.txt(shown(it).q))}"><p>${can ? '圖上沒有答案，朋友掃碼就能作答、看解析。' : '長按圖片可以儲存或傳送。圖上沒有答案，朋友掃碼就能作答、看解析。'}</p><div class="row">${can ? '<button class="btn yel" onclick="TTSoc.send()">📤 傳給朋友</button>' : ''}<button class="btn" onclick="TTSoc.savePic()">⬇️ 存圖片</button><button class="btn" onclick="TTSoc.link(this)">📋 複製題目連結</button><button class="btn ghost" onclick="TTSoc.close()">關閉</button></div></div>`;
    d.onclick = (e) => { if (e.target === d) close(); }; document.body.appendChild(d); const b = d.querySelector('button'); if (b) b.focus();
  }
  function close() { const d = $id('ttxcard'); if (d) d.remove(); }
  const send = () => navigator.share({ files: [CARD.file], text: CARD.text + CARD.url }).then(() => { X.ev('share-q-send', '考考朋友圖卡送出'); close(); }, () => { });

  /* ===================== 🏆 出考卷（老師隨堂測驗／同學互相挑戰） ===================== */
  const mine = () => X.get('tex', {});
  const names = () => [C.social.short || C.name, '隨堂測驗', '挑戰賽'];
  const mode = () => (document.querySelector('input[name=ttxm]:checked') || {}).value === 'b';
  function home() {
    X.leave(); setNav(''); X.ev('exam-open', '出考卷首頁');
    const L = X.here(), by = {}, f = X.get('fav', {}), nf = X.items().filter((x) => f[x.id]).length, my = Object.entries(mine()).sort((a, b) => b[1].t - a[1].t), multi = L.some((x) => x.multi), out = !X.pro() && used() >= FREE, N = names();
    L.forEach((x) => { by[x.unit] = (by[x.unit] || 0) + 1; });
    app(`<div class="panel"><h1 style="margin-top:0">📝 出考卷：老師隨堂考・同學互相挑戰</h1><p class="sub">從「${E(C.name)}」觀念題組一份考卷，產生連結和 QR Code。用手機掃碼就能作答（免登入、免安裝），交卷自動計分。</p>
    <fieldset class="ttxf"><legend>用途</legend><label class="ttxr"><input type="radio" name="ttxm" value="t" checked onchange="TTSoc.mode()"><span>👩‍🏫 <b>老師隨堂測驗</b><small>只有出卷人看得到全班成績</small></span></label><label class="ttxr"><input type="radio" name="ttxm" value="b" onchange="TTSoc.mode()"><span>🏆 <b>同學互相挑戰</b><small>交卷後公開排行榜，比誰考得好。${X.pro() ? '' : `免費每天出 ${FREE} 份（全系列小家教合計），方案會員不限${out ? '；<b>今天的已經用完</b>' : ''}。`}作答不限次數</small></span></label></fieldset>
    <label class="ttxf">考卷名稱<input id="ttxt" maxlength="40" value="${E(N[0] + N[1])}"></label>
    <fieldset class="ttxf"><legend>題目範圍</legend><div class="ttxc">${Object.entries(by).map(([k, n]) => `<label><input type="checkbox" class="ttxu" value="${k}" checked>${UNITS[k].icon} ${E(UNITS[k].name)}（${n}）</label>`).join('')}<label><input type="checkbox" id="ttxfav" ${nf ? '' : 'disabled'}>⭐ 只用我的收藏（${nf}）</label></div>${C.units ? '<small>這裡只列目前選的證照；要換證照，請回首頁上方切換。</small>' : ''}</fieldset>
    <label class="ttxf">題數<select id="ttxn">${[10, 20, 30, 50].filter((n, i) => !i || n <= L.length).map((n) => `<option ${n === 20 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <div class="ttxc">${multi ? '<label><input type="checkbox" id="ttxmu" checked>含複選題</label>' : ''}<label><input type="checkbox" id="ttxs" checked>交卷後可以看正確答案</label></div>
    <div class="row"><button class="btn pri" onclick="TTSoc.preview()">下一步：預覽題目 ▶</button><button class="btn ghost" onclick="go('home')">${X.T('home')}</button></div>
    ${my.length ? `<h2>我出過的考卷</h2>${my.map(([id, e]) => `<div class="ttrow"><div><b>${e.board ? '🏆 ' : ''}${E(e.title)}</b><small>${e.n} 題・${new Date(e.t).toLocaleDateString('zh-TW')}</small></div><div><button class="btn" onclick="TTSoc.qr('${id}')">QR</button>${e.board ? `<button class="btn" onclick="TTSoc.board('${id}')">排行</button>` : ''}<button class="btn" onclick="TTSoc.result('${id}','${e.key}')">成績</button></div></div>`).join('')}` : ''}
    <p class="ttxs">${E(C.social.note || '題目是作者自編練習題，不是官方題庫。')}考卷保存 180 天，每份最多 500 人交卷。成績只有這台裝置看得到（登入 Google 會同步到你的其他裝置）。</p></div>` + foot());
  }
  function onMode() { const t = $id('ttxt'), N = names(); if (t.value === N[0] + N[1] || t.value === N[0] + N[2]) t.value = N[0] + N[mode() ? 2 : 1]; }
  function preview() {
    const board = mode(), us = [...document.querySelectorAll('.ttxu:checked')].map((e) => e.value), fv = $id('ttxfav').checked, mu = $id('ttxmu'), f = X.get('fav', {}), N = names();
    if (board && !X.pro() && used() >= FREE) return limit();
    const P = (fv ? X.items().filter((x) => f[x.id]) : X.here().filter((x) => us.includes(x.unit))).filter((x) => !x.multi || !mu || mu.checked);
    if (!P.length) return alert('請至少選一個題目範圍');
    MK = { title: ($id('ttxt').value || '').trim().slice(0, 40) || N[0] + N[board ? 2 : 1], show: $id('ttxs').checked, board, pool: P, list: X.shuf(P).slice(0, +$id('ttxn').value) }; list();
  }
  function list(keep) {
    const y = scrollY, w = MK.pool.length > MK.list.length;
    app(`<div class="panel"><h1 style="margin-top:0">預覽：${E(MK.title)}</h1><p class="sub">共 ${MK.list.length} 題。${w ? '不想要的題目按「換一題」。' : '這個範圍的題目全部用上了。'}</p>
    ${MK.list.map((it, i) => `<div class="ttxq"><b>${i + 1}.</b><span>${mt(it, shown(it).q) ? '【複選】' : ''}${shown(it).q}<small>答案 ${shown(it).o.map((x, j) => (x.ok ? `(${NUM[j]}) ${x.t}` : '')).filter(Boolean).join('、')}</small></span>${w ? `<button class="btn ghost" onclick="TTSoc.swap(${i})">換一題</button>` : ''}</div>`).join('')}
    <div class="row"><button class="btn pri" onclick="TTSoc.create(this)">✅ 建立考卷並產生 QR Code</button><button class="btn ghost" onclick="TTSoc.home()">◀ 回上一步</button></div></div>`); if (keep) scrollTo(0, y);
  }
  function swap(i) { const have = new Set(MK.list), c = MK.pool.filter((x) => !have.has(x)); if (!c.length) return; MK.list[i] = c[Math.floor(Math.random() * c.length)]; list(true); }
  function limit() {
    X.leave(); X.ev('exam-limit', '同學挑戰卷免費額度用完');
    app(X.pro() ? `<div class="panel"><h1 style="margin-top:0">🔄 會員資料要同步一下</h1><p>這台裝置顯示已開通，但會員憑證過期或還沒同步，所以先算免費額度。請到「學習紀錄」用 Google 登入同步一次，就能不限份數出挑戰卷。</p><div class="row"><button class="btn yel" onclick="go('rec')">到學習紀錄同步</button><button class="btn" onclick="TTSoc.home()">回出卷頁</button></div></div>`
      : `<div class="panel"><h1 style="margin-top:0">🏆 今天的免費挑戰卷用完了</h1><p>免費每天可以出 <b>${FREE} 份</b>同學挑戰卷（全系列小家教合計），明天再來出一份；同學來作答、看排行榜不受限制。</p><p>想每天出很多份、天天跟同學比？<b>方案會員不限份數</b>。老師隨堂測驗也不受限制。</p><div class="row"><button class="btn yel" onclick="TTSoc.unlock()">🔓 開通方案</button><button class="btn" onclick="TTSoc.home()">回出卷頁</button><button class="btn ghost" onclick="go('home')">${X.T('home')}</button></div></div>`);
  }
  async function create(b) {
    b.disabled = true; b.textContent = '建立中…';
    try {
      const j = await call('/exam', { title: MK.title, ids: MK.list.map((x) => xid(x.id)), ans: MK.list.map(key), show: MK.show, board: MK.board, site: C.P, dev: dev(), tok: ls('pe_tok') });
      if (j.limit) { use(FREE); return limit(); }
      if (MK.board && !X.pro()) use(used() + 1);
      const m = mine(); m[j.id] = { key: j.key, title: MK.title, n: MK.list.length, t: Date.now(), board: MK.board };
      Object.keys(m).sort((x, y) => m[y].t - m[x].t).slice(50).forEach((k) => delete m[k]); X.put('tex', m);
      X.ev(MK.board ? 'exam-create-board' : 'exam-create', MK.board ? '建立同學挑戰卷' : '老師建立考卷'); showQr(j.id);
    } catch (e) { alert(e.message || e); b.disabled = false; b.textContent = '✅ 建立考卷並產生 QR Code'; }
  }
  function showQr(id) {
    X.leave(); setNav(''); const e = mine()[id] || { title: '考卷' }, url = base() + '?ex=' + id;
    app(`<div class="panel"><h1 style="margin-top:0">${e.board ? '🏆 挑戰卷建立好了，找同學來比！' : '📱 請學生掃描作答'}</h1><div class="ttxqr" id="ttxqr"><b>${E(e.title)}</b><div id="ttxqc">QR Code 產生中…</div><span>${E(url)}</span><small>${e.board ? '掃碼→填暱稱→作答→交卷後看排行榜' : '掃碼→填姓名或座號→作答→交卷自動計分'}</small></div>
    ${e.board ? `<div class="row"><button class="btn yel" onclick="TTSoc.take('${id}')">✍️ 我也來考</button><button class="btn pri" onclick="TTSoc.invite('${id}',this)">📤 分享給同學</button><button class="btn" onclick="TTSoc.board('${id}')">🏆 排行榜</button></div>` : ''}
    <div class="row"><button class="btn ${e.board ? '' : 'pri'}" onclick="TTSoc.copyEx('${id}',this)">📋 複製作答連結</button><button class="btn" onclick="TTSoc.full()">📺 全螢幕投影</button>${e.key ? `<button class="btn" onclick="TTSoc.result('${id}','${e.key}')">📊 看成績</button>` : ''}</div>
    <div class="row"><button class="btn ghost" onclick="TTSoc.home()">◀ 回出卷首頁</button></div></div>`);
    qrLib().then((Q) => { const el = $id('ttxqc'); if (el) el.innerHTML = qr(Q, url).createSvgTag({ cellSize: 8, margin: 2, scalable: true }); }).catch(() => { const el = $id('ttxqc'); if (el) el.textContent = '（QR Code 載入失敗，請直接分享下方連結）'; });
  }
  function tell(text, url, b) { if (navigator.share) navigator.share({ title: C.name + '挑戰', text, url }).then(() => X.ev('exam-share', '分享挑戰卷'), () => { }); else { X.ev('exam-share', '分享挑戰卷'); copy(text + ' ' + url, b); } }

  /* ---------- 作答 ---------- */
  const sess = (v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(C.P + '_ttx')); v ? sessionStorage.setItem(C.P + '_ttx', JSON.stringify(v)) : sessionStorage.removeItem(C.P + '_ttx'); } catch (e) { } return null; };
  const stash = () => sess({ id: TX.id, title: TX.title, ans: TX.ans, i: TX.i, name: TX.name, t0: TX.t0 });
  const nAns = (a) => Object.values(a).filter(Boolean).length;
  const fail = (h, e, b) => app(`<div class="panel"><h1 style="margin-top:0">${h}</h1><p>${E(e.message || e)}</p><div class="row">${b || ''}<button class="btn" onclick="go('home')">${X.T('home')}</button></div></div>`);
  async function take(id) {
    X.leave(); setNav(''); app(`<div class="panel"><p>📝 ${T('load')}</p></div>`);
    try {
      const j = await call('/exam?id=' + id);
      if (j.site && j.site !== C.P && SITES.includes(j.site)) { location.replace('../' + j.site + '/?ex=' + id); return; }
      const M = byX(), L = j.ids.filter((x) => M[x]).map((x) => ({ x, it: M[x], v: shown(M[x]) })), lost = j.ids.length - L.length, old = sess();
      if (!L.length) throw new Error('這份考卷的題目已經更新，請出卷的人重新出一份。');
      TX = { id, title: j.title, board: !!j.board, L, ans: {}, i: 0, name: '', on: false }; const re = old && old.id === id && nAns(old.ans); if (re) Object.assign(TX, { old });
      app(`<div class="panel" id="ttxin"><h1 style="margin-top:0">📝 ${E(j.title)}</h1><p class="sub">${E(C.name)}・${T(L.some((y) => y.it.multi) ? 'info' : 'info1', { n: L.length })}</p>${lost ? `<p class="ttxn">⚠️ 這份考卷有 ${lost} 題後來改版，已經不能作答，會算成答錯。建議請出卷的人重新出一份。</p>` : ''}
      ${j.board ? `<p class="ttxn">🏆 ${T('pub')}</p>` : ''}<label class="ttxf">${T(j.board ? 'nick' : 'name')}<input id="ttxname" maxlength="20" autocomplete="off" value="${E((re && old.name) || X.get('texname', ''))}" placeholder="${zh() ? (j.board ? '例如：上榜小明' : '例如：王小明 或 12 號') : ''}"></label>
      <div class="row">${re ? `<button class="btn yel" onclick="TTSoc.resume()">✍️ ${T('cont', { n: re })}</button>` : ''}<button class="btn pri" onclick="startTtExam()">${T(re ? 'again' : 'begin')}</button>${j.board ? `<button class="btn" onclick="TTSoc.board('${id}')">🏆 ${T('board')}</button>` : ''}</div>${j.board ? '' : `<p class="ttxs">${T('priv')}</p>`}</div>`);
      X.ev('exam-take', '開啟考卷');
    } catch (e) { const o = sess(); if (e.code === 404 && o && o.id === id) sess(null); fail('😢 ' + T('fail'), e, `<button class="btn pri" onclick="TTSoc.take('${id}')">🔄 重新載入</button>`); }
  }
  // 名稱用 start 開頭：track.js 會自動算「開始練習」
  function begin() {
    const n = ($id('ttxname').value || '').trim().slice(0, 20); if (!n) { alert(T('need')); $id('ttxname').focus(); return; }
    X.put('texname', n); Object.assign(TX, { name: n, t0: Date.now(), ans: {}, i: 0, on: true }); q();
  }
  function resume() { const n = ($id('ttxname').value || '').trim().slice(0, 20) || TX.old.name; Object.assign(TX, { name: n, t0: TX.old.t0, ans: TX.old.ans, i: Math.min(TX.old.i, TX.L.length - 1), on: true }); q(); }
  const clock = () => { const e = $id('ttxclk'); if (!e || !TX) { clearInterval(tick); return; } e.textContent = '⏱ ' + mmss(Math.round((Date.now() - TX.t0) / 1000)); };
  function q() {
    stash(); const N = TX.L.length, { x, it, v } = TX.L[TX.i], p = TX.ans[x] || '', d = nAns(TX.ans);
    app(`<div class="prog"><i style="width:${Math.round(d / N * 100)}%"></i></div><div class="panel" id="ttxq"><div class="badges"><span class="bd lv">${E(TX.title)}</span><span class="bd">${TX.i + 1} / ${N}</span><span class="bd"${it.multi ? ' style="background:var(--hi2)"' : ''}>${T(it.multi ? 'multi' : 'one')}</span><span class="bd">${T('did')} ${d}</span><span class="bd" id="ttxclk"></span></div>
    <div class="stem">${v.q}</div><div class="opts">${v.o.map((o, j) => { const on = p.includes(j + 1); return `<button class="opt${on ? ' ttsel' : ''}" aria-pressed="${on}" onclick="TTSoc.pick(${j + 1})"><span class="k">${NUM[j]}</span><span>${o.t}</span></button>`; }).join('')}</div>
    <div class="row"><button class="btn" onclick="TTSoc.move(-1)" ${TX.i ? '' : 'disabled'}>${X.T('prev')}</button>${TX.i < N - 1 ? `<button class="btn pri" onclick="TTSoc.move(1)">${X.T('next')}</button>` : ''}<button class="btn yel" onclick="TTSoc.submit()">${T('submit')}</button></div>
    <details class="ttnote" ${TX.open ? 'open' : ''} ontoggle="TTSoc.grid(this.open)"><summary>${T('all')}</summary><div class="ttxg">${TX.L.map((y, j) => `<button class="${TX.ans[y.x] ? 'on' : ''}${j === TX.i ? ' cur' : ''}" onclick="TTSoc.jump(${j})">${j + 1}</button>`).join('')}</div></details></div>`);
    clock(); clearInterval(tick); tick = setInterval(clock, 1000);
  }
  function pick(n) {
    const { x, it } = TX.L[TX.i], c = TX.ans[x] || ''; n = String(n);
    TX.ans[x] = it.multi ? (c.includes(n) ? c.replace(n, '') : (c + n).split('').sort().join('')) : n;
    if (!it.multi && TX.i < TX.L.length - 1) TX.i++; q();
  }
  const jump = (i) => { TX.i = Math.max(0, Math.min(TX.L.length - 1, i)); q(); };
  async function submit() {
    const un = TX.L.length - TX.L.filter((y) => TX.ans[y.x]).length; if (!confirm(un ? T('left', { n: un }) : T('sure'))) return;
    const Z = TX; app(`<div class="panel"><p>📤 ${T('submit')}…</p></div>`);
    let j; try { j = await call('/exam-submit', { id: Z.id, name: Z.name, picks: Z.ans, sec: Math.round((Date.now() - Z.t0) / 1000) }); }
    catch (e) { alert((e.message || e) + '\n答案還在，請確認網路後再按一次「' + T('submit') + '」。'); TX = Z; q(); return; }
    sess(null); TX = null; const res = j.res || {}, W = Z.L.filter((y) => !res[y.x]), url = base() + '?ex=' + Z.id;
    Z.L.forEach((y) => { const a = Z.ans[y.x]; if (!a) return; const w = y.v.o.find((o, k) => !o.ok && a.includes(k + 1)); X.log(y.it, !!res[y.x], res[y.x] ? undefined : (w && w.type) || C.miss); }); // 學習紀錄、今日該複習、及格預測一起更新
    if (window.ttExamDone) ttExamDone(); X.ev('exam-submit', '考卷交卷');
    const say = zh() ? `我在「${Z.title}」拿到 ${j.score} 分${j.board ? `（第 ${j.board.rank} 名）` : ''}，你來挑戰！` : `${Z.title}: ${j.score} ${T('pts')}!`; CARD = { say, url };
    app(`<div class="panel"><h1 style="margin-top:0">${T('sent')}</h1><div class="stat"><div><b style="color:var(--${j.score >= pass() ? 'ok' : 'ng'})">${j.score}</b><small>${T('pts')}</small></div><div><b>${j.right}/${j.n}</b><small>${T('right')}</small></div></div>
    ${j.board ? table(j.board.top, Z.name, j.board) + `<div class="row"><button class="btn yel" onclick="TTSoc.brag(this)">${T('brag')}</button><button class="btn" onclick="TTSoc.take('${Z.id}')">${T('again')}</button></div>` : zh() ? `<p>${E(Z.name)}，成績已送給老師。${j.ans ? '' : '老師設定交卷後不公布答案。'}</p>` : ''}
    ${j.ans && W.length ? `<h2>${T('miss', { n: W.length })}</h2>${W.map((y) => `<details class="rv"><summary>${mt(y.it, y.v.q) ? `【${T('multi')}】` : ''}${y.v.q}</summary><p>${T('yours')}：${abc(Z.ans[y.x]) || T('none')}　${T('key')}：<b>${abc(j.ans[y.x])}</b></p><ol type="A" style="padding-left:24px">${y.v.o.map((o) => `<li${o.ok ? ' style="color:var(--ok);font-weight:700"' : ''}>${o.t}</li>`).join('')}</ol><p>${y.v.ex}</p></details>`).join('')}` : ''}
    <div class="ttxm"><b>${T('more')}</b>${zh() && W.length ? '<p>答錯的題目已排進「今日該複習」，明天會再出現。</p>' : ''}<div class="row"><button class="btn yel" onclick="TT.bank()">📚 ${X.T('bank')}</button><button class="btn" onclick="go('home')">${X.T('home')}</button></div></div></div>` + foot());
  }

  /* ---------- 排行榜、成績 ---------- */
  function table(top, me, b) {
    const c = T('cols').split('|');
    return `${b && b.rank ? `<p class="ttxn" style="font-size:17px">🏆 ${T('rank', { r: b.rank, n: b.players })}${b.best != null ? `・${b.best} ${T('pts')}` : ''}</p>` : ''}<table class="ttxb"><tr>${c.map((x) => `<th>${x}</th>`).join('')}</tr>${(top || []).map((x, i) => `<tr${x.name === me ? ' class="me"' : ''}><td>${['🥇', '🥈', '🥉'][i] || i + 1}</td><td>${E(x.name)}</td><td>${x.score}</td><td>${x.sec ? mmss(x.sec) : '—'}</td></tr>`).join('') || `<tr><td colspan="4">${T('empty')}</td></tr>`}</table>`;
  }
  async function board(id) {
    X.leave(); setNav(''); app(`<div class="panel"><p>🏆 ${T('board')}…</p></div>`);
    try {
      const j = await call('/exam-board?id=' + id); X.ev('exam-board', '看挑戰排行榜');
      app(`<div class="panel"><h1 style="margin-top:0">🏆 ${E(j.title)}</h1>${zh() ? `<p class="sub">${j.n} 題・${j.players} 人挑戰過。同分比誰快，每個暱稱只算最好的一次。</p>` : ''}${table(j.top, X.get('texname', ''))}<div class="row"><button class="btn yel" onclick="TTSoc.take('${id}')">${T('go')}</button><button class="btn" onclick="TTSoc.board('${id}')">🔄</button><button class="btn ghost" onclick="go('home')">${X.T('home')}</button></div></div>`);
    } catch (e) { fail('讀取失敗', e, `<button class="btn pri" onclick="TTSoc.board('${id}')">🔄 重新載入</button>`); }
  }
  async function result(id, k) {
    X.leave(); setNav(''); app('<div class="panel"><p>📊 成績讀取中…</p></div>');
    try {
      const j = await call('/exam-result?id=' + id + '&key=' + k), M = byX(), S = (j.subs || []).slice().sort((a, b) => b.score - a.score), n = S.length, miss = {}; X.ev('exam-result', '看考卷成績');
      S.forEach((s) => (s.wrong || []).forEach((x) => { miss[x] = (miss[x] || 0) + 1; }));
      const top = Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 10), stat = (b, s) => `<div><b>${b}</b><small>${s}</small></div>`;
      CSV = { name: j.title, rows: [['姓名或座號', '分數', '答對', '題數', '用時（秒）', '交卷時間']].concat(S.map((s) => [s.name, s.score, s.ok, s.n, s.sec || '', new Date(s.at).toLocaleString('zh-TW')])), link: base() + '?exr=' + id + '.' + k };
      app(`<div class="panel"><h1 style="margin-top:0">📊 ${E(j.title)}</h1><p class="sub">${j.ids.length} 題・建立於 ${new Date(j.t).toLocaleDateString('zh-TW')}</p><div class="stat">${stat(n, '交卷人數')}${stat(n ? Math.round(S.reduce((a, s) => a + s.score, 0) / n) : 0, '平均分數')}${stat((n ? Math.round(S.filter((s) => s.score >= pass()).length / n * 100) : 0) + '%', `及格率（${pass()} 分）`)}</div>
      <div class="row"><button class="btn" onclick="TTSoc.result('${id}','${k}')">🔄 重新整理</button><button class="btn" onclick="TTSoc.qr('${id}')">📱 顯示 QR</button>${n ? '<button class="btn" onclick="TTSoc.csv()">⬇️ 下載成績 CSV</button>' : ''}</div>
      ${n ? `<h2>成績（高到低）</h2><table class="ttxb"><tr><th>姓名或座號</th><th>分數</th><th>答對</th><th>交卷</th></tr>${S.map((s) => `<tr><td>${E(s.name)}</td><td><b style="color:var(--${s.score >= pass() ? 'ok' : 'ng'})">${s.score}</b></td><td>${s.ok}/${s.n}</td><td>${new Date(s.at).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })}</td></tr>`).join('')}</table>` : '<p>還沒有人交卷。請大家掃 QR Code 作答，交卷後按「重新整理」。</p>'}
      ${top.length ? `<h2>最多人答錯的題目</h2>${top.map(([x, c]) => { const it = M[x], v = it && shown(it); return `<details class="rv"><summary><b>${Math.round(c / n * 100)}% 答錯</b>（${c} 人）${v ? v.q : '這一題後來改版了'}</summary>${v ? `<ol type="A" style="padding-left:24px">${v.o.map((o) => `<li${o.ok ? ' style="color:var(--ok);font-weight:700"' : ''}>${o.t}</li>`).join('')}</ol><p>${v.ex}</p>` : ''}</details>`; }).join('')}` : ''}
      <div class="row"><button class="btn ghost" onclick="TTSoc.home()">◀ 回出卷首頁</button><button class="btn ghost" onclick="TTSoc.copyRes(this)">🔑 複製成績連結</button></div><p class="ttxs">成績連結給自己換裝置看用，有連結的人就看得到全部成績，請不要傳給學生。</p></div>`);
    } catch (e) { fail('讀取失敗', e, `<button class="btn pri" onclick="TTSoc.result('${id}','${k}')">🔄 重新載入</button>`); }
  }
  // 名字是別人填的：= + - @ 開頭會被試算表當成公式，前面補一個單引號
  function csv() { const s = '\ufeff' + CSV.rows.map((r) => r.map((v) => '"' + String(v).replace(/^[=+\-@\t]/, "'$&").replace(/"/g, '""') + '"').join(',')).join('\r\n'); save(new Blob([s], { type: 'text/csv;charset=utf-8' }), (CSV.name || '成績').replace(/[\\/:*?"<>|]/g, '_') + '.csv'); }

  /* ---------- 接上首頁、網址 ---------- */
  function head() { // 首頁深色卡片最上面：沒交的考卷
    if (routed) { document.body.classList.remove('exam'); if (/[?&](ex|exr|q)=/.test(location.search) || location.hash === '#exam') history.replaceState(null, '', location.pathname); }
    const o = sess(), n = o && nAns(o.ans); return n ? `<button class="ttdue" onclick="TTSoc.take('${E(o.id)}')">📝 <b>${T('undone')}</b><small>${E(o.title)}・${T('did')} ${n}</small></button>` : '';
  }
  function route() {
    routed = true; const p = new URLSearchParams(location.search), ex = p.get('ex') || '', r = (p.get('exr') || '').match(/^([a-z0-9]{8})\.([a-f0-9]{16})$/), it = p.get('q') && X.items().find((x) => x.id === p.get('q'));
    const quiet = () => document.body.classList.add('exam'); // sync.js 看到 exam 就不跳首次導覽，免得蓋住考卷；回首頁時拿掉
    if (/^[a-z0-9]{8}$/.test(ex)) { quiet(); take(ex); return true; }
    if (r) { quiet(); result(r[1], r[2]); return true; }
    if (it) { quiet(); X.ev('q-in', '朋友分享的題目'); X.open([it], T('friend'), { fix: true, recite: false }); return true; }
    if (location.hash === '#exam') { home(); return true; }
    return false;
  }
  function init(x) {
    X = x; C = X.C; window.startTtExam = begin; window.ttExamDone = () => { }; // track.js 會包住這兩個
    document.head.insertAdjacentHTML('beforeend', `<style>
.ttxf{display:block;border:0;margin:16px 0;padding:0;min-width:0;font-weight:700}.ttxf legend{padding:0}.ttxf small,.ttxs{color:var(--mute);font-size:13px;font-weight:400}.ttxf>input,.ttxf>select{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:11px;border:1px solid #aab3c5;border-radius:10px;font:inherit;font-weight:400;background:var(--card);color:inherit}
.ttxr{display:flex;gap:10px;align-items:flex-start;padding:12px;margin-top:8px;border:2px solid var(--line);border-radius:12px;font-weight:400;cursor:pointer}.ttxr:has(input:checked){border-color:var(--ink);background:var(--hi2)}.ttxr input{margin-top:6px}.ttxr small{display:block}
.ttxc{display:flex;flex-wrap:wrap;gap:2px 18px;margin-top:4px}.ttxc label{display:flex;gap:8px;align-items:center;min-height:40px;font-weight:400;cursor:pointer}.ttxf input[type=checkbox],.ttxc input,.ttxr input{width:20px;height:20px;flex:none}
.ttxq{display:flex;gap:8px;align-items:flex-start;padding:12px 0;border-bottom:1px solid var(--line)}.ttxq>span{flex:1;min-width:0}.ttxq small{display:block;margin-top:4px;color:var(--ok)}.ttxq .btn{padding:8px 10px;font-size:14px;white-space:nowrap}
.ttxqr{display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px;background:var(--card);color:#14213d;border:1px solid var(--line);border-radius:12px;text-align:center}.ttxqr b{font-size:20px}.ttxqr span{font-size:15px;word-break:break-all}.ttxqr svg{display:block;width:min(74vw,320px);height:auto}.ttxqr:fullscreen{justify-content:center}.ttxqr:fullscreen b{font-size:5vmin}.ttxqr:fullscreen span,.ttxqr:fullscreen small{font-size:3vmin}.ttxqr:fullscreen svg{width:min(66vh,90vw)}
.ttxn{margin:12px 0;padding:10px 14px;border-radius:10px;background:var(--hi2)}
.ttxg{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:6px;margin-top:8px}.ttxg button{min-height:44px;border:1px solid var(--line);border-radius:8px;background:#eceef3;color:var(--ink);font:inherit;font-size:15px;cursor:pointer}.ttxg button.on{background:var(--bluebg);border-color:var(--blue);font-weight:700}.ttxg button.cur{outline:3px solid var(--ink)}
.ttxb{width:100%;border-collapse:collapse}.ttxb th,.ttxb td{padding:9px 6px;border-bottom:1px solid var(--line);text-align:left;overflow-wrap:anywhere}.ttxb th{color:var(--mute);font-size:14px;white-space:nowrap}.row+h2,.ttxb+h2,p+h2{margin-top:24px}.ttxb .me{background:var(--hi2);font-weight:700}
.ttxm{margin-top:18px;padding:16px;border-radius:12px;background:var(--solid);color:#fff}.ttxm p{margin:6px 0 0}.ttxm .btn:not(.yel){background:#ffffff1a;border-color:#ffffff55;color:#fff}
#ttxcard{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(10,18,40,.72);overflow:auto}.ttxbox{width:100%;max-width:440px;margin:auto;padding:14px;border-radius:16px;background:var(--card);color:#14213d}.ttxbox img{display:block;width:auto;max-width:100%;max-height:62vh;margin:0 auto;border-radius:10px}.ttxbox p{margin:10px 0 0;font-size:14px;line-height:1.6}.ttxbox .btn{flex:1 1 40%}
</style>`);
    addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    if (window.setLang) { const s0 = window.setLang; window.setLang = function () { const on = $id('ttxq'), i = $id('ttxin'), r = s0.apply(this, arguments); if (TX && on) { TX.L.forEach((y) => { y.v = shown(y.it); }); setNav(''); q(); } else if (TX && i) take(TX.id); return r; }; } // 就服作答中換語言，留在原本那一題
  }
  return {
    init, T, btn, head, route, home, mode: onMode, preview, swap, create, qr: showQr, take, resume, pick, jump, submit, board, result, csv, share, close, send,
    move: (d) => jump(TX.i + d), grid: (o) => { if (TX) TX.open = o; },
    savePic: () => { X.ev('share-q-save', '考考朋友圖卡存圖'); save(CARD.blob, CARD.file.name); }, link: (b) => { X.ev('share-q-link', '考考朋友題目連結'); copy(CARD.text + CARD.url, b); },
    copyEx: (id, b) => copy(base() + '?ex=' + id, b), copyRes: (b) => copy(CSV.link, b), brag: (b) => tell(CARD.say, CARD.url, b), invite: (id, b) => tell(`我出了一份「${(mine()[id] || {}).title}」，來挑戰看誰分數高！`, base() + '?ex=' + id, b),
    full: () => { const e = $id('ttxqr'); if (e.requestFullscreen) e.requestFullscreen(); }, unlock: () => { X.ev('exam-unlock', '挑戰卷限制→開通'); location.href = '../oshb/#unlock-' + C.P + '-ex'; },
  };
})();
