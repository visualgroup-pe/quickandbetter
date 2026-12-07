/* ==========================================================================
   Navegación: header que se compacta, submenú de escritorio y menú móvil
   a pantalla completa (bloqueo de scroll, Esc, trampa de foco).
   ========================================================================== */
(function (QB) {
  'use strict';

  var root = document.documentElement;

  /* ---------- Alto real de la barra superior → --alto-topbar ---------- */
  function medirTopbar() {
    var topbar = document.querySelector('.qb-topbar');
    if (!topbar) return;
    var aplicar = function () {
      root.style.setProperty('--alto-topbar', topbar.offsetHeight + 'px');
    };
    aplicar();
    if ('ResizeObserver' in window) new ResizeObserver(aplicar).observe(topbar);
  }

  /* ---------- Header compacto (IntersectionObserver, sin scroll listeners) ---------- */
  function headerCompacto() {
    var masthead = document.querySelector('.qb-masthead');
    if (!masthead || !('IntersectionObserver' in window)) return;
    var centinela = document.createElement('div');
    centinela.setAttribute('aria-hidden', 'true');
    centinela.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:48px;pointer-events:none;';
    document.body.prepend(centinela);
    new IntersectionObserver(function (entradas) {
      masthead.classList.toggle('is-compact', !entradas[0].isIntersecting);
    }).observe(centinela);
  }

  /* ---------- Submenú de escritorio ---------- */
  function submenus() {
    document.querySelectorAll('[data-submenu]').forEach(function (item) {
      var boton = item.querySelector('[aria-controls]');
      var panel = document.getElementById(boton.getAttribute('aria-controls'));
      var timer;

      function abrir() {
        window.clearTimeout(timer);
        boton.setAttribute('aria-expanded', 'true');
        panel.classList.add('is-open');
      }
      function cerrar() {
        boton.setAttribute('aria-expanded', 'false');
        panel.classList.remove('is-open');
      }

      boton.addEventListener('click', function () {
        boton.getAttribute('aria-expanded') === 'true' ? cerrar() : abrir();
      });

      // Hover solo con puntero fino (no en táctil)
      if (window.matchMedia('(hover: hover)').matches) {
        item.addEventListener('mouseenter', abrir);
        item.addEventListener('mouseleave', function () { timer = window.setTimeout(cerrar, 180); });
      }

      item.addEventListener('focusout', function (e) {
        if (!item.contains(e.relatedTarget)) cerrar();
      });

      item.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && boton.getAttribute('aria-expanded') === 'true') {
          cerrar();
          boton.focus();
        }
      });

      document.addEventListener('click', function (e) {
        if (!item.contains(e.target)) cerrar();
      });
    });
  }

  /* ---------- Menú móvil a pantalla completa ---------- */
  function menuMovil() {
    var boton = document.querySelector('[data-nav-open]');
    var panel = document.getElementById('qb-nav-mobile');
    if (!boton || !panel) return;
    var cerrarBtn = panel.querySelector('[data-nav-close]');
    var abierto = false;

    panel.querySelectorAll('.qb-nav-mobile__list > li').forEach(function (li, i) {
      li.style.setProperty('--i', i);
    });

    function focusables() {
      return Array.prototype.filter.call(
        panel.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'),
        function (el) { return el.offsetParent !== null || el === cerrarBtn; }
      );
    }

    function abrir() {
      abierto = true;
      panel.removeAttribute('inert');
      panel.classList.add('is-open');
      boton.setAttribute('aria-expanded', 'true');
      document.body.classList.add('is-scroll-locked');
      window.setTimeout(function () { cerrarBtn.focus(); }, 50);
    }

    function cerrar(devolverFoco) {
      if (!abierto) return;
      abierto = false;
      panel.classList.remove('is-open');
      panel.setAttribute('inert', '');
      boton.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('is-scroll-locked');
      if (devolverFoco !== false) boton.focus();
    }

    boton.addEventListener('click', abrir);
    cerrarBtn.addEventListener('click', function () { cerrar(); });

    // Cerrar al tocar un enlace (incluidos los anclajes de la misma página)
    panel.addEventListener('click', function (e) {
      if (e.target.closest('a[href]')) cerrar(false);
    });

    document.addEventListener('keydown', function (e) {
      if (!abierto) return;
      if (e.key === 'Escape') {
        cerrar();
      } else if (e.key === 'Tab') {
        var f = focusables();
        if (!f.length) return;
        var primero = f[0];
        var ultimo = f[f.length - 1];
        if (e.shiftKey && document.activeElement === primero) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
          e.preventDefault();
          primero.focus();
        }
      }
    });

    // Si se agranda la ventana con el menú abierto, se cierra
    window.matchMedia('(min-width: 1280px)').addEventListener('change', function (mq) {
      if (mq.matches) cerrar(false);
    });

    // Acordeón de "Servicios" dentro del menú móvil
    panel.querySelectorAll('[data-collapse-toggle]').forEach(function (t) {
      var destino = document.getElementById(t.getAttribute('aria-controls'));
      t.addEventListener('click', function () {
        var expandido = t.getAttribute('aria-expanded') === 'true';
        t.setAttribute('aria-expanded', String(!expandido));
        destino.classList.toggle('is-open', !expandido);
        destino.toggleAttribute('inert', expandido);
      });
    });
  }

  QB.nav = {
    init: function () {
      medirTopbar();
      headerCompacto();
      submenus();
      menuMovil();
    }
  };
})(window.QB = window.QB || {});
