/* Grain & Kerf weekly email sign-up. Any <form class="gk-signup" data-source="..."> on the page. */
(function () {
  var URL = 'https://rkxzfzzjzrnkiyopbdke.supabase.co/functions/v1/gk-newsletter';
  [].forEach.call(document.querySelectorAll('form.gk-signup'), function (f) {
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
          if (x.j.already) return say("You're already on the list. Thanks!");
          say(x.j.queued ? "Thanks! We'll email you a link to confirm your sign-up shortly." : 'Thanks! Check your inbox for a link to confirm your sign-up.');
          em.value = '';
        })
        .catch(function () { say("Couldn't reach the sign-up server. Check your connection and try again.", true); })
        .then(function () { b.disabled = false; b.textContent = old; });
    });
  });
})();
