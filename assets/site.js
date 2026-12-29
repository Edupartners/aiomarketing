(function () {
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

  var list = document.getElementById('absolventi-seznam');
  if (list) rpc('aio_people').then(function (r) { return r.ok ? r.json() : []; }).then(function (people) {
    if (!people.length) return;
    people.forEach(function (p) {
      var li = document.createElement('li'), h = document.createElement('h3'), s = document.createElement('p'), c = document.createElement('p');
      h.textContent = p.full_name; s.className = 'focus'; s.textContent = p.skill || '';
      c.textContent = [p.course, p.course_year].filter(Boolean).join(', ');
      var f = document.createElement(p.photo ? 'img' : 'span');
      if (p.photo) { f.src = p.photo; f.alt = p.full_name; f.width = f.height = 320; }
      else { f.className = 'ini'; f.setAttribute('aria-hidden', 'true'); f.textContent = p.full_name.split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }
      li.append(f, h, s, c);
      if (/^https?:\/\//i.test(p.portfolio_url || '')) {
        var a = document.createElement('a'); a.href = p.portfolio_url; a.rel = 'nofollow noopener'; a.textContent = 'Ukázka práce'; li.appendChild(a);
      }
      list.appendChild(li);
    });
    list.hidden = false; document.getElementById('absolventi-zatim').hidden = true;
  }).catch(function () {});
})();
