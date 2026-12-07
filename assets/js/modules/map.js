/* ==========================================================================
   Mapas de Google con carga diferida: el iframe se crea solo cuando la
   tarjeta de la sede se acerca a la pantalla (ahorra ~500 KB iniciales).
   <div class="qb-map" data-map-src="…" data-map-title="…">
   ========================================================================== */
(function (QB) {
  'use strict';

  function cargar(mapa) {
    if (mapa.classList.contains('is-loaded')) return;
    var iframe = document.createElement('iframe');
    iframe.src = mapa.getAttribute('data-map-src');
    iframe.title = mapa.getAttribute('data-map-title') || 'Mapa';
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    iframe.setAttribute('allowfullscreen', '');
    mapa.appendChild(iframe);
    mapa.classList.add('is-loaded');
  }

  function init() {
    var mapas = document.querySelectorAll('[data-map-src]');
    if (!mapas.length) return;
    mapas.forEach(function (m) {
      var btn = m.querySelector('[data-map-load]');
      if (btn) btn.addEventListener('click', function () { cargar(m); });
    });
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) {
          cargar(e.target);
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '200px 0px' });
    mapas.forEach(function (m) { io.observe(m); });
  }

  QB.map = { init: init };
})(window.QB = window.QB || {});
