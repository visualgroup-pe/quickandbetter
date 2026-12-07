/* ==========================================================================
   WhatsApp: enlaces wa.me con mensaje prellenado + botón flotante
   Configurable desde WordPress con wp_localize_script('qb-main', 'qbConfig', …)
   ========================================================================== */
(function (QB) {
  'use strict';

  var cfg = window.qbConfig || {};
  var NUMERO = cfg.whatsapp || '51940666997';
  var MENSAJE = cfg.whatsappMensaje || 'Hola Quick & Better, quiero información sobre sus servicios.';

  function link(mensaje) {
    return 'https://wa.me/' + NUMERO + '?text=' + encodeURIComponent(mensaje || MENSAJE);
  }

  function init() {
    // Todo enlace con [data-wa] usa el número y mensaje centralizados
    document.querySelectorAll('[data-wa]').forEach(function (a) {
      a.href = link(a.getAttribute('data-wa-msg') || MENSAJE);
      a.target = '_blank';
      a.rel = 'noopener';
    });

    // Tooltip "¿Hablamos?" una vez por sesión
    var flotante = document.querySelector('.qb-wa-float');
    if (!flotante) return;
    var visto = false;
    try { visto = sessionStorage.getItem('qb-wa-peek') === '1'; } catch (e) {}
    if (visto) return;
    window.setTimeout(function () {
      flotante.classList.add('is-peek');
      try { sessionStorage.setItem('qb-wa-peek', '1'); } catch (e) {}
      window.setTimeout(function () { flotante.classList.remove('is-peek'); }, 5000);
    }, 6000);
  }

  QB.whatsapp = { init: init, link: link, numero: NUMERO, mensaje: MENSAJE };
})(window.QB = window.QB || {});
