// Probador · utilidades compartidas (solo front-end, sin guardar datos)
(function () {
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status');
  document.body.appendChild(el);
  let t;
  window.toast = function (msg) {
    el.textContent = msg; el.classList.add('show');
    clearTimeout(t); t = setTimeout(() => el.classList.remove('show'), 2400);
  };
  // conserva ?v=1 / ?v=2 al navegar entre pantallas
  const v = new URLSearchParams(location.search).get('v');
  if (v) document.querySelectorAll('a[data-keep-v]').forEach(a => {
    const u = new URL(a.getAttribute('href'), location.href); u.searchParams.set('v', v);
    a.setAttribute('href', u.pathname.split('/').pop() + u.search + u.hash);
  });
})();
