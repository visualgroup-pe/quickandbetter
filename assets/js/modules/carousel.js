/* ==========================================================================
   Carrusel infinito de logos (CSS marquee) + botón pausar/reanudar (WCAG 2.2.2)
   ========================================================================== */
(function (QB) {
  'use strict';

  var VELOCIDAD = 45; // px por segundo

  function init() {
    document.querySelectorAll('[data-marquee]').forEach(function (m) {
      var track = m.querySelector('.qb-marquee__track');
      var lista = track.querySelector('.qb-marquee__list');
      if (!lista) return;

      // Duplicamos la lista para un bucle sin saltos (la copia es invisible para lectores)
      var copia = lista.cloneNode(true);
      copia.setAttribute('aria-hidden', 'true');
      copia.querySelectorAll('a, button').forEach(function (el) { el.setAttribute('tabindex', '-1'); });
      copia.querySelectorAll('img').forEach(function (img) { img.alt = ''; });
      track.appendChild(copia);

      var ajustar = function () {
        m.style.setProperty('--marquee-dur', Math.max(lista.scrollWidth / VELOCIDAD, 20) + 's');
      };
      ajustar();
      window.addEventListener('load', ajustar, { once: true });

      var boton = m.parentElement.querySelector('[data-marquee-toggle]');
      if (!boton) return;
      var texto = boton.querySelector('[data-label]');
      var icono = boton.querySelector('use');
      boton.addEventListener('click', function () {
        var pausado = m.classList.toggle('is-paused');
        boton.setAttribute('aria-pressed', String(pausado));
        texto.textContent = pausado ? 'Reanudar carrusel' : 'Pausar carrusel';
        icono.setAttribute('href', pausado ? '#i-play' : '#i-pause');
      });
    });
  }

  QB.carousel = { init: init };
})(window.QB = window.QB || {});
