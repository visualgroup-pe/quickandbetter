/* ==========================================================================
   Formulario de cita / contacto
   - Validación en vivo accesible (blur → mensaje; luego en cada cambio)
   - aria-invalid + aria-describedby, foco en el primer error
   - Particular / Empresa → muestra "N.º de unidades"
   - Envío aislado en submitForm() para conectar con WordPress
   - Éxito animado + "Enviar también por WhatsApp"
   ========================================================================== */
(function (QB) {
  'use strict';

  /* ------------------------------------------------------------------------
     ENVÍO — único punto a conectar con WordPress.
     Debe devolver una Promise que se resuelve si el envío fue correcto.

     Opción A · admin-ajax.php (tema a medida):
       var body = new FormData(form);
       body.append('action', 'qb_enviar_cita');          // add_action('wp_ajax_nopriv_qb_enviar_cita', …)
       body.append('nonce', window.qbConfig.nonce);      // wp_create_nonce('qb_cita')
       return fetch(window.qbConfig.ajaxUrl, { method: 'POST', body: body })
         .then(function (r) { return r.json(); })
         .then(function (j) { if (!j.success) throw new Error(j.data || 'error'); return j; });

     Opción B · Contact Form 7 (REST API, CF7 ≥ 5.x):
       var body = new FormData(form);
       body.append('_wpcf7_unit_tag', 'wpcf7-f123-o1');  // 123 = ID del formulario
       return fetch('/wp-json/contact-form-7/v1/contact-forms/123/feedback', { method: 'POST', body: body })
         .then(function (r) { return r.json(); })
         .then(function (j) { if (j.status !== 'mail_sent') throw new Error(j.message); return j; });

     Opción C · WPForms / Fluent Forms: usar su shortcode y mantener solo
       las clases qb- para el estilo, o enviar por admin-ajax como en A.
     ------------------------------------------------------------------------ */
  function submitForm(datos, form) {
    // DEMO estática: simula la respuesta del servidor.
    return new Promise(function (resolve) {
      window.setTimeout(function () { resolve({ ok: true, datos: datos }); }, 1100);
    });
  }

  /* ---------- Reglas de validación ---------- */
  var reglas = {
    nombre: function (v) {
      if (!v) return 'Escribe tu nombre.';
      if (v.length < 2) return 'El nombre debe tener al menos 2 letras.';
      return '';
    },
    celular: function (v) {
      var n = v.replace(/[\s-]/g, '').replace(/^\+?51/, '');
      if (!n) return 'Escribe tu número de celular.';
      if (!/^9\d{8}$/.test(n)) return 'Ingresa un celular peruano de 9 dígitos que empiece en 9 (ej.: 940 666 997).';
      return '';
    },
    correo: function (v) {
      if (!v) return '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Revisa el correo (ej.: nombre@empresa.com).';
      return '';
    },
    placa: function (v) {
      if (!v) return 'Escribe la placa del vehículo.';
      if (!/^[A-Z0-9]{3}-?[A-Z0-9]{3}$/i.test(v.replace(/\s/g, ''))) return 'La placa debe tener 6 caracteres (ej.: ABC-123).';
      return '';
    },
    servicio: function (v) { return v ? '' : 'Elige el servicio que necesitas.'; },
    sede: function (v) { return v ? '' : 'Elige la sede de tu preferencia.'; },
    unidades: function (v, form) {
      if (valor(form, 'tipo') !== 'empresa') return '';
      var n = parseInt(v, 10);
      if (!v) return 'Indica cuántas unidades tiene tu flota.';
      if (isNaN(n) || n < 1) return 'Ingresa un número mayor a 0.';
      return '';
    },
    mensaje: function (v) {
      if (!v) return 'Cuéntanos brevemente qué necesita tu vehículo.';
      if (v.length < 10) return 'Agrega un poco más de detalle (mínimo 10 caracteres).';
      return '';
    },
    privacidad: function (v, form) {
      return form.elements.privacidad.checked ? '' : 'Debes aceptar la política de privacidad para continuar.';
    }
  };

  function valor(form, nombre) {
    var el = form.elements[nombre];
    if (!el) return '';
    if (el instanceof RadioNodeList) return el.value;
    return (el.value || '').trim();
  }

  function campoDe(form, nombre) {
    var el = form.elements[nombre];
    return el instanceof RadioNodeList ? el[0] : el;
  }

  function validar(form, nombre) {
    var el = campoDe(form, nombre);
    if (!el || el.disabled) return '';
    var msg = reglas[nombre](valor(form, nombre), form);
    var error = document.getElementById(el.id + '-error');
    if (msg) {
      el.setAttribute('aria-invalid', 'true');
    } else {
      el.removeAttribute('aria-invalid');
    }
    if (error) error.textContent = msg;
    return msg;
  }

  function datosDe(form) {
    var d = {};
    new FormData(form).forEach(function (v, k) { d[k] = typeof v === 'string' ? v.trim() : v; });
    return d;
  }

  function textoOpcion(form, nombre) {
    var sel = form.elements[nombre];
    return sel && sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].text : '';
  }

  function mensajeWhatsApp(form, d) {
    var l = ['Hola Quick & Better, quiero agendar una cita:'];
    l.push('• Nombre: ' + d.nombre);
    if (d.empresa) l.push('• Empresa: ' + d.empresa);
    l.push('• Celular: ' + d.celular);
    if (d.correo) l.push('• Correo: ' + d.correo);
    l.push('• Placa: ' + (d.placa || '').toUpperCase());
    l.push('• Servicio: ' + textoOpcion(form, 'servicio'));
    l.push('• Sede: ' + textoOpcion(form, 'sede'));
    l.push('• Cliente: ' + (d.tipo === 'empresa' ? 'Empresa' : 'Particular'));
    if (d.tipo === 'empresa' && d.unidades) l.push('• N.º de unidades: ' + d.unidades);
    if (d.mensaje) l.push('• Mensaje: ' + d.mensaje);
    return l.join('\n');
  }

  function init() {
    // Enlaces con data-servicio preseleccionan el servicio en el formulario
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-servicio]');
      var sel = document.querySelector('[data-qb-form] select[name="servicio"]');
      if (a && sel) sel.value = a.getAttribute('data-servicio');
    });

    document.querySelectorAll('[data-qb-form]').forEach(function (form) {
      var tocados = {};
      var resumen = form.querySelector('[data-form-summary]');
      var boton = form.querySelector('[type="submit"]');
      var textoBoton = boton.querySelector('[data-label]');
      var contenedor = form.closest('[data-form-wrap]');
      var exito = contenedor && contenedor.querySelector('[data-form-success]');
      var bloqueUnidades = form.querySelector('[data-unidades]');
      var inputUnidades = form.elements.unidades;

      form.setAttribute('novalidate', '');

      /* Valores iniciales por página (p. ej. flotas: data-preset-tipo="empresa") */
      function aplicarPresets() {
        if (!contenedor) return;
        var pTipo = contenedor.closest('[data-preset-tipo]');
        var pServ = contenedor.closest('[data-preset-servicio]');
        if (pTipo) {
          var radio = form.querySelector('input[name="tipo"][value="' + pTipo.getAttribute('data-preset-tipo') + '"]');
          if (radio) radio.checked = true;
        }
        if (pServ && form.elements.servicio) form.elements.servicio.value = pServ.getAttribute('data-preset-servicio');
      }
      aplicarPresets();

      /* Particular / Empresa */
      function actualizarTipo() {
        var esEmpresa = valor(form, 'tipo') === 'empresa';
        if (!bloqueUnidades) return;
        bloqueUnidades.classList.toggle('is-open', esEmpresa);
        bloqueUnidades.toggleAttribute('inert', !esEmpresa);
        inputUnidades.disabled = !esEmpresa;
        inputUnidades.required = esEmpresa;
        if (!esEmpresa) {
          inputUnidades.removeAttribute('aria-invalid');
          var err = document.getElementById(inputUnidades.id + '-error');
          if (err) err.textContent = '';
        }
      }
      Array.prototype.forEach.call(form.elements.tipo || [], function (r) {
        r.addEventListener('change', actualizarTipo);
      });
      actualizarTipo();

      /* Validación en vivo: primer mensaje al salir del campo, luego en cada cambio */
      Object.keys(reglas).forEach(function (nombre) {
        var el = campoDe(form, nombre);
        if (!el) return;
        el.addEventListener('blur', function () {
          if (el.value && el.type !== 'checkbox' || tocados[nombre]) {
            tocados[nombre] = true;
            validar(form, nombre);
          }
        });
        el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', function () {
          if (tocados[nombre]) validar(form, nombre);
        });
      });

      /* Placa en mayúsculas */
      if (form.elements.placa) {
        form.elements.placa.addEventListener('input', function (e) {
          var pos = e.target.selectionStart;
          e.target.value = e.target.value.toUpperCase();
          e.target.setSelectionRange(pos, pos);
        });
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var errores = [];
        Object.keys(reglas).forEach(function (nombre) {
          tocados[nombre] = true;
          if (validar(form, nombre)) errores.push(nombre);
        });

        if (errores.length) {
          if (resumen) {
            resumen.hidden = false;
            resumen.textContent = errores.length === 1
              ? 'Hay 1 campo por revisar.'
              : 'Hay ' + errores.length + ' campos por revisar.';
          }
          campoDe(form, errores[0]).focus();
          return;
        }
        if (resumen) resumen.hidden = true;

        var datos = datosDe(form);
        boton.classList.add('is-loading');
        boton.setAttribute('aria-disabled', 'true');
        form.setAttribute('aria-busy', 'true');
        if (textoBoton) textoBoton.textContent = 'Enviando…';

        submitForm(datos, form)
          .then(function () {
            if (!exito) return;
            var wa = exito.querySelector('[data-wa-form]');
            if (wa) {
              wa.href = QB.whatsapp.link(mensajeWhatsApp(form, datos));
              wa.target = '_blank';
              wa.rel = 'noopener';
            }
            var nombre = exito.querySelector('[data-success-name]');
            if (nombre) nombre.textContent = datos.nombre.split(' ')[0];
            form.hidden = true;
            exito.hidden = false;
            var titulo = exito.querySelector('[tabindex="-1"]');
            if (titulo) titulo.focus();
          })
          .catch(function () {
            if (resumen) {
              resumen.hidden = false;
              resumen.textContent = 'No pudimos enviar tu solicitud. Inténtalo de nuevo o escríbenos por WhatsApp al 940 666 997.';
              resumen.focus();
            }
          })
          .then(function () {
            boton.classList.remove('is-loading');
            boton.removeAttribute('aria-disabled');
            form.removeAttribute('aria-busy');
            if (textoBoton) textoBoton.textContent = textoBoton.getAttribute('data-label') || 'Enviar solicitud';
          });
      });

      /* "Enviar otra solicitud" */
      if (exito) {
        var otra = exito.querySelector('[data-form-reset]');
        if (otra) {
          otra.addEventListener('click', function () {
            form.reset();
            tocados = {};
            form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
            form.querySelectorAll('.qb-field__error').forEach(function (el) { el.textContent = ''; });
            aplicarPresets();
            actualizarTipo();
            exito.hidden = true;
            form.hidden = false;
            campoDe(form, 'nombre').focus();
          });
        }
      }
    });
  }

  QB.form = { init: init, submitForm: submitForm };
})(window.QB = window.QB || {});
