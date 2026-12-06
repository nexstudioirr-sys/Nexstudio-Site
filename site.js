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
      '<div class="dl"><a class="btn" href="#download">' + (dl.length ? 'دانلود بازی' : 'به‌زودی') + icon('left') + '</a>' + ((g.images || []).length ? '<a class="btn ghost" href="#shots">تصاویر</a>' : '') + renderLinks(g.links) + '</div></div></section>' +
      (g.desc ? '<article class="panel"><h2>دربارهٔ بازی</h2><p>' + esc(g.desc) + '</p></article>' : '') +
      renderSpecs(g.specs) +
      renderRequirements(g.requirements) +
      '<section class="panel" id="download"><h2>دانلود</h2>' + (dl.length ? '<div class="dl">' + dl.map(function (d) {
        var isComingSoon = d.url === 'coming-soon';
        return '<a class="btn' + (isComingSoon ? ' disabled' : '') + '" href="' + esc(safe(d.url)) + '"' + (isComingSoon ? '' : (/^(https?:)?\/\//i.test(d.url) ? ' target="_blank" rel="noopener"' : ' download')) + '>' + esc(d.label || 'دانلود') + (isComingSoon ? ' <span class="coming-soon-badge">به‌زودی</span>' : '') + icon('left') + '</a>';
      }).join('') + '</div>' : '<p class="coming-soon">به‌زودی امکان دانلود فراهم خواهد شد</p>') + '</section>' +
      sec('تصاویر', 'media gal', (g.images || []).map(function (u) { return '<a href="' + esc(safe(u)) + '"><img src="' + esc(safe(u)) + '" alt="تصویر بازی" loading="lazy"></a>'; })).replace('<section class="panel">', '<section class="panel" id="shots">') +
      sec('ویدیوها', 'media', (g.videos || []).map(video)) +
      (others.length ? '<h2 class="more">بازی‌های دیگر</h2><div class="cards">' + others.map(card).join('') + '</div>' : '');
  }

  function renderSpecs(specs) {
    if (!specs) return '';
    var groups = {
      'اطلاعات اصلی': [
        { key: 'genre', label: 'ژانر', icon: 'tag' },
        { key: 'engine', label: 'موتور بازی', icon: 'cpu' },
        { key: 'releaseDate', label: 'تاریخ انتشار', icon: 'calendar' }
      ],
      'توسعه و انتشار': [
        { key: 'developer', label: 'توسعه‌دهنده', icon: 'team' },
        { key: 'publisher', label: 'ناشر', icon: 'briefcase' }
      ],
      'بازی و پلتفرم': [
        { key: 'platforms', label: 'پلتفرم‌ها', icon: 'monitor', isArray: true },
        { key: 'players', label: 'بازیکنان', icon: 'users' },
        { key: 'languages', label: 'زبان‌ها', icon: 'globe', isArray: true }
      ]
    };
    var html = '<section class="panel specs-panel"><h2>' + icon('info') + 'مشخصات فنی</h2>';
    var hasAny = false;
    for (var groupName in groups) {
      var items = [];
      groups[groupName].forEach(function (f) {
        var val = specs[f.key];
        if (val) {
          if (f.isArray && Array.isArray(val)) val = val.join('، ');
          items.push({ label: f.label, value: val, icon: f.icon });
        }
      });
      if (items.length) {
        hasAny = true;
        html += '<div class="specs-group"><div class="specs-group-title">' + groupName + '</div><div class="specs-grid' + (items.length > 4 ? ' compact' : '') + '">' + items.map(function (i) {
          return '<div class="spec-item"><span class="spec-icon">' + icon(i.icon) + '</span><div class="spec-content"><span class="spec-label">' + esc(i.label) + '</span><span class="spec-value">' + esc(i.value) + '</span></div></div>';
        }).join('') + '</div></div>';
      }
    }
    if (!hasAny) return '';
    return html + '</section>';
  }

  function renderRequirements(req) {
    if (!req || (!req.minimum && !req.recommended)) return '';
    var sections = [];
    if (req.minimum) {
      var minItems = [];
      if (req.minimum.os) minItems.push({ label: 'سیستم‌عامل', value: req.minimum.os });
      if (req.minimum.cpu) minItems.push({ label: 'پردازنده (CPU)', value: req.minimum.cpu });
      if (req.minimum.ram) minItems.push({ label: 'حافظه (RAM)', value: req.minimum.ram });
      if (req.minimum.gpu) minItems.push({ label: 'کارت گرافیک (GPU)', value: req.minimum.gpu });
      if (req.minimum.storage) minItems.push({ label: 'فضای ذخیره‌سازی', value: req.minimum.storage });
      if (req.minimum.notes) minItems.push({ label: 'یادداشت‌ها', value: req.minimum.notes });
      if (minItems.length) {
        sections.push('<div class="req-column"><h3>' + icon('shield') + 'حداقل سیستم مورد نیاز</h3><ul class="req-list">' + minItems.map(function (i) {
          return '<li><span class="req-label">' + esc(i.label) + '</span><span class="req-value">' + esc(i.value) + '</span></li>';
        }).join('') + '</ul></div>');
      }
    }
    if (req.recommended) {
      var recItems = [];
      if (req.recommended.os) recItems.push({ label: 'سیستم‌عامل', value: req.recommended.os });
      if (req.recommended.cpu) recItems.push({ label: 'پردازنده (CPU)', value: req.recommended.cpu });
      if (req.recommended.ram) recItems.push({ label: 'حافظه (RAM)', value: req.recommended.ram });
      if (req.recommended.gpu) recItems.push({ label: 'کارت گرافیک (GPU)', value: req.recommended.gpu });
      if (req.recommended.storage) recItems.push({ label: 'فضای ذخیره‌سازی', value: req.recommended.storage });
      if (req.recommended.notes) recItems.push({ label: 'یادداشت‌ها', value: req.recommended.notes });
      if (recItems.length) {
        sections.push('<div class="req-column"><h3>' + icon('star') + 'سیستم پیشنهادی</h3><ul class="req-list">' + recItems.map(function (i) {
          return '<li><span class="req-label">' + esc(i.label) + '</span><span class="req-value">' + esc(i.value) + '</span></li>';
        }).join('') + '</ul></div>');
      }
    }
    if (!sections.length) return '';
    return '<section class="panel requirements-panel"><h2>' + icon('cpu') + 'نیازمندی‌های سیستم</h2><div class="req-grid">' + sections.join('') + '</div></section>';
  }

  function renderLinks(links) {
    if (!links) return '';
    var items = [];
    if (links.steam) items.push({ label: 'Steam', url: links.steam, icon: 'steam', primary: true });
    if (links.itch) items.push({ label: 'itch.io', url: links.itch, icon: 'itch' });
    if (links.website) items.push({ label: 'وب‌سایت رسمی', url: links.website, icon: 'globe' });
    if (links.discord) items.push({ label: 'Discord', url: links.discord, icon: 'discord' });
    if (!items.length) return '';
    return '<section class="panel links-panel"><h2>' + icon('link') + 'لینک‌های رسمی</h2><div class="links-grid">' + items.map(function (i) {
      return '<a class="link-btn' + (i.primary ? ' primary' : '') + '" href="' + esc(safe(i.url)) + '" target="_blank" rel="noopener"><span class="link-icon">' + icon(i.icon) + '</span><span class="link-label">' + esc(i.label) + '</span></a>';
    }).join('') + '</div></section>';
  }

  /* load data.js with cache-busting version */
  (function () {
    var version = (window.NEX_DATA && window.NEX_DATA.version) || Date.now();
    var s = document.createElement('script');
    s.src = 'data.js?v=' + version;
    document.head.appendChild(s);
    s.onload = init;
  })();

  function init() {
    var db = window.NEX_DATA, ICONS = window.NEX_ICONS, f = db.footer || {}, c = db.contact || {}, stats = db.stats || {}, game = null;
    if (page === 'game') { var id = new URLSearchParams(location.search).get('id'); game = db.games.filter(function (g) { return g.id === id; })[0]; }
    if (page === 'app') { var id = new URLSearchParams(location.search).get('id'); game = db.apps.filter(function (g) { return g.id === id; })[0]; }
    var fresh = function (html) { return html.replace(/(src="(?:assets|uploads)\/[^"?]+)"/g, '$1?v=' + encodeURIComponent(db.version || Date.now()) + '"'); };
    var toFa = function (n) { return String(n).replace(/\d/g, function (x) { return '۰۱۲۳۴۵۶۷۸۹'[x]; }); };
    var totalCount = toFa((db.games || []).length + (db.apps || []).length);
    var social = [['github', 'gh', 'گیت‌هاب'], ['youtube', 'yt', 'یوتیوب'], ['telegram', 'tg', 'تلگرام']].map(function (a) { var u = safe(f[a[0]]); return '<a' + (u ? ' href="' + esc(u) + '" target="_blank" rel="noopener"' : '') + ' aria-label="' + a[2] + '">' + icon(a[1]) + '</a>'; }).join('');
    var homeApps = (db.homeApps || []).map(function (id) { return db.apps.filter(function (g) { return g.id === id; })[0]; }).filter(Boolean);
    var home = '<section class="hero"><div class="title"><h1>استودیو بازی‌سازی<span>نکس‌استودیو</span></h1><p>رویای بازی‌های بزرگ، با قلبی مستقل.</p><a class="btn" href="games.html">مشاهده بازی‌ها' + icon('left') + '</a></div></section>' +
      '<section class="games w"><h2>' + icon('pad') + 'بازی‌های ما</h2><div class="cards">' + (db.home || []).map(function (id) { return db.games.filter(function (g) { return g.id === id; })[0]; }).filter(Boolean).map(card).join('') + '</div></section>' +
      (homeApps.length ? '<section class="apps w"><h2>' + icon('cpu') + 'برنامه‌های ما</h2><div class="cards">' + homeApps.map(card).join('') + '</div></section>' : '') +
      '<section class="about w"><ul class="stats"><li><strong>بی‌نهایت</strong><span>' + esc(stats.passionText || 'علاقه به بازی‌سازی و برنامه‌نویسی') + '</span></li><li><strong>' + esc(stats.teamCount || '+۱۰') + '</strong><span>عضو تیم</span></li><li><strong>+' + totalCount + '</strong><span>بازی و برنامه منتشر شده</span></li></ul>' +
      '<div class="text"><h2>دربارهٔ نکس‌استودیو</h2><p>ما یک استودیو بازی‌سازی مستقل هستیم؛ جایی برای ساخت بازی‌هایی خلاقانه، متفاوت و فراموش‌نشدنی.</p></div></section>';
    var main = page === 'index' ? home : page === 'game' ? (game ? detail(game, db.games) : '<div class="panel"><h1>بازی پیدا نشد</h1><p><a class="btn" href="games.html">بازگشت به بازی‌ها' + icon('left') + '</a></p></div>')
      : page === 'app' ? (game ? detail(game, db.apps) : '<div class="panel"><h1>برنامه پیدا نشد</h1><p><a class="btn" href="apps.html">بازگشت به برنامه‌ها' + icon('left') + '</a></p></div>')
      : page === 'apps' ? '<div class="panel"><h1>برنامه‌ها</h1></div><div class="cards">' + db.apps.map(card).join('') + '</div>'
      : '<div class="panel"><h1>بازی‌ها</h1></div><div class="cards">' + db.games.map(card).join('') + '</div>';
    var row = function (i, t, v, h) { return '<div class="row">' + icon(i) + '<div><strong>' + t + '</strong>' + (v ? '<a href="' + esc(h) + '" target="_blank" rel="noopener"><span>' + esc(v) + '</span></a>' : '<span>به‌زودی</span>') + '</div></div>'; };
    var tg = safe(c.telegram);
    document.title = game ? game.name : sub ? (page === 'apps' ? 'برنامه‌ها' : 'بازی‌ها') : 'نکس استودیو';
    if (sub) { document.documentElement.classList.add('sub'); B.classList.add('sub'); }
    B.insertAdjacentHTML('beforeend', fresh(ICONS + '<div class="' + (sub ? 'wrap' : 'page') + '"><header><a class="logo" href="index.html"><b>N</b>NexStudio</a><nav aria-label="منوی اصلی">' +
      '<a' + (sub ? '' : ' class="on"') + ' href="index.html">' + icon('home') + 'خانه</a><a' + (sub && page !== 'apps' ? ' class="on"' : '') + ' href="games.html">' + icon('pad') + 'بازی‌ها</a><a' + (page === 'apps' ? ' class="on"' : '') + ' href="apps.html">' + icon('cpu') + 'برنامه‌ها</a><a href="#contact" id="open-contact">' + icon('mail') + 'تماس با ما</a></nav><div class="social">' + social + '</div></header>' +
      '<main>' + main + '</main><footer class="w" id="contact"><div><span>' + esc(f.label) + '</span>' + social + '</div><small>' + esc(f.copy) + '</small></footer></div>' +
      '<dialog id="cbox" aria-labelledby="ctitle"><h2 id="ctitle">تماس با ما</h2>' + row('tg', 'کانال تلگرام پشتیبانی', tg, tg) + row('mail', 'جیمیل', c.email, 'mailto:' + (c.email || '')) + '<form method="dialog"><button>بستن</button></form></dialog>'));
    fit(); addEventListener('resize', fit);
    var b = document.getElementById('cbox');
    document.getElementById('open-contact').addEventListener('click', function (e) { e.preventDefault(); b.showModal(); });
    b.addEventListener('click', function (e) { var r = b.getBoundingClientRect(); if (e.target === b && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY < r.bottom)) b.close(); });
    var s = document.createElement('script'); s.src = 'app.js'; document.body.appendChild(s);
  }
})();