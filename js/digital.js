/* =============================================================
   白皮書數位專區（digital.html）— 前端互動
   導覽列、目前區塊高亮、三大關鍵密碼翻字卡、第 1 章騎機車出門、
   第 2 章冬天才是高峰（猜月份＋長條圖）、六都地圖（點選與動畫）、第 3 章知道≠做到（三拍＋卡片變木板）。
   主視覺的動態沿用 js/animations.js。
   ============================================================= */
(function () {
  'use strict';

  /* ---------- 六都資料 ----------
     門檻：臺師大研究團隊六都分析，一週平均氣溫（50 歲以上族群）。
     summary 是依白皮書內文整理的一句話結論，文字待案主確認。 */
  var CITIES = {
    taipei: {
      name: '台北市', type: 'traffic', typeName: '交通擴散型', temp: '16.6',
      summary: '全台交通樞紐，車流最密集；冬季無風濕冷的日子，汽機車排放容易堆積在城市裡。'
    },
    newtaipei: {
      name: '新北市', type: 'traffic', typeName: '交通擴散型', temp: '18.2',
      summary: '很多人住新北、在台北上班，一天橫跨不同的暴露環境；冬季無風濕冷的日子，交通排放容易滯留。'
    },
    taoyuan: {
      name: '桃園市', type: 'mixed', typeName: '工業通勤混合型', temp: '16.9',
      summary: '工業區林立，又是跨縣市通勤最頻繁的城市，工業與交通兩類污染訊號都要留意。'
    },
    taichung: {
      name: '台中市', type: 'transport', typeName: '工業傳輸型', temp: '20.4',
      summary: '交通連結性六都最高，西屯至南屯一帶車輛經過最多；不必等寒流，均溫降到 20 度左右就該留意。'
    },
    tainan: {
      name: '台南市', type: 'transport', typeName: '工業傳輸型', temp: '19.9',
      summary: '除了本地工業，季風也會帶來區域性污染；一週均溫降到 20 度左右，就該多留意長輩與自己的保暖。'
    },
    kaohsiung: {
      name: '高雄市', type: 'transport', typeName: '工業傳輸型', temp: '20.4',
      summary: '工業排放加上隨季風傳輸的污染，留意二氧化硫與懸浮微粒；冬季均溫降到 20 度左右就該開始注意。'
    }
  };
  var DEFAULT_CITY = 'newtaipei';

  /* ---------- 導覽列 ---------- */
  var nav = document.getElementById('nav');
  var navToggle = document.getElementById('navToggle');
  var navMenu = document.getElementById('navMenu');
  var toTop = document.getElementById('toTop');

  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle('is-scrolled', y > 20);
    if (toTop) toTop.classList.toggle('is-visible', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function closeMenu() {
    navMenu.classList.remove('is-open');
    navToggle.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', '開啟選單');
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () {
      var open = navMenu.classList.toggle('is-open');
      navToggle.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
    });
    navMenu.addEventListener('click', function (e) {
      if (e.target.closest('a') && navMenu.classList.contains('is-open')) closeMenu();
    });
  }

  /* ---------- 白皮書專區下拉選單 ----------
     桌機：滑鼠移上去就展開（CSS :hover）；點按鈕、鍵盤 Enter／Space 也能開關（.is-open）。
     手機：在漢堡選單裡變成點一下展開的子選單。
     點了選項之後加 .is-hushed，滑鼠還停在選單上也先收起來，移開才恢復 hover。 */
  var drop = document.getElementById('navDrop');
  var dropBtn = drop ? drop.querySelector('.dz-drop__btn') : null;
  function setDrop(open) {
    if (!drop) return;
    drop.classList.toggle('is-open', open);
    dropBtn.setAttribute('aria-expanded', String(open));
  }
  if (drop && dropBtn) {
    dropBtn.addEventListener('click', function () {
      drop.classList.remove('is-hushed');
      setDrop(!drop.classList.contains('is-open'));
    });
    drop.addEventListener('click', function (e) {
      if (!e.target.closest('a')) return;
      setDrop(false);
      drop.classList.add('is-hushed');
    });
    drop.addEventListener('mouseleave', function () {
      drop.classList.remove('is-hushed');
      if (window.matchMedia('(hover: hover) and (min-width: 861px)').matches) setDrop(false);
    });
    drop.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !drop.classList.contains('is-open')) return;
      setDrop(false);
      dropBtn.focus();
    });
    // 鍵盤 Tab 離開選單、或點到選單外面，就收起來（手機的漢堡選單打開時不收，免得點空白處就收合）
    drop.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !drop.contains(e.relatedTarget) && !navMenu.classList.contains('is-open')) setDrop(false);
    });
    document.addEventListener('click', function (e) {
      if (!drop.contains(e.target)) setDrop(false);
    });
  }

  /* ---------- 目前所在區塊 highlight ----------
     每個選項預設對應 href 那一區；data-spy 可以多列幾區（例如序言算首頁）。
     下拉選單裡的章節亮起時，「白皮書專區」按鈕也一起亮。 */
  if (navMenu && 'IntersectionObserver' in window) {
    var links = Array.prototype.slice.call(navMenu.querySelectorAll('a[href^="#"]'));
    var owner = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var current = owner[entry.target.id];
        links.forEach(function (a) { a.classList.toggle('is-active', a === current); });
        if (dropBtn) dropBtn.classList.toggle('is-active', !!(current && drop.contains(current)));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    links.forEach(function (a) {
      var ids = (a.getAttribute('data-spy') || a.getAttribute('href').slice(1)).split(/\s+/);
      ids.forEach(function (id) {
        var section = document.getElementById(id);
        if (!section) return;
        owner[id] = a;
        spy.observe(section);
      });
    });
  }

  /* ---------- 三大關鍵密碼：翻字卡 ----------
     進場：每張卡捲進畫面時加上 .is-in，CSS 讓它從上緣翻落（三張依 --i 錯開）。
     翻面：有滑鼠的裝置靠 CSS :hover；觸控與鍵盤靠 .is-flipped。 */
  var codes = document.getElementById('codes');
  if (codes) {
    var cards = codes.querySelectorAll('.dz-code');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(cards, function (card) { card.classList.add('is-in'); });
    } else {
      var cardObserver = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          obs.unobserve(entry.target);
        });
      }, { threshold: 0.3 });
      Array.prototype.forEach.call(cards, function (card) { cardObserver.observe(card); });
    }

    var canHover = window.matchMedia('(hover: hover)');
    codes.addEventListener('click', function (e) {
      var btn = e.target.closest('.dz-code__toggle');
      if (!btn) return;
      // 有滑鼠時已經靠 hover 翻面，滑鼠點擊不再切換，免得移開後卡片停在背面。
      // e.detail === 0 代表是鍵盤（Enter／Space）觸發的，一律切換。
      if (canHover.matches && e.detail !== 0) return;
      var flipped = btn.closest('.dz-code').classList.toggle('is-flipped');
      btn.setAttribute('aria-pressed', String(flipped));
    });
  }

  setupRide();
  setupWinter();
  setupBeats();
  setupBridge();

  /* ---------- 第 2 章 冬天才是高峰 ----------
     點月份：那顆按鈕亮起來，捲到長條圖並揭曉答案，那個月的長條標「你猜的」。
     不點、直接往下捲：月份按鈕整排捲出畫面上方時自動揭曉，讀者不必一定要猜。
     揭曉分兩段：長條從 1 月依序長出來（.is-growing），長完才把高峰轉紅、
     標上標籤、框出夏天（.is-revealed）。沒有 JS 時 HTML 本身就是揭曉後的樣子。 */
  function setupWinter() {
    var chart = document.getElementById('winterChart');
    var quiz = document.getElementById('winterQuiz');
    if (!chart || !quiz) return;
    var row = quiz.querySelector('.dz-quiz__months');
    var buttons = quiz.querySelectorAll('.dz-month');
    var bars = chart.querySelectorAll('.dz-bar');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var GROW_MS = reduce ? 0 : 11 * 90 + 600;   // 最後一根（12 月）長完的時間，跟 CSS 的延遲對應
    var revealed = false;

    chart.classList.add('is-armed');

    function reveal() {
      if (revealed) return;
      revealed = true;
      chart.classList.add('is-growing');
      setTimeout(function () { chart.classList.add('is-revealed'); }, GROW_MS);
    }

    quiz.addEventListener('click', function (e) {
      var btn = e.target.closest('.dz-month');
      if (!btn) return;
      var month = btn.getAttribute('data-month');
      Array.prototype.forEach.call(buttons, function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      Array.prototype.forEach.call(bars, function (bar) {
        if (bar.getAttribute('data-month') === month) bar.classList.add('is-guess');
        else bar.classList.remove('is-guess');
      });
      if (revealed) return;
      // 長條圖沒有整個在畫面裡就先捲過去，讀者才看得到長條長出來
      var r = chart.getBoundingClientRect();
      var navH = nav ? nav.offsetHeight : 0;
      if (r.top < navH || r.bottom > window.innerHeight) {
        chart.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }
      setTimeout(reveal, reduce ? 0 : 350);
    });

    if (!row || !('IntersectionObserver' in window)) { reveal(); return; }
    var navTop = nav ? nav.offsetHeight : 0;
    var passObserver = new IntersectionObserver(function (entries) {
      var en = entries[0];
      var top = en.rootBounds ? en.rootBounds.top : navTop;
      if (!en.isIntersecting && en.boundingClientRect.bottom <= top + 1) {
        passObserver.disconnect();
        reveal();
      }
    }, { rootMargin: '-' + navTop + 'px 0px 0px 0px' });
    passObserver.observe(row);
  }

  /* ---------- 第 3 章第三拍：卡片變木板 ----------
     點一件事：那張卡片縮小、劃一道弧線飛進斷橋的缺口，落地變成一塊木板，按鈕改成「已鋪設」。
     不管先點哪一件，木板都從「知道」那側往右鋪；動畫還在播時又點了別件，就排隊依序鋪。
     三件都鋪好：「做到」那岸亮起來、出現結語。「重新體驗」清掉重來。
     關閉動態效果時不飛，點了直接鋪好。沒有 JS 時 HTML 本身就是鋪好的樣子。 */
  function setupBridge() {
    var bridge = document.getElementById('bridge');
    if (!bridge) return;
    var beat = bridge.closest('.dz-beat');
    var planks = bridge.querySelectorAll('.dz-plank');
    var acts = beat.querySelectorAll('.dz-act');
    var msg = beat.querySelector('.dz-bridge__msg');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var NUM = ['①', '②', '③'];
    var MSG = msg.textContent;
    var laid = 0;
    var queue = [];
    var running = false;
    var round = 0;   // 每按一次「重新體驗」加 1，舊的動畫回來時看到號碼不同就不再動作

    function reset() {
      round++;
      queue = [];
      running = false;
      laid = 0;
      Array.prototype.forEach.call(planks, function (p) { p.classList.remove('is-laid'); p.textContent = ''; });
      Array.prototype.forEach.call(acts, function (b) { b.setAttribute('aria-pressed', 'false'); });
      Array.prototype.forEach.call(beat.querySelectorAll('.dz-flyer'), function (f) { f.parentNode.removeChild(f); });
      beat.classList.remove('is-built');
      msg.textContent = '';
    }

    function fly(btn, plank, done) {
      if (reduce.matches || typeof beat.animate !== 'function') { done(); return; }
      var c = beat.getBoundingClientRect();
      var r = btn.getBoundingClientRect();
      var s = plank.getBoundingClientRect();
      var f = document.createElement('div');
      f.className = 'dz-flyer';
      f.setAttribute('aria-hidden', 'true');
      f.textContent = btn.querySelector('.dz-act__t').textContent;
      f.style.left = (r.left - c.left) + 'px';
      f.style.top = (r.top - c.top) + 'px';
      f.style.width = r.width + 'px';
      f.style.height = r.height + 'px';
      beat.appendChild(f);
      var dx = s.left - r.left, dy = s.top - r.top;
      var sx = s.width / r.width, sy = s.height / r.height;
      var anim = f.animate([
        { transform: 'translate(0, 0) scale(1, 1)', borderRadius: '14px' },
        { offset: 0.5, transform: 'translate(' + dx * 0.5 + 'px, ' + (dy * 0.5 - 50) + 'px) scale(' + (1 + sx) / 2 + ', ' + (1 + sy) / 2 + ')', color: 'rgba(0, 0, 0, 0)' },
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + sx + ', ' + sy + ')', backgroundColor: '#D9A060', borderColor: 'rgba(0, 0, 0, 0)', color: 'rgba(0, 0, 0, 0)', borderRadius: '5px' }
      ], { duration: 720, easing: 'cubic-bezier(.45, 0, .2, 1)', fill: 'forwards' });
      anim.onfinish = function () {
        if (f.parentNode) f.parentNode.removeChild(f);
        done();
      };
    }

    function next() {
      if (!queue.length) { running = false; return; }
      running = true;
      var mine = round;
      var btn = queue.shift();
      var plank = planks[laid++];
      fly(btn, plank, function () {
        if (mine !== round) return;
        plank.textContent = NUM[+btn.getAttribute('data-act')];
        plank.classList.add('is-laid');
        setTimeout(function () {
          if (mine !== round) return;
          if (laid === planks.length) {
            beat.classList.add('is-built');
            msg.textContent = MSG;
          }
          next();
        }, reduce.matches ? 0 : 380);
      });
    }

    beat.addEventListener('click', function (e) {
      var btn = e.target.closest('.dz-act');
      if (btn) {
        if (btn.getAttribute('aria-pressed') === 'true') return;
        btn.setAttribute('aria-pressed', 'true');
        queue.push(btn);
        if (!running) next();
        return;
      }
      if (e.target.closest('.dz-bridge__again')) reset();
    });

    reset();
  }

  /* ---------- 第 3 章 知道≠做到：三拍 ----------
     .dz-beats 拉高成「舞台＋三段捲動距離」，舞台 sticky 停在畫面中間；
     舞台在區塊裡往下移了多少，就決定現在是第幾拍。下方圓點點了會捲到那一拍的位置。
     使用者關閉動態效果、瀏覽器太舊、或螢幕太矮放不下舞台時不啟動，維持三張並排的卡片。 */
  function setupBeats() {
    var beats = document.getElementById('beats');
    if (!beats) return;
    var stage = beats.querySelector('.dz-beats__stage');
    var items = beats.querySelectorAll('.dz-beat');
    var dots = beats.querySelectorAll('.dz-dot');
    if (!stage || !items.length || items.length !== dots.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;

    var tall = window.matchMedia('(min-height: 560px)');
    var active = -1;
    var ticking = false;

    function setActive(i) {
      if (i === active) return;
      active = i;
      Array.prototype.forEach.call(items, function (el, k) {
        if (k === i) el.classList.add('is-active');
        else el.classList.remove('is-active');
      });
      Array.prototype.forEach.call(dots, function (d, k) {
        if (k === i) d.setAttribute('aria-current', 'step');
        else d.removeAttribute('aria-current');
      });
    }

    function range() { return beats.offsetHeight - stage.offsetHeight; }

    function update() {
      ticking = false;
      if (!beats.classList.contains('is-scrolly')) return;
      var moved = stage.getBoundingClientRect().top - beats.getBoundingClientRect().top;
      var r = range();
      var p = r > 0 ? moved / r : 0;
      setActive(Math.max(0, Math.min(items.length - 1, Math.floor(p * items.length))));
    }
    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }

    function apply() {
      active = -1;
      if (tall.matches) {
        beats.classList.add('is-scrolly');
        if (stage.scrollHeight > stage.clientHeight + 1) {
          beats.classList.remove('is-scrolly');
          return;
        }
        update();
      } else {
        beats.classList.remove('is-scrolly');
        Array.prototype.forEach.call(items, function (el) { el.classList.remove('is-active'); });
        Array.prototype.forEach.call(dots, function (d) { d.removeAttribute('aria-current'); });
      }
    }

    beats.addEventListener('click', function (e) {
      var dot = e.target.closest('.dz-dot');
      if (!dot || !beats.classList.contains('is-scrolly')) return;
      var i = parseInt(dot.getAttribute('data-go'), 10);
      var stickTop = parseFloat(window.getComputedStyle(stage).top) || 0;
      var target = (i + 0.5) / items.length * range();
      var y = window.scrollY + beats.getBoundingClientRect().top - stickTop + target;
      window.scrollTo({ top: Math.round(y), behavior: 'smooth' });
    });

    var inObserver = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      inObserver.disconnect();
      beats.classList.add('is-in');
    }, { threshold: 0.35 });
    inObserver.observe(stage);

    var resizeTimer;
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', function () {
      requestUpdate();
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(apply, 200);   // 視窗大小變了，重新判斷舞台放不放得下
    });
    if (tall.addEventListener) tall.addEventListener('change', apply);
    else if (tall.addListener) tall.addListener(apply);
    apply();
    // 字型還沒載入時字比較寬、卡片比較高，載完再量一次
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(apply);
    window.addEventListener('load', apply);
  }

  /* ---------- Ch1 騎機車出門 ----------
     路線圖捲進畫面時，機車從住家沿 .ra-path 騎到辦公室門口；
     騎過哪個測站，那一站的燈號（上方卡片＋路線上的圖釘）才亮起來。
     自動只播一次，播完出現「再騎一次」。
     使用者關閉動態效果、或瀏覽器太舊時不啟動，維持三站全亮的靜態插畫。 */
  function setupRide() {
    var fig = document.getElementById('routeFigure');
    if (!fig) return;
    var path = fig.querySelector('.ra-path');
    var trail = fig.querySelector('.ra-path-done');
    var rider = fig.querySelector('.ra-rider');
    var puffs = fig.querySelector('.ra-puffs');
    var replay = fig.querySelector('.dz-replay');
    if (!path || !rider || typeof path.getPointAtLength !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;

    var SVG_NS = 'http://www.w3.org/2000/svg';
    var ANCHOR = { x: 27, y: 49 };   // 機車著地點：兩輪中間、輪子底部（.ra-rider 的區域座標）
    var TAIL = { x: -8, y: 31 };     // 排氣管
    var START_X = 170;               // 從住家門口出發
    var STOP_X = 818;                // 停在辦公室前，車頭不要插進大樓
    var DURATION = 7000;
    var MAX_TILT = 8;                // 上下坡最多傾斜幾度，太斜會像要翻車

    var total = path.getTotalLength();

    // 沿路線每 2 單位取樣一次，用來換算「某個 x / 某個測站」在路線上的長度
    var samples = [];
    for (var l = 0; l <= total; l += 2) {
      var pt = path.getPointAtLength(l);
      samples.push({ l: l, x: pt.x, y: pt.y });
    }
    function lengthAtX(x) {
      for (var i = 0; i < samples.length; i++) if (samples[i].x >= x) return samples[i].l;
      return total;
    }
    function lengthNear(x, y) {
      var best = samples[0];
      var bestD = Infinity;
      samples.forEach(function (s) {
        var d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
        if (d < bestD) { bestD = d; best = s; }
      });
      return best.l;
    }
    var startL = lengthAtX(START_X);
    var endL = lengthAtX(STOP_X);

    var stops = ['a', 'b', 'c'].map(function (key) {
      var pin = fig.querySelector('.ra-pin[data-station="' + key + '"]');
      var card = fig.querySelector('.dz-station[data-station="' + key + '"]');
      if (!pin || !card) return null;
      var m = pin.transform.baseVal.consolidate().matrix;
      return { pin: pin, card: card, at: lengthNear(m.e, m.f), lit: false };
    }).filter(Boolean);

    function light(stop, on) {
      stop.lit = on;
      // SVG 元素在舊版 Safari 不支援 classList.toggle 的第二個參數，分開寫
      if (on) {
        stop.card.classList.add('is-lit');
        stop.pin.classList.add('is-lit');
      } else {
        stop.card.classList.remove('is-lit');
        stop.pin.classList.remove('is-lit');
      }
    }

    function tiltAt(len) {
      var a = path.getPointAtLength(Math.max(len - 8, 0));
      var b = path.getPointAtLength(Math.min(len + 8, total));
      var deg = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI * 0.5;
      return Math.max(-MAX_TILT, Math.min(MAX_TILT, deg));
    }

    function place(len, deg) {
      var p = path.getPointAtLength(len);
      rider.setAttribute('transform',
        'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ') rotate(' + deg.toFixed(2) + ') ' +
        'translate(' + (-ANCHOR.x) + ' ' + (-ANCHOR.y) + ')');
      return p;
    }

    function puff(p, deg) {
      if (!puffs) return;
      var r = deg * Math.PI / 180;
      var dx = TAIL.x - ANCHOR.x;
      var dy = TAIL.y - ANCHOR.y;
      var c = document.createElementNS(SVG_NS, 'circle');
      c.setAttribute('class', 'ra-puff');
      c.setAttribute('cx', (p.x + dx * Math.cos(r) - dy * Math.sin(r)).toFixed(1));
      c.setAttribute('cy', (p.y + dx * Math.sin(r) + dy * Math.cos(r)).toFixed(1));
      c.setAttribute('r', (3.5 + Math.random() * 2.5).toFixed(1));
      puffs.appendChild(c);
      setTimeout(function () { c.remove(); }, 1300);
    }

    function setTrail(len) {
      if (trail) trail.style.strokeDashoffset = (1000 - len / total * 1000).toFixed(1);
    }

    var raf = 0;
    var elapsed = 0;
    var last = 0;
    var lastPuff = 0;
    var tilt = 0;

    function reset() {
      cancelAnimationFrame(raf);
      elapsed = 0;
      last = 0;
      lastPuff = 0;
      stops.forEach(function (s) { light(s, false); });
      if (puffs) puffs.textContent = '';
      tilt = tiltAt(startL);
      place(startL, tilt);
      setTrail(startL);
      fig.classList.remove('is-riding');
    }

    function frame(now) {
      // 切到別的分頁時 rAF 會停，回來那一格的時間差很大；限制單格最多 50ms，機車才不會瞬移
      if (!last) last = now;
      elapsed += Math.min(now - last, 50);
      last = now;

      var t = Math.min(elapsed / DURATION, 1);
      var eased = (1 - Math.cos(Math.PI * t)) / 2;   // 起步、煞車都慢一點
      var len = startL + (endL - startL) * eased;
      tilt += (tiltAt(len) - tilt) * 0.2;              // 坡度變化平滑過去，不要一格一格抖
      var p = place(len, tilt);
      setTrail(len);

      stops.forEach(function (s) {
        if (!s.lit && len >= s.at - 12) light(s, true);   // 車頭經過圖釘時就亮
      });

      if (t > 0.02 && t < 0.95 && now - lastPuff > 170) {
        puff(p, tilt);
        lastPuff = now;
      }

      if (t < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        fig.classList.remove('is-riding');
        if (replay) replay.hidden = false;
      }
    }

    function play() {
      reset();
      fig.classList.add('is-riding');
      raf = requestAnimationFrame(frame);
    }

    fig.classList.add('is-animated');
    reset();

    var rideObserver = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      rideObserver.disconnect();
      play();
    }, { threshold: 0.5 });
    rideObserver.observe(fig);

    // 按鈕第一次出現後就一直留著（騎行中按下會從頭再騎），避免按鈕藏起來時鍵盤焦點掉回頁首
    if (replay) replay.addEventListener('click', play);
  }

  /* ---------- 六都地圖 ----------
     點選：地圖色塊、城市點、標籤同步高亮，右側說明卡換成該城市。
     動畫（使用者關閉動態效果時全部略過，直接顯示結果）：
       進場 — 地圖浮上來，六都由北到南依序上色，城市點落下、引線畫出、標籤彈出；
              型態卡片、說明卡各自捲進畫面時進場，低溫門檻從 25°C 降到該城市的數字。
       切換 — 說明卡淡出換字再淡入，溫度從上一個城市的數字滾到新的數字；
              目前選取的城市外圍有脈衝圈。
     型態卡片：有滑鼠的裝置移上去時，地圖只留下該型態的城市。 */
  var map = document.getElementById('twMap');
  var panel = document.getElementById('cityPanel');
  if (!map || !panel) return;

  var grid = map.closest('.dz-cities__grid') || map.parentNode;
  var fields = {
    name: document.getElementById('cityName'),
    type: document.getElementById('cityType'),
    temp: document.getElementById('cityTemp'),          // 畫面上會滾動的數字（對螢幕閱讀器隱藏）
    tempText: document.getElementById('cityTempText'),  // 給螢幕閱讀器的完整文字
    summary: document.getElementById('citySummary')
  };
  var targets = map.querySelectorAll('[data-city]');
  var pins = map.querySelectorAll('.dz-pin');
  var PANEL_TYPES = ['dz-panel--traffic', 'dz-panel--mixed', 'dz-panel--transport'];
  var INTRO_TEMP = 25;   // 進場時溫度從幾度開始往下降

  var mapMotion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
                  'IntersectionObserver' in window;
  var current = null;
  var picked = false;    // 使用者點過城市後，進場的降溫動畫就不再播
  var swapTimer = 0;
  var countRaf = 0;

  function countTemp(from, to, duration) {
    cancelAnimationFrame(countRaf);
    var start = 0;
    function step(now) {
      if (!start) start = now;
      var t = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      fields.temp.textContent = (from + (to - from) * eased).toFixed(1);
      if (t < 1) countRaf = requestAnimationFrame(step);
    }
    countRaf = requestAnimationFrame(step);
  }

  function showCity(c, fromTemp) {
    fields.name.textContent = c.name;
    fields.type.textContent = c.typeName;
    fields.summary.textContent = c.summary;
    if (fields.tempText) fields.tempText.textContent = '約 ' + c.temp + '°C';
    PANEL_TYPES.forEach(function (t) { panel.classList.remove(t); });
    panel.classList.add('dz-panel--' + c.type);
    if (fromTemp === undefined || isNaN(fromTemp)) {
      cancelAnimationFrame(countRaf);
      fields.temp.textContent = c.temp;
    } else {
      countTemp(fromTemp, parseFloat(c.temp), 700);
    }
  }

  function select(code) {
    var c = CITIES[code];
    if (!c || code === current) return;
    var first = current === null;
    current = code;

    // SVG 元素在舊版 Safari 沒有 classList.toggle 的第二個參數支援，分開寫
    Array.prototype.forEach.call(targets, function (el) {
      if (el.getAttribute('data-city') === code) el.classList.add('is-active');
      else el.classList.remove('is-active');
    });
    Array.prototype.forEach.call(pins, function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-city') === code));
    });

    if (first || !mapMotion) {
      showCity(c);
      return;
    }
    // 說明卡先淡出，換好字再淡入；溫度從目前畫面上的數字接著滾
    var fromTemp = parseFloat(fields.temp.textContent);
    panel.classList.add('is-swapping');
    clearTimeout(swapTimer);
    swapTimer = setTimeout(function () {
      showCity(c, fromTemp);
      panel.classList.remove('is-swapping');
    }, 180);
  }

  map.addEventListener('click', function (e) {
    var el = e.target.closest('[data-city]');
    if (!el) return;
    picked = true;
    select(el.getAttribute('data-city'));
  });

  select(DEFAULT_CITY);

  // 型態卡片 hover：地圖只留下該型態的城市（觸控裝置不做，免得點一下就卡在半透明）
  if (window.matchMedia('(hover: hover)').matches) {
    Array.prototype.forEach.call(grid.querySelectorAll('.dz-type'), function (li) {
      var kind = PANEL_TYPES.map(function (t) { return t.replace('dz-panel--', ''); })
        .filter(function (k) { return li.classList.contains('dz-type--' + k); })[0];
      if (!kind) return;
      li.addEventListener('mouseenter', function () {
        Array.prototype.forEach.call(targets, function (el) {
          if (CITIES[el.getAttribute('data-city')].type === kind) el.classList.remove('is-dim');
          else el.classList.add('is-dim');
        });
      });
      li.addEventListener('mouseleave', function () {
        Array.prototype.forEach.call(targets, function (el) { el.classList.remove('is-dim'); });
      });
    });
  }

  if (!mapMotion) return;

  // 引線長度交給 CSS 畫線（stroke-dashoffset 從全長退到 0）
  Array.prototype.forEach.call(map.querySelectorAll('.dz-tw__marks line'), function (line) {
    var dx = line.x2.baseVal.value - line.x1.baseVal.value;
    var dy = line.y2.baseVal.value - line.y1.baseVal.value;
    line.style.setProperty('--len', Math.sqrt(dx * dx + dy * dy).toFixed(1));
  });
  fields.temp.textContent = INTRO_TEMP.toFixed(1);
  grid.classList.add('is-animated');

  // 地圖、型態卡片、說明卡各自捲進畫面才進場（手機上三者是上下排的）
  var introObserver = new IntersectionObserver(function (entries, obs) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      obs.unobserve(el);
      el.classList.add('is-in');
      if (el === map) {
        setTimeout(function () { map.classList.add('is-done'); }, 2100);   // 進場播完才開始脈衝圈
      } else if (el === panel) {
        setTimeout(function () {
          if (!picked) countTemp(INTRO_TEMP, parseFloat(CITIES[current].temp), 1100);
        }, 550);
      }
    });
  }, { threshold: 0.3 });
  [map, grid.querySelector('.dz-types'), panel].forEach(function (el) {
    if (el) introObserver.observe(el);
  });
})();
