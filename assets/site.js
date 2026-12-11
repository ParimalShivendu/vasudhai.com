/* Vasudhai site: mobile menu, explainer filters, "get updates" sign-ups.
 * Update sign-ups go to the same Google Form / Sheet as download sign-ups
 * (see /resources/resources.js). The Resource column reads "Updates: <topic>". */
var UPDATES_FORM = {
  action: 'https://docs.google.com/forms/d/e/1FAIpQLSe2KDBYxyzGSvmIx9nCUY-qUTu0WPw5E0wg2UB1E-vLpfhS7A/formResponse',
  emailField: 'entry.1190977024',
  resourceField: 'entry.1075354019'
};

(function () {
  // Mobile menu
  var header = document.querySelector('.site-header'), btn = document.querySelector('.menu-btn');
  if (header && btn) {
    btn.addEventListener('click', function () {
      var open = header.classList.toggle('nav-open');
      btn.setAttribute('aria-expanded', String(open));
    });
    header.querySelectorAll('.links a, .cta').forEach(function (a) {
      a.addEventListener('click', function () { header.classList.remove('nav-open'); btn.setAttribute('aria-expanded', 'false'); });
    });
  }

  // Footer year
  var y = document.getElementById('y'); if (y) y.textContent = new Date().getFullYear();

  // Explainer filters (library page)
  var bar = document.querySelector('.filters');
  if (bar) {
    var cards = document.querySelectorAll('[data-tech]'), empty = document.querySelector('.empty');
    function apply(t) {
      var shown = 0;
      bar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-f') === t)); });
      cards.forEach(function (c) { var on = t === 'all' || c.getAttribute('data-tech') === t; c.style.display = on ? '' : 'none'; if (on) shown++; });
      if (empty) empty.classList.toggle('show', shown === 0);
    }
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var t = b.getAttribute('data-f'); apply(t);
      history.replaceState(null, '', t === 'all' ? location.pathname : '#' + t);
    });
    var start = location.hash.slice(1);
    if (start && bar.querySelector('[data-f="' + start + '"]')) apply(start);
  }

  // "Get updates" forms
  document.querySelectorAll('form.subscribe').forEach(function (f) {
    var msg = f.querySelector('.msg'), go = f.querySelector('button');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = f.email.value.trim();
      msg.classList.remove('err');
      if (f._honey && f._honey.value) return;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = 'Please enter a valid email address.'; msg.classList.add('err'); f.email.focus(); return; }
      go.disabled = true; msg.textContent = 'One moment…';
      var d = new URLSearchParams();
      d.append(UPDATES_FORM.emailField, email);
      d.append(UPDATES_FORM.resourceField, 'Updates: ' + (f.getAttribute('data-topic') || 'All'));
      fetch(UPDATES_FORM.action, { method: 'POST', mode: 'no-cors', body: d })
        .then(function () {
          try { localStorage.setItem('vasudhai.signedup', '1'); } catch (x) {}
          f.reset(); msg.textContent = 'Thank you. We’ll email you when new explainers come out.';
        })
        .catch(function () { msg.textContent = 'Something went wrong. Please try again in a moment.'; msg.classList.add('err'); })
        .then(function () { go.disabled = false; });
    });
  });
})();
