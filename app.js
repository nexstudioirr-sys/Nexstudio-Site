(function () {
  'use strict';
  var d = document, reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  d.documentElement.classList.add('js');

  /* scroll reveal (sub pages) */
  var targets = d.querySelectorAll('.sub .panel, .sub .card, .sub .media>*, .sub .spec-item, .sub .req-column, .sub .link-btn');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    targets.forEach(function (el, i) { el.classList.add('rv'); el.style.setProperty('--d', (i % 8) * .07 + 's'); io.observe(el); });
  }

  /* count-up for the stats (Persian digits kept) */
  var fa = '۰۱۲۳۴۵۶۷۸۹';
  function toFa(n) { return String(n).replace(/\d/g, function (x) { return fa[x]; }); }
  if (!reduce) d.querySelectorAll('.stats strong').forEach(function (el) {
    var m = /^(\+?)([۰-۹]+)$/.exec(el.textContent.trim());
    if (!m) return;
    var end = +m[2].replace(/[۰-۹]/g, function (c) { return fa.indexOf(c); }), t0;
    function tick(t) {
      t0 = t0 || t;
      var k = Math.min((t - t0) / 1400, 1), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
      el.textContent = m[1] + toFa(v);
      if (k < 1) requestAnimationFrame(tick);
    }
    el.textContent = m[1] + toFa(0);
    setTimeout(function () { requestAnimationFrame(tick); }, 900);
  });

  /* button ripple */
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.btn,#cbox button');
    if (!b || reduce) return;
    var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height), o = d.createElement('span');
    o.className = 'ripple';
    o.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (e.clientX - r.left - s / 2) + 'px;top:' + (e.clientY - r.top - s / 2) + 'px';
    b.appendChild(o);
    setTimeout(function () { o.remove(); }, 600);
  });

  /* smooth page leave */
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || reduce || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute('download')) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search) || u.hash) return;
    e.preventDefault();
    // Directional transition: home -> games = slide left, games -> home = slide right
    var fromHome = location.pathname.endsWith('index.html') || location.pathname === '/' || location.pathname.endsWith('/');
    var toGames = u.pathname.includes('games');
    var toHome = u.pathname.endsWith('index.html') || u.pathname === '/' || u.pathname.endsWith('/');
    var dir = (fromHome && toGames) ? 'left' : (toHome ? 'right' : 'left');
    d.body.classList.add('leaving', 'leaving-' + dir);
    setTimeout(function () { location.href = u.href; }, 200);
  });
  /* prefetch target page on hover/touch so the switch is instant */
  var pf = {};
  function prefetch(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return; var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || pf[u.href] || /\.(zip|exe|rar|mp4)$/i.test(u.pathname)) return;
    pf[u.href] = 1; var l = d.createElement('link'); l.rel = 'prefetch'; l.href = u.href; d.head.appendChild(l);
  }
  d.addEventListener('mouseover', prefetch); d.addEventListener('touchstart', prefetch, { passive: true });
  addEventListener('pageshow', function () { d.body.classList.remove('leaving', 'leaving-left', 'leaving-right'); });

  /* gentle background parallax */
  if (!reduce && matchMedia('(min-width:701px) and (hover:hover)').matches) {
    var tx = 0, cx = 0, root = d.documentElement;
    addEventListener('mousemove', function (e) { tx = (e.clientX / innerWidth - .5) * 4; });
    (function loop() {
      cx += (tx - cx) * .06;
      root.style.setProperty('--mx', cx.toFixed(3));
      requestAnimationFrame(loop);
    })();
  }
})();

(function () {
  'use strict';
  var d = document, reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* scroll progress */
  var bar = d.createElement('div'); bar.id = 'bar'; d.body.appendChild(bar);
  addEventListener('scroll', function () { var h = d.documentElement.scrollHeight - innerHeight; bar.style.width = h > 0 ? scrollY / h * 100 + '%' : '0'; }, { passive: true });
  if (reduce) return;
  /* card tilt + glare */
  if (matchMedia('(hover:hover)').matches) d.querySelectorAll('.card').forEach(function (c) {
    c.addEventListener('mousemove', function (e) {
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ry', (x - .5) * -12 + 'deg'); c.style.setProperty('--rx', (y - .5) * 10 + 'deg');
      c.style.setProperty('--gx', x * 100 + '%'); c.style.setProperty('--gy', y * 100 + '%');
    });
    c.addEventListener('mouseleave', function () { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });
  /* lightbox */
  var links = [].slice.call(d.querySelectorAll('.media.gal a')), cur = 0, lb;
  function show(n) { cur = (n + links.length) % links.length; lb.querySelector('img').src = links[cur].href; }
  function close() { lb && lb.remove(); lb = null; }
  links.forEach(function (a, n) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      lb = d.createElement('div'); lb.id = 'lb';
      lb.innerHTML = '<img alt=""><button class="x" aria-label="بستن">✕</button><button class="n" aria-label="بعدی">‹</button><button class="p" aria-label="قبلی">›</button>';
      d.body.appendChild(lb); show(n);
      lb.addEventListener('click', function (ev) { var c = ev.target.className; if (c === 'n') show(cur + 1); else if (c === 'p') show(cur - 1); else if (ev.target.tagName !== 'IMG') close(); });
    });
  });
  addEventListener('keydown', function (e) { if (!lb) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(cur + 1); if (e.key === 'ArrowRight') show(cur - 1); });
  /* spec item hover animation */
  if (matchMedia('(hover:hover)').matches) d.querySelectorAll('.spec-item').forEach(function (item) {
    item.addEventListener('mouseenter', function () { this.style.transform = 'translateY(-4px) scale(1.01)'; });
    item.addEventListener('mouseleave', function () { this.style.transform = 'none'; });
  });
})();
