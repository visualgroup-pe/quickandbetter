/* ==========================================================================
   Chat «Asesor Quick & Better»
   Asistente guiado que se abre desde el botón flotante de WhatsApp.
   - Conversación con botones de respuesta y texto libre (detecta intenciones simples).
   - Termina siempre en WhatsApp con el mensaje armado, o en el formulario prellenado.
   - No da precios, plazos ni promociones: los deriva a un asesor.
   - Sin JavaScript el panel no aparece y el botón abre WhatsApp directamente.

   Para editar textos: objeto GUION (más abajo). Los datos de servicios y sedes
   están en SERVICIOS y SEDES; en WordPress pueden llegar por qbConfig.chat.
   ========================================================================== */
(function (QB) {
  'use strict';

  var cfg = (window.qbConfig && window.qbConfig.chat) || {};
  var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Datos ---------- */
  var SERVICIOS = cfg.servicios || [
    { v: 'diagnostico', t: 'Diagnóstico Avanzado', d: 'Escáner, afinamiento electrónico, diagnóstico 360 y revisión pre-compra.' },
    { v: 'mantenimiento', t: 'Mantenimiento Preventivo', d: 'Mantenimiento express, menor y mayor según el kilometraje.' },
    { v: 'reparacion', t: 'Reparación Especializada', d: 'Mantenimiento correctivo de motor, caja y sistemas del vehículo.' },
    { v: 'carroceria-pintura', t: 'Carrocería y Pintura', d: 'Planchado y pintura en horno, tratamiento cerámico, undercoating y zincado.' },
    { v: 'comerciales', t: 'Vehículos comerciales', d: 'Pick-ups, furgonetas o minivans y camiones livianos.' }
  ];
  var OTRO = { v: 'otro', t: 'Aún no sé qué tiene' };

  var SEDES = cfg.sedes || {
    salamanca: {
      t: 'Sede Salamanca (Ate)',
      d: 'Ca. Las Azucenas 132, Salamanca, Ate. Alt. cuadra 23 de Av. Circunvalación.',
      mapa: 'https://www.google.com/maps/dir/?api=1&destination=Ca.%20Las%20Azucenas%20132%2C%20Salamanca%2C%20Ate%2C%20Lima'
    },
    'la-molina': {
      t: 'Sede La Molina',
      d: 'Av. La Molina 660, La Molina, Lima 15012.',
      mapa: 'https://www.google.com/maps/dir/?api=1&destination=Av.%20La%20Molina%20660%2C%20La%20Molina%2C%20Lima%2015012'
    },
    cualquiera: { t: 'La que me quede más cerca' }
  };

  var UNIDADES = ['1 a 5', '6 a 20', '21 a 50', 'Más de 50'];

  // Rutas: en WordPress, pásalas con qbConfig.chat.urls (p. ej. get_permalink()).
  var URLS = cfg.urls || { servicio: 'servicio.html', flotas: 'flotas.html', contacto: 'index.html#contacto' };

  /* ---------- Estado ---------- */
  var panel, log, respuestas, form, input, flotante;
  var abierto = false;
  var iniciado = false;
  var datos = {};
  var esperando = null; // paso que espera texto: { campo, validar, luego, omitir }
  var cola = Promise.resolve();
  var turno = 0; // al reiniciar, se descarta lo que estaba en cola

  /* ---------- Utilidades ---------- */
  function el(tag, cls, texto) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (texto != null) n.textContent = texto;
    return n;
  }

  function icono(id, cls) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'qb-icon' + (cls ? ' ' + cls : ''));
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  }

  function normalizar(t) {
    return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  function primerNombre() {
    return (datos.nombre || '').split(' ')[0];
  }

  function saludoHora() {
    var h = new Date().getHours();
    return h < 12 ? 'buenos días' : h < 19 ? 'buenas tardes' : 'buenas noches';
  }

  function servicio(v) {
    for (var i = 0; i < SERVICIOS.length; i++) if (SERVICIOS[i].v === v) return SERVICIOS[i];
    return OTRO;
  }

  function alFinal() {
    log.scrollTop = log.scrollHeight;
  }

  function enCola(fn) {
    var t = turno;
    cola = cola.then(function () {
      if (t === turno) return fn();
    });
    return cola;
  }

  function esperar(ms) {
    return new Promise(function (r) { window.setTimeout(r, ms); });
  }

  /* ---------- Mensajes ---------- */
  function pintar(burbuja, parte) {
    if (typeof parte === 'string') {
      burbuja.appendChild(el('p', null, parte));
      return;
    }
    if (parte.lista) {
      var ul = el('ul', 'qb-chat__list');
      parte.lista.forEach(function (i) {
        var li = el('li');
        if (typeof i === 'string') {
          li.textContent = i;
        } else {
          li.appendChild(el('strong', null, i.t));
          li.appendChild(el('span', null, i.d));
        }
        ul.appendChild(li);
      });
      burbuja.appendChild(ul);
    }
    if (parte.resumen) {
      var dl = el('dl', 'qb-chat__summary');
      parte.resumen.forEach(function (fila) {
        if (!fila[1]) return;
        var div = el('div');
        div.appendChild(el('dt', null, fila[0]));
        div.appendChild(el('dd', null, fila[1]));
        dl.appendChild(div);
      });
      burbuja.appendChild(dl);
    }
    if (parte.enlaces) {
      var lista = el('ul', 'qb-chat__links');
      parte.enlaces.forEach(function (e) {
        var li = el('li');
        var a = el('a', 'qb-chat__link');
        a.href = e.href;
        a.target = '_blank';
        a.rel = 'noopener';
        a.appendChild(icono('i-map-pin'));
        a.appendChild(document.createTextNode(e.t));
        a.appendChild(el('span', 'qb-sr-only', ' (abre Google Maps en una pestaña nueva)'));
        li.appendChild(a);
        lista.appendChild(li);
      });
      burbuja.appendChild(lista);
    }
  }

  // El asesor «escribe» y luego aparece el mensaje
  function decir(partes) {
    if (!Array.isArray(partes)) partes = [partes];
    return enCola(function () {
      var largo = partes.reduce(function (n, p) { return n + (typeof p === 'string' ? p.length : 60); }, 0);
      var pausa = reducido ? 200 : Math.min(450 + largo * 9, 1300);
      var escribiendo = el('div', 'qb-chat__msg qb-chat__msg--bot qb-chat__typing');
      escribiendo.setAttribute('aria-hidden', 'true');
      escribiendo.appendChild(el('span'));
      escribiendo.appendChild(el('span'));
      escribiendo.appendChild(el('span'));
      log.appendChild(escribiendo);
      alFinal();
      return esperar(pausa).then(function () {
        escribiendo.remove();
        var b = el('div', 'qb-chat__msg qb-chat__msg--bot');
        partes.forEach(function (p) { pintar(b, p); });
        log.appendChild(b);
        alFinal();
      });
    });
  }

  function usuario(texto) {
    var b = el('div', 'qb-chat__msg qb-chat__msg--user');
    b.appendChild(el('span', 'qb-sr-only', 'Tú: '));
    b.appendChild(document.createTextNode(texto));
    log.appendChild(b);
    alFinal();
  }

  /* ---------- Respuestas sugeridas ---------- */
  function limpiarRespuestas() {
    respuestas.textContent = '';
  }

  function enfocarSiCorresponde(destino) {
    var a = document.activeElement;
    if (!abierto || !destino) return;
    // Solo se mueve el foco si estaba en el chat sin un control activo (p. ej. el botón pulsado ya no existe)
    if (!a || a === document.body || a === log || a === panel) destino.focus();
  }

  function boton(r) {
    var b;
    if (r.wa || r.href) {
      b = el('a', 'qb-btn qb-btn--sm' + (r.primario ? '' : ' qb-btn--outline qb-btn--outline-dark'));
      b.href = r.wa ? QB.whatsapp.link(r.wa()) : r.href;
      if (r.wa) {
        b.target = '_blank';
        b.rel = 'noopener';
        b.appendChild(icono('i-whatsapp', 'qb-icon--fill'));
      }
      b.appendChild(document.createTextNode(r.t));
      if (r.wa) b.appendChild(el('span', 'qb-sr-only', ' (abre WhatsApp en una pestaña nueva)'));
    } else {
      b = el('button', 'qb-btn qb-btn--sm qb-btn--outline qb-btn--outline-dark', r.t);
      b.type = 'button';
    }
    b.addEventListener('click', function () { elegir(r); });
    return b;
  }

  function ofrecer(lista) {
    return enCola(function () {
      limpiarRespuestas();
      lista.forEach(function (r) { if (r) respuestas.appendChild(boton(r)); });
      alFinal(); // las respuestas achican la conversación: volver al último mensaje
      enfocarSiCorresponde(respuestas.firstElementChild);
    });
  }

  function elegir(r) {
    if (r.href && !r.wa) return; // enlace a otra página: navega
    esperando = null;
    input.placeholder = 'Escribe tu mensaje…';
    limpiarRespuestas();
    usuario(r.t);
    if (r.nuevo) datos = { nombre: datos.nombre }; // empieza un trámite nuevo; se recuerda el nombre
    if (r.wa) return ir('gracias');
    if (r.accion) return r.accion();
    if (r.ir) return ir(r.ir);
  }

  /* ---------- Pasos que piden texto ---------- */
  function pedir(paso) {
    return enCola(function () {
      esperando = paso;
      input.placeholder = paso.placeholder || 'Escribe tu respuesta…';
      input.setAttribute('autocomplete', paso.auto || 'off');
      input.setAttribute('autocapitalize', paso.mayusculas ? 'characters' : 'sentences');
      limpiarRespuestas();
      if (paso.omitir) respuestas.appendChild(boton({ t: 'Omitir', accion: function () { datos[paso.campo] = ''; paso.luego(); } }));
      respuestas.appendChild(boton({ t: 'Volver al inicio', ir: 'menu' }));
      alFinal();
      if (abierto) input.focus();
    });
  }

  var validar = {
    nombre: function (t) {
      var v = t.replace(/\s+/g, ' ').trim();
      if (v.length < 2 || !/[a-záéíóúüñ]/i.test(v)) return { error: 'Por favor, escríbeme tu nombre para poder dirigirme a ti.' };
      return { valor: v.replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }) };
    },
    placa: function (t) {
      var v = t.toUpperCase().replace(/\s+/g, '');
      if (!/^[A-Z0-9]{3}-?[A-Z0-9]{3}$/.test(v)) return { error: 'Esa placa no parece válida. Escríbela así: ABC-123. Si prefieres, elige «Omitir».' };
      return { valor: v.indexOf('-') === -1 ? v.slice(0, 3) + '-' + v.slice(3) : v };
    },
    empresa: function (t) {
      var v = t.trim();
      if (v.length < 2) return { error: '¿Me escribes el nombre de tu empresa, por favor?' };
      return { valor: v };
    }
  };

  /* ---------- Mensajes para WhatsApp ---------- */
  function mensajeCita() {
    var l = ['Hola Quick & Better, soy ' + datos.nombre + '. Quiero agendar una cita.',
      'Servicio: ' + servicio(datos.servicio).t,
      'Sede: ' + SEDES[datos.sede].t];
    if (datos.placa) l.push('Placa: ' + datos.placa);
    return l.join('\n');
  }

  function mensajeFlota() {
    return 'Hola Quick & Better, soy ' + datos.nombre + ' de ' + datos.empresa +
      '. Me interesa el servicio de gestión de flota para ' + datos.unidades.toLowerCase() + ' unidades.';
  }

  function mensajeConsulta() {
    var c = datos.consulta || '';
    if (!c) return QB.whatsapp.mensaje;
    return /^(hola|buen[oa]s)/i.test(normalizar(c)) ? c : 'Hola Quick & Better, ' + c;
  }

  /* ---------- Formulario de la página ---------- */
  function llevarAlFormulario(preset) {
    var f = document.querySelector('[data-qb-form]');
    if (!f) {
      window.location.href = URLS.contacto;
      return;
    }
    function poner(nombre, valor) {
      var campo = f.elements[nombre];
      if (!campo || !valor) return;
      campo.value = valor;
      campo.dispatchEvent(new Event('input', { bubbles: true }));
      campo.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (preset.tipo) {
      var radio = f.querySelector('input[name="tipo"][value="' + preset.tipo + '"]');
      if (radio) {
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    ['nombre', 'empresa', 'placa', 'servicio', 'sede'].forEach(function (k) { poner(k, preset[k]); });

    cerrar(false);
    var seccion = document.getElementById('contacto') || f;
    seccion.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
    // Foco en el primer campo obligatorio que falte (normalmente el celular)
    window.setTimeout(function () {
      var vacio = Array.prototype.find.call(f.querySelectorAll('[required]:not([disabled])'), function (c) {
        return c.type !== 'radio' && c.type !== 'checkbox' && !c.value;
      });
      (vacio || f.elements.nombre).focus({ preventScroll: true });
    }, reducido ? 50 : 600);
  }

  /* ---------- Intenciones del texto libre ---------- */
  var INTENCIONES = [
    { id: 'tiempo', re: /demora|cuanto tiempo|plazo|cuando (estara|esta) listo|en cuantos dias|tarda/ },
    { id: 'precio', re: /precio|costo|cuesta|cuanto|cotiza|presupuesto|tarifa|promo|descuento|oferta/ },
    { id: 'horario', re: /horario|\bhoras?\b|abren|atienden|domingo|sabado|feriado/ },
    { id: 'cita', re: /cita|agendar|agenda|reservar|separar|turno/ },
    { id: 'flota', re: /flota|empresa|unidades|corporativ|camion|furgon|minivan|pick ?up/ },
    { id: 'sedes', re: /donde|direccion|ubicacion|ubican|sede|\blocal\b|llegar|mapa|\bate\b|molina|salamanca/ },
    { id: 'servicio', re: /servicio|manten|diagnost|escaner|pintura|planchado|carroceria|reparac|frenos|aceite|motor|caja|ceramic|afinamiento|zincado|undercoating|choque|ruido|falla|luz|check engine|bateria|suspension|pre ?compra/ },
    { id: 'gracias', re: /gracias|muy amable|genial|perfecto/ },
    { id: 'saludo', re: /^(hola|buen[oa]s|que tal|hey)/ }
  ];

  function servicioEnTexto(t) {
    if (/diagnost|escaner|luz|check engine|falla|ruido|pre ?compra|afinamiento/.test(t)) return 'diagnostico';
    if (/manten|aceite|filtro/.test(t)) return 'mantenimiento';
    if (/reparac|motor|caja|frenos|suspension/.test(t)) return 'reparacion';
    if (/pintura|planchado|carroceria|choque|ceramic|zincado|undercoating/.test(t)) return 'carroceria-pintura';
    return null;
  }

  function interpretar(texto) {
    var t = normalizar(texto);
    var intencion = null;
    for (var i = 0; i < INTENCIONES.length; i++) {
      if (INTENCIONES[i].re.test(t)) { intencion = INTENCIONES[i].id; break; }
    }
    datos = { nombre: datos.nombre, consulta: texto };
    var s = servicioEnTexto(t);
    if (intencion === 'cita' && s) datos.servicio = s;
    if (intencion === 'servicio' && s) datos.servicioSugerido = s;
    ir('libre_' + (intencion || 'otro'));
  }

  /* ---------- Guion ---------- */
  function MENU() {
    return [
      { t: 'Agendar una cita', ir: 'cita', nuevo: true },
      { t: 'Conocer los servicios', ir: 'servicios', nuevo: true },
      { t: 'Tengo una empresa o flota', ir: 'flota', nuevo: true },
      { t: 'Ubicación de las sedes', ir: 'sedes', nuevo: true },
      { t: 'Hablar con un asesor', ir: 'asesor', nuevo: true }
    ];
  }

  var WA_CONSULTA = { t: 'Escribir a un asesor', wa: mensajeConsulta, primario: true };
  var VOLVER = { t: 'Volver al inicio', ir: 'menu' };

  var GUION = {
    inicio: function () {
      decir('¡Hola, ' + saludoHora() + '! Soy el asesor virtual de Quick & Better.');
      decir('Estoy aquí para ayudarte a cuidar tu vehículo. ¿En qué te puedo ayudar hoy?');
      ofrecer(MENU());
    },

    menu: function () {
      decir('¿En qué más te puedo ayudar?');
      ofrecer(MENU());
    },

    /* --- Agendar una cita --- */
    cita: function () {
      if (datos.servicio) return ir(datos.sede ? 'citaNombre' : 'citaSede');
      decir('¡Con gusto! Te ayudo a agendar tu cita en pocos pasos.');
      decir('¿Qué servicio necesita tu vehículo?');
      ofrecer(SERVICIOS.concat([OTRO]).map(function (s) {
        return {
          t: s.t,
          accion: function () {
            datos.servicio = s.v;
            if (s.v === 'otro') decir('No te preocupes, para eso está nuestro Diagnóstico Avanzado: primero encontramos la causa y luego te explicamos las opciones.');
            ir(datos.sede ? 'citaNombre' : 'citaSede');
          }
        };
      }));
    },

    citaSede: function () {
      decir('Perfecto. ¿En qué sede te queda mejor?');
      ofrecer(['salamanca', 'la-molina', 'cualquiera'].map(function (k) {
        return { t: SEDES[k].t, accion: function () { datos.sede = k; ir('citaNombre'); } };
      }));
    },

    citaNombre: function () {
      if (datos.nombre) return ir('citaPlaca');
      decir('¿Cómo te llamas?');
      pedir({
        campo: 'nombre', placeholder: 'Tu nombre', auto: 'name', validar: validar.nombre,
        luego: function () { decir('Mucho gusto, ' + primerNombre() + '.'); ir('citaPlaca'); }
      });
    },

    citaPlaca: function () {
      if (datos.placa !== undefined) return ir('citaResumen');
      decir('¿Cuál es la placa de tu vehículo? Si no la tienes a la mano, puedes omitir este paso.');
      pedir({
        campo: 'placa', placeholder: 'Ej.: ABC-123', mayusculas: true, omitir: true, validar: validar.placa,
        luego: function () { ir('citaResumen'); }
      });
    },

    citaResumen: function () {
      decir(['¡Listo, ' + primerNombre() + '! Este es el resumen de tu solicitud:', {
        resumen: [['Servicio', servicio(datos.servicio).t], ['Sede', SEDES[datos.sede].t], ['Placa', datos.placa]]
      }]);
      decir('Envíanos este mensaje por WhatsApp y un asesor te confirmará el día y la hora de tu cita.');
      ofrecer([
        { t: 'Enviar por WhatsApp', wa: mensajeCita, primario: true },
        { t: 'Prefiero el formulario', accion: function () {
          llevarAlFormulario({ tipo: 'particular', nombre: datos.nombre, placa: datos.placa, servicio: datos.servicio, sede: datos.sede });
        } },
        { t: 'Corregir datos', accion: function () { datos = { nombre: datos.nombre }; ir('cita'); } },
        VOLVER
      ]);
    },

    /* --- Servicios --- */
    servicios: function () {
      decir(['Estos son nuestros servicios principales:', { lista: SERVICIOS.slice(0, 4) }]);
      decir('También atendemos vehículos comerciales: pick-ups, furgonetas o minivans y camiones livianos.');
      decir('¿Te gustaría agendar una cita?');
      ofrecer([
        { t: 'Agendar una cita', ir: 'cita', nuevo: true },
        { t: 'Ver Diagnóstico Avanzado', href: URLS.servicio },
        { t: 'Tengo una empresa o flota', ir: 'flota', nuevo: true },
        VOLVER
      ]);
    },

    /* --- Empresas y flotas --- */
    flota: function () {
      decir('¡Excelente! Ayudamos a empresas y emprendedores a asegurar la continuidad de su operación.');
      decir(['Para flotas te ofrecemos:', { lista: [
        'Mantenimiento programado por kilometraje',
        'Monitoreo preventivo',
        'Presupuestos cerrados a medida',
        'Un canal de soporte directo',
        'Traslado y grúa a nivel nacional con nuestros socios'
      ] }]);
      decir('¿Cuántas unidades tiene tu flota?');
      ofrecer(UNIDADES.map(function (u) {
        return { t: u, accion: function () { datos.unidades = u; ir('flotaEmpresa'); } };
      }));
    },

    flotaEmpresa: function () {
      decir('¿Cuál es el nombre de tu empresa?');
      pedir({
        campo: 'empresa', placeholder: 'Nombre de la empresa', auto: 'organization', validar: validar.empresa,
        luego: function () { ir('flotaNombre'); }
      });
    },

    flotaNombre: function () {
      if (datos.nombre) return ir('flotaResumen');
      decir('¿Y con quién tengo el gusto?');
      pedir({
        campo: 'nombre', placeholder: 'Tu nombre', auto: 'name', validar: validar.nombre,
        luego: function () { ir('flotaResumen'); }
      });
    },

    flotaResumen: function () {
      decir(['Gracias, ' + primerNombre() + '. Este es el resumen:', {
        resumen: [['Empresa', datos.empresa], ['Unidades', datos.unidades], ['Servicio', 'Gestión de flota']]
      }]);
      decir('Envíanos este mensaje por WhatsApp y un asesor para empresas preparará una propuesta a la medida de tu flota.');
      var enFlotas = document.body.getAttribute('data-page') === 'flotas';
      ofrecer([
        { t: 'Enviar por WhatsApp', wa: mensajeFlota, primario: true },
        { t: 'Prefiero el formulario', accion: function () {
          llevarAlFormulario({ tipo: 'empresa', nombre: datos.nombre, empresa: datos.empresa, servicio: 'flotas' });
        } },
        enFlotas ? null : { t: 'Ver la página de flotas', href: URLS.flotas },
        VOLVER
      ]);
    },

    /* --- Sedes --- */
    sedes: function () {
      decir(['Tenemos dos sedes en Lima Este:', {
        lista: [SEDES.salamanca, SEDES['la-molina']],
        enlaces: [
          { t: 'Cómo llegar a Salamanca', href: SEDES.salamanca.mapa },
          { t: 'Cómo llegar a La Molina', href: SEDES['la-molina'].mapa }
        ]
      }]);
      decir('¿Quieres agendar una cita en alguna de ellas?');
      ofrecer([
        { t: 'Agendar en Salamanca', nuevo: true, accion: function () { datos.sede = 'salamanca'; ir('cita'); } },
        { t: 'Agendar en La Molina', nuevo: true, accion: function () { datos.sede = 'la-molina'; ir('cita'); } },
        VOLVER
      ]);
    },

    /* --- Asesor humano --- */
    asesor: function () {
      decir('Claro que sí. Un asesor de Quick & Better te atiende por WhatsApp.');
      decir('Si quieres, escríbeme abajo tu consulta y la incluyo en el mensaje.');
      ofrecer([{ t: 'Abrir WhatsApp', wa: mensajeConsulta, primario: true }, VOLVER]);
    },

    gracias: function () {
      decir((datos.nombre ? '¡Gracias, ' + primerNombre() + '! ' : '¡Gracias! ') +
        'Abrimos WhatsApp en una pestaña nueva con tu mensaje. Un asesor de Quick & Better te responderá por ahí.');
      decir('Si necesitas algo más, aquí estoy.');
      ofrecer([VOLVER]);
    },

    /* --- Respuestas al texto libre --- */
    libre_precio: function () {
      decir('Cada vehículo es distinto, por eso preparamos tu presupuesto después de revisarlo. Así pagas solo por lo que tu vehículo necesita.');
      decir('Un asesor puede orientarte por WhatsApp con tu consulta.');
      ofrecer([WA_CONSULTA, { t: 'Agendar una cita', ir: 'cita', nuevo: true }, VOLVER]);
    },
    libre_tiempo: function () {
      decir('El tiempo depende de lo que necesite tu vehículo. Primero lo revisamos y luego un asesor te confirma cuándo estará listo.');
      ofrecer([WA_CONSULTA, { t: 'Agendar una cita', ir: 'cita', nuevo: true }, VOLVER]);
    },
    libre_horario: function () {
      decir('Con gusto te confirmamos el horario de atención de cada sede por WhatsApp.');
      ofrecer([WA_CONSULTA, { t: 'Ubicación de las sedes', ir: 'sedes', nuevo: true }, VOLVER]);
    },
    libre_cita: function () { ir('cita'); },
    libre_flota: function () { ir('flota'); },
    libre_sedes: function () { ir('sedes'); },
    libre_servicio: function () {
      var s = datos.servicioSugerido;
      decir(s ? '¡Claro! Te podemos ayudar con eso en nuestro servicio de ' + servicio(s).t + '.' : '¡Claro! Te podemos ayudar con eso.');
      decir('¿Quieres agendar una cita o prefieres que un asesor te oriente por WhatsApp?');
      ofrecer([
        { t: 'Agendar una cita', nuevo: true, accion: function () { if (s) datos.servicio = s; ir('cita'); } },
        WA_CONSULTA,
        { t: 'Conocer los servicios', ir: 'servicios', nuevo: true }
      ]);
    },
    libre_gracias: function () {
      decir('¡Con mucho gusto! Aquí estoy si necesitas algo más.');
      ofrecer(MENU());
    },
    libre_saludo: function () {
      decir('¡Hola! Qué gusto saludarte. ¿En qué te puedo ayudar?');
      ofrecer(MENU());
    },
    libre_otro: function () {
      decir('Gracias por escribirnos. Para darte la mejor respuesta, te conecto con un asesor por WhatsApp con tu consulta.');
      ofrecer([WA_CONSULTA, VOLVER]);
    }
  };

  function ir(paso) {
    var fn = GUION[paso] || GUION.menu;
    fn();
  }

  /* ---------- Abrir / cerrar ---------- */
  function esMovil() {
    return window.matchMedia('(max-width: 479.98px)').matches;
  }

  function abrir() {
    if (abierto) return;
    abierto = true;
    panel.hidden = false;
    // forzar el estilo inicial antes de animar
    void panel.offsetWidth;
    panel.classList.add('is-open');
    document.documentElement.classList.add('qb-chat-abierto');
    flotante.setAttribute('aria-expanded', 'true');
    if (esMovil()) document.body.classList.add('is-scroll-locked');
    if (!iniciado) {
      iniciado = true;
      ir('inicio');
      log.focus();
    } else {
      (respuestas.firstElementChild || input).focus();
    }
  }

  function cerrar(devolverFoco) {
    if (!abierto) return;
    abierto = false;
    panel.classList.remove('is-open');
    document.documentElement.classList.remove('qb-chat-abierto');
    flotante.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-scroll-locked');
    window.setTimeout(function () { if (!abierto) panel.hidden = true; }, reducido ? 0 : 220);
    if (devolverFoco !== false) flotante.focus();
  }

  function reiniciar() {
    turno++;
    cola = Promise.resolve();
    datos = {};
    esperando = null;
    log.textContent = '';
    limpiarRespuestas();
    input.value = '';
    input.placeholder = 'Escribe tu mensaje…';
    log.focus();
    ir('inicio');
  }

  function init() {
    panel = document.getElementById('qb-chat');
    flotante = document.querySelector('.qb-wa-float');
    if (!panel || !flotante || !QB.whatsapp) return;
    log = panel.querySelector('[data-chat-log]');
    respuestas = panel.querySelector('[data-chat-replies]');
    form = panel.querySelector('[data-chat-form]');
    input = form.querySelector('input');

    // El enlace flotante pasa a ser el botón que abre el chat
    flotante.setAttribute('role', 'button');
    flotante.setAttribute('aria-haspopup', 'dialog');
    flotante.setAttribute('aria-controls', 'qb-chat');
    flotante.setAttribute('aria-expanded', 'false');
    flotante.setAttribute('aria-label', 'Chat con el asesor Quick & Better');
    flotante.removeAttribute('target');
    flotante.addEventListener('click', function (e) {
      e.preventDefault();
      if (abierto) cerrar(); else abrir();
    });
    flotante.addEventListener('keydown', function (e) {
      if (e.key === ' ') {
        e.preventDefault();
        if (abierto) cerrar(); else abrir();
      }
    });

    panel.querySelector('[data-chat-cerrar]').addEventListener('click', function () { cerrar(); });
    panel.querySelector('[data-chat-reiniciar]').addEventListener('click', reiniciar);
    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        cerrar();
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var texto = input.value.trim();
      if (!texto) return;
      input.value = '';
      // Se procesa al terminar el turno del asesor: así una respuesta escrita
      // rápido llega al paso que se está preguntando.
      enCola(function () { procesar(texto); });
    });

    function procesar(texto) {
      usuario(texto);
      var paso = esperando;
      if (paso) {
        var r = paso.validar(texto);
        if (r.error) {
          decir(r.error);
          return;
        }
        esperando = null;
        input.placeholder = 'Escribe tu mensaje…';
        limpiarRespuestas();
        datos[paso.campo] = r.valor;
        paso.luego();
        return;
      }
      limpiarRespuestas();
      interpretar(texto);
    }

    // Cualquier enlace con data-chat-abrir abre el asesor (p. ej. desde un CTA)
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-chat-abrir]');
      if (!a) return;
      e.preventDefault();
      abrir();
    });
  }

  QB.chat = { init: init, abrir: abrir, cerrar: cerrar };
})(window.QB = window.QB || {});
