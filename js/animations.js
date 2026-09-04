/* =============================================================
   動畫層 — 之後要加的效果都寫在這個檔案
   -------------------------------------------------------------
   分檔的理由：
   ・main.js 管功能（導覽、展開、行事曆），animations.js 管視覺
   ・之後要換動畫方案（GSAP / Lottie / Rive / Three.js）只動這一支
   ・整支可以直接停用，網站功能不受影響

   效能守則：
   ・只動 transform 與 opacity，絕不動 width / top / margin（會觸發 reflow）
   ・所有捲動計算走 requestAnimationFrame，不在 scroll 事件裡直接改樣式
   ・需要動畫的元素加上 will-change，動完記得移除
   ・一律尊重 prefers-reduced-motion
   ============================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  var finePointer = window.matchMedia('(pointer: fine)').matches;

  /* -------------------------------------------------------------
     1. 主視覺捲動視差
     KV 隨捲動緩慢上移，製造景深。幅度刻意做小，避免暈眩。
     ------------------------------------------------------------- */
  var kv = document.querySelector('.hero__kv img');
  var heroSection = document.querySelector('.hero');

  if (!kv || !heroSection) return;

  // 所有效果共用同一份狀態，最後由 render() 合成一次 transform，
  // 避免不同效果互相覆蓋或字串累加。
  var state = { progress: 0, tiltX: 0, tiltY: 0 };
  var queued = false;

  function render() {
    queued = false;
    var y = state.progress * -28 + state.tiltY * 4;
    var x = state.tiltX * 6;
    var scale = 1 + state.progress * 0.03;
    kv.style.transform =
      'translate3d(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px, 0) scale(' + scale.toFixed(4) + ')';
  }

  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(render);
  }

  kv.style.willChange = 'transform';
  kv.style.transformOrigin = 'center center';
  kv.style.transition = 'transform .25s cubic-bezier(.2,.7,.3,1)';

  window.addEventListener('scroll', function () {
    var rect = heroSection.getBoundingClientRect();
    if (rect.bottom < 0) return;               // 已捲離畫面就不算了
    state.progress = Math.min(Math.max(window.scrollY / (rect.height || 1), 0), 1);
    schedule();
  }, { passive: true });

  /* -------------------------------------------------------------
     2. 主視覺滑鼠微傾（僅桌機滑鼠，觸控裝置不啟用）
     ------------------------------------------------------------- */
  if (finePointer) {
    heroSection.addEventListener('mousemove', function (e) {
      var rect = heroSection.getBoundingClientRect();
      state.tiltX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;   // -1 ~ 1
      state.tiltY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      schedule();
    });

    heroSection.addEventListener('mouseleave', function () {
      state.tiltX = 0;
      state.tiltY = 0;
      schedule();
    });
  }

  /* -------------------------------------------------------------
     3. 主視覺捲離畫面時暫停動畫
     心跳、波紋、波浪都是無限循環，捲到下面還在跑只是白白耗電。
     ------------------------------------------------------------- */
  var kvFx = document.getElementById('kvFx');

  // 由下方的加號區塊填入。CSS 動畫靠 class 就能暫停，
  // 但加號是 JS 排程生成的，得另外叫停，否則捲離畫面還在背景長元素。
  var startCrosses = null;
  var stopCrosses = null;

  if (kvFx) {
    var kvOnScreen = true;

    // 兩個條件合起來判斷，否則切回分頁時會把已經捲離畫面的動畫又打開
    function syncKvFx() {
      var paused = !kvOnScreen || document.hidden;
      kvFx.classList.toggle('is-paused', paused);
      if (paused) {
        if (stopCrosses) stopCrosses();
      } else if (startCrosses) {
        startCrosses();
      }
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        kvOnScreen = entries[0].isIntersecting;
        syncKvFx();
      }, { threshold: 0 }).observe(kvFx);
    }

    document.addEventListener('visibilitychange', syncKvFx);
  }

  /* -------------------------------------------------------------
     4. 隨機加號
     位置、大小、角度、顏色、間隔全部隨機，所以不會出現固定的節奏。
     只有一個排程器，元素播完動畫就移除，DOM 不會愈積愈多。
     ------------------------------------------------------------- */
  var crossHost = document.getElementById('kvCrosses');

  if (crossHost) {
    // 取自底圖的三種色：淡粉、暖沙黃、品牌紅
    var CROSS_COLORS = [
      'rgba(232, 138, 143, .78)',
      'rgba(238, 199, 138, .82)',
      'rgba(201, 39, 46, .45)'
    ];

    // 標題與 logo 佔據的區域，加號跑進去會擋到字
    var AVOID = { x1: 47, y1: 16, x2: 100, y2: 64 };

    function pickSpot() {
      // 最多試幾次，試不到就這一輪不生成，不要卡在迴圈裡
      for (var i = 0; i < 12; i++) {
        var x = Math.random() * 94 + 3;
        var y = Math.random() * 88 + 6;
        if (x < AVOID.x1 || x > AVOID.x2 || y < AVOID.y1 || y > AVOID.y2) {
          return { x: x, y: y };
        }
      }
      return null;
    }

    function spawnCross() {
      var spot = pickSpot();
      if (!spot) return;

      var dur = 2400 + Math.random() * 1700;
      var el = document.createElement('span');
      el.className = 'kv-cross';
      el.style.left = spot.x.toFixed(2) + '%';
      el.style.top = spot.y.toFixed(2) + '%';
      el.style.setProperty('--s', (Math.random() * 8 + 8).toFixed(1) + 'px');
      el.style.setProperty('--rot', (Math.random() * 44 - 22).toFixed(0) + 'deg');
      el.style.setProperty('--c', CROSS_COLORS[Math.floor(Math.random() * CROSS_COLORS.length)]);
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

    // IntersectionObserver 不支援時沒人會呼叫 syncKvFx，這裡直接起跑
    if (!('IntersectionObserver' in window)) startCrosses();
  }

  /* -------------------------------------------------------------
     5. 之後要加的動畫，掛在這裡
     -------------------------------------------------------------

     A. 純 CSS 捲動驅動動畫（不需任何函式庫，效能最好）
        Chrome / Edge / Safari 17+ 支援，Firefox 需 fallback：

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

        gsap.registerPlugin(ScrollTrigger);
        gsap.to('.heart', {
          scrollTrigger: { trigger: '#about', start: 'top 70%', scrub: 1 },
          scale: 1.1, rotate: 4
        });

     C. Lottie（設計師用 After Effects 輸出的向量動畫，檔案小）
        <script src="https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js"></script>

        lottie.loadAnimation({
          container: document.getElementById('heartAnim'),
          renderer: 'svg',
          loop: true,
          autoplay: true,
          path: 'assets/heart.json'
        });

     D. 資料視覺化（白皮書的風險地圖、統計圖表）
        建議用 D3 或 ECharts；台灣地圖用 TopoJSON，圖表要能點選縣市互動。
        資料放 assets/data/*.json，靜態託管即可，不需後端。

     ------------------------------------------------------------- */

})();
