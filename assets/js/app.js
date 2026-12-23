/* Zahraan — web app */
  (function () {
    'use strict';

    var BIZ = {
      name: "Zahraan",
      phone: '+91 88700 73370',
      whatsapp: '918870073370',
      doordash: '',
      address: '1st Floor, Plot No: 2 & 3, 1st Cross, Nellithope, Anna Nagar, Puducherry, 605005',
      onlineOrders: true,
      email: 'zahraan@gmail.com',
      instagram: 'https://www.instagram.com/zahraan_pondicherry/', igHandle: '@zahraan_pondicherry',
      comingSoon: false,
      taxRate: 0.0825,
      prepMinutes: 20,
      hours: { 0: [[11, 23]], 1: [[11, 23]], 2: [[11, 23]], 3: [[11, 23]], 4: [[11, 23]], 5: [[11, 23]], 6: [[11, 23]] },
    };

    // ================= table QR: a guest who scans the code on a table orders from that table =================
    var TABLE = null, _tableOff = (function () {
      var q = new URLSearchParams(location.search).get('table');
      if (q && /^[A-Za-z0-9-]{1,6}$/.test(q)) { try { sessionStorage.setItem('ak-table', q); } catch (e) { } return q; }
      try { return sessionStorage.getItem('ak-table'); } catch (e) { return null; }
    })();
    var TABLE_FRESH = false;

    // ================= helpers =================
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var money = function (n) { return +n > 0 ? '₹' + (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, '') : ''; };
    var mp = function (n, pre) { var m = money(n); return m ? (pre || '') + m : ''; };
    var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var seoAlt = function (it, fallback) {
      if (it && it.alt) return it.alt;
      var n = (it && it.name ? String(it.name) : (fallback || 'Zahraan Special')).replace(/\s*\((Half|Quarter)[^)]*\)/i, '').trim();
      return n + ' - Zahraan non-veg hotel in Pondicherry';
    };
    var store = {
      get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
      set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    };
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var isPhone = function () { return window.innerWidth <= 820; };
    var IN_PAGES = /\/pages\/[^/]+$/i.test(location.pathname.replace(/\\/g, '/'));
    var ROOT_PFX = IN_PAGES ? '../' : '';
    var PAGE_PFX = IN_PAGES ? '' : 'pages/';
    var PHOTO = {};
    var IMG = function (k, w, q) {
      if (!k) return ROOT_PFX + 'assets/images/placeholder.jpg';
      var u = /^(https?:|assets\/|img\/|placeholder\.jpg|intro\/|desserts\/|Food-Menu\/|hero-images\/|preloader-images\/|founders\/|data:)/.test(k) ? k : (PHOTO[k] || 'img/p/' + k + '.webp');
      if (/cdn\.sanity\.io/.test(u)) return u + (u.indexOf('?') < 0 ? '?' : '&') + 'w=' + (w || 1100) + '&fit=max&auto=format&q=' + (q || 82);
      if (/^(https?:|data:|\/|\.\.\/)/.test(u)) return u;
      return ROOT_PFX + (/^assets\//.test(u) ? u : 'assets/images/' + u);
    };
    var HEAT = ['Mild', 'Medium', 'Andhra Hot'];
    var DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var icon = function (id, s) { return '<svg width="' + (s || 18) + '" height="' + (s || 18) + '"><use href="#i-' + id + '"/></svg>'; };
    var fmtTime = function (h) { var hh = Math.floor(h), mm = Math.round((h - hh) * 60); if (mm === 60) { hh++; mm = 0; } var ap = hh >= 12 && hh < 24 ? 'PM' : 'AM', h12 = ((hh + 11) % 12) + 1; return h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap; };

    // ================= state =================
    var MENU = null, BYID = {}, BYIMG = {}, INGR = null;
    var bag = store.get('ak-bag', []);           // [{id, qty, heat, note}]
    var favs = store.get('ak-fav', []);
    var heatPref = store.get('ak-heat', 1);
    var filters = { q: '', veg: false, vegan: false, gf: false, nf: false, saved: false };
    var scanStream = null, scanTimer = 0;
    var lenis = null;

    // ================= smooth scroll (Lenis + GSAP ScrollTrigger) =================
    function initScroll() {
      if (!reduce && window.Lenis) {
        lenis = new window.Lenis({
          duration: 1.4,
          easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
          wheelMultiplier: 0.9,
          touchMultiplier: 1.5,
          smoothWheel: true
        });
        if (window.gsap && window.ScrollTrigger) {
          window.gsap.registerPlugin(window.ScrollTrigger);
          lenis.on('scroll', window.ScrollTrigger.update);
          window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
          window.gsap.ticker.lagSmoothing(0);
          window.gsap.utils.toArray('#story .art, #banquet .bq-pic').forEach(function (el) {
            window.gsap.to(el, {
              yPercent: -6,
              ease: 'none',
              scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 1.2 }
            });
          });
        } else {
          var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
          requestAnimationFrame(raf);
        }
      }
      var hd = $('#hd'), last = 0;
      var onScroll = function () {
        var y = window.scrollY;
        hd.classList.toggle('hide', y > 260 && y > last + 2 && !document.body.classList.contains('locked'));
        if (y < last - 2 || y < 260) hd.classList.remove('hide');
        last = y;
        parallax();
        updateJourney();
        var stBtn = $('#scrollTopBtn'); if (stBtn) stBtn.classList.toggle('show', y > 360);
        var hz = document.getElementById('top'); if (hz) hz.style.setProperty('--sy', Math.min(1.5, y / Math.max(1, hz.offsetHeight)).toFixed(3));
        var sp = $('#sprog'); if (sp) sp.style.transform = 'scaleX(' + Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(4) + ')';
      };
      if (lenis) lenis.on('scroll', onScroll); else window.addEventListener('scroll', onScroll, { passive: true });
    }
    function scrollToId(id) {
      var t = document.getElementById(id);
      if (!t) {
        var pages = { menu: PAGE_PFX + 'menu.html', specials: ROOT_PFX + 'index.html#specials', dinein: ROOT_PFX + 'index.html#dinein', amenities: ROOT_PFX + 'index.html#amenities', reviews: ROOT_PFX + 'index.html#reviews', map: PAGE_PFX + 'spice-map.html', story: PAGE_PFX + 'about.html', founders: PAGE_PFX + 'about.html#founders', visit: PAGE_PFX + 'visit.html', top: ROOT_PFX + 'index.html', why: ROOT_PFX + 'index.html#why' };
        if (pages[id]) { location.href = pages[id]; return; }
        return;
      }
      var off = id.indexOf('cat-') === 0 ? -150 : (id === 'top' ? 0 : -70);
      if (lenis) lenis.scrollTo(t, { offset: off, duration: 1.3 });
      else window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY + off, behavior: 'smooth' });
    }
    function lock(on) {
      on = on || (typeof mpOpen !== 'undefined' && mpOpen);
      document.body.classList.toggle('locked', on);
      if (lenis) { if (on) lenis.stop(); else lenis.start(); }
      document.documentElement.style.overflow = on ? 'hidden' : '';
    }

    // ================= soft fades, parallax, tilt, glow =================
    var io = null;
    function reveal(root) {
      var els = $$('.fx:not(.in)', root);
      if (reduce || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
      if (!io) io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      els.forEach(function (e) { io.observe(e); });
    }
    var parEls = [];
    function parallax() {
      if (reduce) return;
      var vh = window.innerHeight;
      parEls.forEach(function (e) {
        var r = e.parentElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
        var k = parseFloat(e.getAttribute('data-par')), c = (r.top + r.height / 2 - vh / 2);
        e.style.transform = (e.dataset.base || '') + ' translate3d(0,' + (c * k).toFixed(1) + 'px,0)';
      });
    }
    function tilt() { /* 3D tilt hover animation disabled */ }
    document.addEventListener('pointermove', function (e) {
      var b = e.target.closest && e.target.closest('.btn'); if (!b) return;
      var r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });

    /* Pointer spotlight glow tracking disabled */
    (function () {
      var hero = document.getElementById('top'); if (!hero || reduce) return;
      hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); hero.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); hero.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); }, { passive: true });
      hero.addEventListener('pointerleave', function () { hero.style.setProperty('--px', 0); hero.style.setProperty('--py', 0); });
    })();
    // bees drift around the ghee jars and scatter from the pointer
    (function () {
      var box = document.getElementById('bees'); if (!box || reduce) return;
      var art = box.parentElement, bees = $$('.bee', box), vis = false, px = -9, py = -9, t0 = performance.now();
      var P = [[.30, .40, .17, .13, .9, 1.3, 0], [.58, .26, .2, .1, 1.1, .8, 2], [.74, .58, .14, .16, .7, 1.1, 4], [.46, .72, .2, .09, 1.25, .9, 1]];
      var st = bees.map(function () { return { x: .5, y: .5, ox: 0, oy: 0, a: 0 }; });
      art.addEventListener('pointermove', function (e) { var r = art.getBoundingClientRect(); px = (e.clientX - r.left) / r.width; py = (e.clientY - r.top) / r.height; });
      art.addEventListener('pointerleave', function () { px = py = -9; });
      new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) requestAnimationFrame(fly); }).observe(art);
      function fly(now) {
        if (!vis) return;
        var t = (now - t0) / 1000, W = art.clientWidth, H = art.clientHeight;
        bees.forEach(function (b, i) {
          var p = P[i], s = st[i];
          var x = p[0] + p[2] * Math.sin(t * p[4] * .6 + p[6]) + .035 * Math.sin(t * 3.1 * p[4] + p[6]);
          var y = p[1] + p[3] * Math.sin(t * p[5] * .6 + p[6] * 1.3) + .03 * Math.cos(t * 2.7 + p[6]);
          var dx = x + s.ox - px, dy = y + s.oy - py, d = Math.sqrt(dx * dx + dy * dy);
          if (d < .16) { s.ox += dx / (d + .001) * .02; s.oy += dy / (d + .001) * .02; }
          s.ox *= .965; s.oy *= .965;
          var nx = x + s.ox, ny = y + s.oy, vx = nx - s.x, vy = ny - s.y;
          if (Math.abs(vx) + Math.abs(vy) > .0004) s.a = Math.atan2(vy * H, vx * W);
          s.x = nx; s.y = ny;
          var left = Math.cos(s.a) < 0, ang = left ? s.a - Math.PI : s.a;
          b.style.transform = 'translate3d(' + (s.x * W).toFixed(1) + 'px,' + (s.y * H).toFixed(1) + 'px,0) rotate(' + (ang * 57.3 * .35).toFixed(1) + 'deg) scaleX(' + (left ? -1 : 1) + ')';
        });
        requestAnimationFrame(fly);
      }
    })();
    // the map stays a calm preview until tapped, so it never traps page scrolling
    (function () {
      var box = document.getElementById('mapbox'), sh = document.getElementById('mapShield'); if (!box || !sh) return;
      sh.addEventListener('click', function () { box.classList.add('live'); });
      box.addEventListener('mouseleave', function () { box.classList.remove('live'); });
      document.addEventListener('touchstart', function (e) { if (!box.contains(e.target)) box.classList.remove('live'); }, { passive: true });
    })();
    function splitWordmark() {
      var w = $('#wordmark'); if (!w || w.dataset.split) return; w.dataset.split = 1;
      w.innerHTML = w.textContent.split('').map(function (ch, i) { return ch === ' ' ? '<span class="sp"> </span>' : '<span style="--i:' + i + '">' + esc(ch) + '</span>'; }).join('');
    }

    // ================= hours =================
    function hoursToday(d) { return BIZ.hours[d.getDay()] || []; }
    function nowHour(d) { return d.getHours() + d.getMinutes() / 60; }
    function isOpen(d) { var t = nowHour(d); return hoursToday(d).some(function (r) { return t >= r[0] && t < r[1]; }); }
    function fmtShifts(rs) { return rs && rs.length ? rs.map(function (r) { return fmtTime(r[0]) + ' – ' + fmtTime(r[1]); }).join(', ') : 'Closed'; }
    function nextOpening(now) {
      var t = nowHour(now);
      for (var k = 0; k < 8; k++) {
        var d = new Date(now); d.setDate(d.getDate() + k);
        var rs = BIZ.hours[d.getDay()] || [];
        for (var j = 0; j < rs.length; j++) if (k > 0 || rs[j][0] > t) return 'Opens ' + (k === 0 ? fmtTime(rs[j][0]) + ' today' : k === 1 ? 'tomorrow ' + fmtTime(rs[j][0]) : DAY[d.getDay()] + ' ' + fmtTime(rs[j][0]));
      }
      return '';
    }
    function renderHours() {
      var now = new Date(), open = isOpen(now), rows = '';
      for (var i = 1; i <= 7; i++) { var d = i % 7, x = BIZ.hours[d] || []; rows += '<div class="' + (d === now.getDay() ? 'on' : '') + (x.length ? '' : ' shut') + '"><span>' + (d === now.getDay() ? 'Today, ' : '') + DAY[d] + '</span><span>' + (x.length ? x.map(function (r) { return '<em>' + fmtTime(r[0]) + ' – ' + fmtTime(r[1]) + '</em>'; }).join('') : 'Closed') + '</span></div>'; }
      var hrsEl = $('#hours'); if (hrsEl) hrsEl.innerHTML = rows;
      if (BIZ.comingSoon) { if ($('#openNow')) $('#openNow').textContent = 'Opening soon'; if ($('#liveDot')) $('#liveDot').classList.add('soon'); if ($('#todayHours')) $('#todayHours').textContent = (CONTENT && CONTENT.settings && CONTENT.settings.comingSoonLine) || 'Opening soon'; return; }
      if ($('#openNow')) $('#openNow').textContent = open ? 'Open now' : 'Closed now';
      if ($('#liveDot')) $('#liveDot').classList.toggle('off', !open);
      var cur = hoursToday(now).filter(function (r) { var t = nowHour(now); return t >= r[0] && t < r[1]; })[0];
      if ($('#todayHours')) $('#todayHours').textContent = open ? 'Until ' + fmtTime(cur[1]) + ' today' : nextOpening(now);
    }

    // ================= business links =================
    function waUrl(text) { return 'https://wa.me/' + (BIZ.whatsapp || '') + '?text=' + encodeURIComponent(text || ("Hi Zahraan! ")); }
    function ddUrl() { return BIZ.doordash || 'https://www.doordash.com/search/store/' + encodeURIComponent(BIZ.name) + '/'; }
    function telHref() { return 'tel:' + BIZ.phone.replace(/[^+\d]/g, ''); }
    function mailHref(subject, body) { return 'mailto:' + BIZ.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body); }
    function wireBiz() {
      var q = encodeURIComponent(BIZ.address);
      var dl = $('#dirLink'); if (dl) dl.href = 'https://maps.app.goo.gl/sQ2WRVr72xXwnDPX9';
      var gm = $('#gmap'); if (gm && !gm.getAttribute('src')) gm.src = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d4122.180696446297!2d79.80871537592144!3d11.9316015273866!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a536100242253b9%3A0xac5c5fba933b1516!2sZahraan%20Non%20Veg%20Hotel!5e1!3m2!1sen!2sin!4v1797834890586!5m2!1sen!2sin';
      if ($('#addr')) { $('#addr').textContent = BIZ.address; $('#addr').classList.remove('ph'); }
      if ($('#tbAddr')) { $('#tbAddr').textContent = (CONTENT && CONTENT.settings && CONTENT.settings.shortAddress) || BIZ.address; $('#tbAddr').classList.remove('ph'); }
      var t = $('#tel'); if (t) { t.textContent = BIZ.phone; t.href = telHref(); t.classList.remove('ph'); }
      var m = $('#mail'); if (m) { m.textContent = BIZ.email; m.href = 'mailto:' + BIZ.email; m.classList.remove('ph'); }
      if ($('#yr')) $('#yr').textContent = new Date().getFullYear();
      var dd = $('#ddLink'); if (dd) { if (BIZ.doordash) { dd.href = BIZ.doordash; dd.target = '_blank'; dd.rel = 'noopener'; dd.textContent = 'Order on DoorDash'; } else dd.classList.add('soon'); }
      $$('.js-dd').forEach(function (a) { if (BIZ.doordash) { a.href = BIZ.doordash; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'DoorDash delivery'; } });
      if (BIZ.instagram) $$('.js-ig').forEach(function (a) { a.href = BIZ.instagram; a.target = '_blank'; a.rel = 'noopener'; var h = a.querySelector('[data-handle]') || (a.dataset.handle != null ? a : null); if (h) h.textContent = BIZ.igHandle; a.classList.remove('ph'); });
      $$('.js-dir').forEach(function (a) { a.href = 'https://maps.app.goo.gl/sQ2WRVr72xXwnDPX9'; });
      $$('.js-addr').forEach(function (a) { a.textContent = BIZ.address; a.classList.remove('ph'); });
      $$('.js-call').forEach(function (a) { a.href = telHref(); });
      $$('.hd .btn.js-call').forEach(function (a) { a.textContent = 'Call ' + BIZ.phone.replace('+91 ', ''); });
      $$('.js-tel').forEach(function (a) { a.textContent = BIZ.phone; a.href = telHref(); a.classList.remove('ph'); });
      $$('.js-mail').forEach(function (a) { a.textContent = BIZ.email; a.href = 'mailto:' + BIZ.email; a.classList.remove('ph'); });
      $$('.js-mail-banquet').forEach(function (a) { a.href = mailHref("Banquet hall enquiry", "Hi Zahraan,\n\nI'd like to ask about the banquet hall.\n\nOccasion:\nDate:\nNumber of guests:\nDécor needed (yes/no):\nCatering needed (yes/no):\n\nName:\nPhone:\n"); });
      var mo = $('#mapOpen'); if (mo) mo.textContent = BIZ.comingSoon ? 'Opening soon' : (isOpen(new Date()) ? 'Open now' : nextOpening(new Date()));
    }

    // ================= rendering =================
    var STEAM = '<svg class="steam" viewBox="0 0 120 140" aria-hidden="true"><path d="M40 140 C 26 110, 54 92, 40 64 S 50 24, 40 0"/><path d="M62 140 C 48 112, 76 90, 62 60 S 72 22, 62 0"/><path d="M84 140 C 70 108, 98 92, 84 66 S 94 26, 84 2"/></svg>';
    function steamFor(categoryId) {
      return CAT[categoryId] && CAT[categoryId].showSteam === false ? '' : STEAM;
    }
    // Only animate the dishes in view, even when the full menu is expanded.
    var steamObserver = 'IntersectionObserver' in window && new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle('steam-offscreen', !entry.isIntersecting);
      });
    });
    function watchSteam(root) {
      if (steamObserver) $$('.steam', root).forEach(function (el) { steamObserver.observe(el); });
    }
    var _aosCycle = ['fade-right', 'zoom-in', 'fade-up', 'fade-left'];
    function card(it, cls, delay, aosAnim, aosDur) {
      var tags = it.tags.map(function (t) { return t === 'V' ? '<span class="tag V">' + icon('leaf', 11) + 'VEGAN</span>' : '<span class="tag ' + t + '">' + ({ VG: 'VEG', GF: 'GF', N: 'NUTS' })[t] + '</span>'; }).join('');
      if (it.signature) tags = '<span class="tag sig">SIGNATURE</span>' + tags; else if (it.weekend) tags = '<span class="tag wk">WEEKEND</span>' + tags; else if (it.special) tags = '<span class="tag sig">SPECIAL</span>' + tags;
      var isFav = favs.indexOf(it.id) >= 0;
      var dl = Math.round((+delay || 0) * 1000);
      return '<article class="item fx ' + (it.vegan ? 'is-vegan ' : '') + (cls || '') + '"' + (delay ? ' style="--d:' + delay + 's"' : '') + ' data-aos="' + (aosAnim || 'zoom-in') + '" data-aos-delay="' + dl + '"' + (aosDur ? ' data-aos-duration="' + aosDur + '"' : '') + ' data-id="' + it.id + '" data-cat="' + esc(it.cat) + '" tabindex="0">' +
        '<div class="im"><img src="' + IMG(it.img) + '" alt="' + esc(seoAlt(it)) + '" loading="lazy" decoding="async">' + steamFor(it.cat) +
        '<button type="button" class="fav' + (isFav ? ' on' : '') + '" data-fav="' + it.id + '" aria-label="' + (isFav ? 'Remove from favorites' : 'Add to favorites') + '" aria-pressed="' + (isFav ? 'true' : 'false') + '" title="' + (isFav ? 'Saved in Favorites' : 'Save to Favorites') + '">' + icon('heart', 19) + '</button></div>' +
        '<div class="it-b">' +
        '<div class="nm"><h4>' + esc(it.name) + '</h4></div>' +
        (it.desc ? '<p class="card-desc">' + esc(it.desc) + '</p>' : '') +
        '<div class="card-actions"><button class="viewline" data-dish="' + it.id + '">View ' + icon('arrow', 13) + '</button><button class="addline" data-add="' + it.id + '"><b>+</b> Add to Plate</button></div></div></article>';
    }
    function renderAll() {
      var items = MENU.items;
      if ($('#itemCount')) $('#itemCount').textContent = items.length;
      // ticker
      var words = TICKER;
      var t = words.map(function (w) { return w + '<i>✦</i>'; }).join('');
      if ($('#ticker')) $('#ticker').innerHTML = t + t;
      // specials
      var spec = SPEC;
      if ($('#rail')) $('#rail').innerHTML = spec.map(function (k, i) { var it = BYIMG[k]; return it ? card(it, '', (i * .35).toFixed(2), 'fade-right', 1100) : ''; }).join('');
      renderDay(); renderFullMenu();
      // ghee shop
      var pr = $('#prods'); if (pr) { var pa = ['fade-right', 'fade-up', 'fade-up', 'fade-left']; pr.innerHTML = PRODS.map(function (k, i) { return BYIMG[k] ? card(BYIMG[k], '', (i % 4 * .07).toFixed(2), pa[i % 4], 750) : ''; }).join(''); }
      $$('.hot').forEach(function (h) { var it = BYID[h.dataset.dish]; if (it) $('b', h).textContent = money(it.price); });
      $$('.pc[data-dish]').forEach(function (h) { var it = BYID[h.dataset.dish]; if (it) { $('em', h).textContent = shortName(it.name); $('b', h).textContent = money(it.price); h.setAttribute('aria-label', it.name); } });
      renderMap(); renderSpices(); renderTrivia(); renderJourney(); splitWordmark();
      watchSteam(document);
    }
    function menuGroupHtml(l, label) {
      var rowAnims = ['fade-right', 'fade-up', 'fade-up', 'fade-left'];
      var cards = l.map(function (it, n) { return card(it, '', (n % 4 * .07).toFixed(2), rowAnims[n % 4], 750); }).join('');
      var hd = label ? '<div class="mg-head"><p class="mgroup-sub">' + esc(label) + '</p>' + (l.length > 4 ? '<button type="button" class="btn btn--line btn--sm mg-more" data-mg-more data-label="' + esc(label) + '" aria-expanded="false">View All ' + esc(label) + ' →</button>' : '') + '</div>' : '';
      if (l.length <= 4) return hd + '<div class="grid">' + cards + '</div>';
      return '<div class="mg-wrap">' + hd +
        '<div class="mg-stage">' +
        '<div class="grid mg-slider">' + cards + '</div>' +
        '<button type="button" class="mg-ar mg-prev" data-mg="-1" aria-label="Previous dishes"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        '<button type="button" class="mg-ar mg-next" data-mg="1" aria-label="Next dishes"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg></button>' +
        '</div>' +
        '</div>';
    }
    function renderFullMenu() {
      var box = $('#fullMenuList'); if (!box || !MENU) return;
      var nav = $('#fullMenuCats');
      if (nav) {
        nav.innerHTML = MENU.categories.map(function (c) {
          return '<a class="fm-pill" href="#fm-' + esc(c.id) + '">' + esc(c.name) + ' <span>(' + c.count + ')</span></a>';
        }).join('');
      }
      box.innerHTML = MENU.categories.map(function (c) {
        var list = MENU.items.filter(function (i) { return i.cat === c.id; });
        if (c.id === 'drinks') {
          MENU.items.forEach(function (i) {
            if (/^(rose milk|chikku shake)$/i.test(i.name) && list.indexOf(i) < 0) list.push(i);
          });
        }
        if (!list.length) return '';
        var moreBtn = list.length > 4 ? '<button type="button" class="btn btn--line btn--sm mg-more" data-mg-more data-label="' + esc(c.name) + '" aria-expanded="false">View All ' + esc(c.name) + ' →</button>' : '';
        return '<div class="fm-sec" id="fm-' + esc(c.id) + '">' +
          '<div class="fm-hd"><div><p class="kicker">' + esc(KICK[c.id] || c.name) + '</p><h3>' + esc(c.name) + '</h3></div><div class="fm-hd-r"><span>' + list.length + ' items</span>' + moreBtn + '</div></div>' +
          menuGroupHtml(list) +
          '</div>';
      }).join('');
    }

    // ================= menu as separate pages, one per moment of the day =================
    var ORDER = ['starters', 'signatures', 'soup', 'salad', 'seafood', 'pan-asian', 'south-indian', 'turkish', 'biryani', 'north-indian', 'breads', 'continental', 'drinks', 'mojitoes', 'shakes', 'desserts'];
    var MOM = {
      begin: { name: 'Starters, Soup & Salad', when: 'To Begin', clock: 12, cats: ['starters', 'soup', 'salad'], line: 'Crispy starters, warm aromatic soups, and fresh salads to open your meal.' },
      grill: { name: 'Signatures, Seafood & Grills', when: 'House Specials', clock: 14, cats: ['signatures', 'seafood', 'turkish', 'pan-asian'], line: 'Zahraan signatures, coastal catch, Turkish & Al-Faham grills, and Pan Asian wok classics.' },
      mains: { name: 'Indian Mains, Biriyani & Breads', when: 'The Feast', clock: 19, cats: ['south-indian', 'north-indian', 'biryani', 'breads', 'continental'], line: 'Malabar & Chettinadu specialties, North Indian curries, biriyanis, tandoor breads, and continental pastas.' },
      finish: { name: 'Juices, Shakes & Desserts', when: 'Refresh & Finish', clock: 21, cats: ['drinks', 'mojitoes', 'shakes', 'desserts'], line: 'Fresh pressed juices, chilled mojitoes, thick shakes, Kunafa, Royal Falooda, and Elaneer pudding.' }
    };
    var KICK = { starters: 'Crispy & sizzling beginnings', signatures: 'Zahraan house specials', soup: 'Warm & aromatic broths', salad: 'Fresh, crisp & zesty', seafood: 'Coastal & fresh catch', 'pan-asian': 'Wok-tossed favourites', 'south-indian': 'Malabar & Chettinadu heritage', turkish: 'Charcoal-grilled & Persian inspired', biryani: 'Aromatic & slow-cooked', 'north-indian': 'Rich gravies & classic curries', breads: 'Fresh from the clay oven & tawa', drinks: 'Fresh juices & coolers', mojitoes: 'Chilled virgin mojitoes', shakes: 'Thick shakes & milk coolers', desserts: 'Sweet endings & ice creams', continental: 'Creamy & spicy pastas', vegan: 'Plant-based · No dairy, no ghee' };
    var CAT = {};
    function momentOf(id) { for (var k in MOM) if (MOM[k] && MOM[k].cats && MOM[k].cats.indexOf(id) >= 0) return k; return Object.keys(MOM)[0] || 'finish'; }
    function clock(h) {
      var t = ''; for (var i = 0; i < 12; i++) t += '<line x1="20" y1="3.6" x2="20" y2="' + (i % 3 ? 5.4 : 7) + '" transform="rotate(' + i * 30 + ' 20 20)"/>';
      return '<svg class="clock" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.4"/><g class="tk">' + t + '</g><line class="hh" x1="20" y1="20" x2="20" y2="11" style="--a:' + ((h % 12) * 30) + 'deg"/><line class="mh" x1="20" y1="20" x2="20" y2="6.6" style="--a:0deg"/><circle class="cd" cx="20" cy="20" r="1.9"/></svg>';
    }
    var JAR = '<svg class="clock" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.4"/><path d="M14 13h12v3l2 3v11a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V19l2-3z" fill="none" stroke-width="1.6"/><path d="M13 22h14" stroke-width="1.4"/></svg>';
    function tileHtml(c, i) {
      var anim = _aosCycle[i % _aosCycle.length];
      return '<div class="tile fx" style="--d:' + (i * .07).toFixed(2) + 's" data-aos="' + anim + '" data-aos-delay="' + (i % 4 * 60) + '" data-go="cat-' + c.id + '"><img src="' + IMG(c.img, 900) + '" alt="' + esc(seoAlt(c)) + '" loading="lazy">' + steamFor(c.id) + '<div class="tt"><h3>' + esc(c.name) + '</h3></div><span class="count">' + c.count + ' ' + (c.id === 'drinks' || c.id === 'mojitoes' || c.id === 'shakes' ? 'drinks' : c.id === 'ghee' ? 'items' : 'dishes') + ' &nbsp;→</span></div>';
    }
    function renderDay() {
      var dayEl = $('#day'); if (!dayEl) return;
      dayEl.innerHTML = Object.keys(MOM).map(function (k) {
        var M = MOM[k], sl = M.cats.length > 4;
        var tiles = '<div class="mtiles n' + M.cats.length + (sl ? ' is-slider' : '') + '">' + M.cats.map(function (id, i) { return tileHtml(CAT[id], i); }).join('') + '</div>';
        if (sl) tiles = '<div class="mtiles-wrap">' + tiles +
          '<button type="button" class="mt-ar mt-prev" data-mt="-1" aria-label="Previous categories"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' +
          '<button type="button" class="mt-ar mt-next" data-mt="1" aria-label="Next categories"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg></button></div>';
        return '<div class="moment" data-m="' + k + '"><div class="mlabel fx"><p class="kicker">' + esc(M.when) + '</p><h3>' + esc(M.name) + '</h3><p>' + esc(M.line) + '</p></div>' + tiles + '</div>';
      }).join('');
    }
    function scene(m) {
      var h = '<div class="sky"></div><div class="sun"></div><div class="rays"></div>', i;
      if (m === 'morning') {
        [[16, 30, -6, 1], [24, 37, -17, .78], [12, 44, -29, .62]].forEach(function (b) { h += '<span class="bird" style="--y:' + b[0] + '%;--t:' + b[1] + 's;--dl:' + b[2] + 's;--s:' + b[3] + '"><svg viewBox="0 0 24 10"><path d="M1 7 Q6 1 12 7 Q18 1 23 7"/></svg></span>'; });
        h += '<div class="mist"></div>';
      }
      if (m === 'lunch') h += '<svg class="leaf l1" viewBox="0 0 120 300"><path d="M60 300 C 6 220, -4 110, 60 0 C 124 110, 114 220, 60 300Z"/><path class="rib" d="M60 296 L60 8"/></svg><svg class="leaf l2" viewBox="0 0 120 300"><path d="M60 300 C 6 220, -4 110, 60 0 C 124 110, 114 220, 60 300Z"/><path class="rib" d="M60 296 L60 8"/></svg>';
      if (m === 'evening') {
        var pts = [], bulbs = '';
        for (i = 0; i <= 40; i++) { var x = i / 40, f = x < .5 ? x / .5 : (x - .5) / .5; pts.push((x * 1000).toFixed(0) + ',' + (10 + 50 * Math.sin(Math.PI * f)).toFixed(1)); }
        for (i = 1; i < 20; i++) { var x2 = i / 20, f2 = x2 < .5 ? x2 / .5 : (x2 - .5) / .5; bulbs += '<i style="left:' + (x2 * 100).toFixed(1) + '%;top:' + (10 + 50 * Math.sin(Math.PI * f2) + 2).toFixed(1) + 'px;--dl:' + (-(i * .53) % 2.4).toFixed(2) + 's"></i>'; }
        h += '<div class="lights"><svg viewBox="0 0 1000 80" preserveAspectRatio="none"><polyline points="' + pts.join(' ') + '"/></svg>' + bulbs + '</div>';
        var seed = 7; for (i = 0; i < 28; i++) { seed = (seed * 9301 + 49297) % 233280; var a = seed / 233280; seed = (seed * 9301 + 49297) % 233280; var b2 = seed / 233280; h += '<i class="star" style="left:' + (a * 100).toFixed(1) + '%;top:' + (16 + b2 * 34).toFixed(1) + '%;--dl:' + (-(a * 3)).toFixed(2) + 's"></i>'; }
      }
      if (m === 'pantry') h += '<div class="window"></div>';
      return h + '<div class="haze"></div>';
    }
    function renderCat(id) {
      var c = CAT[id], m = momentOf(id), M = id === 'vegan' ? { clock: null, line: VEGAN_LINE } : MOM[m];
      var list = id === 'vegan' ? MENU.items.filter(function (it) { return it.vegan; }).map(function (it) { return Object.assign({}, it, { sub: CAT[it.cat].name }); }) : MENU.items.filter(function (it) { return it.cat === id; }), subs = [];
      if (id === 'drinks') {
        MENU.items.forEach(function (it) {
          if (/^(rose milk|chikku shake)$/i.test(it.name) && list.indexOf(it) < 0) list.push(it);
        });
      }
      list.forEach(function (it) { if (subs.indexOf(it.sub) < 0) subs.push(it.sub); });
      var vegN = list.filter(function (it) { return it.veg; }).length, min = Math.min.apply(null, list.map(function (it) { return it.price; }));
      var star = list.filter(function (it) { return it.signature || it.weekend; })[0] || list[0];
      var k = ORDER.indexOf(id), nx = ORDER[(k + 1) % ORDER.length], pv = ORDER[(k + ORDER.length - 1) % ORDER.length];
      var others = ORDER.filter(function (o) { return o !== id; });
      var sameMoment = (M.cats || []).filter(function (o) { return o !== id && CAT[o]; });
      var also = sameMoment.concat(others.filter(function (o) { return sameMoment.indexOf(o) < 0; })).slice(0, 4);
      return '<div class="mp-bar"><button type="button" class="mp-cat-scroll" data-cat-scroll="-1" aria-label="Scroll categories left" aria-controls="mpCategoryList"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m14 6-6 6 6 6"/></svg></button><div class="mp-pills" id="mpCategoryList" tabindex="0" role="region" aria-label="Menu categories" data-lenis-prevent>' + ORDER.map(function (o) { return '<button class="mp-pill' + (o === id ? ' on' : '') + '" data-cat="' + o + '">' + (CAT[o].img ? '<img src="' + IMG(CAT[o].img, 120) + '" alt="' + esc(seoAlt(CAT[o])) + '">' : '<i class="dot" data-m="' + momentOf(o) + '"></i>') + esc(CAT[o].name) + '</button>'; }).join('') + '</div><button type="button" class="mp-cat-scroll" data-cat-scroll="1" aria-label="Scroll categories right" aria-controls="mpCategoryList"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m10 6 6 6-6 6"/></svg></button></div>' +
        '<section class="mp-hero play" id="mpHero" data-m="' + m + '"><div class="scene">' + scene(m) + '</div>' +
        '<div class="mp-in"><div class="mp-txt">' +
        '<p class="kicker">' + esc(KICK[id]) + '</p>' +
        '<div class="mp-title-row"><h2>' + esc(c.name) + '</h2><div class="mp-meta"><span>' + list.length + (id === 'drinks' || id === 'mojitoes' || id === 'shakes' ? ' drinks' : id === 'ghee' ? ' items' : ' dishes') + '</span>' + (vegN && id !== 'drinks' && id !== 'mojitoes' && id !== 'shakes' && id !== 'ghee' && id !== 'vegan' ? '<span>' + vegN + ' vegetarian</span>' : '') + (min > 0 ? '<span>From ' + money(min) + '</span>' : '') + '</div></div>' +
        '<p>' + esc(c.blurb) + ' ' + esc(M.line) + '</p>' +
        '<div class="mp-also"><small class="mp-also-hd">ALSO EXPLORE</small><div class="mp-also-row">' + also.map(function (o) { var co = CAT[o]; return '<button class="mp-also-card" data-cat="' + o + '"><img src="' + IMG(co.img, 160) + '" alt="' + esc(seoAlt(co)) + '"><span><b>' + esc(co.name) + '</b><small>' + co.count + (o === 'drinks' || o === 'mojitoes' || o === 'shakes' ? ' drinks' : ' dishes') + ' →</small></span></button>'; }).join('') + '</div></div>' +
        '</div><div class="mp-photo" id="mpPhoto"><div class="pf"><img id="mpSlideImg" draggable="false" ' + (star ? 'data-dish="' + star.id + '" ' : '') + 'src="' + IMG(star ? star.img : c.img, 1100) + '" alt="' + esc(seoAlt(star || c)) + '">' + steamFor(star ? star.cat : id) + '</div>' +
        (star && list.length > 1 ? (function () { var si = Math.max(0, list.indexOf(star)), nxItem = list[(si + 1) % list.length]; return '<button type="button" class="mp-loved" id="mpLoved"><img src="' + IMG(nxItem.img) + '" alt="' + esc(seoAlt(nxItem)) + '"><span><small>UP NEXT · ' + (((si + 1) % list.length) + 1) + '/' + list.length + '</small><b>' + esc(nxItem.name) + '</b><em>' + money(nxItem.price) + '</em></span></button>'; })() : (star ? '<button type="button" class="mp-loved" id="mpLoved" data-dish="' + star.id + '"><img src="' + IMG(star.img) + '" alt="' + esc(seoAlt(star)) + '"><span><small>TRY FIRST</small><b>' + esc(star.name) + '</b><em>' + money(star.price) + '</em></span></button>' : '')) +
        '</div></div></section>' +
        '<div class="mp-body" id="mpBody">' + subs.map(function (sb) {
          var l = list.filter(function (it) { return it.sub === sb; });
          return menuGroupHtml(l, sb);
        }).join('') + '<p class="empty" id="empty">Nothing on this page matches those filters.</p></div>' +
        '<div class="mp-next"><button class="mp-prev" data-cat="' + pv + '">' + icon('arrow', 16) + '<span>' + esc(CAT[pv].name) + '</span></button>' +
        '<button class="mp-nx" data-cat="' + nx + '" data-m="' + momentOf(nx) + '"><img src="' + IMG(CAT[nx].img, 300) + '" alt="' + esc(seoAlt(CAT[nx])) + '"><span><small>Next up · ' + esc(MOM[momentOf(nx)].name) + '</small><b>' + esc(CAT[nx].name) + '</b></span>' + icon('arrow', 22) + '</button></div>' +
        (function () { var ft = $('footer.foot'); return ft ? ft.outerHTML.replace(/id="(wordmark|yr)"/g, '') : ''; })();
    }
    var mpOpen = false, mpCat = null, mpN = 0, mpSlideTimer = null;
    function updateCategoryScroll() {
      var track = $('#mpCategoryList');
      if (!track) return;
      var bar = track.parentElement, max = track.scrollWidth - track.clientWidth;
      $('[data-cat-scroll="-1"]', bar).disabled = track.scrollLeft <= 1;
      $('[data-cat-scroll="1"]', bar).disabled = track.scrollLeft >= max - 1;
    }
    function initCategoryScroll() {
      var track = $('#mpCategoryList');
      if (!track) return;
      $$('[data-cat-scroll]', track.parentElement).forEach(function (button) {
        button.addEventListener('click', function () {
          track.scrollBy({ left: Number(button.dataset.catScroll) * track.clientWidth * .75, behavior: reduce ? 'auto' : 'smooth' });
        });
      });
      track.addEventListener('scroll', updateCategoryScroll, { passive: true });
      requestAnimationFrame(function () {
        var active = $('.mp-pill.on', track);
        if (active) track.scrollLeft += active.getBoundingClientRect().left - track.getBoundingClientRect().left - (track.clientWidth - active.offsetWidth) / 2;
        updateCategoryScroll();
      });
      if (document.fonts) document.fonts.ready.then(updateCategoryScroll);
    }
    window.addEventListener('resize', updateCategoryScroll, { passive: true });
    function initMpSlider(id) {
      if (mpSlideTimer) { clearInterval(mpSlideTimer); mpSlideTimer = null; }
      var list = id === 'vegan' ? MENU.items.filter(function (it) { return it.vegan; }) : MENU.items.filter(function (it) { return it.cat === id; });
      if (list.length <= 1) return;
      var im = $('#mpSlideImg'), lv = $('#mpLoved'), wrap = $('#mpPhoto');
      if (!im || !lv) return;
      var cur = Math.max(0, list.findIndex(function (x) { return x.id === im.dataset.dish; }));
      var show = function (n) {
        cur = (n + list.length) % list.length;
        var d = list[cur], nxIdx = (cur + 1) % list.length, nxItem = list[nxIdx];
        im.style.opacity = '0.25';
        im.dataset.dish = d.id;
        setTimeout(function () {
          im.src = IMG(d.img, 1100);
          im.alt = seoAlt(d);
          im.style.opacity = '1';
        }, 180);
        $('img', lv).src = IMG(nxItem.img);
        $('small', lv).textContent = 'UP NEXT · ' + (nxIdx + 1) + '/' + list.length;
        $('b', lv).textContent = nxItem.name;
        $('em', lv).textContent = money(nxItem.price);
      };
      var start = function () { if (mpSlideTimer) clearInterval(mpSlideTimer); mpSlideTimer = setInterval(function () { show(cur + 1); }, 3500); };
      var stop = function () { if (mpSlideTimer) { clearInterval(mpSlideTimer); mpSlideTimer = null; } };
      lv.onclick = function (e) { e.stopPropagation(); show(cur + 1); start(); };
      var pf = $('.pf', wrap);
      if (pf) {
        var sx = 0, dx = 0, dragging = false, didDrag = false;
        pf.onpointerdown = function (e) {
          if (e.button && e.button !== 0) return;
          sx = e.clientX; dx = 0; dragging = true; didDrag = false;
          pf.classList.add('is-drag');
          stop();
          try { pf.setPointerCapture(e.pointerId); } catch (err) { }
        };
        pf.onpointermove = function (e) {
          if (!dragging) return;
          dx = e.clientX - sx;
          if (Math.abs(dx) > 8) didDrag = true;
          im.style.transform = 'translateX(' + (dx * 0.22).toFixed(1) + 'px)';
        };
        var endDrag = function () {
          if (!dragging) return;
          dragging = false;
          pf.classList.remove('is-drag');
          im.style.transform = '';
          if (dx <= -45) show(cur + 1);
          else if (dx >= 45) show(cur - 1);
          dx = 0;
          start();
        };
        pf.onpointerup = endDrag;
        pf.onpointercancel = endDrag;
        pf.addEventListener('click', function (e) {
          if (didDrag) { e.preventDefault(); e.stopPropagation(); didDrag = false; }
        }, true);
      }
      if (wrap) { wrap.onmouseenter = stop; wrap.onmouseleave = start; }
      start();
    }
    function openCat(id, push) {
      if (!CAT[id]) return;
      var pg = $('#mpage'), first = !mpOpen;
      if (layer) closeLayer(true, true);
      $('#scrim').classList.remove('on');
      var draw = function () {
        var view = $('#mpView');
        if (steamObserver) $$('.steam', view).forEach(function (el) { steamObserver.unobserve(el); });
        mpCat = id; view.innerHTML = renderCat(id);
        watchSteam(view);
        pg.dataset.m = momentOf(id); pg.scrollTop = 0;
        applyFilters(); reveal($('#mpView')); bindScene(); initMpSlider(id); initMpAos(); initCategoryScroll();
        requestAnimationFrame(function () { pg.classList.remove('swap'); });
      };
      if (first) { mpOpen = true; lock(true); draw(); pg.classList.add('on'); }
      else { pg.classList.add('swap'); setTimeout(draw, reduce ? 0 : 300); }
      if (push !== false) {
        var g = history.state && history.state.g ? { g: 1 } : {};
        if (layerH) { layerH = false; mpN = first ? 1 : mpN + 1; history.replaceState(Object.assign(g, { cat: id, mp: mpN }), '', '#menu-' + id); }
        else if (first) { mpN = 1; history.pushState(Object.assign(g, { cat: id, mp: 1 }), '', '#menu-' + id); }
        else history.replaceState(Object.assign(g, { cat: id, mp: mpN }), '', '#menu-' + id);
      }
    }
    function closeMp(viaPop) {
      if (mpSlideTimer) { clearInterval(mpSlideTimer); mpSlideTimer = null; }
      if (!mpOpen) return;
      if (!viaPop) {
        var n = layerH ? 1 : 0;
        if (layer) closeLayer(true, true);
        layerH = false;
        if (mpN) { history.go(-(n + mpN)); return; }
        if (n) { popSkip++; history.back(); }
      }
      mpOpen = false; mpN = 0; $('#mpage').classList.remove('on');
      if (!layer) lock(false);
      if (location.hash.indexOf('#menu-') === 0) history.replaceState(history.state && history.state.g ? { g: 1 } : null, '', location.pathname + location.search);
    }
    // phones: one stray edge swipe on the home page shows a hint instead of leaving
    var guardOn = false, touchy = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    document.addEventListener('click', function () {
      if (!touchy || guardOn || mpOpen || layer) return;
      var s = history.state; if (s && (s.g || s.cat || s.layer)) return;
      history.pushState({ g: 1 }, '', location.href); guardOn = true;
    }, true);
    window.addEventListener('popstate', function () {
      if (popSkip) { popSkip--; return; }
      var st = history.state || {};
      if (layer && !st.layer) { layerH = false; closeLayer(false, true); }
      var mm = location.hash.match(/^#menu-([a-z]+)/);
      if (mm) { if (!mpOpen || mpCat !== mm[1]) openCat(mm[1], false); mpN = st.mp || 0; return; }
      if (mpOpen) { closeMp(true); return; }
      if (guardOn && !st.g && !st.layer) { guardOn = false; toast('<span>Swipe back again to leave Zahraan’s Kitchen</span>'); }
    });
    function initMpAos() {
      var pg = $('#mpage'); if (!pg) return;
      var els = $$('[data-aos]', pg);
      els.forEach(function (el) { el.classList.remove('aos-animate'); });
      if (reduce || !('IntersectionObserver' in window)) {
        els.forEach(function (el) { el.classList.add('aos-animate'); });
        return;
      }
      if (pg._aosObs) pg._aosObs.disconnect();
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('aos-animate'); obs.unobserve(en.target); }
        });
      }, { root: pg, threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
      pg._aosObs = obs;
      els.forEach(function (el) { obs.observe(el); });
    }
    function bindScene() {
      var hero = $('#mpHero'); if (!hero || reduce) return;
      hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); hero.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); hero.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });
      hero.addEventListener('pointerleave', function () { hero.style.setProperty('--px', 0); hero.style.setProperty('--py', 0); });
      var ph = $('.mp-photo .pf', hero); if (ph) tilt(ph);
    }
    $('#mpage').addEventListener('scroll', function () { var h = $('#mpHero'); if (h) h.style.setProperty('--sy', Math.min(1, this.scrollTop / 600).toFixed(3)); }, { passive: true });

    // ================= filters (inside a menu page) + search (home) =================
    function applyFilters() {
      var body = $('#mpBody'), any = 0; if (!body) return;
      $$('.item', body).forEach(function (el) {
        var it = BYID[el.dataset.id], ok = true;
        if (filters.veg) ok = it.veg;
        if (ok && filters.vegan) ok = it.vegan;
        if (ok && filters.gf) ok = it.tags.indexOf('GF') >= 0;
        if (ok && filters.nf) ok = it.tags.indexOf('N') < 0;
        if (ok && filters.saved) ok = favs.indexOf(it.id) >= 0;
        el.style.display = ok ? '' : 'none'; if (ok) any++;
      });
      $$('.grid', body).forEach(function (gr) { var v = $$('.item', gr).some(function (e) { return e.style.display !== 'none'; }); gr.style.display = v ? '' : 'none'; var mw = gr.closest('.mg-wrap'); if (mw) mw.style.display = v ? '' : 'none'; var hd = mw ? $('.mg-head', mw) : gr.previousElementSibling; if (hd && hd.classList.contains('mg-head')) hd.style.display = v ? '' : 'none'; });
      var em = $('#empty', body); if (em) em.style.display = any ? 'none' : 'block';
    }
    function renderSearch(q) {
      var box = $('#sres'); q = (q || '').trim().toLowerCase();
      if (q.length < 2) { box.classList.remove('on'); box.innerHTML = ''; return; }
      var hits = MENU.items.filter(function (it) { return (it.name + ' ' + it.desc + ' ' + it.from + ' ' + (it.vegan ? 'vegan ' : '') + (it.veg ? 'vegetarian veg ' : '') + CAT[it.cat].name).toLowerCase().indexOf(q) >= 0; });
      box.innerHTML = hits.length
        ? '<p class="sres-hd">' + hits.length + (hits.length === 1 ? ' dish' : ' dishes') + '</p>' + hits.slice(0, 8).map(function (it) { return '<button class="sr-row" data-dish="' + it.id + '"><img src="' + IMG(it.img) + '" alt="' + esc(seoAlt(it)) + '"><span><b>' + esc(it.name) + '</b><small>' + esc(CAT[it.cat].name) + '</small></span><em>' + money(it.price) + '</em></button>'; }).join('') + (hits.length > 8 ? '<p class="sres-more">Keep typing to narrow it down</p>' : '')
        : '<p class="sres-hd">Nothing matches that yet. Try “biryani”, “al-faham” or “kunafa”.</p>';
      box.classList.add('on');
    }
    function spy() { }

    // ================= dish sheet =================
    var PAIR = { biryani: ['mango-juice', 'kunafa'], 'north-indian': ['naan', 'lemon-mojito'], 'south-indian': ['appam', 'mango-juice'], starters: ['lemon-mojito', 'strawberry-mojito'], drinks: ['kunafa', 'darsaan'], desserts: ['kannur-cocktail', 'chikku-shake'], breads: ['butter-chicken-quarter-half', 'chicken-roast-pepper-cdf-quarter-half-full'] };
    var sheetState = null;
    function getPortions(name) {
      var m = String(name || '').match(/\(([^)]*(?:quarter|half|full|scoop)[^)]*)\)/i);
      if (!m) return [];
      return m[1].split('/').map(function (s) { return s.trim(); }).filter(Boolean);
    }
    function openDish(id) {
      var it = BYID[id]; if (!it) return;
      var portions = getPortions(it.name);
      var defPortion = portions.length ? (portions.indexOf('Half') >= 0 ? 'Half' : portions[0]) : '';
      sheetState = { id: id, qty: 1, heat: heatPref, portion: defPortion, note: defPortion };
      var cleanTitle = portions.length ? it.name.replace(/\s*\([^)]*(?:quarter|half|full|scoop)[^)]*\)/i, '').trim() : it.name;
      var tags = it.tags.map(function (t) { return '<span class="tag ' + t + '">' + ({ V: 'VEGAN', VG: 'VEGETARIAN', GF: 'GLUTEN-FREE', N: 'CONTAINS NUTS' })[t] + '</span>'; }).join(' ');
      $('#sheet').innerHTML =
        '<button class="icon-btn close" data-close aria-label="Close">' + icon('x') + '</button>' +
        '<div class="mcol">' + ingrHtml(id) + '<div class="media" data-tilt><img src="' + IMG(it.img) + '" alt="' + esc(seoAlt(it, cleanTitle)) + '">' + steamFor(it.cat) + '</div></div>' +
        '<div class="body">' +
        (it.from ? '<p class="kicker">' + esc(it.from) + '</p>' : '') +
        '<h3>' + esc(cleanTitle) + '</h3>' +
        (tags || it.price > 0 ? '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px">' + (it.price > 0 ? '<span class="price">' + money(it.price) + '</span>' : '') + tags + '</div>' : '') +
        '<p class="desc">' + esc(it.desc) + '</p>' +
        (portions.length ? '<span class="label">Select Portion</span><div class="sheet-heat" id="sheetPortion">' + portions.map(function (p) { return '<button type="button" data-sp="' + esc(p) + '"' + (p === defPortion ? ' class="on"' : '') + '>' + esc(p) + '</button>'; }).join('') + '</div>' : '') +
        '<div class="sheet-order"><button class="btn btn--wa" id="sheetWa">' + icon('wa', 16) + ' Order Now</button><button class="btn" id="sheetAdd">' + icon('plus', 16) + ' Add to Plate' + mp(it.price, ' · ') + '</button><button type="button" class="icon-btn sheet-fav fav' + (favs.indexOf(id) >= 0 ? ' on' : '') + '" data-fav="' + id + '" aria-label="Save to favorites" aria-pressed="' + (favs.indexOf(id) >= 0 ? 'true' : 'false') + '">' + icon('heart', 20) + '</button></div>' +
        '</div>';
      tilt($('#sheet .media'));
      openLayer('sheet');
      segPos($('#sSeg'));
    }
    function ingrHtml(id) {
      var keys = (INGR && INGR.dishes[id]) || []; if (!keys.length) return '';
      return '<div class="ingr" style="--n:' + keys.length + '"><p class="ingr-hd">What\'s in it <span>· tap to learn</span></p><div class="ingr-row">' + keys.map(function (k, i) {
        var g = INGR.ingredients[k];
        return '<button class="ig ' + (i % 2 ? 'dn' : 'up') + '" data-ig="' + k + '" style="--i:' + i + '"><span class="lb">' + esc(g.name) + '</span><i class="ln"></i><img src="' + IMG(g.img || 'img/ing/' + k + '.webp', 240) + '" alt=""></button>';
      }).join('') + '</div><div class="ingr-note" id="igNote"><p>New to these? Tap any ingredient and we\'ll tell you what it is.</p></div></div>';
    }
    function ingrNote(k, btn) {
      var g = INGR && INGR.ingredients[k]; if (!g) return;
      $$('#sheet .ig').forEach(function (b) { b.classList.toggle('on', b === btn); });
      var also = Object.keys(INGR.dishes).filter(function (d) { return d !== (sheetState && sheetState.id) && INGR.dishes[d].indexOf(k) >= 0 && BYID[d]; });
      var n = $('#igNote');
      n.innerHTML = '<p><b>' + esc(g.name) + '.</b> ' + esc(g.note) + '</p>' + (also.length ? '<div class="ig-also"><span>Also in ' + also.length + (also.length === 1 ? ' dish' : ' dishes') + '</span>' + also.slice(0, 3).map(function (d) { return '<button data-dish="' + d + '">' + esc(shortName(BYID[d].name)) + '</button>'; }).join('') + '</div>' : '');
      n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop');
    }
    function segPos(seg) {
      if (!seg) return; var on = $('button.on', seg), bg = $('.seg-bg', seg); if (!on) return;
      bg.style.left = on.offsetLeft + 'px'; bg.style.width = on.offsetWidth + 'px';
    }

    // ================= bag =================
    function bagCount() { return bag.reduce(function (s, l) { return s + l.qty; }, 0); }
    function subtotal() { return bag.reduce(function (s, l) { var it = BYID[l.id]; return s + (it ? it.price * l.qty : 0); }, 0); }
    function saveBag() {
      store.set('ak-bag', bag);
      var n = bagCount();
      ['#bagCount', '#bagCount2', '#bagCount3'].forEach(function (s) { var b = $(s); if (!b) return; b.textContent = n; b.classList.toggle('on', n > 0); b.classList.remove('bump'); void b.offsetWidth; if (n) b.classList.add('bump'); });
    }
    function updateFavBadge(bump) {
      favs = favs.filter(function (id) { return !Object.keys(BYID).length || BYID[id]; });
      var n = favs.length;
      ['#favCount', '#favCount2'].forEach(function (s) { var b = $(s); if (!b) return; b.textContent = n; b.classList.toggle('on', n > 0); if (bump) { b.classList.remove('bump'); void b.offsetWidth; if (n) b.classList.add('bump'); } });
      $$('.fav-nav-btn').forEach(function (btn) { btn.classList.toggle('has', n > 0); btn.setAttribute('aria-label', 'Favorites (' + n + ')'); });
    }
    function addToBag(id, qty, heat, note, fromEl) {
      var it = BYID[id]; if (!it) return;
      heat = null;
      var line = bag.filter(function (l) { return l.id === id && l.heat === heat && (l.note || '') === (note || ''); })[0];
      if (line) line.qty += qty; else bag.push({ id: id, qty: qty, heat: heat, note: note || '' });
      saveBag();
      if (fromEl) fly(fromEl);
      toast('<span>Added ' + esc(it.name) + (heat != null ? ' · ' + HEAT[heat] : '') + '</span><button data-open="bag">View order</button>');
    }
    function fly(img) {
      if (reduce || !img) return;
      var target = isPhone() ? $('#tabbar .mid') : (mpOpen ? $('#mpBag') : $('#bagBtn')); if (!target) return;
      var a = img.getBoundingClientRect(), b = target.getBoundingClientRect();
      var f = img.cloneNode(); f.className = 'fly'; f.removeAttribute('loading');
      f.style.cssText += ';left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px;object-fit:contain';
      document.body.appendChild(f);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          var s = 34 / Math.max(a.width, 1);
          f.style.transform = 'translate(' + (b.left + b.width / 2 - a.left - a.width / 2) + 'px,' + (b.top + b.height / 2 - a.top - a.height / 2) + 'px) scale(' + s + ') rotate(-25deg)';
          f.style.opacity = '.2';
        });
      });
      setTimeout(function () { f.remove(); }, 850);
    }
    var toastT = 0;
    function toast(html) {
      var t = $('#toast'); t.innerHTML = html; t.classList.toggle('top', document.body.classList.contains('locked')); t.classList.add('on');
      clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2800);
    }

    // ================= drawer flows: bag → how → details → pay → done; reserve; catering; more =================
    var flow = { name: 'bag', step: 'bag', how: 'pickup', time: null, tip: 0.15, pay: 'counter', form: {} };
    function slots() {
      var out = [], now = new Date(), ready = nowHour(now) + BIZ.prepMinutes / 60;
      for (var k = 0; k < 8 && out.length < 8; k++) {
        var d = new Date(now); d.setDate(d.getDate() + k);
        (BIZ.hours[d.getDay()] || []).forEach(function (r) {
          var start = Math.ceil((k === 0 ? Math.max(r[0] + .25, ready) : r[0] + .25) * 4) / 4;
          for (var t = start; t <= r[1] - .25 && out.length < 8; t += .25) out.push({ label: (k === 0 ? '' : k === 1 ? 'Tomorrow ' : DAY[d.getDay()].slice(0, 3) + ' ') + fmtTime(t), day: k });
        });
      }
      if (isOpen(now)) out.unshift({ label: 'ASAP · about ' + BIZ.prepMinutes + ' min', day: 0, asap: true });
      return out;
    }
    function tableTimes() {
      var rs = [], out = [];
      for (var k = 0; k < 7 && !rs.length; k++) rs = BIZ.hours[k] && BIZ.hours[k].length ? BIZ.hours[k] : rs;
      rs.forEach(function (r) { for (var t = r[0] + .5; t <= r[1] - 1; t += .5) out.push(fmtTime(t)); });
      return out;
    }
    function orderText(extra) {
      var lines = bag.map(function (l) { var it = BYID[l.id]; return '• ' + l.qty + ' × ' + it.name + (l.heat != null ? ' (' + HEAT[l.heat] + ')' : '') + (l.note ? ' [' + l.note + ']' : '') + mp(it.price * l.qty, ' — '); });
      return "Hi Zahraan! I'd like to order:\n" + lines.join('\n') + (subtotal() > 0 ? '\nSubtotal: ' + money(subtotal()) : '') + (extra ? '\n' + extra : '');
    }
    var lastStep = '';
    function renderDrawer() {
      if (flow.name + flow.step !== lastStep) { lastStep = flow.name + flow.step; clearTimeout(toastT); $('#toast').classList.remove('on'); }
      var d = $('#drawer'), s = flow.step, h = '', ft = '', title = 'Your order', steps = null, back = null;
      if (flow.name === 'bag') {
        var idx = { bag: 0, how: 1, details: 2, pay: 3, done: 4, dd: 2, wa: 2 }[s];
        steps = '<div class="steps">' + [0, 1, 2, 3].map(function (i) { return '<i class="' + (i <= idx ? 'on' : '') + '"></i>'; }).join('') + '</div>';
        if (s !== 'bag' && s !== 'done') back = s === 'how' ? 'bag' : s === 'pay' ? 'details' : 'how';
        if (s === 'bag') {
          if (!bag.length) {
            h = '<div class="empty-bag"><img src="' + IMG('img/logo/zahraan-logo.png') + '" alt="Zahraan" style="width:120px;height:auto;opacity:.85;margin:0 auto 14px"><p style="font:600 26px var(--serif);color:var(--green)">Your order is empty</p><p style="margin-top:8px">Pick something from the menu and it will wait for you here.</p><button class="btn" style="margin-top:20px" data-go="menu" data-close>Browse the menu</button></div>';
          } else {
            h = bag.map(function (l, i) { var it = BYID[l.id]; return '<div class="line"><img src="' + IMG(it.img) + '" alt=""><div><h5>' + esc(it.name) + '</h5><small>' + (l.heat != null ? HEAT[l.heat] + (it.price > 0 ? ' · ' : '') : '') + money(it.price) + (l.note ? ' · “' + esc(l.note) + '”' : '') + '</small><div class="qty"><button data-lq="' + i + '" data-d="-1" aria-label="Less">−</button><span>' + l.qty + '</span><button data-lq="' + i + '" data-d="1" aria-label="More">+</button></div></div><div class="pr">' + money(it.price * l.qty) + '</div></div>'; }).join('');
            var allMenu = (MENU && MENU.items ? MENU.items : []).filter(function (u) { return u && !bag.some(function (l) { return l.id === u.id; }); });
            h += '<span class="label">Add more from menu</span>' +
              '<input type="search" id="bagMenuSearch" placeholder="Search dishes to add…" style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--line);margin-bottom:8px;font:13.5px var(--sans);background:#fff">' +
              '<div class="upsell" id="bagMenuList">' + allMenu.map(function (p) { return '<button data-add="' + p.id + '" data-name="' + esc(p.name.toLowerCase()) + '"><img src="' + IMG(p.img) + '" alt="">' + esc(p.name) + mp(p.price, ' · ') + ' ' + icon('plus', 14) + '</button>'; }).join('') + '</div>';
            ft = sumHtml(false) + '<button class="btn btn--wa btn--block" data-step="wa" style="margin-top:16px">' + icon('wa', 16) + ' Order on WhatsApp' + mp(subtotal(), ' · ') + '</button><button class="btn btn--line btn--block" data-step="how" style="margin-top:10px">Other options (Counter / Pickup)</button>';
          }
        } else if (s === 'how') {
          title = 'How would you like it?';
          h = '<span class="label" style="margin-top:2px">Here at the restaurant</span><div class="opts">' +
            (TABLE ? opt('table', 'cloche', 'At my table · Table ' + esc(TABLE), 'We bring everything to your table. Pay at the table when you are done.') : '') +
            opt('counter', 'counter', 'Order at the counter', 'Order here, pay at the counter, and collect it when we call your name.') +
            '</div><span class="label">Take it away</span><div class="opts">' +
            opt('pickup', 'bag', 'Pickup', 'Ready in about ' + BIZ.prepMinutes + ' minutes. Pay at the counter or online.') +
            opt('delivery', 'moto', 'Delivery by DoorDash', 'Delivered to your door through our DoorDash store.') +
            opt('whatsapp', 'wa', 'Order on WhatsApp', 'Send this order to us in a WhatsApp message; we confirm by reply.') +
            '</div>';
          ft = '<button class="btn btn--block" data-step="' + (flow.how === 'pickup' || flow.how === 'table' || flow.how === 'counter' ? 'details' : flow.how === 'delivery' ? 'dd' : 'wa') + '">Continue</button>';
        } else if (s === 'details' && flow.how === 'counter') {
          title = 'Order at the counter';
          h = '<div class="opt on" style="cursor:default"><span class="oi">' + icon('counter', 22) + '</span><span><b>Collect at the counter</b><small>We start cooking as soon as you place it, and call your name when it is ready.</small></span></div>' +
            inp('name', 'Your name', 'text', 'We call this name at the counter') + inp('notes', 'Notes for the kitchen', 'textarea', 'Allergies, spice level, for here or to go…');
          ft = sumHtml(true) + '<button class="btn btn--block" data-step="pay" style="margin-top:16px">Continue</button>';
        } else if (s === 'details' && flow.how === 'table') {
          title = 'Table ' + esc(TABLE);
          h = '<div class="opt on" style="cursor:default"><span class="oi">' + icon('cloche', 22) + '</span><span><b>Dine-in at table ' + esc(TABLE) + '</b><small>Your order goes straight to the kitchen and we bring it to you.</small></span></div>' +
            inp('name', 'Your name', 'text', 'So we know who ordered') + inp('notes', 'Notes for the kitchen', 'textarea', 'Allergies, spice level, share plates…');
          ft = sumHtml(true) + '<button class="btn btn--block" data-step="pay" style="margin-top:16px">Continue</button>';
        } else if (s === 'details' || s === 'wa') {
          title = s === 'wa' ? 'Order on WhatsApp' : 'Pickup details';
          var sl = slots(); if (!flow.time) flow.time = sl[0] && sl[0].label;
          h = '<p class="note-demo" style="margin:0 0 12px;color:#0b331d;background:#f4efe2;border-left:3px solid var(--gold);padding:10px 12px;border-radius:8px;font-size:13px"><b>Note:</b> Please use your WhatsApp number to get the order details.</p>' +
            '<span class="label" style="margin-top:4px">Pickup time</span><div class="slots">' + sl.map(function (x) { return '<button data-slot="' + esc(x.label) + '"' + (x.label === flow.time ? ' class="on"' : '') + '>' + esc(x.label) + '</button>'; }).join('') + '</div>' +
            inp('name', 'Your name *', 'text', 'First and last name') +
            inp('phone', 'Mobile (WhatsApp number) *', 'tel', 'Enter your WhatsApp number') +
            inp('notes', 'Custom message (optional)', 'textarea', 'Any special request or note…');
          ft = sumHtml(true) + (s === 'wa' ? '<a class="btn btn--wa btn--block" id="sendWa" target="_blank" rel="noopener" style="margin-top:16px">' + icon('wa') + ' Send order on WhatsApp</a>' : '<button class="btn btn--block" data-step="pay" style="margin-top:16px">Continue to payment</button>');
        } else if (s === 'dd') {
          title = 'Delivery by DoorDash';
          h = '<div class="opt on" style="cursor:default"><span class="oi" style="background:#fde3de;color:#e3311c">' + icon('moto', 24) + '</span><span><b>Your order is saved</b><small>Open our DoorDash store, add the same dishes and check out there. DoorDash handles the driver, tracking and payment.</small></span></div>' +
            '<div class="line" style="border:0;grid-template-columns:1fr"><pre style="white-space:pre-wrap;font:13px/1.55 var(--sans);color:#4b4840;background:#fff;border-radius:14px;padding:14px;box-shadow:inset 0 0 0 1px var(--line)">' + esc(orderText()) + '</pre></div>' +
            '<p class="note-demo">Want DoorDash to deliver orders placed right here, without leaving this site? That is DoorDash Drive; we can switch it on with your DoorDash business account.</p>';
          ft = '<a class="btn btn--dd btn--block" href="' + ddUrl() + '" target="_blank" rel="noopener">Open our DoorDash store</a><button class="btn btn--line btn--block" id="copyOrder" style="margin-top:10px">Copy my order</button>';
        } else if (s === 'pay') {
          title = 'Payment';
          h = '<div class="opts">' + payOpt('counter', 'bag', flow.how === 'table' ? 'Pay at the table' : flow.how === 'counter' ? 'Pay at the counter' : 'Pay at pickup', flow.how === 'table' ? 'Card or cash when you are done.' : flow.how === 'counter' ? 'Card or cash when you collect.' : 'Card or cash at the counter.') + payOpt('card', 'check', 'Pay now by card', 'Secure card payment.') + '</div>' +
            (flow.pay === 'card' ? '<div style="margin-top:6px">' + inp('card', 'Card number', 'text', '•••• •••• •••• ••••') + '<div class="row2">' + inp('exp', 'Expiry', 'text', 'MM / YY') + inp('cvc', 'CVC', 'text', '•••') + '</div></div><p class="note-demo">Preview only: card payment will run through Square, Stripe or Toast once your account is connected. Nothing is charged here.</p>' : '') +
            '<span class="label">Add a tip for the kitchen</span><div class="slots">' + [0, .1, .15, .18].map(function (p) { return '<button data-tip="' + p + '"' + (p === flow.tip ? ' class="on"' : '') + '>' + (p ? Math.round(p * 100) + '%' : 'No tip') + '</button>'; }).join('') + '</div>';
          ft = sumHtml(true) + '<button class="btn btn--block" id="placeOrder" style="margin-top:16px">' + (flow.how === 'table' ? 'Send to the kitchen · ' : flow.how === 'counter' ? 'Place order · ' : 'Place pickup order · ') + money(total()) + '</button>';
        } else if (s === 'done') {
          title = 'Thank you!';
          var o = store.get('ak-last', {});
          h = '<div class="done"><div class="tick">' + icon('check', 40) + '</div><h4>Order ' + esc(o.no || '') + ' is in!</h4><p>' + esc(o.name ? o.name.split(' ')[0] + ', w' : 'W') + 'e\'re cooking it now. ' + (o.table ? 'We\'ll bring it to <b>table ' + esc(o.table) + '</b>.' : o.counter ? 'Show this number at the counter; we\'ll call your name when it\'s ready.' : 'Pickup: <b>' + esc(o.time || '') + '</b>.') + '</p>' + (o.counter ? '<div class="ono">' + esc(o.no || '') + '</div>' : '') +
            '<div class="track"><div class="on"><i></i>Received</div><div class="on now"><i></i>Cooking</div><div><i></i>Ready</div></div>' +
            '<p class="note-demo">Preview: on the live site this confirmation also arrives by text and email, and the kitchen sees it on its tablet.</p></div>';
          ft = '<a class="btn btn--wa btn--block" target="_blank" rel="noopener" href="' + waUrl('Hi! Just placed order ' + (o.no || '') + ' for pickup at ' + (o.time || '') + '.') + '">' + icon('wa') + ' Message us about this order</a><button class="btn btn--line btn--block" data-close style="margin-top:10px">Back to the menu</button>';
        }
      } else if (flow.name === 'reserve') {
        title = 'Book a table';
        if (flow.step === 'done') {
          var rb = store.get('ak-reserve-last', {});
          h = '<div class="res-done"><div class="tick">' + icon('check', 40) + '</div><h4>Table Request Confirmed!</h4><p>We have reserved a table request for <b>' + esc(rb.guests || '2') + ' guests</b> on <b>' + esc(rb.date || '') + '</b> at <b>' + esc(rb.time || '') + '</b>.</p><div class="res-id">' + esc(rb.no || 'ZHR-1001') + '</div><p style="margin-top:8px">Send this booking on WhatsApp for instant confirmation, or call us anytime.</p></div>';
          ft = '<a class="btn btn--wa btn--block" target="_blank" rel="noopener" href="' + waUrl("Hi Zahraan! Table Booking Request (" + (rb.no || '') + "):\nName: " + (rb.name || '') + "\nPhone: " + (rb.phone || '') + "\nGuests: " + (rb.guests || '2') + "\nDate: " + (rb.date || '') + "\nTime: " + (rb.time || '') + (rb.notes ? "\nNotes: " + rb.notes : "")) + '">' + icon('wa', 16) + ' Confirm on WhatsApp</a><button class="btn btn--line btn--block" data-close style="margin-top:10px">Done</button>';
        } else {
          var todayStr = new Date().toISOString().split('T')[0];
          if (!flow.form.rdate) flow.form.rdate = todayStr;
          if (!flow.form.rtime) flow.form.rtime = '7:00 PM';
          if (!flow.form.guests) flow.form.guests = '2 Guests';
          h = '<div class="res-box"><p class="ct-lead" style="margin-bottom:12px">Open Monday to Sunday · <b>11:00 AM – 11:00 PM</b></p>' +
            inp('name', 'Your name *', 'text', 'Full name') +
            '<div class="row2">' + inp('phone', 'Mobile *', 'tel', '+91 88700 ...') + '<div class="inp"><label>Guests</label><select name="guests">' + ['1 Guest', '2 Guests', '3 Guests', '4 Guests', '5 Guests', '6 Guests', '8+ Guests', '12+ Party'].map(function (g) { return '<option' + (flow.form.guests === g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></div></div>' +
            '<div class="row2"><div class="inp"><label>Date *</label><input name="rdate" type="date" min="' + todayStr + '" value="' + esc(flow.form.rdate) + '"></div><div class="inp"><label>Time *</label><select name="rtime">' + ['11:30 AM', '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM', '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM'].map(function (tm) { return '<option' + (flow.form.rtime === tm ? ' selected' : '') + '>' + tm + '</option>'; }).join('') + '</select></div></div>' +
            inp('notes', 'Special requests (optional)', 'textarea', 'Birthday, window seat, high chair…') +
            '</div>' +
            '<a class="ct-row" href="' + telHref() + '"><span>' + icon('phone', 20) + '</span><span><b>Prefer to call?</b><small>' + esc(BIZ.phone) + '</small></span>' + icon('arrow', 16) + '</a>';
          ft = '<button class="btn btn--block" id="confirmReserve">Confirm Table Booking</button>';
        }
      } else if (flow.name === 'catering') {
        title = 'Catering';
        h = '<p class="ct-lead">Office lunches, weddings, festivals and family parties: biryani by the tray, curries by the pan, chai for everyone. Call us with the date and headcount and we\'ll plan the menu with you.</p>' +
          '<a class="ct-row" href="' + telHref() + '"><span>' + icon('phone', 22) + '</span><span><b>Call for catering</b><small>' + esc(BIZ.phone) + '</small></span>' + icon('arrow', 18) + '</a>';
        ft = '<a class="btn btn--gold btn--block" href="' + telHref() + '">' + icon('phone', 16) + ' Call ' + esc(BIZ.phone) + '</a>';
      } else if (flow.name === 'favs') {
        var flist = favs.map(function (id) { return BYID[id]; }).filter(Boolean);
        title = 'My Favorites' + (flist.length ? ' (' + flist.length + ')' : '');
        if (!flist.length) {
          h = '<div class="fav-empty"><span class="fe-ic">' + icon('heart', 32) + '</span><h4>No favorites yet</h4><p>Tap the heart icon on any dish to save your favourites here and order them quickly anytime.</p><button class="btn" data-go="menu" data-close>Browse Menu ' + icon('arrow', 16) + '</button></div>';
        } else {
          h = '<div class="fav-list">' + flist.map(function (it) {
            var cname = (CAT[it.cat] && CAT[it.cat].name) || '';
            return '<div class="fav-li">' +
              '<img src="' + IMG(it.img) + '" alt="' + esc(seoAlt(it)) + '" data-dish="' + it.id + '">' +
              '<div class="fav-info" data-dish="' + it.id + '"><b>' + esc(it.name) + '</b><small>' + esc(cname) + '</small></div>' +
              '<div class="fav-acts">' +
              '<button type="button" class="btn btn--sm" data-add="' + it.id + '">+ Add</button>' +
              '<button type="button" class="fav on fav-rm" data-fav="' + it.id + '" aria-label="Remove ' + esc(it.name) + ' from favorites">' + icon('heart', 18) + '</button>' +
              '</div></div>';
          }).join('') + '</div>';
          ft = '<div class="fav-ft-row"><button type="button" class="btn btn--line btn--sm" id="favClear">Clear All</button><button type="button" class="btn" id="favAddAll">+ Add All to Plate (' + flist.length + ')</button></div>';
        }
      } else if (flow.name === 'more') {
        title = 'Menu';
        h = '<div class="opts">' + [
          [ROOT_PFX + 'index.html', 'home', 'Home', 'Back to Zahraan home'],
          [PAGE_PFX + 'menu.html', 'cloche', 'Menu', 'Explore all 16 categories'],
          [PAGE_PFX + 'visit.html', 'pin', 'Contact', 'Location, hours & directions'],
          [PAGE_PFX + 'order.html', 'bag', 'Order Food', 'Build your plate & order on WhatsApp'],
          [PAGE_PFX + 'about.html', 'heart', 'Our Story', 'Heritage, science & founders']
        ].map(function (x) { return '<a class="opt" href="' + x[0] + '"><span class="oi">' + icon(x[1], 22) + '</span><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span></a>'; }).join('') + '</div>';
        ft = '<a class="btn btn--block" href="' + telHref() + '">' + icon('phone', 16) + ' Call ' + esc(BIZ.phone) + '</a>';
      }
      d.innerHTML = '<div class="dr-hd">' + (back ? '<button class="icon-btn" data-step="' + back + '" aria-label="Back">' + icon('back') + '</button>' : '<span></span>') + '<h3>' + title + '</h3><button class="icon-btn" data-close aria-label="Close">' + icon('x') + '</button></div>' + (steps || '') + '<div class="dr-body">' + h + '</div>' + (ft ? '<div class="dr-ft">' + ft + '</div>' : '');
      $$('.inp input, .inp textarea, .inp select', d).forEach(function (e) { if (flow.form[e.name] != null) e.value = flow.form[e.name]; e.addEventListener('input', function () { flow.form[e.name] = e.value; e.closest('.inp').classList.remove('bad'); }); });
      var bms = $('#bagMenuSearch', d); if (bms) bms.addEventListener('input', function () {
        var q = bms.value.trim().toLowerCase();
        $$('#bagMenuList button', d).forEach(function (b) { b.style.display = (!q || (b.dataset.name || '').indexOf(q) >= 0) ? '' : 'none'; });
      });
      var sw = $('#sendWa', d); if (sw) sw.addEventListener('click', function (e) {
        if (!valid(['name', 'phone'])) { e.preventDefault(); return; }
        var nm = (flow.form.name || '').trim();
        var ph = (flow.form.phone || '').trim();
        var note = (flow.form.notes || '').trim();
        var ordId = 'ZHR-' + String(Date.now()).slice(-4);
        var orders = store.get('ak-orders', []);
        orders.unshift({
          id: ordId,
          name: nm,
          phone: ph,
          notes: note,
          pickupTime: flow.time || 'ASAP',
          items: bag.map(function (l) { var it = BYID[l.id]; return { id: l.id, name: it ? it.name : l.id, qty: l.qty, note: l.note || '' }; }),
          createdAt: new Date().toISOString(),
          status: 'Pending'
        });
        store.set('ak-orders', orders);
        sw.href = waUrl(orderText('Order ID: #' + ordId + '\nPickup: ' + (flow.time || 'ASAP') + '\nName: ' + nm + '\nWhatsApp: ' + ph + (note ? '\nMessage: ' + note : '')));
      });
    }
    function opt(v, ic, b, s) { return '<button class="opt' + (flow.how === v ? ' on' : '') + '" data-how="' + v + '"><span class="oi">' + icon(ic, 22) + '</span><span><b>' + b + '</b><small>' + s + '</small></span></button>'; }
    function payOpt(v, ic, b, s) { return '<button class="opt' + (flow.pay === v ? ' on' : '') + '" data-pay="' + v + '"><span class="oi">' + icon(ic, 22) + '</span><span><b>' + b + '</b><small>' + s + '</small></span></button>'; }
    function inp(name, label, type, ph) {
      var f = type === 'textarea' ? '<textarea name="' + name + '" placeholder="' + esc(ph) + '"></textarea>' : type === 'select' ? '<select name="' + name + '"><option>Pickup trays</option><option>Delivered</option><option>Party at the restaurant</option></select>' : '<input name="' + name + '" type="' + type + '" placeholder="' + esc(ph) + '">';
      return '<div class="inp"><label>' + label + '</label>' + f + '</div>';
    }
    function total() { var s = subtotal(); return s + s * BIZ.taxRate + (flow.step === 'pay' || flow.step === 'done' ? s * flow.tip : 0); }
    function sumHtml(full) {
      var s = subtotal(), tax = s * BIZ.taxRate, tip = full && (flow.step === 'pay') ? s * flow.tip : 0;
      if (s <= 0) return '<div class="sum"><div><span>Items selected</span><span>' + bagCount() + (bagCount() === 1 ? ' item' : ' items') + '</span></div></div>';
      return '<div class="sum"><div><span>Subtotal (' + bagCount() + (bagCount() === 1 ? ' item)' : ' items)') + '</span><span>' + money(s) + '</span></div>' + (full ? '<div><span>Estimated tax</span><span>' + money(tax) + '</span></div>' + (tip ? '<div><span>Tip</span><span>' + money(tip) + '</span></div>' : '') + '<div class="tot"><span>Total</span><span>' + money(s + tax + tip) + '</span></div>' : '') + '</div>';
    }
    function valid(fields) {
      var ok = true, d = $('#drawer');
      fields.forEach(function (n) { var e = $('[name="' + n + '"]', d); if (e && !String(e.value).trim()) { e.closest('.inp').classList.add('bad'); ok = false; } });
      if (!ok) toast('<span>Please fill in the highlighted fields</span>');
      return ok;
    }
    function openFlow(name, step) {
      flow.name = name; flow.step = step || (name === 'bag' ? 'bag' : 'form');
      if (name === 'bag' && TABLE && step === 'bag' && flow.how === 'pickup') flow.how = 'table';
      renderDrawer(); openLayer('drawer');
      if (name === 'scan') startScan();
    }
    function tableUI() {
      document.body.classList.toggle('at-table', !!TABLE);
      $$('.tchip').forEach(function (c) { c.remove(); });
      if (!TABLE) return;
      var chip = '<button class="tchip" data-open="table">' + icon('qr', 15) + '<span>Table ' + esc(TABLE) + '</span></button>';
      $('#hd .act').insertAdjacentHTML('afterbegin', chip); $('.mp-top').insertAdjacentHTML('beforeend', chip);
      $('#tbAddr').textContent = 'Dine-in at table ' + TABLE + ': order here, we bring it to you'; $('#tbAddr').classList.remove('ph');
      flow.how = 'table';
    }
    function leaveTable() {
      TABLE = null; try { sessionStorage.removeItem('ak-table'); } catch (e) { }
      if (flow.how === 'table') flow.how = 'pickup';
      tableUI(); closeLayer();
      history.replaceState(history.state, '', location.pathname + location.hash);
      toast('<span>Table mode is off. Pickup and delivery are back.</span>');
    }
    function useScan(text) {
      var m = String(text).match(/[?&]table=([A-Za-z0-9-]{1,6})/);
      if (!m) { var msg = $('#scanMsg'); if (msg) msg.textContent = 'That code is not one of our table codes. Try the one on your table.'; return false; }
      stopScan(); TABLE = m[1]; try { sessionStorage.setItem('ak-table', TABLE); } catch (e) { }
      tableUI(); openFlow('table'); return true;
    }
    function startScan() {
      var msg = function (t) { var e = $('#scanMsg'); if (e) e.textContent = t; };
      if (!('BarcodeDetector' in window) || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg('This browser cannot scan here. Use your camera app instead (see below).'); return; }
      var det = new window.BarcodeDetector({ formats: ['qr_code'] });
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (st) {
        scanStream = st; var v = $('#scanVid'); if (!v) { stopScan(); return; }
        v.srcObject = st; v.play(); msg('Point at the code on your table');
        var tick = function () {
          if (!scanStream || layer !== 'drawer' || flow.name !== 'scan') { stopScan(); return; }
          det.detect(v).then(function (r) { if (r[0] && useScan(r[0].rawValue)) return; scanTimer = setTimeout(tick, 250); }).catch(function () { scanTimer = setTimeout(tick, 400); });
        };
        tick();
      }).catch(function () { msg('Camera permission was not given. Use your camera app instead (see below).'); });
    }
    function stopScan() { clearTimeout(scanTimer); if (scanStream) { scanStream.getTracks().forEach(function (t) { t.stop(); }); scanStream = null; } }

    // ================= layers =================
    // every open panel owns one history step, so the phone's back gesture closes it instead of leaving the site
    var layer = null, layerH = false, popSkip = 0;
    function openLayer(which) {
      if (layer && layer !== which) closeLayer(true, true);
      if (!layerH) { history.pushState(Object.assign({}, history.state, { layer: 1 }), '', location.href); layerH = true; }
      layer = which; lock(true);
      $('#scrim').classList.add('on'); $('#' + which).classList.add('on');
    }
    function closeLayer(keepLock, keepHist) {
      if (!layer) return;
      stopScan();
      $('#' + layer).classList.remove('on');
      if (!keepLock) { $('#scrim').classList.remove('on'); lock(false); }
      layer = null;
      if (layerH && !keepHist) { layerH = false; popSkip++; history.back(); }
    }

    // ================= spice map =================
    var PLACES = [
      ['AMRITSAR', 31.63, 74.87, 'samosa', 'L'], ['DELHI', 28.61, 77.21, 'butter', 'L'], ['KOLKATA', 22.57, 88.36, 'chili-chicken', 'R'],
      ['HYDERABAD', 17.39, 78.49, 'biryani', 'L'], ['VIJAYAWADA', 16.51, 80.65, 'vj-chicken-biryani', 'R'], ['CHENNAI', 13.08, 80.27, 'coffee', 'R'],
      ['MYSURU', 12.30, 76.64, 'dosa', 'L'], ['MADURAI', 9.93, 78.12, 'mutton-pepper-fry', 'R'], ['KERALA', 9.50, 76.34, 'fish', 'L'],
    ];
    var TASTE = { biryani: 'a fragrant, spiced rice bake. Rich, not fiery.', butter: 'creamy, mild and smoky. A great first curry.', 'chili-chicken': 'sweet, sour and spicy, like your favourite takeout with an Indian kick.', samosa: 'a flaky, savory hand pie with spiced potato.', 'vj-chicken-biryani': 'bold and hot: biryani for spice lovers.', coffee: 'like a strong, frothy latte, sweet and chicory-rich.', dosa: 'crisp like a crepe, with a garlicky chili kick.', 'mutton-pepper-fry': 'peppery and smoky, a dry roast with no gravy.', fish: 'gentle and tangy, a coconut milk curry.' };
    var placeOn = 3, PAIRX = {};
    function renderMap() {
      var art = $('#mapArt'), L = ''; if (!art) return;
      $$('.pin, .plbl', art).forEach(function (e) { e.remove(); });
      var pts = PLACES.map(function (p, i) {
        var x = (p[2] - 68.1) / 29.3 * 100 * .96 + 2, y = (37.1 - p[1]) / 29.1 * 100 * .97 + 1.5;
        return { p: p, i: i, x: x, y: y, ly: y, lx: p[4] === 'L' ? -14 : 114, onMap: x >= 0 && x <= 100 };
      });
      ['L', 'R'].forEach(function (side) {
        var grp = pts.filter(function (o) { return o.p[4] === side; }).sort(function (a, b) { return a.ly - b.ly; });
        for (var j = 1; j < grp.length; j++) { if (grp[j].ly - grp[j - 1].ly < 11) grp[j].ly = grp[j - 1].ly + 11; }
      });
      pts.forEach(function (o) {
        var p = o.p, i = o.i, x = o.x, y = o.y, lx = o.lx, ly = o.ly, it = BYIMG[p[3]];
        if (o.onMap) {
          var pin = document.createElement('button'); pin.className = 'pin' + (i === placeOn ? ' on' : ''); pin.style.left = x + '%'; pin.style.top = y + '%'; pin.dataset.place = i; pin.setAttribute('aria-label', p[0]); art.appendChild(pin);
          L += '<path d="M' + x + ' ' + y + ' L ' + (p[4] === 'L' ? lx + 8 : lx - 8) + ' ' + ly + '" stroke="' + (i === placeOn ? '#e4bb67' : 'rgba(228,187,103,.5)') + '" stroke-width="' + (i === placeOn ? 2 : 1.2) + '" vector-effect="non-scaling-stroke" fill="none"/>';
        }
        var lb = document.createElement('button'); lb.className = 'plbl' + (i === placeOn ? ' on' : ''); lb.style.left = lx + '%'; lb.style.top = ly + '%'; lb.dataset.place = i;
        lb.innerHTML = '<small>' + p[0] + '</small>' + esc(it ? shortName(it.name) : ''); art.appendChild(lb);
      });
      $('#mapLines').innerHTML = L;
      var mc = $('#mapCities') || (function () { var d = document.createElement('div'); d.className = 'mcities'; d.id = 'mapCities'; art.appendChild(d); return d; })();
      mc.innerHTML = PLACES.map(function (pl, i) { return '<button data-place="' + i + '"' + (i === placeOn ? ' class="on"' : '') + '>' + pl[0].charAt(0) + pl[0].slice(1).toLowerCase() + '</button>'; }).join('');
      renderPop();
    }
    function shortName(n) { return n.replace(/^(Hyderabadi |Classic |Royal |Coconut |Punjabi |Indo-Chinese |Madurai |Spicy |Madras )/, '').replace(/\s*\((Half|Quarter)[^)]*\)/i, '').replace(' Chicken Dum Biryani', ' Biriyani'); }
    function renderPop() {
      var p = PLACES[placeOn], it = BYIMG[p[3]], pop = $('#pop'); if (!it) return;
      pop.classList.add('swap');
      setTimeout(function () {
        pop.innerHTML = '<div class="dish-photo"><img src="' + IMG(it.img) + '" alt="' + esc(seoAlt(it)) + '">' + steamFor(it.cat) + '</div><h4 style="margin-top:16px">' + esc(it.name) + '</h4><div class="bar" style="margin-top:14px;display:flex;gap:8px;justify-content:flex-start"><button class="btn btn--line btn--sm" data-dish="' + it.id + '">View →</button><button class="btn btn--sm" data-add="' + it.id + '">+ Order</button></div>';
        pop.classList.remove('swap');
      }, reduce ? 0 : 220);
    }
    // ================= why Zahraan: a journey from point A to point B, driven by scroll =================
    var JR = [
      ['r-spices', 'Point A · every morning', 'Whole spices, ground fresh', 'Cumin, cardamom, Guntur chilli and black pepper are roasted and crushed in our kitchen, never poured from a packet.'],
      ['r-batter', 'Overnight', 'Batter, stone-ground', 'Rice and lentils soak overnight, turn slowly on a stone grinder, then ferment the traditional way.'],
      ['r-ghee', 'Low and slow', 'Only pure ghee', 'Golden, grass-fed Sowaka ghee goes into our curries, and the same jars are on our shelf to take home.'],
      ['r-tawa', 'When you order', 'Cooked to order', 'Your dosa meets the hot tawa when your order comes in; biryani is sealed and finished on dum.'],
      ['r-packed', 'Minutes later', 'Packed to travel', 'Vented boxes keep dosas crisp and curries hot, tied up with a sprig of curry leaves.'],
      ['table-feast', 'Point B · your table', 'Hot, at your table', 'At your table, at the counter or at your door: every plate, from its own home.']
    ];
    var jrLen = 0, jrAt = [], jrTravel = 0, jrScroll = 1, jrLast = -1;
    function renderJourney() {
      var track = $('#jrTrack'); if (!track) return;
      track.innerHTML = '<svg class="jr-line" id="jrSvg" aria-hidden="true"><path class="base"/><path class="draw"/></svg>' + JR.map(function (st, i) {
        return '<article class="jr-step fx ' + (i % 2 ? 'lo' : 'hi') + '" data-jr="' + i + '"><span class="jr-n">' + (i === 0 ? 'A' : i === JR.length - 1 ? 'B' : '0' + (i + 1)) + '</span><div class="jr-pic"><img src="' + IMG(st[0], 900) + '" alt="' + esc(st[4] || (st[2] + ' - Zahraan non-veg hotel in Pondicherry')) + '" loading="lazy"></div><small>' + esc(st[1]) + '</small><h3>' + esc(st[2]) + '</h3><p>' + esc(st[3]) + '</p></article>';
      }).join('') + '<div class="jr-mark" id="jrMark" aria-hidden="true"><span id="jrWhen"></span><i></i></div>';
      var jrd = $('#jrDots'); if (jrd) jrd.innerHTML = JR.map(function (st, i) { return '<button data-jr="' + i + '" aria-label="' + esc(st[2]) + '"></button>'; }).join('');
      layoutJourney();
      window.addEventListener('resize', layoutJourney);
      $$('#jrTrack img').forEach(function (im) { im.addEventListener('load', layoutJourney, { once: true }); });
    }
    function layoutJourney() {
      var sec = $('#why'), track = $('#jrTrack'), stage = $('#jrStage'); if (!track || !stage) return;
      var pts = $$('.jr-step', track).map(function (st) { return [st.offsetLeft + st.offsetWidth / 2, st.offsetTop - 30]; });
      var d = 'M' + (pts[0][0] - 160) + ' ' + pts[0][1] + ' L' + pts[0][0] + ' ' + pts[0][1];
      for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], mx = (a[0] + b[0]) / 2; d += ' C' + mx + ' ' + a[1] + ' ' + mx + ' ' + b[1] + ' ' + b[0] + ' ' + b[1]; }
      d += ' L' + (pts[pts.length - 1][0] + 160) + ' ' + pts[pts.length - 1][1];
      var svg = $('#jrSvg'); svg.setAttribute('width', track.scrollWidth); svg.setAttribute('height', track.offsetHeight);
      $$('path', svg).forEach(function (pa) { pa.setAttribute('d', d); });
      var draw = $('path.draw', svg); jrLen = draw.getTotalLength(); draw.style.strokeDasharray = jrLen + ' ' + jrLen;
      jrAt = pts.map(function (pt) { var lo = 0, hi = jrLen; for (var k = 0; k < 26; k++) { var m = (lo + hi) / 2; if (draw.getPointAtLength(m).x < pt[0]) lo = m; else hi = m; } return lo; });
      jrTravel = Math.max(0, track.scrollWidth - stage.clientWidth);
      jrScroll = Math.max(jrTravel * 1.1, innerHeight * 2.4);
      sec.style.height = (innerHeight + jrScroll) + 'px';
      jrLast = -1; updateJourney();
    }
    function updateJourney() {
      var sec = $('#why'); if (!sec || !jrLen) return;
      var r = sec.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return;
      var p = Math.min(1, Math.max(0, -r.top / jrScroll)), L = jrAt[0] + (jrAt[jrAt.length - 1] - jrAt[0]) * p;
      var draw = $('#jrSvg path.draw'), pt = draw.getPointAtLength(L);
      draw.style.strokeDashoffset = (jrLen - L).toFixed(1);
      var tx = Math.min(0, Math.max(-jrTravel, $('#jrStage').clientWidth * .38 - pt.x));
      $('#jrTrack').style.transform = 'translate3d(' + tx.toFixed(1) + 'px,0,0)';
      $('#jrMark').style.transform = 'translate3d(' + pt.x.toFixed(1) + 'px,' + pt.y.toFixed(1) + 'px,0)';
      var on = 0; for (var k = 0; k < jrAt.length; k++) if (L >= jrAt[k] - 60) on = k;
      if (on === jrLast) return; jrLast = on;
      $$('#jrTrack .jr-step').forEach(function (st, k) { st.classList.toggle('on', k === on); st.classList.toggle('done', k < on); });
      var jdbs = $$('#jrDots button'); if (jdbs.length) jdbs.forEach(function (b, k) { b.classList.toggle('on', k === on); b.classList.toggle('done', k < on); });
      var jrn = $('#jrNo'); if (jrn) jrn.textContent = on === 0 ? 'A' : on === JR.length - 1 ? 'B' : '0' + (on + 1);
      var w = $('#jrWhen'); w.textContent = JR[on][1].replace(/^Point [AB] · /, ''); w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop');
    }
    function goJourney(i) {
      var sec = $('#why'), frac = (jrAt[i] - jrAt[0]) / Math.max(1, jrAt[jrAt.length - 1] - jrAt[0]);
      var y = sec.getBoundingClientRect().top + window.scrollY + frac * jrScroll + 2;
      if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    }

    var SPICES = [
      ['turmeric', 'Turmeric', 'Earthy and warm. Gives our curries their gold.', ['masala-dosa', 'sambar', 'dal-tadka', 'quinoa-upma', 'veg-chettinadu', 'special-chicken-curry']],
      ['curryleaf', 'Curry leaves', 'Citrusy and nutty; nothing like curry powder. Crackled in hot oil to start a dish.', ['c65', 'mutton-pepper-fry', 'quinoa-upma', 'medu-vada', 'fish', 'chettinadu-chicken']],
      ['chilli', 'Guntur chilli', "Andhra's famous heat, behind our Kara Dosa and Gongura curries.", ['kara-dosa', 'dosa', 'gongura', 'vj-chicken-biryani', 'podi-dosa', 'c65']],
      ['pepper', 'Black pepper', "Native to Kerala's Malabar coast. The bold heat in Chettinad pepper fry.", ['chicken-pepper-fry', 'mutton-pepper-fry', 'millet-pongal', 'medu-vada', 'chettinadu-mutton']],
      ['cardamom', 'Cardamom', 'Floral and sweet. Perfumes our biryani, chai and gulab jamun.', ['biryani', 'masala-chai', 'jamun', 'special-mutton-biryani', 'kesari']],
      ['gongura', 'Gongura', "Tangy sorrel leaves, like a lemony spinach: Andhra's pride.", ['gongura', 'gongura-mutton', 'gongura-chicken-biryani', 'gongura-cashew-chicken', 'veg-gongura-biryani', 'gongura-paneer-biryani']],
    ];
    var spiceOn = 0;
    function renderSpices() {
      var sp = $('#spices'); if (!sp) return;
      sp.innerHTML = SPICES.map(function (s, i) { return '<button class="spice fx' + (i === spiceOn ? ' on' : '') + '" style="--d:' + (i * .06) + 's" data-aos="zoom-in" data-aos-delay="' + (i % 6 * 50) + '" data-spice="' + i + '"><img src="' + IMG(s[0], 300) + '" alt="" loading="lazy"><b>' + s[1] + '</b><p>' + s[2] + '</p></button>'; }).join('');
      renderInDishes();
    }
    function renderInDishes() {
      var s = SPICES[spiceOn], ind = $('#inDishes'); if (!ind) return;
      ind.innerHTML = '<span style="font:600 11px/38px var(--sans);letter-spacing:.2em;color:var(--gold-l);margin-right:6px">' + s[1].toUpperCase() + ' IS IN</span>' + s[3].map(function (k) { var it = BYIMG[k]; return it ? '<button data-dish="' + it.id + '">' + esc(it.name) + '</button>' : ''; }).join('');
    }

    // ================= trivia =================
    var FACTS = [
      'Our dosa and idli batter is fermented overnight. That is what makes them light, a little tangy, naturally gluten-free and full of good bacteria.',
      'Kannur cocktails and fresh pressed juices are whipped to order with seasonal fruits, tender coconut, and chilled milk.',
      '"Dum" means breath. The biryani pot is sealed so the rice and meat cook slowly in their own steam.',
      'Curry leaves have nothing to do with curry powder. They come from a small tree in the citrus family, which is why they smell a little like lime.',
      'Black pepper grows wild on the Malabar coast of Kerala. It was once so valuable that it was traded like gold.',
      'Gongura, a tangy sorrel leaf, is so loved in Andhra Pradesh that a jar of gongura pickle travels in almost every Telugu suitcase.',
      'Nobody agrees why Chicken 65 is called 65. The most told story: a Chennai hotel first served it in 1965.',
      'Ghee is butter cooked slowly until the milk solids turn golden. That is where the nutty smell comes from, and why it can take high heat.',
    ];
    var factOn = 0, factT = 0;
    function renderTrivia() {
      var td = $('#tDots'), tq = $('#tq'); if (!td || !tq) return;
      td.innerHTML = FACTS.map(function (f, i) { return '<i data-fact="' + i + '"' + (i === factOn ? ' class="on"' : '') + '></i>'; }).join('');
      tq.textContent = FACTS[factOn];
    }
    function showFact(i) {
      factOn = (i + FACTS.length) % FACTS.length; var q = $('#tq'); if (!q) return;
      q.classList.add('swap');
      setTimeout(function () { q.textContent = FACTS[factOn]; q.classList.remove('swap'); $$('#tDots i').forEach(function (d, k) { d.classList.toggle('on', k === factOn); }); }, reduce ? 0 : 320);
      clearInterval(factT); factT = setInterval(function () { showFact(factOn + 1); }, 7000);
    }

    // ================= modes (hero) =================
    function setMode(m, go) {
      var b = $('#modes [data-mode="' + m + '"]'), bg = $('#modes .pill-bg'); if (!b) return;
      $$('#modes button').forEach(function (x) { x.classList.toggle('on', x === b); });
      bg.style.left = b.offsetLeft + 'px'; bg.style.width = b.offsetWidth + 'px';
      var cta = $('#heroCta');
      cta.innerHTML = ({ pickup: 'Start your order', delivery: 'Deliver with DoorDash', catering: 'Plan catering', reserve: 'Book a table' })[m] + ' ' + icon('arrow', 16);
      cta.dataset.mode = m;
      if (go) runMode(m);
    }
    function runMode(m) {
      if (m === 'pickup') { flow.how = 'pickup'; scrollToId('menu'); }
      else if (m === 'delivery') { flow.how = 'delivery'; if (bag.length) openFlow('bag', 'dd'); else window.open(ddUrl(), '_blank', 'noopener'); }
      else openFlow(m);
    }

    // hero hotspots: show each label once in turn so guests know the photo is tappable
    function h0intro() { var h = document.documentElement; return h.classList.contains('ak-on') || h.classList.contains('ak-wait'); }
    function heroPeek() {
      if (reduce || isPhone()) return;
      var hs = $$('#h3Table .pc[data-dish]'), k = 0;
      setTimeout(function step() {
        hs.forEach(function (h) { h.classList.remove('peek'); });
        if (k >= hs.length) return;
        hs[k++].classList.add('peek'); setTimeout(step, 1700);
      }, 3200);
    }

    // ================= events =================
    document.addEventListener('click', function (e) {
      var t = e.target;
      var go = t.closest('[data-go]'), add = t.closest('[data-add]'), fav = t.closest('[data-fav]'), dish = t.closest('[data-dish]'), open = t.closest('[data-open]');
      if (fav) {
        e.preventDefault(); e.stopPropagation();
        var id = fav.dataset.fav, k = favs.indexOf(id), adding = k < 0;
        if (adding) favs.push(id); else favs.splice(k, 1);
        store.set('ak-fav', favs);
        $$('[data-fav="' + id + '"]').forEach(function (f) {
          f.classList.toggle('on', adding);
          f.classList.remove('pop'); void f.offsetWidth; if (adding) f.classList.add('pop');
          f.setAttribute('aria-pressed', adding ? 'true' : 'false');
          f.setAttribute('aria-label', adding ? 'Remove from favorites' : 'Add to favorites');
        });
        updateFavBadge(true);
        var fit = BYID[id];
        if (adding) toast('<span>♥ Added ' + esc(fit ? fit.name : 'dish') + ' to Favorites</span><button data-open="favs">View list</button>');
        else toast('<span>Removed ' + esc(fit ? fit.name : 'dish') + ' from Favorites</span>');
        if (filters.saved) applyFilters();
        if (layer === 'drawer' && flow.name === 'favs') renderDrawer();
        return;
      }
      if (t.closest('#favAddAll')) {
        var fadded = 0;
        favs.forEach(function (fid) { if (BYID[fid]) { addToBag(fid, 1, null, '', null); fadded++; } });
        if (fadded) { toast('<span>Added ' + fadded + ' favorite' + (fadded === 1 ? '' : 's') + ' to your plate</span><button data-open="bag">View order</button>'); openFlow('bag', 'bag'); }
        return;
      }
      if (t.closest('#favClear')) {
        favs = []; store.set('ak-fav', favs);
        $$('[data-fav].on').forEach(function (f) { f.classList.remove('on'); f.setAttribute('aria-pressed', 'false'); });
        updateFavBadge(false);
        if (filters.saved) applyFilters();
        renderDrawer();
        toast('<span>Cleared all Favorites</span>');
        return;
      }
      var mtBtn = t.closest('[data-mt]'); if (mtBtn) { var wrap = mtBtn.closest('.mtiles-wrap'), tr = wrap && $('.mtiles', wrap); if (tr) tr.scrollBy({ left: (+mtBtn.dataset.mt) * Math.max(220, tr.clientWidth * 0.7), behavior: 'smooth' }); return; }
      if (t.closest('#spPrev')) { var r = $('#rail'); if (r) r.scrollBy({ left: -Math.max(280, r.clientWidth * 0.75), behavior: 'smooth' }); return; }
      if (t.closest('#spNext')) { var r2 = $('#rail'); if (r2) r2.scrollBy({ left: Math.max(280, r2.clientWidth * 0.75), behavior: 'smooth' }); return; }
      var mgBtn = t.closest('[data-mg]'); if (mgBtn) { var stg = mgBtn.closest('.mg-stage'), sl = stg && $('.mg-slider', stg); if (sl) sl.scrollBy({ left: (+mgBtn.dataset.mg) * Math.max(260, sl.clientWidth * 0.78), behavior: 'smooth' }); return; }
      var mgMore = t.closest('[data-mg-more]'); if (mgMore) { var scope = mgMore.closest('.mg-wrap, .fm-sec'), mw = scope && (scope.classList.contains('mg-wrap') ? scope : $('.mg-wrap', scope)); if (mw) { var exp = mw.classList.toggle('is-expanded'), lbl = mgMore.dataset.label || 'Dishes'; mgMore.textContent = exp ? 'Show Slider ↑' : ('View All ' + lbl + ' →'); mgMore.setAttribute('aria-expanded', exp ? 'true' : 'false'); if (exp) { $$('.mg-slider [data-aos]', mw).forEach(function (el, idx) { el.classList.remove('mg-in'); el.style.setProperty('--d', ((idx % 4) * 0.07).toFixed(2) + 's'); void el.offsetWidth; el.classList.add('mg-in'); }); } else { $$('.mg-slider [data-aos]', mw).forEach(function (el) { el.classList.remove('mg-in'); }); } if (window.AOS) setTimeout(function () { AOS.refreshHard(); }, 60); } return; }
      if (t.closest('#scrollTopBtn')) { if (lenis) lenis.scrollTo(0); else window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      var sp = t.closest('[data-sp]'); if (sp && sheetState) { sheetState.portion = sp.dataset.sp; sheetState.note = sp.dataset.sp; $$('#sheetPortion button').forEach(function (b) { b.classList.toggle('on', b === sp); }); return; }
      var sh = t.closest('[data-sh]'); if (sh && sheetState) { sheetState.heat = +sh.dataset.sh; $$('#sheetHeat button').forEach(function (b) { b.classList.toggle('on', b === sh); }); return; }
      if (t.closest('#sheetAdd') && sheetState) { addToBag(sheetState.id, 1, sheetState.heat, sheetState.note, $('#sheet .media img')); return; }
      if (t.closest('#sheetWa') && sheetState) { addToBag(sheetState.id, 1, sheetState.heat, sheetState.note, $('#sheet .media img')); closeLayer(); setTimeout(function () { openFlow('bag', 'wa'); }, 120); return; }
      if (add) { e.preventDefault(); e.stopPropagation(); if (add.classList.contains('addline')) { add.classList.add('done'); setTimeout(function () { add.classList.remove('done'); }, 1200); } var src = add.closest('.item, .sp-card, .pop, .upsell button'); addToBag(add.dataset.add, 1, null, '', src ? $('img', src) : null); if (layer === 'drawer') renderDrawer(); return; }
      if (t.closest('[data-close]') && !go) { closeLayer(); return; }
      if (go && go.dataset.go.indexOf('cat-') === 0) { e.preventDefault(); openCat(go.dataset.go.slice(4)); return; }
      if (t.closest('[data-mp-close]')) {
        if (IN_PAGES && /\/menu\.html$/i.test(location.pathname)) { closeMp(); setTimeout(function () { scrollToId('full-menu'); }, 80); }
        else { location.href = PAGE_PFX + 'menu.html#full-menu'; }
        return;
      }
      if (!t.closest('.msearch')) { var sr = $('#sres'); if (sr) sr.classList.remove('on'); }
      if (go) { e.preventDefault(); var g = go.dataset.go; if (mpOpen) closeMp(); closeLayer(); setTimeout(function () { scrollToId(g === 'cat-ghee' ? 'cat-ghee' : g); }, layer ? 300 : 0); $$('#tabbar a').forEach(function (a) { a.classList.toggle('on', a.dataset.go === g); }); return; }
      if (open) { e.preventDefault(); var o = open.dataset.open; if (o === 'bag') openFlow('bag', 'bag'); else openFlow(o); return; }
      if (dish) { e.preventDefault(); openDish(dish.dataset.dish); return; }
      var itemEl = t.closest('.item, .sp-card'); if (itemEl && itemEl.dataset.id) { openDish(itemEl.dataset.id); return; }
      if (t === $('#scrim')) { closeLayer(); return; }
      var jy = t.closest('[data-jr]'); if (jy) { if (+jy.dataset.jr === 0 && jy.closest('#jrTrack')) { location.href = PAGE_PFX + 'order.html'; return; } goJourney(+jy.dataset.jr); return; }
      // hero modes
      var mode = t.closest('[data-mode]'); if (mode) { setMode(mode.dataset.mode, false); return; }
      if (t.closest('#heroCta')) { runMode($('#heroCta').dataset.mode || 'pickup'); return; }
      // heat demo
      var lv = t.closest('#heatDemo .lv'); if (lv) { heatPref = +lv.dataset.h; store.set('ak-heat', heatPref); $$('#heatDemo .lv').forEach(function (x) { x.classList.toggle('on', x === lv); }); toast('<span>' + HEAT[heatPref] + ' it is. Tell us when you order.</span>'); return; }
      // menu chips
      var fc = t.closest('[data-filter]'); if (fc) { var k2 = fc.dataset.filter; filters[k2] = !filters[k2]; fc.classList.toggle('on', filters[k2]); applyFilters(); return; }
      var cc = t.closest('[data-cat]'); if (cc && cc.tagName === 'BUTTON') { openCat(cc.dataset.cat); return; }
      if (t.closest('#explainT')) { var on = !document.body.classList.contains('explain'); document.body.classList.toggle('explain', on); $('#explainT').classList.toggle('on', on); $('#explainT').setAttribute('aria-pressed', on); return; }
      // map + spices + trivia
      var pl = t.closest('[data-place]'); if (pl) { placeOn = +pl.dataset.place; $$('#mapArt .pin, #mapArt .plbl, #mapCities button').forEach(function (x) { x.classList.toggle('on', +x.dataset.place === placeOn); }); var paths = $$('#mapLines path'); paths.forEach(function (p, i) { p.setAttribute('stroke', i === placeOn ? '#e4bb67' : 'rgba(228,187,103,.5)'); p.setAttribute('stroke-width', i === placeOn ? 2 : 1.2); }); renderPop(); return; }
      var sp = t.closest('[data-spice]'); if (sp) { spiceOn = +sp.dataset.spice; $$('#spices .spice').forEach(function (x, i) { x.classList.toggle('on', i === spiceOn); }); renderInDishes(); return; }
      if (t.closest('#tNext')) { showFact(factOn + 1); return; }
      if (t.closest('#tPrev')) { showFact(factOn - 1); return; }
      var fd = t.closest('[data-fact]'); if (fd) { showFact(+fd.dataset.fact); return; }
      // dish sheet
      if (layer === 'sheet') {
        var ig = t.closest('[data-ig]'); if (ig) { ingrNote(ig.dataset.ig, ig); return; }
        var q = t.closest('[data-q]'); if (q) { sheetState.qty = Math.max(1, sheetState.qty + +q.dataset.q); $('#sQty').textContent = sheetState.qty; $('#sAdd').textContent = 'Add to order · ' + money(BYID[sheetState.id].price * sheetState.qty); return; }
        var hb = t.closest('#sSeg [data-h]'); if (hb) { sheetState.heat = +hb.dataset.h; $$('#sSeg button').forEach(function (x) { x.classList.toggle('on', x === hb); }); segPos($('#sSeg')); return; }
        if (t.closest('#sAdd')) { addToBag(sheetState.id, sheetState.qty, sheetState.heat, ($('#sNote').value || '').trim(), $('#sheet .media img')); closeLayer(); return; }
      }
      // drawer
      if (layer === 'drawer') {
        var st = t.closest('[data-step]'); if (st) { flow.step = st.dataset.step; if (flow.step === 'pay' && !valid(flow.how === 'table' || flow.how === 'counter' ? ['name'] : ['name', 'phone'])) { flow.step = 'details'; return; } renderDrawer(); return; }
        var lq = t.closest('[data-lq]'); if (lq) { var line = bag[+lq.dataset.lq]; line.qty += +lq.dataset.d; if (line.qty <= 0) bag.splice(+lq.dataset.lq, 1); saveBag(); renderDrawer(); return; }
        var how = t.closest('[data-how]'); if (how) { flow.how = how.dataset.how; renderDrawer(); return; }
        var pay = t.closest('[data-pay]'); if (pay) { flow.pay = pay.dataset.pay; renderDrawer(); return; }
        var slot = t.closest('[data-slot]'); if (slot) { flow.time = slot.dataset.slot; $$('[data-slot]').forEach(function (x) { x.classList.toggle('on', x === slot); }); return; }
        var tip = t.closest('[data-tip]'); if (tip) { flow.tip = +tip.dataset.tip; renderDrawer(); return; }
        if (t.closest('#confirmReserve')) {
          if (!valid(['name', 'phone'])) return;
          var rno = 'ZHR-T' + (1000 + Math.floor(Math.random() * 9000));
          var bkObj = { no: rno, name: flow.form.name.trim(), phone: flow.form.phone.trim(), guests: flow.form.guests || '2 Guests', date: flow.form.rdate, time: flow.form.rtime, notes: (flow.form.notes || '').trim() };
          store.set('ak-reserve-last', bkObj);
          var bks = store.get('ak-bookings', []);
          bks.unshift(Object.assign({ id: rno, status: 'Pending', tableNo: '', createdAt: new Date().toISOString() }, bkObj));
          store.set('ak-bookings', bks);
          flow.step = 'done'; renderDrawer(); return;
        }
        if (t.closest('#placeOrder')) {
          if (flow.pay === 'card' && !valid(['card', 'exp', 'cvc'])) return;
          var no = 'AK-' + (1000 + Math.floor(Math.random() * 9000));
          store.set('ak-last', { no: no, time: flow.time, name: flow.form.name, total: total(), items: bag, table: flow.how === 'table' ? TABLE : null, counter: flow.how === 'counter' });
          bag = []; saveBag(); flow.step = 'done'; renderDrawer(); return;
        }
        if (t.closest('#leaveTable')) { leaveTable(); return; }
        if (t.closest('#copyOrder')) { try { navigator.clipboard.writeText(orderText()); toast('<span>Order copied. Paste it into DoorDash notes if you like.</span>'); } catch (err) { } return; }
        var dy = t.closest('[data-day]'); if (dy) { flow.day = dy.dataset.day; renderDrawer(); return; }
        var rt = t.closest('[data-rtime]'); if (rt) { flow.rtime = rt.dataset.rtime; renderDrawer(); return; }
        var pt = t.closest('[data-party]'); if (pt) { flow.party = Math.min(20, Math.max(1, flow.party + +pt.dataset.party)); renderDrawer(); return; }
        if (t.closest('#bookTable')) { if (!valid(['name', 'phone'])) return; flow.step = 'done'; renderDrawer(); return; }
        var lk = t.closest('[data-like]'); if (lk) { var x = lk.dataset.like, i2 = flow.likes.indexOf(x); if (i2 >= 0) flow.likes.splice(i2, 1); else flow.likes.push(x); lk.classList.toggle('on'); return; }
        if (t.closest('#sendCatering')) { if (!valid(['name', 'phone', 'date'])) return; flow.step = 'done'; renderDrawer(); return; }
        var mr = t.closest('[data-more]'); if (mr) { var v = mr.dataset.more; if (v.indexOf('go:cat-') === 0) { openCat(v.slice(7)); } else if (v.indexOf('go:') === 0) { closeLayer(); scrollToId(v.slice(3)); } else openFlow(v); return; }
      }
    });
    document.addEventListener('input', function (e) {
      if (e.target.id === 'q') renderSearch(e.target.value);
      if (e.target.id === 'guests') { flow.guests = +e.target.value; $('#gOut').textContent = flow.guests; }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (layer) closeLayer(); else closeMp(); }
      if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('item')) openDish(e.target.dataset.id);
    });
    window.addEventListener('resize', function () { var on = $('#modes button.on'); if (on) setMode(on.dataset.mode, false); segPos($('#sSeg')); });

    // ================= start =================
    // ================= content: Sanity CMS, with the built-in copy as a backup =================
    var CMS = { projectId: 'zkafsmgg', dataset: 'production', api: 'v2025-02-19' };
    var TICKER = [], SPEC = [], PRODS = [], VEGAN_LINE = '', CONTENT = null;
    var IMGQ = '"img": img.asset->url';
    var QUERY = '{"settings": *[_id == "siteSettings"][0]{name, phone, email, address, shortAddress, instagram, igHandle, doordash, comingSoon, comingSoonLine, visitNote, topbarNote, footerTagline, seoTitle, seoDescription, hours[]{day, closed, shifts[]{open, close}}},' +
      '"home": *[_id == "homePage"][0]{' +
      'hero{kicker, title, lede, orderNote, hint, ticker, pieces[]{' + IMGQ + ', "dish": dish->id.current, x, y, w, rot, depth, spin}},' +
      'specials{kicker, title, lede, "dishes": dishes[]->id.current},' +
      'spotlight{kicker, title, text, button, "dish": dish->id.current, ' + IMGQ + ', heatTitle, levels[]{name, text}, heatNote},' +
      'menu{kicker, title, lede, moments[]{key, name, when, clock, line, "cats": cats[]->id.current}, veganLabel, veganTitle, veganText, "veganImgs": veganImgs[].asset->url, veganPageText},' +
      'map{kicker, title, lede, ' + IMGQ + ', places[]{city, lat, lon, "dish": dish->id.current, side, taste}, guideTitle, guideLede, spices[]{name, text, ' + IMGQ + ', "dishes": dishes[]->id.current}},' +
      'journey{kicker, title, lede, steps[]{' + IMGQ + ', when, title, text}},' +
      'shop{kicker, title, lede, button, ' + IMGQ + ', hotspots[]{"dish": dish->id.current, label, x, y}, "products": products[]->id.current},' +
      'banquet{kicker, title, lede, caption, callButton, emailButton, ' + IMGQ + ', features[]{title, text}},' +
      'ways{kicker, title, qrTitle, qrText' + ['counter', 'doordash', 'catering', 'table', 'banquet'].map(function (k) { return ', ' + k + '{small, title, text, button, ' + IMGQ + '}'; }).join('') + '},' +
      'trivia{kicker, facts}, story{kicker, title, text, meaningWord, meaningText, ' + IMGQ + '}, reviews{show, kicker, quote, note, cards[]{text, name}, newsletterTitle, newsletterText}, visit{kicker, title}},' +
      '"categories": *[_type == "category"] | order(order asc){"id": id.current, name, blurb, kicker, ' + IMGQ + ', "pairs": pairs[]->id.current},' +
      '"items": *[_type == "menuItem" && hidden != true] | order(order asc){"id": id.current, key, "cat": category->id.current, sub, order, name, desc, explain, price, from, vegan, veg, gf, nuts, heat, signature, weekend, "img": photo.asset->url, "ingredients": ingredients[]->key.current},' +
      '"ingredients": *[_type == "ingredient"]{"key": key.current, name, note, ' + IMGQ + '}}';
    function loadContent() {
      var embedded = window.SITE_CONTENT ? Promise.resolve(window.SITE_CONTENT) : Promise.resolve(null);
      if (location.protocol === 'file:' || !window.fetch) {
        return embedded.then(function (c) { if (!c) throw new Error('no content'); return c; });
      }
      return fetch(ROOT_PFX + 'assets/data/content.json').then(function (r) {
        if (!r.ok) throw new Error('local ' + r.status);
        return r.json();
      }).catch(function () {
        return embedded;
      }).then(function (c) {
        if (!c) throw new Error('no content');
        return c;
      });
    }
    // anything missing in the CMS falls back to the built-in copy, field by field
    function merge(base, over) {
      if (over == null) return base;
      if (Array.isArray(over) || typeof over !== 'object' || base == null || typeof base !== 'object' || Array.isArray(base)) return over;
      var out = {}; Object.keys(base).forEach(function (k) { out[k] = base[k]; });
      Object.keys(over).forEach(function (k) { out[k] = merge(base[k], over[k]); });
      return out;
    }
    function pick(o, path) { return path.split('.').reduce(function (v, k) { return v == null ? v : v[k]; }, o); }
    function rich(v) { return esc(String(v)).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>'); }
    function hrs(t) { var m = String(t || '').match(/(\d{1,2}):(\d{2})/); return m ? +m[1] + m[2] / 60 : 0; }
    function useContent(C) {
      CONTENT = C; var H = C.home || {}, S = C.settings || {};
      // business details
      ['name', 'phone', 'email', 'address', 'instagram', 'igHandle', 'doordash', 'comingSoon'].forEach(function (k) { if (S[k] != null) BIZ[k] = S[k]; });
      if (S.hours && S.hours.length) { BIZ.hours = {}; for (var d = 0; d < 7; d++) BIZ.hours[d] = []; S.hours.forEach(function (h) { BIZ.hours[h.day] = h.closed ? [] : (h.shifts || []).map(function (x) { return [hrs(x.open), hrs(x.close)]; }); }); }
      if (S.seoTitle) document.title = S.seoTitle;
      var md = document.querySelector('meta[name="description"]'); if (md && S.seoDescription) md.setAttribute('content', S.seoDescription);
      // menu
      var cats = (C.categories || []).filter(function (c) { return c && c.id; });
      var rawItems = C.items || [];
      try { var adm = JSON.parse(localStorage.getItem('ak-admin-items') || 'null'); if (Array.isArray(adm) && adm.length) rawItems = adm; } catch (e) { }
      var items = rawItems.filter(function (it) { return it && it.id && it.cat; }).map(function (it) {
        var key = it.key || it.id, tags = [];
        if (it.vegan) tags.push('V'); else if (it.veg) tags.push('VG'); if (it.gf) tags.push('GF'); if (it.nuts) tags.push('N');
        PHOTO[key] = it.img || PHOTO[key];
        return { id: it.id, cat: it.cat, sub: it.sub || '', name: it.name || '', desc: it.desc || '', explain: it.explain || '', price: +it.price || 0, from: it.from || '', alt: it.alt || '', tags: tags, img: key, veg: !!(it.veg || it.vegan), vegan: !!it.vegan, heat: !!it.heat, signature: !!it.signature, weekend: !!it.weekend, special: !!it.special, ingredients: it.ingredients || [] };
      });
      MENU = { categories: cats.map(function (c) { return { id: c.id, name: c.name, showSteam: c.showSteam, blurb: c.blurb || '', img: c.img, alt: c.alt || '', count: items.filter(function (i) { return i.cat === c.id; }).length }; }), items: items };
      MENU.categories.forEach(function (c) { CAT[c.id] = c; });
      BYID = {}; BYIMG = {}; items.forEach(function (i) { BYID[i.id] = i; if (!BYIMG[i.img]) BYIMG[i.img] = i; });
      var key = function (id) { return BYID[id] ? BYID[id].img : null; }, keys = function (l) { return (l || []).map(key).filter(Boolean); };
      INGR = { ingredients: {}, dishes: {} };
      (C.ingredients || []).forEach(function (g) { if (g && g.key) INGR.ingredients[g.key] = { name: g.name, note: g.note || '', img: g.img }; });
      items.forEach(function (i) { INGR.dishes[i.id] = i.ingredients.filter(function (k) { return INGR.ingredients[k]; }); });
      ORDER = cats.map(function (c) { return c.id; });
      KICK = { vegan: 'Plant-based · No dairy, no ghee' }; PAIR = {};
      cats.forEach(function (c) { if (c.kicker) KICK[c.id] = c.kicker; PAIR[c.id] = keys(c.pairs); });
      PAIRX = PAIR;
      // sections
      var hero = H.hero || {}, mn = H.menu || {}, mp = H.map || {}, sh = H.shop || {};
      TICKER = hero.ticker || [];
      var sigCurated = keys((H.specials || {}).dishes);
      var sigItems = items.filter(function (i) { return i.cat === 'signatures'; }).concat(items.filter(function (i) { return i.signature && i.cat !== 'signatures'; })).map(function (i) { return i.img; });
      SPEC = sigCurated.length ? sigCurated : sigItems;
      PRODS = keys(sh.products);
      VEGAN_LINE = mn.veganPageText || '';
      if (mn.moments && mn.moments.length) { MOM = {}; mn.moments.forEach(function (m) { MOM[m.key || m.name] = { name: m.name, when: m.when, clock: m.clock == null ? null : +m.clock, cats: (m.cats || []).filter(function (c) { return ORDER.indexOf(c) >= 0; }), line: m.line || '' }; }); }
      PLACES = (mp.places || []).filter(function (pl) { return key(pl.dish); }).map(function (pl) { return [String(pl.city || '').toUpperCase(), +pl.lat, +pl.lon, key(pl.dish), pl.side === 'R' ? 'R' : 'L']; });
      TASTE = {}; (mp.places || []).forEach(function (pl) { if (key(pl.dish)) TASTE[key(pl.dish)] = pl.taste || ''; });
      if (placeOn >= PLACES.length) placeOn = 0;
      SPICES = (mp.spices || []).map(function (sp) { return [sp.img, sp.name, sp.text, keys(sp.dishes)]; });
      JR = ((H.journey || {}).steps || []).map(function (st) { return [st.img, st.when, st.title, st.text, st.alt || '']; });
      FACTS = ((H.trivia || {}).facts || []).filter(Boolean);
      if (!FACTS.length) FACTS = [''];
      // text and images marked in the page
      $$('[data-cms]').forEach(function (el) { var v = pick(C, el.dataset.cms); if (v != null && v !== '') el.innerHTML = rich(v); });
      $$('[data-cms-src]').forEach(function (el) { var v = pick(C, el.dataset.cmsSrc); if (v) el.src = IMG(v, +el.dataset.w || 1400); });
      // hero slider
      var hsTrack = $('#hsTrack'), hsDots = $('#hsDots'), hsWrap = $('#heroSlider');
      if (hsTrack && hero.pieces) {
        var slides = hero.pieces.filter(function (pc) { return pc.dish && BYID[pc.dish]; });
        if (!slides.length) slides = hero.pieces.filter(function (pc) { return pc.img; });
        hsTrack.innerHTML = slides.map(function (pc, i) {
          var d = BYID[pc.dish];
          return '<div class="hs-slide' + (i === 0 ? ' active' : '') + '" data-dish="' + esc(pc.dish || '') + '">' +
            '<img src="' + IMG(pc.img, 1400, 92) + '" alt="' + esc(d ? seoAlt(d) : 'Zahraan Special - non-veg hotel in Pondicherry') + '">' + steamFor(d && d.cat) +
            (d ? '<div class="hs-cap"><span>' + esc(pc.label || shortName(d.name)) + '</span><button type="button" class="hs-view" data-dish="' + esc(d.id) + '">View →</button></div>' : '') +
            '</div>';
        }).join('');
        if (hsDots) hsDots.innerHTML = slides.map(function (_, i) { return '<button type="button" class="' + (i === 0 ? 'on' : '') + '" data-hs="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>'; }).join('');
        var cur = 0, timer = null;
        var goSlide = function (n) {
          var els = $$('.hs-slide', hsTrack), ds = hsDots ? $$('button', hsDots) : [];
          if (!els.length) return;
          cur = (n + els.length) % els.length;
          els.forEach(function (el, idx) { el.classList.toggle('active', idx === cur); });
          ds.forEach(function (el, idx) { el.classList.toggle('on', idx === cur); });
        };
        var startAuto = function () { stopAuto(); timer = setInterval(function () { goSlide(cur + 1); }, 3500); };
        var stopAuto = function () { if (timer) { clearInterval(timer); timer = null; } };
        var prevB = $('#hsPrev'), nextB = $('#hsNext');
        if (prevB) prevB.onclick = function () { goSlide(cur - 1); startAuto(); };
        if (nextB) nextB.onclick = function () { goSlide(cur + 1); startAuto(); };
        if (hsDots) hsDots.onclick = function (e) { var b = e.target.closest('button[data-hs]'); if (b) { goSlide(+b.dataset.hs); startAuto(); } };
        if (hsWrap) { hsWrap.onmouseenter = stopAuto; hsWrap.onmouseleave = startAuto; }
        startAuto();
      }
      // spotlight
      var spt = H.spotlight || {}, sd = BYID[spt.dish];
      var sb = $('#spotlight [data-dish]'); if (sb && sd) sb.dataset.dish = sd.id;
      var spr = $('#spotPrice'); if (spr && sd) spr.innerHTML = money(sd.price) + ' ' + sd.tags.map(function (t) { return '<span class="tag ' + t + '">' + ({ V: 'VEGAN', VG: 'VEGETARIAN', GF: 'GLUTEN-FREE', N: 'CONTAINS NUTS' })[t] + '</span>'; }).join('');
      // ghee hotspots
      var ga = $('#gheeArt'); if (ga && sh.hotspots) { $$('.hot', ga).forEach(function (h) { h.remove(); }); ga.insertAdjacentHTML('beforeend', sh.hotspots.filter(function (h) { return BYID[h.dish]; }).map(function (h) { return '<button class="hot' + (+h.x > 70 ? ' l' : '') + '" style="left:' + (+h.x) + '%;top:' + (+h.y) + '%" data-dish="' + esc(h.dish) + '"><i></i><span>' + esc(h.label || BYID[h.dish].name) + '<b></b></span></button>'; }).join('')); }
      // banquet features + reviews
      var bf = $('#bqList'), bq = H.banquet || {}; if (bf && bq.features) bf.innerHTML = bq.features.map(function (f, i) { return '<div class="bq-it fx" style="--d:' + (.16 + i * .06).toFixed(2) + 's"><span>' + ('0' + (i + 1)).slice(-2) + '</span><b>' + esc(f.title || '') + '</b><p>' + esc(f.text || '') + '</p></div>'; }).join('');
      var rs = $('#reviews'), showRv = !!(H.reviews || {}).show; if (rs && rs.dataset.reviewSource !== 'google') { rs.classList.toggle('solo', !showRv); rs.firstElementChild.hidden = !showRv; }
      var rc = $('#rvCards'), rv = H.reviews || {}; if (rc && rv.cards) rc.innerHTML = rv.cards.map(function (c, i) { return '<div class="rc fx" style="--d:' + (i * .08).toFixed(2) + 's"><div class="stars" style="font-size:14px">★★★★★</div><p>' + esc(c.text || '') + '</p><span>— ' + esc(c.name || '') + '</span></div>'; }).join('');
      // counts that follow the menu
      var q = $('#q'); if (q) q.placeholder = 'Search all ' + items.length + ' dishes: biryani, al-faham, mojitoes…';
      var jc = $('#jrCountText'); if (jc) jc.textContent = 'Point A to point B · ' + JR.length + ' steps';
    }
    function start(retry) {
      loadContent().catch(function (e) {
        if (!retry) return new Promise(function (res) { setTimeout(res, 1500); }).then(function () { start(true); return null; });
        document.documentElement.classList.remove('ak-wait');
        toast('<span>The menu could not load. Check your connection and refresh.</span>'); clearTimeout(toastT);
        throw e;
      }).then(function (C) {
        if (!C) return;
        useContent(C);
        bag = bag.filter(function (l) { return BYID[l.id]; });
        favs = favs.filter(function (id) { return BYID[id]; });
        store.set('ak-fav', favs);
        renderAll(); saveBag(); updateFavBadge(false); wireBiz(); renderHours(); setMode('pickup', false);
        $$('.js-today').forEach(function (a) { a.textContent = BIZ.comingSoon ? 'Opening soon · follow ' + BIZ.igHandle : $('#todayHours').textContent; });
        var tl = $('#todayHours'); if (BIZ.comingSoon && tl && CONTENT.settings && CONTENT.settings.comingSoonLine) tl.textContent = CONTENT.settings.comingSoonLine;
        if (h0intro()) { var tb = $('#h3Table'); if (tb) tb.classList.add('in', 'no-land'); }
        heroPeek();
        tableUI();
        if (/[?&](counter|table)/.test(location.search)) { setTimeout(function () { scrollToId('menu'); }, 400); }
        if (false) { setTimeout(function () { toast('<span>Order here and collect it at the counter</span><button data-go="menu">Menu</button>'); }, 600); }
        var sq = $('#scanQr'); if (sq && window.ZahraanQR) sq.innerHTML = ZahraanQR.svg(location.origin + location.pathname + '?counter', { color: '#173212', margin: 2, label: 'QR code for this menu' });
        if (TABLE && TABLE_FRESH) setTimeout(function () { openFlow('table'); }, 500);
        var hm = location.hash.match(/^#menu-([a-z]+)/); if (hm && CAT[hm[1]]) openCat(hm[1], false);
        parEls = $$('[data-par]'); parEls.forEach(function (e) { e.dataset.base = e.style.transform || ''; });
        $$('[data-tilt]').forEach(tilt);
        if (window.AOS) { AOS.init({ duration: 950, easing: 'ease-out-cubic', once: true, offset: 60 }); setTimeout(function () { AOS.refreshHard(); }, 150); }
        initScroll();
        // fades start once the logo intro opens onto the page
        var h = document.documentElement, go = function () { reveal(document); };
        if (h.classList.contains('ak-on') || h.classList.contains('ak-wait')) {
          var t = setTimeout(go, ((window.ZahraanIntro && window.ZahraanIntro.OPEN) || 4.9) * 1000 - 300);
          if (window.ZahraanIntroDone) window.ZahraanIntroDone.then(function () { clearTimeout(t); go(); });
        } else go();
        factT = setInterval(function () { showFact(factOn + 1); }, 7000);
        document.documentElement.classList.add('app-ready');
      });
    }
    // ================= drag-to-slide for menu sliders (.mg-slider) =================
    (function initMgDrag() {
      var dragEl = null, startX = 0, startScroll = 0, moved = false, suppressClick = false;
      document.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        var sl = e.target.closest('.mg-wrap:not(.is-expanded) .mg-slider');
        if (!sl || e.target.closest('button, a')) return;
        dragEl = sl; startX = e.pageX; startScroll = sl.scrollLeft; moved = false;
      });
      window.addEventListener('mousemove', function (e) {
        if (!dragEl) return;
        var dx = e.pageX - startX;
        if (!moved && Math.abs(dx) > 6) { moved = true; dragEl.classList.add('is-dragging'); }
        if (moved) { e.preventDefault(); dragEl.scrollLeft = startScroll - dx * 1.15; }
      });
      window.addEventListener('mouseup', function () {
        if (!dragEl) return;
        dragEl.classList.remove('is-dragging');
        if (moved) { suppressClick = true; setTimeout(function () { suppressClick = false; }, 120); }
        dragEl = null; moved = false;
      });
      document.addEventListener('click', function (e) {
        if (suppressClick && e.target.closest('.mg-slider')) {
          e.preventDefault(); e.stopPropagation(); suppressClick = false;
        }
      }, true);
    })();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { start(); }); else start();
    window.ZahraanApp = { table: function () { return TABLE; }, useScan: function (t) { return useScan(t); }, BIZ: BIZ, open: openDish, flow: function (n, s) { openFlow(n, s); }, bag: function () { return bag; }, jump: function (id) { var t = document.getElementById(id); if (!t) return; var y = t.getBoundingClientRect().top + window.scrollY - 70; if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); } };
  })();
