/* PRINT IT 2026 — helpers only in the offline pack (not used on Vercel). */
(function () {
  'use strict';

  function toast(message) {
    var el = document.getElementById('printit-offline-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'printit-offline-toast';
      el.setAttribute('role', 'status');
      el.style.cssText =
        'position:fixed;z-index:99999;left:50%;bottom:28px;transform:translateX(-50%);' +
        'max-width:min(560px,92vw);padding:12px 16px;border-radius:10px;' +
        'background:rgba(17,17,19,.92);color:#fff;font:500 13px/1.4 Montserrat,sans-serif;' +
        'box-shadow:0 8px 28px rgba(0,0,0,.35);pointer-events:none;opacity:0;transition:opacity .2s;';
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.style.opacity = '1';
    clearTimeout(toast._t);
    toast._t = setTimeout(function () {
      el.style.opacity = '0';
    }, 4200);
  }

  function needsNetwork(href) {
    if (!href) return false;
    var lower = href.toLowerCase();
    if (lower.indexOf('mailto:') === 0) return true;
    if (lower.indexOf('https://') === 0 || lower.indexOf('http://') === 0) {
      try {
        var u = new URL(href, location.href);
        if (u.origin === location.origin) return false;
      } catch (_) {
        return true;
      }
      return true;
    }
    return false;
  }

  document.addEventListener(
    'click',
    function (event) {
      var link = event.target && event.target.closest ? event.target.closest('a') : null;
      if (!link) return;
      var href = link.getAttribute('href') || '';
      if (!needsNetwork(href)) return;
      if (navigator.onLine) return;
      event.preventDefault();
      event.stopPropagation();
      if (/^mailto:/i.test(href)) {
        toast('El correo necesita un cliente de correo o conexión a Internet. Los datos de contacto siguen visibles en esta página.');
        return;
      }
      if (/google\.[^/]*\/maps/i.test(href)) {
        toast('Google Maps requiere Internet. La dirección de la oficina está escrita en Contacto.');
        return;
      }
      toast('Ese enlace externo requiere Internet. El catálogo sigue disponible sin conexión.');
    },
    true
  );

  document.addEventListener('keydown', function (event) {
    if (event.key === 'F11') return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') return;
    if (event.key === 'f' || event.key === 'F') {
      var tag = (event.target && event.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || event.target.isContentEditable) return;
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(function () {});
      }
    }
    if (event.key === 'Escape' && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
  });
})();
