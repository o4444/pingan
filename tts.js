/* 陪考小家教：朗讀保險（2026-12-24）
   1. 有些 App 內建的瀏覽器沒有朗讀功能（window.speechSynthesis 不存在），以前會讓行車模式永遠停在「準備中」、睡前故事打不開。
      這裡補一個不會出聲的替身，讓頁面能繼續跑，並用 PinganTTS.ok = false 告訴各頁「這裡不能念」。
   2. 有朗讀功能但手機沒出聲時，顯示「重新念／改用看的」按鈕。
   3. PinganTTS.none(el)：說明原因，並給「用 Chrome 開啟」按鈕。 */
(function () {
  const ua = navigator.userAgent || '', AND = /Android/i.test(ua), IOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const APP = /\bLine\//i.test(ua) ? 'LINE' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook' : /Instagram/i.test(ua) ? 'Instagram' : /MicroMessenger/i.test(ua) ? '微信' : /; wv\)/.test(ua) ? 'App' : '';
  const ok = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
  if (!ok) {
    const stub = { none: true, speaking: false, pending: false, paused: false, onvoiceschanged: null, getVoices: () => [], cancel() { }, pause() { }, resume() { }, addEventListener() { }, removeEventListener() { }, speak(u) { setTimeout(() => { try { u && u.onerror && u.onerror({ error: 'unsupported' }); } catch (e) { } }, 0); } };
    try { Object.defineProperty(window, 'speechSynthesis', { value: stub, configurable: true, writable: true }); } catch (e) { try { window.speechSynthesis = stub; } catch (x) { } }
    if (!window.SpeechSynthesisUtterance) window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  }
  const log = (p, t) => { try { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: p, title: t + ' ' + (location.pathname.split('/').slice(-2)[0] || '') + ' ' + (APP || (IOS ? 'ios' : AND ? 'android' : 'pc')), event: true }); } catch (e) { } };
  const page = () => location.origin + location.pathname;
  // 開到外部瀏覽器：LINE 用官方參數，其他 Android App 用 Chrome 連結
  const ext = () => APP === 'LINE' ? page() + '?openExternalBrowser=1' : `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(page())};end`;
  const box = 'margin:10px 0;padding:12px 14px;border-radius:12px;border:2px solid #b3261e;background:var(--ngbg);color:#3a1210;font-size:16px;line-height:1.65;text-align:left';
  const bt = 'display:inline-block;margin:6px 8px 2px 0;padding:11px 16px;border-radius:10px;border:0;font-size:16px;font-weight:700;text-decoration:none;cursor:pointer;';
  const P = window.PinganTTS = {
    ok, app: APP,
    html() {
      const where = APP && APP !== 'App' ? `你是在 ${APP} 裡面開這個網頁，` : APP ? '你是在其他 App 裡面開這個網頁，' : '';
      return `<div class="ptts" style="${box}"><b>🔇 這個瀏覽器不會念出聲音</b><br>${where}這裡沒有朗讀功能，行車模式不能用。請改用 <b>${IOS ? 'Safari' : 'Chrome'}</b> 開啟。<br>${AND ? `<a href="${ext()}" onclick="PinganTTS.go()" style="${bt}background:#14213d;color:#fff">用 Chrome 開啟</a>` : ''}<button type="button" onclick="PinganTTS.copy(this)" style="${bt}background:#f4b400;color:#14213d">複製網址</button><div style="font-size:14px;margin-top:6px">按了沒反應：複製網址，打開 ${IOS ? 'Safari' : 'Chrome'} 貼上。<br>已經贊助的人，換瀏覽器後用 Google 登入，或輸入贊助編號，就會一起解鎖。</div></div>`;
    },
    none(el) {
      if (typeof el === 'string') el = document.querySelector(el);
      if (!el) return; if (!el.querySelector('.ptts')) { el.innerHTML = P.html(); log('drive-tts-none', '沒有朗讀功能'); }
      return el;
    },
    // 按「開始」時用：顯示說明並捲到看得到的位置
    stop(el) { const e = P.none(el); if (e) try { e.scrollIntoView({ block: 'center' }); } catch (x) { } },
    go() { log('drive-tts-chrome', '改用 Chrome 開啟'); },
    copy(b) {
      const u = page(), done = () => { b.textContent = '✅ 已複製'; };
      const old = () => { const t = document.createElement('textarea'); t.value = u; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); let r = false; try { r = document.execCommand('copy'); } catch (e) { } t.remove(); if (r) done(); else prompt('請長按複製網址', u); };
      try { navigator.clipboard.writeText(u).then(done, old); } catch (e) { old(); }
    },
    help() {
      return '<ol style="margin:6px 0 0;padding-left:22px;font-size:14px">' + (IOS ? ['把側邊<b>靜音鍵</b>切回有聲', '按音量鍵調高<b>媒體音量</b>', '用 <b>Safari</b> 開啟再試']
        : AND ? ['按音量鍵調高<b>媒體音量</b>（不是鈴聲）', '關掉正在播放的影片或浮動小視窗', '手機設定搜尋「<b>文字轉語音</b>」，引擎選 Google，語言選中文（台灣）', '用 <b>Chrome</b> 開啟再試']
          : ['確認喇叭或耳機有聲音', '確認瀏覽器分頁沒有被設為靜音', '建議用 Chrome 或 Edge']).map(x => `<li>${x}</li>`).join('') + '</ol>';
    },
    // 行車模式念了但沒出聲：在狀態列下方放按鈕（手機要在按下的當下才准出聲）
    fix(show, er) {
      let b = document.getElementById('pttsfix'); const st = document.getElementById('dvst');
      if (!show) { if (b) b.remove(); return; }
      if (!st || b) return;
      st.insertAdjacentHTML('afterend', `<div id="pttsfix" style="${box}"><b>🔇 沒聽到聲音嗎？</b><br><button type="button" onclick="dvTtsTap('re')" style="${bt}background:#14213d;color:#fff">🔊 重新念</button><button type="button" onclick="dvTtsTap('mute')" style="${bt}background:#f4b400;color:#14213d">👀 改用看的</button><button type="button" onclick="dvTtsTap('fine')" style="${bt}background:var(--sub);color:#14213d">聽得到</button>${P.help()}</div>`);
      log('drive-tts-fail', '朗讀沒出聲 ' + (er || ''));
    }
  };
})();
