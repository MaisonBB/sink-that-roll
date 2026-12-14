/* Sink That Roll website behaviour: countdown, video reels, photo gallery,
   Amazon click tracking, the animated end card and the creator application form. */
(function () {
  'use strict';
  var root = document.documentElement;
  var END = window.SALE_END || Date.parse('2026-12-31T23:59:59-08:00');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Holiday price countdown ---------- */
  var cd = {
    d: document.querySelector('[data-cd="d"]'),
    h: document.querySelector('[data-cd="h"]'),
    m: document.querySelector('[data-cd="m"]'),
    s: document.querySelector('[data-cd="s"]')
  };
  var shortEls = document.querySelectorAll('[data-cd-short]');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var left = END - Date.now();
    if (left <= 0) {
      root.classList.add('sale-over');
      return false;
    }
    var s = Math.floor(left / 1000);
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    if (cd.d) cd.d.textContent = d;
    if (cd.h) cd.h.textContent = pad(h);
    if (cd.m) cd.m.textContent = pad(m);
    if (cd.s) cd.s.textContent = pad(s);
    var short = d > 1 ? d + ' days left' : d === 1 ? '1 day ' + h + 'h left' : h + 'h ' + pad(m) + 'm left';
    for (var i = 0; i < shortEls.length; i++) shortEls[i].textContent = short;
    return true;
  }
  if (tick()) {
    var timer = setInterval(function () { if (!tick()) clearInterval(timer); }, 1000);
  }

  /* ---------- Video reels: play muted when on screen, sound button ---------- */
  var reels = Array.prototype.slice.call(document.querySelectorAll('.reel'));
  function videoOf(reel) { return reel.querySelector('video'); }
  function setSound(reel, on) {
    var v = videoOf(reel), b = reel.querySelector('.reel-sound');
    v.muted = !on;
    if (b) { b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Sound off' : 'Sound on'; }
    reel.classList.toggle('has-sound', on);
  }
  reels.forEach(function (reel) {
    var v = videoOf(reel), b = reel.querySelector('.reel-sound');
    if (!v) return;
    if (b) b.addEventListener('click', function (e) {
      e.stopPropagation();
      var on = v.muted;
      reels.forEach(function (other) { if (other !== reel) setSound(other, false); });
      setSound(reel, on);
      if (on) { v.currentTime = 0; v.play().catch(function () {}); }
    });
    v.addEventListener('click', function () { if (v.paused) v.play().catch(function () {}); else v.pause(); });
    v.addEventListener('play', function () { reel.classList.add('playing'); });
    v.addEventListener('pause', function () { reel.classList.remove('playing'); });
  });
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting && en.intersectionRatio >= 0.5) {
          if (v.preload === 'none') v.preload = 'auto';
          v.play().catch(function () {});
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { threshold: [0, 0.5] });
    document.querySelectorAll('video[data-autoplay]').forEach(function (v) { io.observe(v); });
  }

  /* ---------- Photo gallery ---------- */
  var photo = document.getElementById('board-photo');
  var thumbs = document.querySelectorAll('.photo-thumbs button');
  thumbs.forEach(function (button) {
    button.addEventListener('click', function () {
      photo.src = 'assets/' + button.dataset.image + '.webp';
      photo.alt = button.dataset.alt;
      thumbs.forEach(function (item) {
        var active = item === button;
        item.classList.toggle('selected', active);
        item.setAttribute('aria-pressed', String(active));
      });
    });
  });

  /* ---------- Meta Pixel: count clicks on any Shop on Amazon button ---------- */
  document.querySelectorAll('a[href*="amazon.com"]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (window.fbq) fbq('trackCustom', 'ShopOnAmazon', { button: a.textContent.replace(/\s+/g, ' ').trim() });
    });
  });

  /* ---------- End card: shapes sweep in and the logo builds itself when it scrolls into view ---------- */
  var endcard = document.getElementById('endcard');
  if (endcard && !reduceMotion && 'IntersectionObserver' in window) {
    endcard.classList.add('armed');
    var eio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { endcard.classList.add('play'); eio.disconnect(); }
      });
    }, { threshold: 0.35 });
    eio.observe(endcard);
  }

  /* ---------- Creator application form ---------- */
  var form = document.getElementById('creator-form');
  if (!form) return;
  var done = document.getElementById('form-done');
  var errBox = form.querySelector('.form-error');
  var rateField = form.querySelector('.rate-field');
  var submitBtn = form.querySelector('button[type="submit"]');
  form.elements.t.value = String(Date.now());

  form.addEventListener('change', function (e) {
    if (e.target.name === 'collab') rateField.hidden = e.target.value === 'free-game';
  });

  function showError(msg, field) {
    errBox.textContent = msg;
    errBox.hidden = false;
    if (field && field.focus) field.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errBox.hidden = true;
    var f = form.elements;
    var required = [
      [f.name, 'Add your name.'],
      [f.email, 'Add an email address we can reach you at.'],
      [f.platform, 'Choose your main platform.'],
      [f.handle, 'Add your handle on that platform.'],
      [f.followers, 'Choose your follower range.'],
      [f.location, 'Tell us where you’re based.']
    ];
    for (var i = 0; i < required.length; i++) {
      if (!String(required[i][0].value || '').trim()) return showError(required[i][1], required[i][0]);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) return showError('That email address doesn’t look right. Check it and try again.', f.email);
    if (!form.querySelector('input[name="collab"]:checked')) return showError('Choose the kind of collab you’re interested in.', form.querySelector('input[name="collab"]'));
    if (!f.consent.checked) return showError('Tick the box so we’re allowed to email you back.', f.consent);

    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    fetch('/api/creators', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.ok, j: j }; });
    }).then(function (res) {
      if (!res.ok) throw new Error((res.j && res.j.error) || 'send');
      form.hidden = true;
      done.hidden = false;
      done.focus();
      if (window.fbq) fbq('trackCustom', 'CreatorApplication', { platform: data.platform, followers: data.followers });
    }).catch(function (err) {
      var msg = err && err.message && err.message !== 'send' && err.message !== 'Failed to fetch' ? err.message : 'Your application didn’t send. Check your connection and try again.';
      showError(msg);
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send my application';
    });
  });
})();
