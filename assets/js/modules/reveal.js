/* ==========================================================================
   Revelado al hacer scroll: fade + translateY(24px), 600ms, con escalonado.
   [data-reveal] en el elemento; [data-reveal-group] en el padre para escalonar.
   ========================================================================== */
(function (QB) {
  'use strict';

  function init() {
    var elementos = document.querySelectorAll('[data-reveal]');
    var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducido || !('IntersectionObserver' in window)) {
      elementos.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    document.querySelectorAll('[data-reveal-group]').forEach(function (grupo) {
      grupo.querySelectorAll('[data-reveal]').forEach(function (el, i) {
        el.style.setProperty('--reveal-i', i);
      });
    });

    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    elementos.forEach(function (el) { io.observe(el); });
  }

  QB.reveal = { init: init };
})(window.QB = window.QB || {});
