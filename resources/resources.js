/* Vasudhai resources: share, print, download (with optional sign-up), save.
 *
 * SIGN-UP GATE: set GATE.provider to turn on "Sign up to download".
 *   ''           : gate off, downloads go straight through
 *   'formsubmit' : each sign-up is emailed to formsubmit.to
 *   'google'     : sign-ups land in the "Vasudhai download sign-ups" Google Form / Sheet (current setting)
 *   'formspree' : emails land in a Formspree inbox
 * Fill in the matching settings below.
 */
var GATE = {
  provider: 'google',
  // After FormSubmit's confirmation email you can swap the address for the random string it sends you.
  formsubmit: { to: 'founder@vasudhai.com' },
  google: { action: 'https://docs.google.com/forms/d/e/1FAIpQLSe2KDBYxyzGSvmIx9nCUY-qUTu0WPw5E0wg2UB1E-vLpfhS7A/formResponse', emailField: 'entry.1190977024', resourceField: 'entry.1075354019' }, // https://docs.google.com/forms/d/e/<id>/formResponse, entry.123, entry.456
  formspree: { endpoint: '' }                                // https://formspree.io/f/<id>
};

/* Set WORK_EMAIL_ONLY to true to refuse personal and throwaway email providers (Gmail, Yahoo...). Off for now. */
var WORK_EMAIL_ONLY = false;
var PERSONAL_DOMAINS = ('gmail.com googlemail.com rediffmail.com rediff.com yahoo.com ymail.com rocketmail.com hotmail.com outlook.com live.com msn.com '
  + 'windowslive.com passport.com icloud.com me.com mac.com aol.com aim.com proton.me protonmail.com protonmail.ch pm.me zoho.com zohomail.com zohomail.in '
  + 'yandex.com yandex.ru mail.com email.com usa.com gmx.com gmx.net gmx.de web.de tutanota.com tuta.io tutamail.com fastmail.com fastmail.fm hey.com '
  + 'inbox.com mail.ru bk.ru list.ru qq.com 163.com 126.com yeah.net sina.com naver.com daum.net hanmail.net duck.com hushmail.com lycos.com '
  + 'att.net comcast.net verizon.net sbcglobal.net bellsouth.net btinternet.com sky.com orange.fr wanadoo.fr free.fr laposte.net libero.it virgilio.it '
  + 't-online.de bigpond.com optusnet.com.au shaw.ca rogers.com sify.com indiatimes.com vsnl.net in.com '
  + 'mailinator.com guerrillamail.com sharklasers.com 10minutemail.com tempmail.com temp-mail.org yopmail.com trashmail.com getnada.com dispostable.com maildrop.cc throwawaymail.com').split(' ');
var PERSONAL_BRANDS = /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|aol|gmx|yandex|zoho|zohomail|rediffmail|protonmail|icloud)\./;
function isWorkEmail(email) {
  var d = email.split('@').pop().toLowerCase();
  return PERSONAL_DOMAINS.indexOf(d) === -1 && !PERSONAL_BRANDS.test(d);
}

