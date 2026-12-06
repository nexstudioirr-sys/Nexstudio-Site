(function () {
  'use strict';

  /* ================= login ================= */
  var GHK = 'nex_gh', AK = 'nex_k', AT = 'nex_t', LK = 'nex_lock', TE = new TextEncoder(), root = document.getElementById('app'), ghRef = null;
  function E(tag, p) { var e = document.createElement(tag); p = p || {}; Object.keys(p).forEach(function (k) { if (k === 'text') e.textContent = p[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), p[k]); else if (k in e) e[k] = p[k]; else e.setAttribute(k, p[k]); }); [].slice.call(arguments, 2).forEach(function (c) { if (!c) return; if (typeof c === 'string' && /^<svg class="ico" aria-hidden="true"><use href="#[a-z0-9]+"><\/use><\/svg>$/.test(c)) e.insertAdjacentHTML('beforeend', c); else e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }
  var b64 = function (buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))); };
  var unb64 = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  var hex = function (buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); };
  function derive(pass, salt, ctx) { return crypto.subtle.importKey('raw', TE.encode(pass), 'PBKDF2', false, ['deriveBits']).then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: TE.encode(salt + '|' + ctx), iterations: 200000, hash: 'SHA-256' }, k, 256); }); }
  var aesKey = function (raw) { return crypto.subtle.importKey('raw', raw, 'AES-GCM', true, ['encrypt', 'decrypt']); };
  function encText(key, text) { var iv = crypto.getRandomValues(new Uint8Array(12)); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, TE.encode(text)).then(function (ct) { return { iv: b64(iv), ct: b64(ct) }; }); }
  function decText(key, o) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, key, unb64(o.ct)).then(function (b) { return new TextDecoder().decode(b); }); }
  function unlock(key) { return crypto.subtle.exportKey('raw', key).then(function (raw) { sessionStorage.setItem(AK, b64(raw)); sessionStorage.setItem(AT, String(Date.now() + 12 * 3600 * 1000)); }); }
  function logout() { sessionStorage.removeItem(AK); sessionStorage.removeItem(AT); location.reload(); }
  function screen(title, note, fields, btn, submit, extra) {
    var err = E('p', { className: 'hint', style: 'color:#a2452f;font-weight:700;min-height:1.6em' }), inputs = {};
    var form = E('form', { className: 'box', onsubmit: function (e) { e.preventDefault(); err.textContent = ''; var vals = {}; Object.keys(inputs).forEach(function (k) { vals[k] = inputs[k].value; }); submit(vals, err, go); } }, E('h1', { text: title }), note ? E('p', { className: 'hint', text: note }) : null);
    fields.forEach(function (f) { inputs[f[0]] = E('input', { type: f[2] || 'text', className: 'ltr', autocomplete: f[3] || 'off', value: f[4] || '' }); form.appendChild(E('label', { text: f[1] }, inputs[f[0]])); });
    var go = E('button', { className: 'btn primary', type: 'submit', text: btn });
    form.appendChild(err); form.appendChild(go); if (extra) form.appendChild(extra);
    root.innerHTML = ''; root.appendChild(E('div', { className: 'auth' }, form));
  }
  function ghPut(g, path, text) {
    var url = 'https://api.github.com/repos/' + encodeURIComponent(g.owner) + '/' + encodeURIComponent(g.repo) + '/contents/' + path, hd = { Authorization: 'Bearer ' + g.token, Accept: 'application/vnd.github+json' };
    return fetch(url + '?ref=' + encodeURIComponent(g.branch || 'main'), { headers: hd }).then(function (r) { return r.ok ? r.json() : r.status === 404 ? {} : Promise.reject(r.status); }).then(function (cur) {
      return fetch(url, { method: 'PUT', headers: hd, body: JSON.stringify({ message: 'update ' + path, branch: g.branch || 'main', sha: cur.sha, content: btoa(unescape(encodeURIComponent(text))) }) });
    }).then(function (r) { if (!r.ok) return Promise.reject(r.status); });
  }
  function setupScreen(change) {
    var g = change && ghRef ? ghRef : { branch: 'main' };
    var fields = [['user', 'نام کاربری', 'text', 'username'], ['pass', 'رمز عبور (حداقل ۸ کاراکتر)', 'password', 'new-password'], ['pass2', 'تکرار رمز', 'password', 'new-password']];
    if (!change) fields.push(['owner', 'نام‌کاربری گیت‌هاب (اختیاری، برای ذخیرهٔ خودکار)', 'text'], ['repo', 'نام مخزن (اختیاری)', 'text'], ['token', 'توکن گیت‌هاب (اختیاری)', 'password']);
    screen(change ? 'تغییر نام‌کاربری و رمز' : 'ساخت حساب مدیر', change ? null : 'بار اول است. نام‌کاربری و رمز را انتخاب کنید. اگر مشخصات گیت‌هاب را بدهید، ذخیره خودکار انجام می‌شود؛ وگرنه فایلی دانلود می‌شود که باید در پوشهٔ admin جایگزین کنید.', fields, 'ذخیره', function (v, err, btn) {
      if (!v.user.trim() || v.pass.length < 8) return err.textContent = 'نام‌کاربری و رمزِ حداقل ۸ کاراکتری لازم است.';
      if (v.pass !== v.pass2) return err.textContent = 'تکرار رمز یکسان نیست.';
      btn.disabled = true; btn.textContent = 'در حال ساخت…';
      var salt = hex(crypto.getRandomValues(new Uint8Array(16))), gg = change ? g : { owner: (v.owner || '').trim(), repo: (v.repo || '').trim(), token: (v.token || '').trim(), branch: 'main' };
      derive(v.pass, salt, 'auth').then(function (hh) {
        var text = '/* نام کاربری و رمز پنل (هش‌شده) */\nwindow.NEX_AUTH = ' + JSON.stringify({ user: v.user.trim(), salt: salt, hash: hex(hh) }, null, 2) + ';\n';
        return derive(v.pass, salt, 'enc').then(aesKey).then(function (key) { return unlock(key).then(function () { return key; }); }).then(function (key) {
          var done = function (saved) {
            var cont = function () { openPanel(key, change ? g.token : (gg.token || '')); };
            if (saved) return screen('ذخیره شد', 'فایل در گیت‌هاب ثبت شد. چند دقیقه بعد (بعد از به‌روز شدن سایت) با همین نام‌کاربری و رمز وارد می‌شوید.', [], 'ورود به پنل', cont);
            var dl = E('button', { className: 'btn', type: 'button', text: 'دانلود auth.js', onclick: function () { E('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/javascript' })), download: 'auth.js' }).click(); } });
            screen('تقریباً تمام شد', 'فایل auth.js را دانلود و در پوشهٔ admin سایت جایگزین کنید؛ تا آن موقع رمز فعال نمی‌شود.', [], 'ورود به پنل', cont, dl);
          };
          if (gg.owner && gg.repo && gg.token) return ghPut(gg, 'admin/auth.js', text).then(function () { done(true); }, function () { done(false); });
          done(false);
        });
      });
    });
  }
  function login() {
    var A = window.NEX_AUTH;
    screen('ورود به پنل نکس‌استودیو', null, [['user', 'نام کاربری', 'text', 'username'], ['pass', 'رمز عبور', 'password', 'current-password']], 'ورود', function (v, err, btn) {
      var lock = JSON.parse(localStorage.getItem(LK) || '{}');
      if (lock.until > Date.now()) return err.textContent = 'تلاش ناموفق زیاد بود. چند دقیقه بعد امتحان کنید.';
      btn.disabled = true; btn.textContent = 'در حال بررسی…';
      derive(v.pass, A.salt, 'auth').then(function (hh) {
        if (hex(hh) === A.hash && v.user.trim() === A.user) {
          localStorage.removeItem(LK);
          return derive(v.pass, A.salt, 'enc').then(aesKey).then(function (key) { return unlock(key).then(function () { openPanel(key); }); });
        }
        var n = (lock.n || 0) + 1; localStorage.setItem(LK, JSON.stringify(n >= 5 ? { n: 0, until: Date.now() + 600000 } : { n: n }));
        err.textContent = 'نام کاربری یا رمز اشتباه است.'; btn.disabled = false; btn.textContent = 'ورود';
      });
    });
  }
  function openPanel(key, tok) {
    root.innerHTML = '';
    var stored = JSON.parse(localStorage.getItem(GHK) || '{}');
    if (tok !== undefined) return panel(key, tok);
    if (stored.enc) return decText(key, stored.enc).then(function (t) { panel(key, t); }, function () { panel(key, ''); });
    panel(key, stored.token || '');
  }
  function boot() {
    if (!window.crypto || !crypto.subtle) return root.appendChild(E('div', { className: 'box' }, E('p', { text: 'مرورگر شما از رمزنگاری پشتیبانی نمی‌کند یا صفحه روی HTTPS نیست.' })));
    var A = window.NEX_AUTH, k = sessionStorage.getItem(AK), t = +sessionStorage.getItem(AT) || 0;
    if (A && A.hash) { if (k && t > Date.now()) return aesKey(unb64(k)).then(function (key) { openPanel(key); }, login); return login(); }
    setupScreen(false);
  }

  function panel(encKey, tok) {
  var KEY = 'nex_draft', GHK = 'nex_gh', MAX = 95 * 1024 * 1024;
  var data = JSON.parse(localStorage.getItem(KEY) || 'null') || JSON.parse(JSON.stringify(window.NEX_DATA));
  data.footer = data.footer || {}; data.contact = data.contact || {}; data.home = data.home || [];
  data.apps = data.apps || []; data.homeApps = data.homeApps || [];
  data.stats = data.stats || { passionText: 'علاقه به بازی‌سازی و برنامه‌نویسی', teamCount: '+۱۰', gamesCount: '+۳', appsCount: '+۱' };
  var gh = JSON.parse(localStorage.getItem(GHK) || '{}'), previews = {}, openId = null, openTab = 'general', app = document.getElementById('app');
  if (!gh.owner && /\.github\.io$/.test(location.hostname)) {
    gh.owner = location.hostname.split('.')[0];
    var parts = location.pathname.split('/').filter(Boolean), i = parts.indexOf('admin');
    gh.repo = i > 0 ? parts[0] : location.hostname;
  }
  gh.token = tok || ''; delete gh.enc; ghRef = gh;
  gh.branch = gh.branch || 'main';

  function h(tag, p) {
    var e = document.createElement(tag); p = p || {};
    Object.keys(p).forEach(function (k) { if (k === 'text') e.textContent = p[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), p[k]); else if (k in e) e[k] = p[k]; else e.setAttribute(k, p[k]); });
    [].slice.call(arguments, 2).forEach(function (c) { if (!c) return; if (typeof c === 'string' && /^<svg class="ico" aria-hidden="true"><use href="#[a-z0-9]+"><\/use><\/svg>$/.test(c)) e.insertAdjacentHTML('beforeend', c); else e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  // Parse NEX_ICONS string into a document fragment for querying symbols
  if (!document.getElementById('nex-sprite') && window.NEX_ICONS) document.body.insertAdjacentHTML('afterbegin', window.NEX_ICONS.replace('<svg ', '<svg id="nex-sprite" '));
  var iconsDoc = new DOMParser().parseFromString(window.NEX_ICONS || '', 'image/svg+xml');
  function icon(name) {
    var sym = iconsDoc && iconsDoc.querySelector('#' + name);
    return sym ? '<svg class="ico" aria-hidden="true"><use href="#' + name + '"></use></svg>' : '';
  }
  function toast(m, bad) { var t = document.getElementById('toast'); t.textContent = m; t.className = bad ? 'bad' : ''; clearTimeout(toast.t); toast.t = setTimeout(function () { t.textContent = ''; }, 4500); }
  var draft = function () { localStorage.setItem(KEY, JSON.stringify(data)); };
  var saveGh = function () { var c = JSON.parse(JSON.stringify(gh)); delete c.token; delete c.enc; if (gh.token) encText(encKey, gh.token).then(function (e) { c.enc = e; localStorage.setItem(GHK, JSON.stringify(c)); }); else localStorage.setItem(GHK, JSON.stringify(c)); };
  var uid = function () { return Math.random().toString(16).slice(2, 10); };
  var isUrl = function (u) { return /^(https?:|data:|blob:)/i.test(u); };
  // Detect base path for GitHub Pages subpath support (e.g. /Nexstudio-Site/)
  var basePath = (function () {
    var parts = location.pathname.split('/').filter(Boolean);
    var adminIndex = parts.indexOf('admin');
    return adminIndex > 0 ? '/' + parts.slice(0, adminIndex).join('/') + '/' : '/';
  })();
  var src = function (u) { return previews[u] || (isUrl(u) ? u : basePath + u + '?v=' + (window.NEX_DATA && window.NEX_DATA.version || '')); };
  var isImg = function (u) { return /\.(jpe?g|png|gif|webp|svg)(\?|$)/i.test(u) || /^assets\//.test(u); };

  function field(label, obj, key, o) {
    o = o || {};
    var i = h(o.area ? 'textarea' : 'input', { value: obj[key] || '', placeholder: o.ph || '', oninput: function () { obj[key] = i.value; draft(); } });
    if (o.ltr) i.className = 'ltr'; else if (o.area) i.className = 'fa';
    return h('label', { text: label }, i);
  }
  function selectField(label, obj, key, options, o) {
    o = o || {};
    var sel = h('select', { value: obj[key] || '', onchange: function () { obj[key] = sel.value; draft(); } });
    options.forEach(function (opt) { sel.appendChild(h('option', { value: opt.value, text: opt.label })); });
    if (o.ltr) sel.className = 'ltr';
    return h('label', { text: label }, sel);
  }
  function checkboxGroup(label, obj, key, options) {
    var wrap = h('label', { text: label, className: 'checkbox-group' });
    var current = obj[key] || [];
    options.forEach(function (opt) {
      var cb = h('input', { type: 'checkbox', value: opt.value, checked: current.indexOf(opt.value) > -1, onchange: function () {
        obj[key] = Array.from(wrap.querySelectorAll('input:checked')).map(function (x) { return x.value; });
        draft();
      } });
      wrap.appendChild(h('span', { className: 'chk-item' }, cb, opt.label));
    });
    return wrap;
  }
  function objectFields(label, obj, fields) {
    var wrap = h('div', { className: 'stack' });
    wrap.appendChild(h('div', { className: 'sec', text: label }));
    fields.forEach(function (f) {
      if (f.type === 'select') {
        wrap.appendChild(selectField(f.label, obj, f.key, f.options, f.opts));
      } else if (f.type === 'checkbox') {
        wrap.appendChild(checkboxGroup(f.label, obj, f.key, f.options));
      } else {
        wrap.appendChild(field(f.label, obj, f.key, f.opts));
      }
    });
    return wrap;
  }

  /* ---- upload from the user's computer into the GitHub repo ---- */
  function api(path, opt) {
    opt = opt || {}; opt.headers = { Authorization: 'Bearer ' + gh.token, Accept: 'application/vnd.github+json' };
    return fetch('https://api.github.com/repos/' + encodeURIComponent(gh.owner) + '/' + encodeURIComponent(gh.repo) + '/contents/' + path, opt);
  }
  function upload(file, done) {
    if (!gh.owner || !gh.repo || !gh.token) return toast('برای آپلود از سیستم، اول بالای صفحه اتصال گیت‌هاب را تنظیم کنید (یا لینک بدهید).', true);
    if (file.size > MAX) return toast('این فایل بزرگ‌تر از ۹۵ مگابایت است و گیت‌هاب نمی‌پذیرد. آن را جای دیگری آپلود و «لینک» بدهید.', true);
    toast('در حال آپلود «' + file.name + '» …');
    var ext = (/\.([a-z0-9]{1,8})$/i.exec(file.name) || [, 'bin'])[1].toLowerCase(), name = 'uploads/' + uid() + uid() + '.' + ext, fr = new FileReader();
    fr.onload = function () {
      api(name, { method: 'PUT', body: JSON.stringify({ message: 'upload ' + name, branch: gh.branch, content: String(fr.result).split(',')[1] }) })
        .then(function (r) { if (!r.ok) return Promise.reject(r.status); previews[name] = URL.createObjectURL(file); toast('آپلود شد. (چند دقیقه بعد روی سایت دیده می‌شود)'); done(name); })
        .catch(function (e) { toast('آپلود ناموفق بود (' + e + '). توکن و مشخصات مخزن را بررسی کنید.', true); });
    };
    fr.readAsDataURL(file);
  }
  function picker(accept, multiple, cb) {
    var f = h('input', { type: 'file', accept: accept, multiple: !!multiple, style: 'display:none', onchange: function () { [].slice.call(f.files).forEach(function (x) { upload(x, cb); }); f.remove(); } });
    document.body.appendChild(f); f.click();
  }

  /* ---- one row: preview + link + upload ---- */
  function preview(u, kind) {
    if (!u) return null;
    if (kind === 'video') return /\.(mp4|webm)$/i.test(u) ? h('video', { src: src(u), muted: true }) : null;
    if (kind === 'file') return null;
    return isImg(u) || previews[u] ? h('img', { src: src(u), alt: '' }) : null;
  }
  function row(o) { // o: {get,set,kind,accept,label,del,labelObj}
    var r = h('div', { className: 'fr' }), pv = preview(o.get(), o.kind);
    if (pv) r.appendChild(pv);
    if (o.labelObj) r.appendChild(h('input', { className: 'lb', value: o.labelObj.label || '', placeholder: 'عنوان دکمه', oninput: function (e) { o.labelObj.label = e.target.value; draft(); } }));
    var i = h('input', { className: 'ltr', value: o.get(), placeholder: o.ph || 'لینک یا مسیر فایل', oninput: function () { o.set(i.value); draft(); } });
    r.appendChild(i);
    r.appendChild(h('button', { className: 'btn', text: 'از سیستم', onclick: function () { picker(o.accept, false, function (p) { o.set(p); draft(); o.redraw(); }); } }));
    if (o.del) r.appendChild(h('button', { className: 'btn danger', text: '✕', title: 'حذف', onclick: o.del }));
    return r;
  }
  function list(title, g, key, kind, accept, ph) {
    var wrap = h('div', { className: 'stack' }), box = h('div', { className: 'list' });
    function redraw() {
      box.innerHTML = '';
      g[key].forEach(function (it, n) {
        var dl = kind === 'file';
        box.appendChild(row({ get: function () { return dl ? it.url : it; }, set: function (v) { if (dl) it.url = v; else g[key][n] = v; }, kind: kind, accept: accept, ph: ph, labelObj: dl ? it : null, redraw: redraw,
          del: function () { g[key].splice(n, 1); draft(); redraw(); } }));
      });
    }
    redraw();
    var add = function (v) { g[key].push(kind === 'file' ? { label: 'دانلود', url: v } : v); draft(); redraw(); };
    wrap.appendChild(h('div', { className: 'sec', text: title }));
    wrap.appendChild(box);
    wrap.appendChild(h('div', { className: 'btns' },
      h('button', { className: 'btn', text: '+ از سیستم', onclick: function () { picker(accept, true, add); } }),
      h('button', { className: 'btn', text: '+ لینک', onclick: function () { add(''); } })));
    return wrap;
  }

  function tabs(tabsArr, active, onChange) {
    var bar = h('div', { className: 'tabs-bar' });
    tabsArr.forEach(function (t) {
      var btn = h('button', { className: 'tab' + (t.id === active ? ' active' : ''), onclick: function () { onChange(t.id); } });
      btn.innerHTML = (t.icon ? icon(t.icon) : '') + '<span>' + t.label + '</span>';
      bar.appendChild(btn);
    });
    return bar;
  }

  function render() {
    app.innerHTML = '';
    app.appendChild(h('div', { className: 'head' }, h('h1', { text: 'پنل نکس‌استودیو' }), h('span', { className: 'btns' }, h('a', { className: 'btn', href: basePath + 'index.html', target: '_blank', text: 'مشاهدهٔ سایت' }), h('button', { className: 'btn', text: 'تغییر رمز', onclick: function () { setupScreen(true); } }), h('button', { className: 'btn danger', text: 'خروج', onclick: logout }))));

    /* GitHub connection */
    var token = h('input', { type: 'password', className: 'ltr', value: gh.token || '', placeholder: 'github_pat_...', oninput: function () { gh.token = token.value.trim(); saveGh(); } });
    var gi = function (label, k) { return h('label', { text: label }, h('input', { className: 'ltr', value: gh[k] || '', oninput: function (e) { gh[k] = e.target.value.trim(); saveGh(); } })); };
    app.appendChild(h('details', { className: 'gm', open: !gh.token }, h('summary', {}, h('span', { text: 'اتصال به گیت‌هاب (برای انتشار و آپلود از سیستم)' })),
      h('div', { className: 'stack' },
        h('p', { className: 'hint', text: 'در گیت‌هاب: Settings ← Developer settings ← Personal access tokens ← Fine-grained tokens ← Generate. فقط همین یک مخزن را انتخاب کنید و دسترسی «Contents: Read and write» بدهید. توکن فقط در همین مرورگر ذخیره می‌شود؛ روی کامپیوتر دیگران وارد نکنید.' }),
        h('div', { className: 'row2' }, gi('نام‌کاربری گیت‌هاب', 'owner'), gi('نام مخزن', 'repo'), gi('شاخه', 'branch'), h('label', { text: 'توکن' }, token)),
        h('button', { className: 'btn', text: 'تست اتصال', onclick: function () {
          fetch('https://api.github.com/repos/' + encodeURIComponent(gh.owner) + '/' + encodeURIComponent(gh.repo), { headers: { Authorization: 'Bearer ' + gh.token } })
            .then(function (r) { r.ok ? toast('اتصال برقرار است.') : toast('اتصال ناموفق (' + r.status + ').', true); }).catch(function () { toast('اتصال ناموفق.', true); });
        } }))));

    /* home picks */
    var picks = h('div', { className: 'list' });
    var ordered = data.home.map(function (id) { return data.games.filter(function (g) { return g.id === id; })[0]; }).filter(Boolean).concat(data.games.filter(function (g) { return data.home.indexOf(g.id) < 0; }));
    ordered.forEach(function (g) {
      var on = data.home.indexOf(g.id) > -1, cb = h('input', { type: 'checkbox', checked: on, onchange: function () {
        if (cb.checked && data.home.length >= 3) { cb.checked = false; return toast('حداکثر سه بازی در صفحهٔ اصلی جا می‌شود.', true); }
        data.home = cb.checked ? data.home.concat(g.id) : data.home.filter(function (x) { return x !== g.id; }); draft(); render();
      } });
      var mv = function (d) { var n = data.home.indexOf(g.id), m = n + d; if (m < 0 || m >= data.home.length) return; data.home.splice(m, 0, data.home.splice(n, 1)[0]); draft(); render(); };
      picks.appendChild(h('label', { className: 'pick' }, cb, h('img', { src: src(g.cover || ''), alt: '' }), g.name || '(بدون نام)',
        on ? h('span', { className: 'up' }, h('button', { className: 'btn', type: 'button', text: '→', title: 'جلوتر', onclick: function (e) { e.preventDefault(); mv(-1); } }), h('button', { className: 'btn', type: 'button', text: '←', title: 'عقب‌تر', onclick: function (e) { e.preventDefault(); mv(1); } })) : null));
    });
    app.appendChild(h('section', { className: 'box' }, h('h2', { text: 'بازی‌های ما (نمایش در صفحهٔ اصلی)' }),
      h('p', { className: 'hint', text: 'تیک بزنید کدام بازی‌ها در بخش «بازی‌های ما» صفحهٔ اصلی بیایند (حداکثر ۳). با فلش‌ها ترتیب را عوض کنید. صفحهٔ «بازی‌ها» همیشه همهٔ بازی‌ها را نشان می‌دهد.' }), picks));

    /* home apps picks */
    var appsPicks = h('div', { className: 'list' });
    var orderedApps = data.homeApps.map(function (id) { return data.apps.filter(function (g) { return g.id === id; })[0]; }).filter(Boolean).concat(data.apps.filter(function (g) { return data.homeApps.indexOf(g.id) < 0; }));
    orderedApps.forEach(function (g) {
      var on = data.homeApps.indexOf(g.id) > -1, cb = h('input', { type: 'checkbox', checked: on, onchange: function () {
        if (cb.checked && data.homeApps.length >= 3) { cb.checked = false; return toast('حداکثر سه برنامه در صفحهٔ اصلی جا می‌شود.', true); }
        data.homeApps = cb.checked ? data.homeApps.concat(g.id) : data.homeApps.filter(function (x) { return x !== g.id; }); draft(); render();
      } });
      var mv = function (d) { var n = data.homeApps.indexOf(g.id), m = n + d; if (m < 0 || m >= data.homeApps.length) return; data.homeApps.splice(m, 0, data.homeApps.splice(n, 1)[0]); draft(); render(); };
      appsPicks.appendChild(h('label', { className: 'pick' }, cb, h('img', { src: src(g.cover || ''), alt: '' }), g.name || '(بدون نام)',
        on ? h('span', { className: 'up' }, h('button', { className: 'btn', type: 'button', text: '→', title: 'جلوتر', onclick: function (e) { e.preventDefault(); mv(-1); } }), h('button', { className: 'btn', type: 'button', text: '←', title: 'عقب‌تر', onclick: function (e) { e.preventDefault(); mv(1); } })) : null));
    });
    app.appendChild(h('section', { className: 'box' }, h('h2', { text: 'برنامه‌های ما (نمایش در صفحهٔ اصلی)' }),
      h('p', { className: 'hint', text: 'تیک بزنید کدام برنامه‌ها در بخش «برنامه‌های ما» صفحهٔ اصلی بیایند (حداکثر ۳). با فلش‌ها ترتیب را عوض کنید. صفحهٔ «برنامه‌ها» همیشه همهٔ برنامه‌ها را نشان می‌دهد.' }), appsPicks));

    /* games */
    var gbox = h('section', { className: 'box' }, h('div', { className: 'head' }, h('h2', { text: 'بازی‌ها' }), h('button', { className: 'btn primary', text: '+ بازی جدید', onclick: function () {
      var g = { id: uid(), name: 'بازی جدید', short: '', desc: '', cover: '', images: [], videos: [], downloads: [],
        specs: { genre: '', platforms: [], engine: '', releaseDate: '', developer: 'NexStudio', publisher: '', players: '', languages: [] },
        requirements: { minimum: { os: '', cpu: '', ram: '', gpu: '', storage: '', notes: '' }, recommended: { os: '', cpu: '', ram: '', gpu: '', storage: '', notes: '' } },
        links: { steam: '', itch: '', website: '', discord: '' }
      }; data.games.unshift(g); openId = g.id; openTab = 'general'; draft(); render();
    } })));
    data.games.forEach(function (g) {
      g.images = g.images || []; g.videos = g.videos || []; g.downloads = g.downloads || [];
      g.specs = g.specs || { genre: '', platforms: [], engine: '', releaseDate: '', developer: 'NexStudio', publisher: '', players: '', languages: [] };
      g.requirements = g.requirements || { minimum: { os: '', cpu: '', ram: '', gpu: '', storage: '', notes: '' }, recommended: { os: '', cpu: '', ram: '', gpu: '', storage: '', notes: '' } };
      g.links = g.links || { steam: '', itch: '', website: '', discord: '' };

      var cover = h('div', { className: 'stack' }, h('div', { className: 'sec', text: 'عکس اصلی بازی (کاور)' }));
      cover.appendChild(row({ get: function () { return g.cover || ''; }, set: function (v) { g.cover = v; }, kind: 'image', accept: 'image/*', redraw: render }));

      var tabLabels = [
        { id: 'general', label: 'اطلاعات اصلی', icon: 'info' },
        { id: 'specs', label: 'مشخصات فنی', icon: 'tag' },
        { id: 'requirements', label: 'نیازمندی‌ها', icon: 'cpu' },
        { id: 'links', label: 'لینک‌ها', icon: 'link' },
        { id: 'media', label: 'مدیا', icon: 'news' }
      ];

      // Build tab content based on active tab
      var tabContent = null;
      if (openTab === 'general') {
        tabContent = h('div', { className: 'panel-section' },
          h('h3', {}, icon('info'), 'اطلاعات اصلی بازی'),
          h('div', { className: 'stack' },
            field('نام بازی', g, 'name'),
            field('توضیح کوتاه (زیر اسم در کارت)', g, 'short'),
            field('توضیحات کامل', g, 'desc', { area: true }),
            cover
          )
        );
      } else if (openTab === 'specs') {
        tabContent = h('div', { className: 'panel-section' },
          h('h3', {}, icon('tag'), 'مشخصات فنی بازی'),
          h('div', { className: 'stack' },
            objectFields('مشخصات بازی', g.specs, [
              { type: 'text', label: 'ژانر', key: 'genre', opts: { ph: 'مثال: ماجراجویی / اکشن / RPG' } },
              { type: 'select', label: 'پلتفرم‌ها', key: 'platforms', options: [
                { value: 'Windows', label: 'Windows' },
                { value: 'macOS', label: 'macOS' },
                { value: 'Linux', label: 'Linux' },
                { value: 'Steam Deck', label: 'Steam Deck' },
                { value: 'PlayStation 5', label: 'PlayStation 5' },
                { value: 'Xbox Series X/S', label: 'Xbox Series X/S' },
                { value: 'Nintendo Switch', label: 'Nintendo Switch' },
                { value: 'Android', label: 'Android' },
                { value: 'iOS', label: 'iOS' },
                { value: 'Web', label: 'Web (Browser)' }
              ], opts: { multiple: true } },
              { type: 'text', label: 'موتور بازی', key: 'engine', opts: { ph: 'مثال: Unity, Unreal Engine 5, Godot' } },
              { type: 'text', label: 'تاریخ انتشار', key: 'releaseDate', opts: { ph: 'مثال: ۱۴۰۳، Q2 2025، به‌زودی' } },
              { type: 'text', label: 'توسعه‌دهنده', key: 'developer', opts: { ph: 'NexStudio' } },
              { type: 'text', label: 'ناشر', key: 'publisher', opts: { ph: 'NexStudio' } },
              { type: 'text', label: 'تعداد بازیکنان', key: 'players', opts: { ph: 'تک‌بازی، مولتی‌پلیر، Coop' } },
              { type: 'checkbox', label: 'زبان‌های پشتیبانی شده', key: 'languages', options: [
                { value: 'فارسی', label: 'فارسی' },
                { value: 'English', label: 'English' },
                { value: 'العربية', label: 'العربية' },
                { value: 'Türkçe', label: 'Türkçe' },
                { value: 'Русский', label: 'Русский' },
                { value: '中文', label: '中文' },
                { value: '日本語', label: '日本語' },
                { value: '한국어', label: '한국어' },
                { value: 'Español', label: 'Español' },
                { value: 'Français', label: 'Français' },
                { value: 'Deutsch', label: 'Deutsch' },
                { value: 'Português', label: 'Português' }
              ] }
            ])
          )
        );
      } else if (openTab === 'requirements') {
        tabContent = h('div', { className: 'panel-section' },
          h('h3', {}, icon('cpu'), 'نیازمندی‌های سیستم'),
          h('div', { className: 'stack' },
            h('div', { className: 'sec', text: 'حداقل سیستم مورد نیاز' }),
            objectFields('', g.requirements.minimum, [
              { type: 'text', label: 'سیستم‌عامل', key: 'os', opts: { ph: 'Windows 10 64-bit' } },
              { type: 'text', label: 'پردازنده (CPU)', key: 'cpu', opts: { ph: 'Intel Core i5-8400 / AMD Ryzen 5 2600' } },
              { type: 'text', label: 'حافظه (RAM)', key: 'ram', opts: { ph: '12 GB RAM' } },
              { type: 'text', label: 'کارت گرافیک (GPU)', key: 'gpu', opts: { ph: 'NVIDIA GTX 1060 6GB / AMD RX 580 8GB' } },
              { type: 'text', label: 'فضای ذخیره‌سازی', key: 'storage', opts: { ph: '25 GB فضای آزاد' } },
              { type: 'text', label: 'یادداشت‌ها', key: 'notes', opts: { ph: 'DirectX 12، تنظیمات متوسط در 1080p/30fps' } }
            ]),
            h('div', { className: 'sec', text: 'سیستم پیشنهادی' }),
            objectFields('', g.requirements.recommended, [
              { type: 'text', label: 'سیستم‌عامل', key: 'os', opts: { ph: 'Windows 11 64-bit' } },
              { type: 'text', label: 'پردازنده (CPU)', key: 'cpu', opts: { ph: 'Intel Core i7-10700K / AMD Ryzen 7 5800X' } },
              { type: 'text', label: 'حافظه (RAM)', key: 'ram', opts: { ph: '16 GB RAM' } },
              { type: 'text', label: 'کارت گرافیک (GPU)', key: 'gpu', opts: { ph: 'NVIDIA RTX 3070 8GB / AMD RX 6800 XT 16GB' } },
              { type: 'text', label: 'فضای ذخیره‌سازی', key: 'storage', opts: { ph: '25 GB فضای آزاد (NVMe SSD)' } },
              { type: 'text', label: 'یادداشت‌ها', key: 'notes', opts: { ph: 'DirectX 12 Ultimate، Ray Tracing، کیفیت عالی در 1440p/60fps' } }
            ])
          )
        );
      } else if (openTab === 'links') {
        tabContent = h('div', { className: 'panel-section' },
          h('h3', {}, icon('link'), 'لینک‌های رسمی بازی'),
          h('div', { className: 'stack' },
            objectFields('لینک‌های رسمی بازی', g.links, [
              { type: 'text', label: 'Steam', key: 'steam', opts: { ltr: 1, ph: 'https://store.steampowered.com/app/...' } },
              { type: 'text', label: 'itch.io', key: 'itch', opts: { ltr: 1, ph: 'https://username.itch.io/gamename' } },
              { type: 'text', label: 'وب‌سایت رسمی', key: 'website', opts: { ltr: 1, ph: 'https://example.com' } },
              { type: 'text', label: 'Discord', key: 'discord', opts: { ltr: 1, ph: 'https://discord.gg/...' } }
            ])
          )
        );
      } else if (openTab === 'media') {
        tabContent = h('div', { className: 'panel-section' },
          h('h3', {}, icon('news'), 'گالری و مدیا'),
          h('div', { className: 'stack' },
            list('تصاویر گالری', g, 'images', 'image', 'image/*', 'لینک عکس یا مسیر فایل'),
            list('ویدیوها (لینک یوتیوب/آپارات یا فایل mp4)', g, 'videos', 'video', 'video/mp4,video/webm', 'https://youtu.be/...'),
            list('فایل‌های دانلود', g, 'downloads', 'file', '', 'لینک دانلود یا فایل (برای coming-soon بنویسید coming-soon)')
          )
        );
      }

      var d = h('details', { className: 'gm', open: g.id === openId, ontoggle: function () { if (d.open) openId = g.id; } }, h('summary', {}, h('span', { text: g.name || '(بدون نام)' })),
        h('div', { className: 'stack' },
          tabs(tabLabels, openTab, function (t) { openTab = t; render(); }),
          tabContent,
          h('button', { className: 'btn danger', text: 'حذف این بازی', onclick: function () { if (confirm('«' + g.name + '» حذف شود؟')) { data.games = data.games.filter(function (x) { return x !== g; }); data.home = data.home.filter(function (x) { return x !== g.id; }); draft(); render(); } } })
        ));
      gbox.appendChild(d);
    });
    app.appendChild(gbox);

    /* apps */
    var abox = h('section', { className: 'box' }, h('div', { className: 'head' }, h('h2', { text: 'برنامه‌ها' }), h('button', { className: 'btn primary', text: '+ برنامه جدید', onclick: function () {
      var a = { id: uid(), name: 'برنامه جدید', short: '', desc: '', cover: '', images: [], videos: [], downloads: [],
        specs: { category: '', platforms: [], engine: '', releaseDate: '', developer: 'NexStudio', publisher: '', version: '1.0.0', languages: [] },
        requirements: { minimum: { os: '', cpu: '', ram: '', storage: '', notes: '' }, recommended: { os: '', cpu: '', ram: '', storage: '', notes: '' } },
        links: { website: '', github: '', discord: '' }
      }; data.apps.unshift(a); openId = a.id; openTab = 'general'; draft(); render();
    } })));
    data.apps.forEach(function (a) {
      a.images = a.images || []; a.videos = a.videos || []; a.downloads = a.downloads || [];
      a.specs = a.specs || { category: '', platforms: [], engine: '', releaseDate: '', developer: 'NexStudio', publisher: '', version: '1.0.0', languages: [] };
      a.requirements = a.requirements || { minimum: { os: '', cpu: '', ram: '', storage: '', notes: '' }, recommended: { os: '', cpu: '', ram: '', storage: '', notes: '' } };
      a.links = a.links || { website: '', github: '', discord: '' };

      var cover = h('div', { className: 'stack' }, h('div', { className: 'sec', text: 'عکس اصلی برنامه (کاور)' }));
      cover.appendChild(row({ get: function () { return a.cover || ''; }, set: function (v) { a.cover = v; }, kind: 'image', accept: 'image/*', redraw: render }));

      var appTabLabels = [
        { id: 'general', label: 'اطلاعات اصلی', icon: 'info' },
        { id: 'specs', label: 'مشخصات فنی', icon: 'tag' },
        { id: 'requirements', label: 'نیازمندی‌ها', icon: 'cpu' },
        { id: 'links', label: 'لینک‌ها', icon: 'link' },
        { id: 'media', label: 'مدیا', icon: 'news' }
      ];

      var appTabContent = null;
      if (openTab === 'general') {
        appTabContent = h('div', { className: 'panel-section' },
          h('h3', {}, icon('info'), 'اطلاعات اصلی برنامه'),
          h('div', { className: 'stack' },
            field('نام برنامه', a, 'name'),
            field('توضیح کوتاه (زیر اسم در کارت)', a, 'short'),
            field('توضیحات کامل', a, 'desc', { area: true }),
            cover
          )
        );
      } else if (openTab === 'specs') {
        appTabContent = h('div', { className: 'panel-section' },
          h('h3', {}, icon('tag'), 'مشخصات فنی برنامه'),
          h('div', { className: 'stack' },
            objectFields('مشخصات برنامه', a.specs, [
              { type: 'text', label: 'دسته‌بندی', key: 'category', opts: { ph: 'مثال: ابزار توسعه، لانچر، یوتیلیتی' } },
              { type: 'select', label: 'پلتفرم‌ها', key: 'platforms', options: [
                { value: 'Windows', label: 'Windows' },
                { value: 'macOS', label: 'macOS' },
                { value: 'Linux', label: 'Linux' },
                { value: 'Android', label: 'Android' },
                { value: 'iOS', label: 'iOS' },
                { value: 'Web', label: 'Web (Browser)' }
              ], opts: { multiple: true } },
              { type: 'text', label: 'موتور / تکنولوژی', key: 'engine', opts: { ph: 'مثال: Electron, React, Tauri, Flutter' } },
              { type: 'text', label: 'تاریخ انتشار', key: 'releaseDate', opts: { ph: 'مثال: ۱۴۰۳، Q2 2025، به‌زودی' } },
              { type: 'text', label: 'توسعه‌دهنده', key: 'developer', opts: { ph: 'NexStudio' } },
              { type: 'text', label: 'ناشر', key: 'publisher', opts: { ph: 'NexStudio' } },
              { type: 'text', label: 'نسخه', key: 'version', opts: { ph: '1.0.0' } },
              { type: 'checkbox', label: 'زبان‌های پشتیبانی شده', key: 'languages', options: [
                { value: 'فارسی', label: 'فارسی' },
                { value: 'English', label: 'English' },
                { value: 'العربية', label: 'العربية' },
                { value: 'Türkçe', label: 'Türkçe' },
                { value: 'Русский', label: 'Русский' },
                { value: '中文', label: '中文' },
                { value: '日本語', label: '日本語' },
                { value: '한국어', label: '한국어' },
                { value: 'Español', label: 'Español' },
                { value: 'Français', label: 'Français' },
                { value: 'Deutsch', label: 'Deutsch' },
                { value: 'Português', label: 'Português' }
              ] }
            ])
          )
        );
      } else if (openTab === 'requirements') {
        appTabContent = h('div', { className: 'panel-section' },
          h('h3', {}, icon('cpu'), 'نیازمندی‌های سیستم'),
          h('div', { className: 'stack' },
            h('div', { className: 'sec', text: 'حداقل سیستم مورد نیاز' }),
            objectFields('', a.requirements.minimum, [
              { type: 'text', label: 'سیستم‌عامل', key: 'os', opts: { ph: 'Windows 10 64-bit' } },
              { type: 'text', label: 'پردازنده (CPU)', key: 'cpu', opts: { ph: 'هر پردازنده ۶۴ بیتی' } },
              { type: 'text', label: 'حافظه (RAM)', key: 'ram', opts: { ph: '4 GB RAM' } },
              { type: 'text', label: 'فضای ذخیره‌سازی', key: 'storage', opts: { ph: '500 MB فضای آزاد' } },
              { type: 'text', label: 'یادداشت‌ها', key: 'notes', opts: { ph: 'نیاز به اتصال اینترنت' } }
            ]),
            h('div', { className: 'sec', text: 'سیستم پیشنهادی' }),
            objectFields('', a.requirements.recommended, [
              { type: 'text', label: 'سیستم‌عامل', key: 'os', opts: { ph: 'Windows 11 64-bit' } },
              { type: 'text', label: 'پردازنده (CPU)', key: 'cpu', opts: { ph: 'Intel Core i3 / AMD Ryzen 3 یا بهتر' } },
              { type: 'text', label: 'حافظه (RAM)', key: 'ram', opts: { ph: '8 GB RAM' } },
              { type: 'text', label: 'فضای ذخیره‌سازی', key: 'storage', opts: { ph: '1 GB فضای آزاد (SSD)' } },
              { type: 'text', label: 'یادداشت‌ها', key: 'notes', opts: { ph: 'برای تجربه روان‌تر' } }
            ])
          )
        );
      } else if (openTab === 'links') {
        appTabContent = h('div', { className: 'panel-section' },
          h('h3', {}, icon('link'), 'لینک‌های رسمی برنامه'),
          h('div', { className: 'stack' },
            objectFields('لینک‌های رسمی برنامه', a.links, [
              { type: 'text', label: 'وب‌سایت رسمی', key: 'website', opts: { ltr: 1, ph: 'https://example.com' } },
              { type: 'text', label: 'GitHub', key: 'github', opts: { ltr: 1, ph: 'https://github.com/...' } },
              { type: 'text', label: 'Discord', key: 'discord', opts: { ltr: 1, ph: 'https://discord.gg/...' } }
            ])
          )
        );
      } else if (openTab === 'media') {
        appTabContent = h('div', { className: 'panel-section' },
          h('h3', {}, icon('news'), 'گالری و مدیا'),
          h('div', { className: 'stack' },
            list('تصاویر گالری', a, 'images', 'image', 'image/*', 'لینک عکس یا مسیر فایل'),
            list('ویدیوها (لینک یوتیوب/آپارات یا فایل mp4)', a, 'videos', 'video', 'video/mp4,video/webm', 'https://youtu.be/...'),
            list('فایل‌های دانلود', a, 'downloads', 'file', '', 'لینک دانلود یا فایل (برای coming-soon بنویسید coming-soon)')
          )
        );
      }

      var ad = h('details', { className: 'gm', open: a.id === openId, ontoggle: function () { if (ad.open) openId = a.id; } }, h('summary', {}, h('span', { text: a.name || '(بدون نام)' })),
        h('div', { className: 'stack' },
          tabs(appTabLabels, openTab, function (t) { openTab = t; render(); }),
          appTabContent,
          h('button', { className: 'btn danger', text: 'حذف این برنامه', onclick: function () { if (confirm('«' + a.name + '» حذف شود؟')) { data.apps = data.apps.filter(function (x) { return x !== a; }); data.homeApps = data.homeApps.filter(function (x) { return x !== a.id; }); draft(); render(); } } })
        ));
      abox.appendChild(ad);
    });
    app.appendChild(abox);

    /* stats config */
    var statsBox = h('section', { className: 'box' }, h('h2', { text: 'آمار و ارقام (صفحهٔ اصلی)' }),
      h('p', { className: 'hint', text: 'تعداد بازی‌ها و برنامه‌ها به‌صورت خودکار از لیست‌ها محاسبه می‌شود.' }),
      h('div', { className: 'row2' },
        field('متن علاقه (مثل: علاقه به بازی‌سازی و برنامه‌نویسی)', data.stats, 'passionText', { ph: 'علاقه به بازی‌سازی و برنامه‌نویسی' }),
        field('تعداد اعضای تیم (مثل: +۱۰)', data.stats, 'teamCount', { ph: '+۱۰' })
      )
    );
    app.appendChild(statsBox);

    /* contact + footer */
    app.appendChild(h('section', { className: 'box' }, h('h2', { text: 'تماس با ما' }),
      h('div', { className: 'row2' }, field('کانال تلگرام پشتیبانی', data.contact, 'telegram', { ltr: 1, ph: 'https://t.me/...' }), field('جیمیل', data.contact, 'email', { ltr: 1, ph: 'name@gmail.com' }))));
    app.appendChild(h('section', { className: 'box' }, h('h2', { text: 'فوتر و آیکون‌های «با ما در ارتباط باشید»' }),
      h('p', { className: 'hint', text: 'لینک هر آیکون را بگذارید؛ همین لینک‌ها بالای سایت هم استفاده می‌شوند. آیکونِ بدون لینک کم‌رنگ و بدون کلیک می‌ماند.' }),
      h('div', { className: 'row2' }, field('تلگرام', data.footer, 'telegram', { ltr: 1, ph: 'https://t.me/...' }), field('یوتیوب', data.footer, 'youtube', { ltr: 1, ph: 'https://youtube.com/@...' }), field('گیت‌هاب', data.footer, 'github', { ltr: 1, ph: 'https://github.com/...' })),
      h('div', { className: 'row2' }, field('متن کنار آیکون‌ها', data.footer, 'label'), field('متن کپی‌رایت', data.footer, 'copy'))));

    /* publish bar */
    var out = function () {
      var d = JSON.parse(JSON.stringify(data));
      d.version = String(Date.now());
      return '/* محتوای سایت را اینجا ویرایش کنید */\nwindow.NEX_DATA = ' + JSON.stringify(d, null, 2) + ';\n';
    };
    var pub = h('button', { className: 'btn primary', text: 'انتشار تغییرات', onclick: function () {
      if (!gh.owner || !gh.repo || !gh.token) return toast('اول اتصال گیت‌هاب را تنظیم کنید (یا «دانلود data.js» را بزنید).', true);
      var bad = data.games.filter(function (g) { return !g.name || !g.cover; })[0];
      if (bad) return toast('بازی «' + (bad.name || 'بدون نام') + '» نام یا عکس اصلی ندارد.', true);
      var badApp = data.apps.filter(function (a) { return !a.name || !a.cover; })[0];
      if (badApp) return toast('برنامه «' + (badApp.name || 'بدون نام') + '» نام یا عکس اصلی ندارد.', true);
      pub.disabled = true;
      api('data.js?ref=' + encodeURIComponent(gh.branch)).then(function (r) { return r.ok ? r.json() : r.status === 404 ? {} : Promise.reject(r.status); }).then(function (cur) {
        return api('data.js', { method: 'PUT', body: JSON.stringify({ message: 'update data.js from panel', branch: gh.branch, sha: cur.sha, content: btoa(unescape(encodeURIComponent(out()))) }) });
      }).then(function (r) { if (!r.ok) return Promise.reject(r.status); toast('منتشر شد. چند دقیقه بعد در سایت دیده می‌شود.'); })
        .catch(function (e) { toast('انتشار ناموفق بود (' + e + '). مشخصات و توکن را بررسی کنید.', true); }).then(function () { pub.disabled = false; });
    } });
    /* ===== backup and restore ===== */
    var load = function (obj, note) {
      if (!obj || typeof obj !== 'object' || !Array.isArray(obj.games) || obj.games.some(function (g) { return !g || typeof g.id !== 'string'; })) return toast('این فایل، اطلاعات معتبر سایت نیست.', true);
      if (obj.apps && (!Array.isArray(obj.apps) || obj.apps.some(function (a) { return !a || typeof a.id !== 'string'; }))) return toast('بخش برنامه‌های این فایل معتبر نیست.', true);
      Object.keys(data).forEach(function (k) { delete data[k]; });
      Object.assign(data, JSON.parse(JSON.stringify(obj)));
      data.footer = data.footer || {}; data.contact = data.contact || {}; data.home = data.home || [];
      data.apps = data.apps || []; data.homeApps = data.homeApps || []; data.stats = data.stats || {};
      draft(); openId = null; render(); toast(note + ' «انتشار تغییرات» را بزنید تا روی سایت بیاید.');
    };
    var fromJs = function (text) {
      var a = text.indexOf('{', text.indexOf('NEX_DATA')), b = text.lastIndexOf('}');
      try { return JSON.parse(text.slice(a, b + 1)); } catch (e) { return null; }
    };
    var stamp = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + '_' + ('0' + d.getHours()).slice(-2) + ('0' + d.getMinutes()).slice(-2); };
    var repoApi = function (p) {
      return fetch('https://api.github.com/repos/' + encodeURIComponent(gh.owner) + '/' + encodeURIComponent(gh.repo) + '/' + p, { headers: { Authorization: 'Bearer ' + gh.token, Accept: 'application/vnd.github+json' } });
    };
    var hist = h('div', { className: 'items' });
    var showHistory = function () {
      if (!gh.owner || !gh.repo || !gh.token) return toast('برای دیدن تاریخچه، اول اتصال گیت‌هاب را تنظیم کنید.', true);
      hist.replaceChildren(h('p', { className: 'muted', text: 'در حال دریافت…' }));
      repoApi('commits?path=data.js&per_page=20&sha=' + encodeURIComponent(gh.branch)).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function (list) {
        hist.replaceChildren.apply(hist, list.length ? list.map(function (c, i) {
          var when = new Date(c.commit.committer.date).toLocaleString('fa-IR');
          return h('div', { className: 'it' }, h('span', { text: when + (i === 0 ? '  (نسخهٔ فعلی سایت)' : '') }),
            h('span', { className: 'up' }, h('button', { className: 'btn', text: 'برگرداندن به این نسخه', onclick: function () {
              if (!confirm('محتوای پنل با این نسخه جایگزین می‌شود. ادامه می‌دهید؟')) return;
              repoApi('contents/data.js?ref=' + c.sha).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function (f) {
                var text = new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g, '')), function (ch) { return ch.charCodeAt(0); }));
                load(fromJs(text), 'نسخهٔ ' + when + ' بارگذاری شد.');
              }).catch(function (e) { toast('دریافت این نسخه ناموفق بود (' + e + ').', true); });
            } })));
        }) : [h('p', { className: 'muted', text: 'هنوز تاریخچه‌ای نیست.' })]);
      }).catch(function (e) { hist.replaceChildren(); toast('دریافت تاریخچه ناموفق بود (' + e + ').', true); });
    };
    var pick = h('input', { type: 'file', accept: '.json,.js,application/json', hidden: true, onchange: function () {
      var f = pick.files[0]; pick.value = ''; if (!f) return;
      if (f.size > 20 * 1024 * 1024) return toast('فایل خیلی بزرگ است.', true);
      var fr = new FileReader();
      fr.onload = function () {
        var text = String(fr.result), obj = null;
        try { obj = JSON.parse(text); } catch (e) { obj = fromJs(text); }
        if (obj && obj.data && !obj.games) obj = obj.data;
        if (confirm('محتوای پنل با این فایل جایگزین می‌شود. ادامه می‌دهید؟')) load(obj, 'بکاپ بارگذاری شد.');
      };
      fr.readAsText(f);
    } });
    app.appendChild(h('section', { className: 'box' }, h('h2', { text: 'پشتیبان‌گیری و بازگردانی' }),
      h('p', { className: 'muted', text: 'بکاپ همهٔ اطلاعات سایت (بازی‌ها، برنامه‌ها، تماس، فوتر) را دانلود کنید. عکس و فایل‌ها داخل بکاپ نیستند؛ آن‌ها در مخزن گیت‌هاب می‌مانند.' }),
      h('div', { className: 'bk-row' },
        h('button', { className: 'btn primary', text: 'دانلود بکاپ', onclick: function () {
          var d = JSON.parse(JSON.stringify(data)); d.version = String(Date.now());
          h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })), download: 'nexstudio-backup-' + stamp() + '.json' }).click();
        } }),
        h('button', { className: 'btn', text: 'بازگردانی از فایل بکاپ', onclick: function () { pick.click(); } }),
        h('button', { className: 'btn', text: 'تاریخچهٔ انتشارها (گیت‌هاب)', onclick: showHistory })),
      pick, hist));

    app.appendChild(h('div', { className: 'bar' }, pub,
      h('button', { className: 'btn', text: 'دانلود data.js', onclick: function () { h('a', { href: URL.createObjectURL(new Blob([out()], { type: 'text/javascript' })), download: 'data.js' }).click(); } }),
      h('button', { className: 'btn danger', text: 'برگرداندن به نسخهٔ سایت', onclick: function () { if (confirm('تغییرات منتشرنشده پاک شود؟')) { localStorage.removeItem(KEY); location.reload(); } } })));
  }
  saveGh();
  render();
  }
  boot();
})();
