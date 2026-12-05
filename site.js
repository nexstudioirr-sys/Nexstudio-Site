(function () {
  'use strict';
  var B = document.body, page = B.dataset.page, sub = page !== 'index';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var safe = function (u) { u = String(u || '').trim(); return /^\s*(javascript|data|vbscript):/i.test(u) ? '' : u; };
  var icon = function (n) { return '<svg><use href="#' + n + '"/></svg>'; };

  function fit() { var d = document.documentElement, w = d.clientWidth, h = d.clientHeight, z = Math.min(w / 1672, h / 941), s = d.style; s.setProperty('--z', z); s.setProperty('--w', w / z + 'px'); s.setProperty('--h', h / z + 'px'); }

  function video(u) {
    u = safe(u);
    var yt = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(u), ap = /aparat\.com\/v\/(\w+)/.exec(u);
    if (yt) return '<iframe src="https://www.youtube-nocookie.com/embed/' + yt[1] + '" title="ویدیو" allowfullscreen></iframe>';
    if (ap) return '<iframe src="https://www.aparat.com/video/video/embed/videohash/' + ap[1] + '/vt/frame" title="ویدیو" allowfullscreen></iframe>';
    if (/\.(mp4|webm)(\?|$)/i.test(u) && !/^https?:/i.test(u) || /\.(mp4|webm)(\?|$)/i.test(u)) return '<video src="' + esc(u) + '" controls preload="metadata"></video>';
    return '<a class="btn" href="' + esc(u) + '" target="_blank" rel="noopener">تماشای ویدیو' + icon('left') + '</a>';
  }
  var card = function (g) { return '<a class="card" href="game.html?id=' + encodeURIComponent(g.id) + '"><img src="' + esc(safe(g.cover)) + '" alt=""><div><h3>' + esc(g.name) + '</h3><p>' + esc(g.short) + '</p></div><i>' + icon('left') + '</i></a>'; };
  function detail(g, all) {
    var sec = function (t, c, items) { return items.length ? '<section class="panel"><h2>' + t + '</h2><div class="' + c + '">' + items.join('') + '</div></section>' : ''; };
    var dl = (g.downloads || []).filter(function (d) { return safe(d.url); });
    var others = all.filter(function (x) { return x.id !== g.id; });
    return '<section class="gp-hero"><img src="' + esc(safe(g.cover)) + '" alt=""><div class="in"><span class="tag">' + icon('pad') + 'بازی نکس‌استودیو</span><h1>' + esc(g.name) + '</h1><p>' + esc(g.short) + '</p>' +
      '<div class="dl"><a class="btn" href="#download">' + (dl.length ? 'دانلود بازی' : 'به‌زودی') + icon('left') + '</a>' + ((g.images || []).length ? '<a class="btn ghost" href="#shots">تصاویر</a>' : '') + '</div></div></section>' +
      (g.desc ? '<article class="panel"><h2>دربارهٔ بازی</h2><p>' + esc(g.desc) + '</p></article>' : '') +
      '<section class="panel" id="download"><h2>دانلود</h2>' + (dl.length ? '<div class="dl">' + dl.map(function (d) { return '<a class="btn" href="' + esc(safe(d.url)) + '"' + (/^(https?:)?\/\//i.test(d.url) ? ' target="_blank" rel="noopener"' : ' download') + '>' + esc(d.label || 'دانلود') + icon('left') + '</a>'; }).join('') + '</div>' : '<p>به‌زودی</p>') + '</section>' +
      sec('تصاویر', 'media gal', (g.images || []).map(function (u) { return '<a href="' + esc(safe(u)) + '"><img src="' + esc(safe(u)) + '" alt="تصویر بازی" loading="lazy"></a>'; })).replace('<section class="panel">', '<section class="panel" id="shots">') +
      sec('ویدیوها', 'media', (g.videos || []).map(video)) +
      (others.length ? '<h2 class="more">بازی‌های دیگر</h2><div class="cards">' + others.map(card).join('') + '</div>' : '');
  }

  (function () {
    var db = window.NEX_DATA, ICONS = window.NEX_ICONS, f = db.footer || {}, c = db.contact || {}, game = null;
    if (page === 'game') { var id = new URLSearchParams(location.search).get('id'); game = db.games.filter(function (g) { return g.id === id; })[0]; }
    var social = [['github', 'gh', 'گیت‌هاب'], ['youtube', 'yt', 'یوتیوب'], ['telegram', 'tg', 'تلگرام']].map(function (a) { var u = safe(f[a[0]]); return '<a' + (u ? ' href="' + esc(u) + '" target="_blank" rel="noopener"' : '') + ' aria-label="' + a[2] + '">' + icon(a[1]) + '</a>'; }).join('');
    var home = '<section class="hero"><div class="title"><h1>استودیو بازی‌سازی<span>نکس‌استودیو</span></h1><p>رویای بازی‌های بزرگ، با قلبی مستقل.</p><a class="btn" href="games.html">مشاهده بازی‌ها' + icon('left') + '</a></div></section>' +
      '<section class="games w"><h2>' + icon('pad') + 'بازی‌های ما</h2><div class="cards">' + (db.home || []).map(function (id) { return db.games.filter(function (g) { return g.id === id; })[0]; }).filter(Boolean).map(card).join('') + '</div></section>' +
      '<section class="about w"><ul class="stats"><li><img src="assets/i-star.png" alt=""><strong>بی‌نهایت</strong><span>علاقه به بازی‌سازی</span></li><li><img src="assets/i-team.png" alt=""><strong>+۱۰</strong><span>عضو تیم</span></li><li><img src="assets/i-pad.png" alt=""><strong>+۳</strong><span>بازی منتشر شده</span></li></ul>' +
      '<div class="text"><h2>دربارهٔ نکس‌استودیو</h2><p>ما یک استودیو بازی‌سازی مستقل هستیم؛ جایی برای ساخت بازی‌هایی خلاقانه، متفاوت و فراموش‌نشدنی.</p></div></section>';
    var main = page === 'index' ? home : page === 'game' ? (game ? detail(game, db.games) : '<div class="panel"><h1>بازی پیدا نشد</h1><p><a class="btn" href="games.html">بازگشت به بازی‌ها' + icon('left') + '</a></p></div>')
      : '<div class="panel"><h1>بازی‌ها</h1></div><div class="cards">' + db.games.map(card).join('') + '</div>';
    var row = function (i, t, v, h) { return '<div class="row">' + icon(i) + '<div><strong>' + t + '</strong>' + (v ? '<a href="' + esc(h) + '" target="_blank" rel="noopener"><span>' + esc(v) + '</span></a>' : '<span>به‌زودی</span>') + '</div></div>'; };
    var tg = safe(c.telegram);
    document.title = game ? game.name : sub ? 'بازی‌ها' : 'نکس استودیو';
    if (sub) { document.documentElement.classList.add('sub'); B.classList.add('sub'); }
    B.insertAdjacentHTML('beforeend', ICONS + '<div class="' + (sub ? 'wrap' : 'page') + '"><header><a class="logo" href="index.html"><b>N</b>NexStudio</a><nav aria-label="منوی اصلی">' +
      '<a' + (sub ? '' : ' class="on"') + ' href="index.html">' + icon('home') + 'خانه</a><a' + (sub ? ' class="on"' : '') + ' href="games.html">' + icon('pad') + 'بازی‌ها</a><a href="#contact" id="open-contact">' + icon('mail') + 'تماس با ما</a></nav><div class="social">' + social + '</div></header>' +
      '<main>' + main + '</main><footer class="w" id="contact"><div><span>' + esc(f.label) + '</span>' + social + '</div><small>' + esc(f.copy) + '</small></footer></div>' +
      '<dialog id="cbox" aria-labelledby="ctitle"><h2 id="ctitle">تماس با ما</h2>' + row('tg', 'کانال تلگرام پشتیبانی', tg, tg) + row('mail', 'جیمیل', c.email, 'mailto:' + (c.email || '')) + '<form method="dialog"><button>بستن</button></form></dialog>');
    fit(); addEventListener('resize', fit);
    var b = document.getElementById('cbox');
    document.getElementById('open-contact').addEventListener('click', function (e) { e.preventDefault(); b.showModal(); });
    b.addEventListener('click', function (e) { var r = b.getBoundingClientRect(); if (e.target === b && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) b.close(); });
    var s = document.createElement('script'); s.src = 'app.js'; document.body.appendChild(s);
  })();
})();
