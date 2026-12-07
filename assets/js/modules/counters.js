/* ==========================================================================
   Contadores animados al entrar en pantalla.
   <span data-count="50">50</span>  (decimales: data-decimals="1")
   El valor final está en el HTML (SEO y sin JS); el lector de pantalla
   lee el texto alternativo .qb-sr-only del contenedor.
   ========================================================================== */
(function (QB) {
  'use strict';

  var DURACION = 1400;

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  function animar(el) {
    var destino = parseFloat(el.getAttribute('data-count'));
    var decimales = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var inicio = null;

    function paso(ts) {
      if (inicio === null) inicio = ts;
      var t = Math.min((ts - inicio) / DURACION, 1);
      el.textContent = (destino * easeOutCubic(t)).toFixed(decimales);
      if (t < 1) window.requestAnimationFrame(paso);
    }
    window.requestAnimationFrame(paso);
  }

  /* Odómetro: los tambores ya muestran la cifra final en el HTML.
     Se "arman" en cero sin transición y, al verse, ruedan hasta su dígito. */
  function odometros(reducido) {
    var ventanas = document.querySelectorAll('[data-odometer]');
    if (!ventanas.length || reducido || !('IntersectionObserver' in window)) return;

    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        void e.target.offsetWidth; // fija la posición armada antes de soltar
        e.target.classList.remove('is-armed');
        e.target.classList.add('is-rolling');
      });
    }, { threshold: 0.5 });

    ventanas.forEach(function (v) {
      var tambores = v.querySelectorAll('.qb-odo__drum');
      for (var i = 0; i < tambores.length; i++) tambores[i].style.setProperty('--i', i);
      v.classList.add('is-armed');
      io.observe(v);
    });
  }

  function init() {
    odometros(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var contadores = document.querySelectorAll('[data-count]');
    if (!contadores.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) {
          animar(e.target);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.6 });

    contadores.forEach(function (el) {
      var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
      el.textContent = (0).toFixed(dec);
      io.observe(el);
    });
  }

  QB.counters = { init: init };
})(window.QB = window.QB || {});
