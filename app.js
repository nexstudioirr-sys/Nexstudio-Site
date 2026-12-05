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
    d.body.classList.add('leaving');
    setTimeout(function () { location.href = u.href; }, 230);
  });
  addEventListener('pageshow', function () { d.body.classList.remove('leaving'); });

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
  /* fireflies - enhanced */
  var cv = d.createElement('canvas'); cv.id = 'fx'; d.body.appendChild(cv);
  var x = cv.getContext('2d'), W, H, ps = [];
  function size() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
  size(); addEventListener('resize', size);
  var particleCount = innerWidth < 700 ? 20 : 50;
  for (var i = 0; i < particleCount; i++) ps.push({ x: Math.random() * W, y: Math.random() * H, r: 1.5 + Math.random() * 3, v: .2 + Math.random() * .5, s: Math.random() * 6, a: .4 + Math.random() * .5, hue: 30 + Math.random() * 20 });
  (function loop(t) {
    x.clearRect(0, 0, W, H);
    ps.forEach(function (p) {
      p.y -= p.v; p.x += Math.sin(t / 1200 + p.s) * .4;
      if (p.y < -15) { p.y = H + 15; p.x = Math.random() * W; }
      var k = p.a * (.6 + .4 * Math.sin(t / 600 + p.s)), g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
      g.addColorStop(0, 'hsla(' + p.hue + ', 80%, 70%, ' + k + ')');
      g.addColorStop(.4, 'hsla(' + p.hue + ', 70%, 60%, ' + k * .5 + ')');
      g.addColorStop(1, 'hsla(' + p.hue + ', 60%, 50%, 0)');
      x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, p.r * 6, 0, 6.3); x.fill();
    });
    requestAnimationFrame(loop);
  })(0);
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
