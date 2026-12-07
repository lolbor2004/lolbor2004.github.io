(function (global) {
  'use strict';

  var THEME_KEY = 'pionovaya_theme';
  var toastTimer = null;

  function toast(message) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2800);
  }

  function initTheme() {
    var btn = document.getElementById('themeToggle');
    if (!btn) return;

    function syncIcon() {
      var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      btn.textContent = isDark ? '☀' : '☾';
      btn.setAttribute('aria-label', isDark ? 'Включить светлую тему' : 'Включить тёмную тему');
      btn.setAttribute('aria-pressed', String(isDark));
    }

    syncIcon();
    btn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) {}
      syncIcon();
      if (global.Pionovaya.analytics) {
        global.Pionovaya.analytics.reachGoal('toggle_theme', { theme: next });
      }
    });
  }

  function initMenu() {
    var burger = document.querySelector('.burger');
    var menu = document.getElementById('menu');
    if (!burger || !menu) return;

    burger.addEventListener('click', function () {
      var isOpen = menu.classList.toggle('open');
      burger.classList.toggle('is-open', isOpen);
      burger.setAttribute('aria-expanded', String(isOpen));
    });

    menu.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        menu.classList.remove('open');
        burger.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function initScrollSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('#menu a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;

    var sections = links
      .map(function (a) { return document.querySelector(a.getAttribute('href')); })
      .filter(Boolean);

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = '#' + entry.target.id;
        links.forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('href') === id);
        });
      });
    }, { rootMargin: '-35% 0px -55% 0px' });

    sections.forEach(function (sec) { io.observe(sec); });
  }

  function initScrollProgress() {
    var bar = document.getElementById('scrollProgress');
    if (!bar) return;
    window.addEventListener('scroll', function () {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docH > 0 ? Math.min(100, (window.scrollY / docH) * 100) : 0;
      bar.style.width = pct + '%';
    }, { passive: true });
  }

  function initCounters() {
    var els = document.querySelectorAll('[data-counter]');
    if (!els.length) return;

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function animateEl(el) {
      if (el.dataset.done) return;
      el.dataset.done = '1';
      var target = parseFloat(el.getAttribute('data-counter'));
      var suffix = el.getAttribute('data-suffix') || '';
      var isFloat = String(target).indexOf('.') !== -1;

      if (reduceMotion) {
        el.textContent = (isFloat ? target.toFixed(1) : target.toLocaleString('ru-RU')) + suffix;
        return;
      }

      var duration = 1100;
      var start = performance.now();

      function tick(now) {
        var t = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - t, 3);
        var current = target * eased;
        el.textContent = (isFloat ? current.toFixed(1) : Math.round(current).toLocaleString('ru-RU')) + suffix;
        if (t < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateEl(entry.target);
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.35 });
      els.forEach(function (el) { io.observe(el); });
    } else {
      els.forEach(animateEl);
    }
  }

  function initReveal() {
    var nodes = document.querySelectorAll('.reveal');
    if (!nodes.length) return;

    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      nodes.forEach(function (n) { n.classList.add('is-visible'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    nodes.forEach(function (n) { io.observe(n); });
  }

  function initReviews() {
    var track = document.getElementById('reviewsTrack');
    var prevBtn = document.getElementById('revPrev');
    var nextBtn = document.getElementById('revNext');
    if (!track || !global.Pionovaya.data) return;

    track.innerHTML = global.Pionovaya.data.reviews.map(function (r) {
      var stars = '★'.repeat(r.rating);
      return (
        '<article class="review-card">' +
          '<div class="review-stars" aria-label="Оценка ' + r.rating + ' из 5">' + stars + '</div>' +
          '<p class="review-text">«' + r.text + '»</p>' +
          '<div class="review-meta">' +
            '<strong>' + r.author + '</strong>' +
            '<span>' + r.bouquet + '</span>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    function scrollByCard(dir) {
      var card = track.querySelector('.review-card');
      var step = card ? card.offsetWidth + 20 : 320;
      track.scrollBy({ left: dir * step, behavior: 'smooth' });
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { scrollByCard(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { scrollByCard(1); });
  }

  function initMapPicker() {
    var btn = document.getElementById('mapPickerBtn');
    var popover = document.getElementById('mapPopover');
    if (!btn || !popover) return;

    function close() {
      popover.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var nextOpen = popover.hidden;
      popover.hidden = !nextOpen;
      btn.setAttribute('aria-expanded', String(nextOpen));
    });

    popover.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        close();
      }
    });

    document.addEventListener('click', function (e) {
      if (!popover.hidden && !popover.contains(e.target) && e.target !== btn) {
        close();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !popover.hidden) {
        close();
      }
    });
  }

  function openEasterEgg() {
    var modal = document.getElementById('easterModal');
    var frame = document.getElementById('easterFrame');
    if (!modal || !frame) return;

    frame.src = 'https://www.youtube.com/embed/xvFZjo5PgG0?autoplay=1&rel=0';
    if (typeof modal.showModal === 'function') {
      if (!modal.open) modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }

    function stopAndClose() {
      frame.src = '';
      if (typeof modal.close === 'function' && modal.open) {
        modal.close();
      } else {
        modal.removeAttribute('open');
      }
    }

    if (!modal.dataset.bound) {
      modal.dataset.bound = '1';
      modal.addEventListener('click', function (e) {
        if (e.target === modal || e.target.closest('[data-close-easter]')) {
          stopAndClose();
        }
      });
      modal.addEventListener('close', function () {
        frame.src = '';
      });
      modal.addEventListener('cancel', function () {
        frame.src = '';
      });
    }
  }

  global.Pionovaya = global.Pionovaya || {};
  global.Pionovaya.ui = {
    toast: toast,
    initTheme: initTheme,
    initMenu: initMenu,
    initScrollSpy: initScrollSpy,
    initScrollProgress: initScrollProgress,
    initCounters: initCounters,
    initReveal: initReveal,
    initReviews: initReviews,
    initMapPicker: initMapPicker,
    openEasterEgg: openEasterEgg
  };
})(window);
