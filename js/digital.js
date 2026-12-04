/* =============================================================
   白皮書數位專區（digital.html）— 前端互動
   導覽列、目前區塊高亮、三大關鍵密碼翻字卡、六都地圖點選。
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
