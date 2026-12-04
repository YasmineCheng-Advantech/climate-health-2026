/* =============================================================
   主視覺動態
   -------------------------------------------------------------
   插畫本身的動作（心跳、雨、漩渦、緞帶光流）全部寫在 css/hero.css，
   這支只處理需要即時運算的三件事：

     1. 圖層視差 — 各層依深度用不同幅度回應滑鼠與捲動
     2. 隨機加號 — 位置與時機都是隨機的，CSS 做不到
     3. 暫停控制 — 捲離畫面或切到別的分頁時停下來

   效能守則：
   ・只動 transform 與 opacity，絕不動 width / top / margin
   ・捲動與滑鼠事件只記錄狀態，實際寫樣式集中在一次 rAF
   ・一律尊重 prefers-reduced-motion
   ============================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var stage = document.querySelector('.hero__stage');
  var crossHost = document.getElementById('kvCrosses');
  if (!stage) return;

  /* -------------------------------------------------------------
     1. 圖層視差
     depth 越大代表離觀看者越近，移動幅度也越大。
     ------------------------------------------------------------- */
  var layers = [
    { el: stage.querySelector('.hero__sky'),     depth: 0.25 },
    { el: stage.querySelector('.hero__art'),     depth: 1.40 },
    { el: stage.querySelector('.hero__parts'),   depth: 1.40 },   // 漩渦與閃電素材疊在插畫上，同理要一起動
    { el: stage.querySelector('.hero__fx'),      depth: 1.40 },   // 動態層必須跟插畫同步，否則雨會離開雲
    { el: stage.querySelector('.hero__content'), depth: 0.55 }
  ].filter(function (l) { return l.el; });

  // 所有效果共用一份狀態，最後由 render 合成一次 transform，
  // 免得滑鼠和捲動各寫各的、互相蓋掉。
  var state = { mx: 0, my: 0, scroll: 0 };
  var queued = false;

  function render() {
    queued = false;
    layers.forEach(function (l) {
      var x = state.mx * l.depth * 9;
      var y = state.my * l.depth * 6 + state.scroll * l.depth * -26;
      l.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px, 0)';
    });
  }

  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(render);
  }

  if (!reduceMotion) {
    layers.forEach(function (l) {
      l.el.style.willChange = 'transform';
      l.el.style.transition = 'transform .35s cubic-bezier(.2,.7,.3,1)';
    });

    window.addEventListener('scroll', function () {
      var rect = stage.getBoundingClientRect();
      if (rect.bottom < 0) return;
      state.scroll = Math.min(Math.max(window.scrollY / (rect.height || 1), 0), 1);
      schedule();
    }, { passive: true });

    if (window.matchMedia('(pointer: fine)').matches) {
      stage.addEventListener('mousemove', function (e) {
        var rect = stage.getBoundingClientRect();
        state.mx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;   // -1 ~ 1
        state.my = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        schedule();
      });

      stage.addEventListener('mouseleave', function () {
        state.mx = 0;
        state.my = 0;
        schedule();
      });
    }
  }

  /* -------------------------------------------------------------
     2. 隨機加號
     位置、大小、角度、顏色、間隔全隨機，所以不會出現固定節奏。
     元素播完動畫就移除，DOM 不會愈積愈多。
     ------------------------------------------------------------- */
  var startCrosses = null;
  var stopCrosses = null;

  if (crossHost && !reduceMotion) {
    // 取自主視覺的三種色：淡粉、暖沙黃、品牌紅
    var COLORS = [
      'rgba(232, 138, 143, .78)',
      'rgba(238, 199, 138, .82)',
      'rgba(201, 39, 46, .45)'
    ];

    // 標題與 logo 佔的範圍，加號跑進去會擋到字
    var AVOID = { x1: 42, y1: 12, x2: 100, y2: 62 };

    function pickSpot() {
      for (var i = 0; i < 12; i++) {
        var x = Math.random() * 94 + 3;
        var y = Math.random() * 88 + 6;
        if (x < AVOID.x1 || x > AVOID.x2 || y < AVOID.y1 || y > AVOID.y2) {
          return { x: x, y: y };
        }
      }
      return null;   // 試不到就這輪不生成，不要卡在迴圈裡
    }

    function spawnCross() {
      var spot = pickSpot();
      if (!spot) return;

      var dur = 2400 + Math.random() * 1700;
      var el = document.createElement('span');
      el.className = 'hero-cross';
      el.style.left = spot.x.toFixed(2) + '%';
      el.style.top = spot.y.toFixed(2) + '%';
      el.style.setProperty('--s', (Math.random() * 8 + 8).toFixed(1) + 'px');
      el.style.setProperty('--rot', (Math.random() * 44 - 22).toFixed(0) + 'deg');
      el.style.setProperty('--c', COLORS[Math.floor(Math.random() * COLORS.length)]);
      el.style.setProperty('--dur', dur + 'ms');

      crossHost.appendChild(el);
      setTimeout(function () { el.remove(); }, dur + 120);
    }

    var crossTimer = null;

    function scheduleCross() {
      crossTimer = setTimeout(function () {
        spawnCross();
        scheduleCross();
      }, 500 + Math.random() * 1200);
    }

    startCrosses = function () {
      if (crossTimer !== null) return;   // 已經在跑，別開第二個排程
      scheduleCross();
    };

    stopCrosses = function () {
      if (crossTimer === null) return;
      clearTimeout(crossTimer);
      crossTimer = null;
      crossHost.innerHTML = '';
    };
  }

  /* -------------------------------------------------------------
     3. 暫停控制
     插畫是無限循環的動畫，捲到下面或切走還在跑只是白白耗電。
     ------------------------------------------------------------- */
  var onScreen = true;

  function sync() {
    // 兩個條件合起來判斷，否則切回分頁時會把已經捲離畫面的動畫又打開
    var paused = !onScreen || document.hidden;
    stage.classList.toggle('is-paused', paused);
    if (paused) {
      if (stopCrosses) stopCrosses();
    } else if (startCrosses) {
      startCrosses();
    }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      sync();
    }, { threshold: 0 }).observe(stage);
  } else if (startCrosses) {
    startCrosses();
  }

  document.addEventListener('visibilitychange', sync);

  /* -------------------------------------------------------------
     4. 之後要加的動畫，掛在這裡
     -------------------------------------------------------------

     插畫已經是分層的向量，接下來要加東西相對單純：

     A. 純 CSS 捲動驅動動畫（不需函式庫，效能最好）
        @supports (animation-timeline: view()) {
          .fade-up {
            animation: fadeUp linear both;
            animation-timeline: view();
            animation-range: entry 10% cover 40%;
          }
        }

     B. GSAP + ScrollTrigger（複雜時間軸、釘住區塊、分鏡式動畫）
        <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"></script>

        例如捲動時把心形內的四個氣候場景逐一拉開，對應白皮書的四大主軸：
        gsap.registerPlugin(ScrollTrigger);
        gsap.to('.swirl', {
          scrollTrigger: { trigger: '#about', start: 'top 70%', scrub: 1 },
          x: 120, opacity: 0
        });

     C. 資料視覺化（白皮書的風險地圖、統計圖表）
        建議用 D3 或 ECharts；台灣地圖用 TopoJSON，資料放 assets/data/*.json。

     ------------------------------------------------------------- */

})();
