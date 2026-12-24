/* Grain & Kerf weekly email sign-up. Any <form class="gk-signup" data-source="..."> on the page. */
(function () {
  var URL = 'https://rkxzfzzjzrnkiyopbdke.supabase.co/functions/v1/gk-newsletter';
  var PACK = 'https://grainandkerf.com/starter-pack/Grain-and-Kerf-Shop-Starter-Pack.pdf';
  // The thank-you gift: the Shop Starter Pack download appears as soon as someone signs up
  function gift(m) {
    if (m.parentNode.querySelector('.gk-gift')) return;
    var a = document.createElement('a'); a.className = 'gk-gift'; a.href = PACK; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = 'Download your free Shop Starter Pack (PDF)';
    a.style.cssText = 'display:inline-block;margin-top:10px;background:#e0301e;color:#fff;font-weight:700;padding:10px 16px;border-radius:10px;text-decoration:none';
    m.parentNode.appendChild(a);
  }
  // Founding members: sign up before the cutoff (set in gk_settings) and keep full access, grandfathered
  var FOUNDING = 'Founding members: sign up now and keep full access to Grain & Kerf free, even after paid features arrive.';
  var forms = document.querySelectorAll('form.gk-signup');
  [].forEach.call(forms, function (f) {
    var n = document.createElement('p'); n.className = 'gk-founding';
    n.style.cssText = 'margin:8px 0 0;font-size:14px;font-weight:600;color:#b3261e';
    n.textContent = FOUNDING + ' '; var lk = document.createElement('a'); lk.href = 'https://grainandkerf.com/founding/'; lk.textContent = 'How it works'; lk.style.color = 'inherit'; n.appendChild(lk); f.appendChild(n);
  });
  if (forms.length) fetch(URL + '?config=1').then(function (r) { return r.json(); }).then(function (c) {
    [].forEach.call(document.querySelectorAll('.gk-founding'), function (n) {
      if (c.founding_open === false) { n.remove(); return; }
      if (c.founding_until) n.firstChild.textContent = FOUNDING + ' Open until ' + new Date(c.founding_until).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) + '. ';
    });
  }).catch(function () {});
  [].forEach.call(forms, function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var em = f.querySelector('input[type=email]'), hp = f.querySelector('input[name=company]'), b = f.querySelector('button'), m = f.querySelector('.gk-msg');
      var say = function (t, bad) { m.textContent = t; m.className = 'gk-msg' + (bad ? ' bad' : ' ok'); };
      if (!em.value || !em.checkValidity()) return say('Please enter a valid email address.', true);
      b.disabled = true; var old = b.textContent; b.textContent = 'Signing you up…';
      fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'subscribe', email: em.value, source: f.dataset.source || 'website', company: hp ? hp.value : '' }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (x) {
          if (!x.ok) return say(x.j.error || 'Something went wrong. Please try again.', true);
          if (x.j.already) { say("You're already on the list" + (x.j.founding ? ' as a founding member' : '') + '. Thanks!'); return gift(m); }
          say((x.j.founding ? "You're a founding member! " : 'Thanks! ') + (x.j.queued ? "We'll email you a link to confirm your sign-up shortly." : 'Check your inbox for a link to confirm your sign-up.'));
          gift(m);
          em.value = '';
        })
        .catch(function () { say("Couldn't reach the sign-up server. Check your connection and try again.", true); })
        .then(function () { b.disabled = false; b.textContent = old; });
    });
  });
})();
