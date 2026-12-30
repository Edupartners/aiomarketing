(function () {
  // Google Analytics se načte až po souhlasu. Volba platí i v aplikaci (stejný klíč).
  var GA = 'G-0ED2JP4BJ0', VOLBA = 'aio-cookies';
  function saved() { try { return localStorage.getItem(VOLBA); } catch (e) { return null; } }
  function startGa() {
    if (document.getElementById('ga')) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement('script'); s.id = 'ga'; s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA; document.head.appendChild(s);
  }
  function choose(v) {
    var before = saved(), bar = document.getElementById('cookies');
    try { localStorage.setItem(VOLBA, v); } catch (e) { /* bez úložiště se lišta příště ukáže znovu */ }
    if (bar) bar.remove();
    if (v === 'mereni') startGa();
    else if (before === 'mereni') {
      document.cookie.split('; ').forEach(function (c) {
        var n = c.split('=')[0];
        if (n.indexOf('_ga') === 0) [location.hostname, '.' + location.hostname].forEach(function (d) { document.cookie = n + '=; Max-Age=0; path=/; domain=' + d; });
      });
      location.reload();
    }
  }
  function showBar() {
    if (document.getElementById('cookies')) return;
    var bar = document.createElement('section');
    bar.id = 'cookies'; bar.className = 'cookies'; bar.setAttribute('aria-label', 'Cookies');
    bar.innerHTML = '<p><strong>Můžeme měřit návštěvnost?</strong> Zjistíme, co na webu lidi zajímá. Bez vašeho souhlasu nic neměříme. <a href="/app/#soukromi">Víc o údajích</a></p><div><button type="button" class="btn">Jen nezbytné</button><button type="button" class="btn">Povolit měření</button></div>';
    var b = bar.querySelectorAll('button');
    b[0].addEventListener('click', function () { choose('nezbytne'); });
    b[1].addEventListener('click', function () { choose('mereni'); });
    document.body.appendChild(bar);
  }
  if (saved() === 'mereni') startGa(); else if (!saved()) showBar();
  document.querySelectorAll('[data-cookies]').forEach(function (b) { b.addEventListener('click', showBar); });

  function track(name) {
    if (typeof window.gtag === 'function') window.gtag('event', name);
  }
  document.querySelectorAll('[data-track]').forEach(function (el) {
    el.addEventListener('click', function () { track(el.getAttribute('data-track')); });
  });
  document.querySelectorAll('.faq details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open && typeof window.gtag === 'function') {
        window.gtag('event', 'faq_open', { question: d.querySelector('summary').textContent.trim() });
      }
    });
  });

  // Menu na mobilu zavřít po kliknutí
  document.querySelectorAll('.menu a').forEach(function (a) {
    a.addEventListener('click', function () { a.closest('details').open = false; });
  });

  // Veřejný klíč: patří do prohlížeče, data chrání práva v databázi
  var API = 'https://mpftsyraaozarfpnnzjn.supabase.co/rest/v1/rpc/', KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wZnRzeXJhYW96YXJmcG5uempuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQyMjcwMDksImV4cCI6MjA3OTgwMzAwOX0.Rj7kzgzrrn7zk1g0d7_XebH9ESX6b7I2MkhBi-h5c74';
  function rpc(name, body) {
    return fetch(API + name, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  }

  var form = document.getElementById('lead-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = form.elements.email, msg = form.querySelector('.lead-msg'), btn = form.querySelector('button');
    msg.hidden = false;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email.value.trim())) {
      msg.textContent = 'Zkontrolujte prosím e-mail, něco v něm chybí.'; email.setAttribute('aria-invalid', 'true'); email.focus(); return;
    }
    email.removeAttribute('aria-invalid'); btn.disabled = true; msg.textContent = 'Připravuji…';
    function give() {
      var a = document.createElement('a');
      a.href = 'assets/prehled-sluzeb.pdf'; a.download = 'prehled-sluzeb-aiomarketing.pdf'; a.textContent = 'stáhněte si ho tady';
      msg.textContent = 'Přehled se stahuje. Kdyby ne, '; msg.appendChild(a); msg.appendChild(document.createTextNode('.'));
      btn.disabled = false; track('services_download'); a.click();
    }
    // Přehled dostane i ten, komu se e-mail kvůli výpadku neuloží
    rpc('aio_lead', { p_email: email.value.trim(), p_marketing: form.elements.marketing.checked }).then(give, give);
  });

  function person(p, lines) {
    var li = document.createElement('li'), h = document.createElement('h3'), f = document.createElement(p.photo ? 'img' : 'span');
    h.textContent = p.full_name;
    if (p.photo) { f.src = p.photo; f.alt = p.full_name; f.width = f.height = 320; }
    else { f.className = 'ini'; f.setAttribute('aria-hidden', 'true'); f.textContent = p.full_name.split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }
    li.append(f, h);
    lines.forEach(function (t, i) { if (!t) return; var d = document.createElement('p'); d.textContent = t; if (!i) d.className = 'focus'; li.appendChild(d); });
    return li;
  }
  function link(li, url, text) {
    if (!/^https?:\/\//i.test(url || '')) return;
    var a = document.createElement('a'); a.href = url; a.rel = 'nofollow noopener'; a.textContent = text; li.appendChild(a);
  }
  function fill(id, people, make) {
    var list = document.getElementById(id);
    if (!list || !people.length) return;
    people.forEach(function (p) { list.appendChild(make(p)); });
    list.hidden = false; var wait = document.getElementById(id.replace('seznam', 'zatim')); if (wait) wait.hidden = true;
  }
  if (document.getElementById('garanti-seznam')) rpc('aio_lide').then(function (r) { return r.ok ? r.json() : []; }).then(function (people) {
    fill('garanti-seznam', people.filter(function (p) { return p.garant; }), function (p) { var li = person(p, [p.skill, p.bio]); link(li, p.portfolio_url, 'Víc o garantovi'); return li; });
    fill('absolventi-seznam', people.filter(function (p) { return !p.garant; }), function (p) { var li = person(p, [p.skill, [p.course, p.course_year].filter(Boolean).join(', ')]); link(li, p.portfolio_url, 'Ukázka práce'); return li; });
  }).catch(function () {});
})();
