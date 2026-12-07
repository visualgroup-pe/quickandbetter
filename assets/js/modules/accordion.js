/* ==========================================================================
   Acordeón accesible (preguntas frecuentes): botón con aria-expanded que
   controla un panel .qb-collapse (transición de altura con grid-rows).
   ========================================================================== */
(function (QB) {
  'use strict';

  function init() {
    document.querySelectorAll('.qb-accordion__btn[aria-controls]').forEach(function (btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      btn.addEventListener('click', function () {
        var abierto = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!abierto));
        panel.classList.toggle('is-open', !abierto);
        panel.toggleAttribute('inert', abierto);
      });
    });
  }

  QB.accordion = { init: init };
})(window.QB = window.QB || {});