(function () {
  var page = document.querySelector('[data-resource]');
  if (!page) { markSavedCards(); return; }
  var R = {
    slug: page.getAttribute('data-resource'),
    title: page.getAttribute('data-title'),
    pdf: page.getAttribute('data-pdf'),
    url: location.origin + location.pathname
  };
  var KEY_SIGNED = 'vasudhai.signedup', KEY_SAVED = 'vasudhai.saved';
  var gateOn = !!GATE.provider;
  function signedUp() { try { return !!localStorage.getItem(KEY_SIGNED); } catch (e) { return false; } }

  // Toast
  var toast = document.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status'); document.body.appendChild(toast);
  var tt; function say(m) { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('show'); }, 2400); }

  // Share
  var shareBtn = document.getElementById('act-share'), menu = document.getElementById('share-menu');
  var u = encodeURIComponent(R.url), t = encodeURIComponent(R.title + ' · Vasudhai');
  menu.querySelector('[data-net=linkedin]').href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + u;
  menu.querySelector('[data-net=x]').href = 'https://x.com/intent/post?url=' + u + '&text=' + t;
  menu.querySelector('[data-net=facebook]').href = 'https://www.facebook.com/sharer/sharer.php?u=' + u;
  menu.querySelector('[data-net=email]').href = 'mailto:?subject=' + t + '&body=' + encodeURIComponent('I thought you might find this useful:\n\n' + R.title + '\n' + R.url);
  function closeMenu() { menu.classList.remove('open'); shareBtn.setAttribute('aria-expanded', 'false'); }
  shareBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = !menu.classList.contains('open');
    menu.classList.toggle('open', open); shareBtn.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector('a').focus();
  });
  document.addEventListener('click', function (e) { if (!menu.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); closeGate(); closeLb(); } });
  menu.addEventListener('click', function (e) {
    var a = e.target.closest('a'); if (!a) return;
    if (a.dataset.net !== 'email') { e.preventDefault(); window.open(a.href, 'share', 'width=620,height=640,noopener'); }
    closeMenu();
  });

  // Gate
  var back = document.getElementById('gate'), form = document.getElementById('gate-form'), err = form.querySelector('.err'), go = form.querySelector('.go');
  var pending = null, lastFocus = null;
  function openGate(next) { pending = next; lastFocus = document.activeElement; back.classList.add('open'); err.style.display = 'none'; setTimeout(function () { form.email.focus(); }, 30); }
  function closeGate() { if (!back.classList.contains('open')) return; back.classList.remove('open'); if (lastFocus) lastFocus.focus(); }
  back.addEventListener('click', function (e) { if (e.target === back) closeGate(); });
  back.querySelector('.x').addEventListener('click', closeGate);
  function withAccess(next) { if (!gateOn || signedUp()) next(); else openGate(next); }
  function send(email) {
    if (GATE.provider === 'formspree') {
      return fetch(GATE.formspree.endpoint, { method: 'POST', headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, resource: R.title, page: R.url }) })
        .then(function (r) { if (!r.ok) throw new Error('bad'); });
    }
    if (GATE.provider === 'formsubmit') {
      return fetch('https://formsubmit.co/ajax/' + GATE.formsubmit.to, { method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, resource: R.title, page: R.url,
          _subject: 'New Vasudhai download sign-up: ' + R.title, _template: 'table', _captcha: 'false', _honey: form._honey.value }) })
        .then(function (r) { if (!r.ok) throw new Error('bad'); });
    }
    if (GATE.provider === 'google') {
      var d = new URLSearchParams(); d.append(GATE.google.emailField, email);
      if (GATE.google.resourceField) d.append(GATE.google.resourceField, R.title);
      return fetch(GATE.google.action, { method: 'POST', mode: 'no-cors', body: d });
    }
    return Promise.resolve();
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Please enter a valid email address.'; err.style.display = 'block'; form.email.focus(); return; }
    if (WORK_EMAIL_ONLY && !isWorkEmail(email)) { err.textContent = 'Please use your work email. Personal addresses such as Gmail, Yahoo or Outlook can\u2019t be used.'; err.style.display = 'block'; form.email.focus(); return; }
    if (!form.consent.checked) { err.textContent = 'Please tick the box to continue.'; err.style.display = 'block'; return; }
    go.disabled = true; go.textContent = 'One moment…';
    send(email).then(function () {
      try { localStorage.setItem(KEY_SIGNED, '1'); } catch (x) {}
      back.classList.remove('open'); say('Thanks for signing up');
      if (pending) pending();
    }).catch(function () {
      // If the email service is down, don't block the visitor: let the download go ahead
      // and ask again next time (we don't mark them as signed up).
      back.classList.remove('open');
      if (pending) pending();
    }).then(function () { go.disabled = false; go.textContent = 'Continue'; });
  });

  // Download
  function download() {
    var a = document.createElement('a'); a.href = R.pdf; a.download = R.pdf.split('/').pop();
    document.body.appendChild(a); a.click(); a.remove(); say('Your download has started');
  }
  document.querySelectorAll('[data-do=download]').forEach(function (b) { b.addEventListener('click', function () { withAccess(download); }); });

  // Print: load the PDF in a hidden frame and print it; fall back to opening it
  function printPdf() {
    var f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    f.src = R.pdf;
    var done = false;
    f.onload = function () {
      setTimeout(function () {
        try { f.contentWindow.focus(); f.contentWindow.print(); done = true; } catch (e) {}
        if (!done) window.open(R.pdf, '_blank', 'noopener');
      }, 400);
    };
    document.body.appendChild(f);
    setTimeout(function () { f.remove(); }, 120000);
  }
  document.getElementById('act-print').addEventListener('click', function () {
    withAccess(/Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg/.test(navigator.userAgent)
      ? function () { window.open(R.pdf, '_blank', 'noopener'); say('Use Print in the window that opened'); }
      : printPdf);
  });

  // Save (kept in this browser)
  var saveBtn = document.getElementById('act-save');
  function getSaved() { try { return JSON.parse(localStorage.getItem(KEY_SAVED) || '[]'); } catch (e) { return []; } }
  function paintSave() { var on = getSaved().indexOf(R.slug) > -1; saveBtn.classList.toggle('saved', on); saveBtn.setAttribute('aria-pressed', String(on)); saveBtn.querySelector('span').textContent = on ? 'Saved' : 'Save'; }
  saveBtn.addEventListener('click', function () {
    var s = getSaved(), i = s.indexOf(R.slug);
    if (i > -1) { s.splice(i, 1); say('Removed from your saved list'); } else { s.push(R.slug); say('Saved. Find it again under Resources'); }
    try { localStorage.setItem(KEY_SAVED, JSON.stringify(s)); } catch (e) {}
    paintSave();
  });
  paintSave();

  // Slide preview lightbox
  var lb = document.getElementById('lb'), lbImg = lb.querySelector('img');
  function closeLb() { lb.classList.remove('open'); }
  document.querySelectorAll('.strip button').forEach(function (b) {
    b.addEventListener('click', function () { lbImg.src = b.querySelector('img').src; lbImg.alt = b.querySelector('img').alt; lb.classList.add('open'); });
  });
  lb.addEventListener('click', closeLb);
})();

function markSavedCards() {
  var s; try { s = JSON.parse(localStorage.getItem('vasudhai.saved') || '[]'); } catch (e) { s = []; }
  document.querySelectorAll('[data-card]').forEach(function (c) {
    if (s.indexOf(c.getAttribute('data-card')) > -1) { var l = c.querySelector('.sv'); if (l) l.textContent = '· Saved'; }
  });
}
