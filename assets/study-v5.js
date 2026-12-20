/* OA·Tech Concept 01 Project Study Controller — Scroll-Spy, Mobile Drawer, Accordions & Auto-Looping Video */
(function () {
  /* 1. Mobile Navigation Drawer */
  var sheet = document.getElementById('menuSheet');
  var openBtn = document.getElementById('openMenu');
  var closeBtn = document.getElementById('closeMenu');
  function toggleMenu(show) {
    if (!sheet) return;
    sheet.classList.toggle('open', show);
    sheet.setAttribute('aria-hidden', show ? 'false' : 'true');
  }
  if (openBtn) openBtn.addEventListener('click', function () { toggleMenu(true); });
  if (closeBtn) closeBtn.addEventListener('click', function () { toggleMenu(false); });
  if (sheet) {
    sheet.querySelectorAll('.m-sheet-link').forEach(function (a) {
      a.addEventListener('click', function () { toggleMenu(false); });
    });
  }

  /* 2. Precision Scroll Progress Bar */
  var bar = document.getElementById('scrollBar');
  function updateProgress() {
    if (!bar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0).toFixed(2) + '%';
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  /* 3. Section Reveal Observer */
  if (window.IntersectionObserver) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  /* 4. Forensics / Build-Log Accordions */
  document.querySelectorAll('.fault-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.fault-item');
      item.classList.toggle('open');
      var sym = btn.querySelector('.fault-sym') || btn.lastElementChild;
      if (sym) sym.textContent = item.classList.contains('open') ? '−' : '+';
    });
  });

  /* 5. Scroll-Spy Table of Contents */
  var links = [].slice.call(document.querySelectorAll('#tocNav .toc-link'));
  var secs = links.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
  function updateSpy() {
    if (!links.length) return;
    var mid = window.innerHeight * 0.35;
    var activeIdx = 0;
    secs.forEach(function (s, i) {
      if (s.getBoundingClientRect().top <= mid) activeIdx = i;
    });
    links.forEach(function (a, i) { a.classList.toggle('active', i === activeIdx); });
  }
  window.addEventListener('scroll', updateSpy, { passive: true });
  updateSpy();

  /* 6. Auto-Looping Showcase Video Once In Range + Click to Pause / Play */
  document.querySelectorAll('.vid-box').forEach(function (box) {
    var vid = box.querySelector('video[data-autovideo]');
    var hudText = box.querySelector('.vid-hud-text');
    if (!vid) return;
    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;

    function syncHud() {
      var paused = vid.paused;
      box.classList.toggle('is-paused', paused);
      if (hudText) hudText.textContent = paused ? 'PAUSED · CLICK TO PLAY' : 'AUTO-LOOP · CLICK TO PAUSE';
    }

    vid.addEventListener('play', syncHud);
    vid.addEventListener('pause', syncHud);

    box.addEventListener('click', function () {
      if (vid.paused) {
        vid.dataset.userPaused = '0';
        var p = vid.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        vid.dataset.userPaused = '1';
        vid.pause();
      }
    });

    if (window.IntersectionObserver) {
      var vio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            if (vid.dataset.userPaused !== '1') {
              var p = vid.play();
              if (p && p.catch) p.catch(function () {});
            }
          } else {
            vid.pause();
          }
        });
      }, { threshold: 0.25 });
      vio.observe(box);
    }
    syncHud();
  });

  /* 7. PARROT Cipher Scramble (when present) */
  var sealBtn = document.getElementById('parrotSeal');
  if (sealBtn) {
    var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·/';
    var timer = null;
    var toggled = false;
    function scrambleTo(target) {
      clearInterval(timer);
      var step = 0;
      timer = setInterval(function () {
        step += 2;
        var out = '';
        for (var i = 0; i < target.length; i++) {
          out += (i < step) ? target[i] : glyphs[Math.floor(Math.random() * glyphs.length)];
        }
        sealBtn.textContent = out;
        if (step >= target.length) { sealBtn.textContent = target; clearInterval(timer); }
      }, 20);
    }
    sealBtn.addEventListener('mouseenter', function () { scrambleTo('DEMO PENDING · NOV 2026'); });
    sealBtn.addEventListener('mouseleave', function () { if (!toggled) scrambleTo('CLASSIFIED · SEALED'); });
    sealBtn.addEventListener('click', function () {
      toggled = !toggled;
      scrambleTo(toggled ? 'DEMO PENDING · NOV 2026' : 'CLASSIFIED · SEALED');
    });
  }
})();
