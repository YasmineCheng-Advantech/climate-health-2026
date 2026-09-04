/* =============================================================
   2026 氣候變遷與健康調適白皮書發布會 — 前端互動
   純靜態，無後端依賴，可直接部署於 GitHub Pages
   ============================================================= */
(function () {
  'use strict';

  /* ---------- 活動資訊（改這裡就好，行事曆與頁面共用） ---------- */
  var EVENT = {
    title: '2026 氣候變遷與健康調適白皮書發布會',
    // 格式：YYYYMMDDTHHMMSS（台北時間）
    start: '20260320T133000',
    end:   '20260320T163000',
    location: '張榮發基金會國際會議中心 11 樓（台北市中正區中山南路 11 號）',
    description: '健康調適有保障・誠就健康新未來'
  };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 導覽列：捲動樣式 + 手機選單 ---------- */
  var nav = document.getElementById('nav');
  var navToggle = document.getElementById('navToggle');
  var navMenu = document.getElementById('navMenu');
  var toTop = document.getElementById('toTop');

  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 20);
    toTop.classList.toggle('is-visible', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  navToggle.addEventListener('click', function () {
    var open = navMenu.classList.toggle('is-open');
    navToggle.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
  });

  navMenu.addEventListener('click', function (e) {
    if (e.target.tagName === 'A' && navMenu.classList.contains('is-open')) {
      navMenu.classList.remove('is-open');
      navToggle.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---------- 目前所在區塊 highlight ---------- */
  var links = Array.prototype.slice.call(navMenu.querySelectorAll('a[href^="#"]'));
  var sections = links
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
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

  /* ---------- 進場動畫 ---------- */
  var revealItems = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry, i) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        setTimeout(function () { el.classList.add('is-in'); }, Math.min(i, 5) * 70);
        obs.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealItems.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------- 數字動畫 ---------- */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduceMotion) {
    var countObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var target = parseInt(el.dataset.count, 10);
        var start = performance.now();
        var dur = 1200;
        (function tick(now) {
          var p = Math.min((now - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased).toLocaleString('zh-TW');
          if (p < 1) requestAnimationFrame(tick);
        })(start);
        obs.unobserve(el);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { countObserver.observe(el); });
  }

  /* ---------- 白皮書卡片展開 ---------- */
  document.querySelectorAll('.card__toggle').forEach(function (btn) {
    var card = btn.closest('.card');
    btn.addEventListener('click', function () {
      var open = !card.classList.contains('is-open');
      card.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.querySelector('.card__toggle-text').textContent = open ? '收合' : '研究重點';
    });
  });

  /* ---------- 加入行事曆（前端產生 .ics，不需後端） ---------- */
  var icsBtn = document.getElementById('icsBtn');
  var icsStatus = document.getElementById('icsStatus');

  if (icsBtn) {
    icsBtn.addEventListener('click', function () {
      var ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Climate Health White Paper//TW//ZH',
        'CALSCALE:GREGORIAN',
        'BEGIN:VTIMEZONE',
        'TZID:Asia/Taipei',
        'BEGIN:STANDARD',
        'DTSTART:19700101T000000',
        'TZOFFSETFROM:+0800',
        'TZOFFSETTO:+0800',
        'TZNAME:CST',
        'END:STANDARD',
        'END:VTIMEZONE',
        'BEGIN:VEVENT',
        'UID:' + Date.now() + '@climate-health-2026',
        'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
        'DTSTART;TZID=Asia/Taipei:' + EVENT.start,
        'DTEND;TZID=Asia/Taipei:' + EVENT.end,
        'SUMMARY:' + EVENT.title,
        'DESCRIPTION:' + EVENT.description,
        'LOCATION:' + EVENT.location,
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');

      var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'climate-health-whitepaper-2026.ics';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);

      if (icsStatus) {
        icsStatus.textContent = '已下載行事曆檔案，開啟後即可加入。';
        setTimeout(function () { icsStatus.textContent = ''; }, 5000);
      }
    });
  }
})();
