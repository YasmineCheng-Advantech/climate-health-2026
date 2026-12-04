/* =============================================================
   白皮書數位專區（digital.html）— 前端互動
   導覽列、目前區塊高亮、三大關鍵密碼翻字卡、Ch1 騎機車出門、六都地圖點選。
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

  /* ---------- 目前所在區塊 highlight ---------- */
  if (navMenu && 'IntersectionObserver' in window) {
    var links = Array.prototype.slice.call(navMenu.querySelectorAll('a[href^="#"]'));
    var sections = links
      .map(function (a) { return document.querySelector(a.getAttribute('href')); })
      .filter(Boolean);

    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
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

  /* ---------- 六都地圖 ---------- */
  var map = document.getElementById('twMap');
  var panel = document.getElementById('cityPanel');
  if (!map || !panel) return;

  var fields = {
    name: document.getElementById('cityName'),
    type: document.getElementById('cityType'),
    temp: document.getElementById('cityTemp'),
    summary: document.getElementById('citySummary')
  };
  var targets = map.querySelectorAll('[data-city]');
  var pins = map.querySelectorAll('.dz-pin');

  function select(code) {
    var c = CITIES[code];
    if (!c) return;

    fields.name.textContent = c.name;
    fields.type.textContent = c.typeName;
    fields.temp.textContent = c.temp;
    fields.summary.textContent = c.summary;
    panel.className = 'dz-panel dz-panel--' + c.type;

    // SVG 元素在舊版 Safari 沒有 classList.toggle 的第二個參數支援，分開寫
    Array.prototype.forEach.call(targets, function (el) {
      if (el.getAttribute('data-city') === code) el.classList.add('is-active');
      else el.classList.remove('is-active');
    });
    Array.prototype.forEach.call(pins, function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-city') === code));
    });
  }

  map.addEventListener('click', function (e) {
    var el = e.target.closest('[data-city]');
    if (el) select(el.getAttribute('data-city'));
  });

  select(DEFAULT_CITY);
})();
