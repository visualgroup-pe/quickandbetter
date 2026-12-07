/* ==========================================================================
   Quick & Better — inicialización
   Scripts clásicos con defer (funcionan también abriendo el HTML con file://).
   En WordPress: encolar cada módulo con 'in_footer' => true / strategy defer
   y main.js al final con todos como dependencias.
   ========================================================================== */
(function (QB) {
  'use strict';

  ['whatsapp', 'chat', 'nav', 'reveal', 'counters', 'carousel', 'map', 'accordion', 'form'].forEach(function (m) {
    if (QB[m] && typeof QB[m].init === 'function') {
      try {
        QB[m].init();
      } catch (e) {
        if (window.console) console.error('[QB] ' + m, e);
      }
    }
  });

  // Año del copyright
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})(window.QB = window.QB || {});
