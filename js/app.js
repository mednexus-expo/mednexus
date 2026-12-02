/*
 * MEDNEXUS · Lógica del sitio y del asistente Nexus
 * ------------------------------------------------------------
 * Dos modos de respuesta:
 *   1. IA        → si NEXUS_CONFIG.apiUrl está configurada y responde.
 *   2. Demo      → reglas y base de conocimiento de js/nexus-data.js.
 * Si la IA falla, Nexus cambia solo al modo demo para no dejar de funcionar.
 */
(() => {
  'use strict';

  const C = window.NEXUS_CONFIG || {};
  const D = window.NEXUS_DATA;
  const NIVELES = ['Baja', 'Media', 'Alta'];

  /* ---------- Estado ---------- */
  const state = {
    paso: null,            // 'paciente' | 'sintoma' | null
    pendiente: {},         // datos del caso mientras se captura
    intentos: 0,
    caso: null,            // caso activo
    analisis: null,        // último análisis mostrado
    evolucion: [],         // análisis evolutivo: [{hora, evento, cambio}]
    historial: [],         // contexto para la IA
    modoIA: false,
    avisoRespaldo: false,
    ocupado: false,
    conv: 0              // cambia al reiniciar; descarta respuestas de conversaciones anteriores
  };

  /* ---------- DOM ---------- */
  const $ = (id) => document.getElementById(id);
  const $log = $('log'), $form = $('form'), $input = $('input'), $suggest = $('suggest');
  const $modo = $('modo'), $btnInforme = $('btnInforme');

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const hora = () => new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  const bajar = () => { $log.scrollTop = $log.scrollHeight; };
  const nivelIdx = (n) => Math.max(0, NIVELES.indexOf(n));
  const claseNivel = (n) => 'lvl-' + String(n || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  /* ---------- Burbujas ---------- */
  function burbuja(quien, texto, extra) {
    const m = el('div', 'msg ' + quien);
    m.appendChild(el('span', null, texto));
    if (extra) m.appendChild(extra);
    $log.appendChild(m);
    bajar();
    return m;
  }

  function escribiendo() {
    const t = el('div', 'typing');
    t.setAttribute('aria-label', 'Nexus está escribiendo');
    t.append(el('i'), el('i'), el('i'));
    $log.appendChild(t);
    bajar();
    return () => t.remove();
  }
  const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));

  /* ---------- Tarjeta de análisis ---------- */
  function tarjeta(a) {
    const card = el('div', 'card');

    if (a.cambios && a.cambios.length) {
      const box = el('div', 'changes');
      box.appendChild(el('span', 'changes-title', 'Qué cambió'));
      const ul = el('ul');
      a.cambios.forEach((c) => ul.appendChild(el('li', null, c)));
      box.appendChild(ul);
      card.appendChild(box);
    }

    card.appendChild(el('span', a.faltantes.length ? 'miss' : 'ok',
      a.faltantes.length ? 'Faltan: ' + a.faltantes.join(' · ') : 'Datos clave completos'));

    const unc = el('div', 'unc-row');
    unc.append(el('span', null, 'Incertidumbre'), el('span', 'pill ' + claseNivel(a.incertidumbre), a.incertidumbre));
    card.appendChild(unc);

    if (a.hipotesis.length) {
      card.appendChild(el('span', 'sub', 'Hipótesis a considerar'));
      a.hipotesis.forEach((h) => {
        const row = el('div', 'row');
        row.append(el('span', null, h.nombre), el('span', 'lvl ' + claseNivel(h.confianza), h.confianza));
        card.appendChild(row);
      });
    }

    if (a.fuentes && a.fuentes.length) card.appendChild(el('span', 'src', 'Evidencia: ' + a.fuentes.join(' · ')));
    if (a.pista) card.appendChild(el('span', 'hint', a.pista));
    card.appendChild(el('span', 'note', 'Apoyo educativo con casos simulados. No es un diagnóstico.'));
    return card;
  }

  /* ---------- Motor de reglas (modo demostración) ---------- */
  function detectarCuadro(t) {
    let mejor = null, pos = Infinity;
    D.cuadros.forEach((c) => {
      const m = t.match(c.re);
      if (m && m.index < pos) { pos = m.index; mejor = c; }
    });
    return mejor;
  }

  const PATRON_PACIENTE = /\d|años|mes(es)?\b|hombre|mujer|masculin|femenin|niñ|beb[eé]|adolescente|adulto|anciano|señor|varón|paciente/;

  function extraerPaciente(texto) {
    const m = texto.match(/(hombre|mujer|niñ[oa]|beb[eé]|adolescente|paciente|señor[a]?|var[oó]n)[^,.;]{0,25}?\d{1,3}\s*(años|meses)/i) || texto.match(/\d{1,3}\s*(años|meses)/i);
    if (!m) return 'Paciente (edad no indicada)';
    return m[0].charAt(0).toUpperCase() + m[0].slice(1);
  }

  function crearCaso(paciente, motivo, cuadro) {
    state.caso = {
      paciente, motivo, cuadro,
      hip: new Map(cuadro.hipotesis.map(([n, l]) => [n, l])),
      registrados: []
    };
    state.evolucion = [{ hora: hora(), evento: 'Inicio del caso: ' + paciente + '; ' + motivo, cambio: 'Análisis preliminar de ' + cuadro.nombre.toLowerCase() }];
  }

  const pendientes = (caso) => caso.cuadro.faltantes.filter((f) => !caso.registrados.some((r) => r.id === f.id));
  const incertidumbre = (n) => (n >= 3 ? 'Alta' : n >= 1 ? 'Media' : 'Baja');

  function analisisDeCaso(caso, cambios, pista) {
    const pend = pendientes(caso);
    const hipotesis = [...caso.hip.entries()]
      .map(([nombre, confianza]) => ({ nombre, confianza }))
      .sort((x, y) => nivelIdx(y.confianza) - nivelIdx(x.confianza));
    return {
      paciente: caso.paciente,
      motivo: caso.motivo,
      cuadro: caso.cuadro.nombre,
      registrados: caso.registrados.map((r) => r.nombre + ': ' + r.valor),
      faltantes: pend.map((f) => f.nombre),
      incertidumbre: incertidumbre(pend.length),
      hipotesis,
      fuentes: caso.cuadro.fuentes,
      cambios: cambios || [],
      pista: pista || ''
    };
  }

  function aplicar(caso, [tipo, nombre, valor]) {
    if (tipo === 'set' || tipo === 'add') caso.hip.set(nombre, valor);
    if (tipo === 'bump' && caso.hip.has(nombre)) {
      const i = Math.min(2, Math.max(0, nivelIdx(caso.hip.get(nombre)) + valor));
      caso.hip.set(nombre, NIVELES[i]);
    }
  }

  function difHip(antes, despues) {
    const out = [];
    despues.forEach((nivel, nombre) => {
      if (!antes.has(nombre)) out.push('Nueva hipótesis: ' + nombre + ' (' + nivel + ')');
      else if (antes.get(nombre) !== nivel) out.push(nombre + ': ' + antes.get(nombre) + ' → ' + nivel);
    });
    return out;
  }

  function registrarDatos(texto) {
    const caso = state.caso;
    const segmentos = texto.split(/,|;|\.\s|\s+y\s+|\s+e\s+/i).map((s) => s.trim()).filter(Boolean);
    const inicio = new Map(caso.hip);
    const registrados = [], notas = [];

    segmentos.forEach((original) => {
      const seg = original.toLowerCase();
      const f = caso.cuadro.faltantes.find((x) => x.re.test(seg) && !registrados.some((r) => r.id === x.id));
      if (!f) return;
      const antes = new Map(caso.hip);
      const efecto = f.efectos.find((e) => e.re.test(seg));
      if (efecto) { efecto.acciones.forEach((a) => aplicar(caso, a)); if (efecto.nota) notas.push(efecto.nota); }
      const valor = original.length > 70 ? original.slice(0, 70) + '…' : original;
      const valorBonito = valor.charAt(0).toUpperCase() + valor.slice(1);
      caso.registrados = caso.registrados.filter((r) => r.id !== f.id);
      caso.registrados.push({ id: f.id, nombre: f.nombre, valor: valorBonito, hora: hora() });
      registrados.push({ id: f.id, nombre: f.nombre, valor: valorBonito, cambio: difHip(antes, caso.hip).join('; ') });
    });
    if (!registrados.length) return null;
    return { registrados, notas, cambiosHip: difHip(inicio, caso.hip) };
  }

  function responderReglas(texto) {
    const t = texto.toLowerCase().trim();

    if (D.emergencia.test(t)) { state.paso = null; return { texto: D.respuestaEmergencia }; }

    const pideCaso = /(analiz|nuevo|otro).{0,12}caso|caso simulado|^caso$/.test(t);

    if (state.paso && /^(cancel|salir|olv[ií]dalo)/.test(t)) { state.paso = null; return { texto: 'Listo, cancelé el caso. ¿En qué más te ayudo?' }; }

    if (pideCaso) {
      state.paso = 'paciente'; state.intentos = 0; state.pendiente = {};
      return { texto: 'Vamos con un caso simulado. ¿Qué edad y sexo tiene el paciente? Por ejemplo: "Mujer de 58 años".' };
    }

    if (state.paso === 'paciente') {
      const pareceDato = PATRON_PACIENTE.test(t);
      if (!pareceDato) {
        const intento = D.intenciones.find((i) => i.re.test(t));
        if (intento) return { texto: intento.r + '\n\nSigamos con el caso: ¿qué edad y sexo tiene el paciente?' };
        return { texto: 'Para empezar necesito la edad y el sexo del paciente simulado, por ejemplo: "Hombre de 45 años". Si prefieres salir, escribe "cancelar".' };
      }
      state.pendiente = { paciente: texto.trim().slice(0, 80) };
      state.paso = 'sintoma';
      return { texto: 'Gracias. ¿Cuál es el síntoma principal y desde cuándo empezó?' };
    }

    if (state.paso === 'sintoma') {
      const cuadro = detectarCuadro(t);
      if (!cuadro) {
        const intento = D.intenciones.find((i) => i.re.test(t));
        if (intento) return { texto: intento.r + '\n\nSigamos con el caso: ¿cuál es el síntoma principal?' };
        state.intentos += 1;
        if (state.intentos >= 2) { state.paso = null; return { texto: 'En esta versión no reconozco ese cuadro. Puedo analizar dolor de pecho, fiebre o tos, dolor de cabeza y dolor abdominal. Escribe "analizar un caso" para intentarlo de nuevo.' }; }
        return { texto: 'No reconozco ese síntoma todavía. ¿Puedes describirlo de otra forma? Puedo analizar dolor de pecho, fiebre o tos, dolor de cabeza y dolor abdominal.' };
      }
      state.paso = null;
      crearCaso(state.pendiente.paciente, texto.trim().slice(0, 160), cuadro);
      const f0 = cuadro.faltantes[0];
      return {
        texto: 'Análisis preliminar del caso simulado (' + cuadro.nombre.toLowerCase() + '):',
        analisis: analisisDeCaso(state.caso, [], 'Escríbeme los datos que faltan y actualizo el análisis. Por ejemplo: "' + f0.ejemplo + '".')
      };
    }

    if (/informe|reporte/.test(t) && state.analisis) {
      setTimeout(abrirInforme, 300);
      return { texto: 'Abrí el informe de apoyo. Revísalo, agrega tu nota y márcalo como revisado para imprimirlo o guardarlo en PDF.' };
    }

    if (state.caso) {
      const reg = registrarDatos(texto);
      if (reg) {
        reg.registrados.forEach((r) => state.evolucion.push({ hora: hora(), evento: r.nombre + ': ' + r.valor, cambio: r.cambio || 'Sin cambios en las hipótesis' }));
        const a = analisisDeCaso(state.caso, [...reg.cambiosHip, ...reg.notas]);
        const nombres = reg.registrados.map((r) => r.nombre.toLowerCase());
        const lista = nombres.length > 1 ? nombres.slice(0, -1).join(', ') + ' y ' + nombres.at(-1) : nombres[0];
        const r = { texto: 'Registré ' + lista + '. Así queda el análisis:', analisis: a };
        if (!a.faltantes.length) r.extra = 'Ya tengo los datos clave del caso. Toca "Informe" para generar el informe de apoyo para revisión médica.';
        return r;
      }
    }

    const cuadroDirecto = PATRON_PACIENTE.test(t) && detectarCuadro(t);
    if (cuadroDirecto) {
      state.paso = null;
      crearCaso(extraerPaciente(texto), texto.trim().slice(0, 160), cuadroDirecto);
      return {
        texto: 'Análisis preliminar del caso simulado (' + cuadroDirecto.nombre.toLowerCase() + '):',
        analisis: analisisDeCaso(state.caso, [], 'Escríbeme los datos que faltan y actualizo el análisis. Por ejemplo: "' + cuadroDirecto.faltantes[0].ejemplo + '".')
      };
    }

    const hit = D.intenciones.find((i) => i.re.test(t));
    if (hit) return { texto: hit.r };

    if (state.caso) {
      const pend = pendientes(state.caso);
      if (pend.length) return { texto: 'No reconocí ese dato. Para este caso me falta: ' + pend.map((f) => f.nombre.toLowerCase()).join(', ') + '. Escríbelo, por ejemplo, así: "' + pend[0].ejemplo + '".' };
    }
    return { texto: 'En esta versión prototipo todavía no sé responder eso. Puedo explicarte el proyecto, cómo funciono o analizar contigo un caso simulado.' };
  }

  /* ---------- Modo IA ---------- */
  const textoSeguro = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const listaSegura = (v, max, n) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, n).map((x) => x.slice(0, max)) : []);

  function normalizarAnalisis(a) {
    if (!a || typeof a !== 'object') return null;
    const hipotesis = Array.isArray(a.hipotesis) ? a.hipotesis.slice(0, 5).map((h) => ({
      nombre: textoSeguro(h && h.nombre, 80),
      confianza: NIVELES.includes(h && h.confianza) ? h.confianza : 'Media'
    })).filter((h) => h.nombre) : [];
    return {
      paciente: textoSeguro(a.paciente, 80) || (state.caso && state.caso.paciente) || 'Caso simulado',
      motivo: textoSeguro(a.motivo, 160) || (state.caso && state.caso.motivo) || '',
      cuadro: textoSeguro(a.cuadro, 60),
      registrados: listaSegura(a.registrados, 120, 12),
      faltantes: listaSegura(a.faltantes, 80, 8),
      incertidumbre: NIVELES.includes(a.incertidumbre) ? a.incertidumbre : 'Media',
      hipotesis,
      fuentes: listaSegura(a.fuentes, 120, 5),
      cambios: listaSegura(a.cambios, 160, 6),
      pista: ''
    };
  }

  function mismoPaciente(a, b) {
    const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
    const edad = (x) => (String(x || '').match(/\d+/) || [''])[0];
    if (edad(a) && edad(a) === edad(b)) return true;
    return norm(a) === norm(b);
  }

  async function responderIA() {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), C.timeoutMs || 25000);
    try {
      const res = await fetch(C.apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensajes: state.historial.slice(-(C.maxHistorial || 12)) }),
        signal: ctrl.signal
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const texto = textoSeguro(data.texto, 1500);
      if (!texto) throw new Error('Respuesta vacía');
      const analisis = normalizarAnalisis(data.analisis);
      if (analisis) {
        if (!state.caso || !mismoPaciente(analisis.paciente, state.caso.paciente)) {
          state.caso = { paciente: analisis.paciente, motivo: analisis.motivo, ia: true };
          state.evolucion = [{ hora: hora(), evento: 'Inicio del caso: ' + analisis.paciente + (analisis.motivo ? '; ' + analisis.motivo : ''), cambio: 'Análisis preliminar' }];
        } else {
          const ultimo = state.historial.filter((m) => m.role === 'user').slice(-1)[0];
          const ev = ultimo ? ultimo.content.slice(0, 90) : 'Dato nuevo';
          state.evolucion.push({ hora: hora(), evento: ev.charAt(0).toUpperCase() + ev.slice(1), cambio: analisis.cambios.join('; ') || 'Análisis actualizado' });
        }
      }
      return { texto, analisis };
    } finally {
      clearTimeout(timer);
    }
  }

  async function verificarIA() {
    if (!C.apiUrl) { ponerModo(false); return; }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(C.apiUrl, { method: 'GET', signal: ctrl.signal });
      const data = await res.json();
      ponerModo(!!(res.ok && data && data.ok));
    } catch (e) {
      ponerModo(false);
    } finally {
      clearTimeout(timer);
    }
  }

  function ponerModo(ia) {
    state.modoIA = ia;
    $modo.textContent = ia ? 'IA conectada' : 'Respuestas de demostración';
    $modo.classList.toggle('ia', ia);
    const st4 = $('st4');
    if (st4) { st4.textContent = ia ? 'Activa' : 'Lista para activar'; st4.className = 'st ' + (ia ? 'ok' : 'cur'); }
  }

  /* ---------- Enviar ---------- */
  async function enviar(texto) {
    texto = (texto || '').trim().slice(0, 600);
    if (!texto || state.ocupado) return;
    state.ocupado = true;
    burbuja('user', texto);
    $input.value = '';
    state.historial.push({ role: 'user', content: texto });

    const conv = state.conv;
    const quitar = escribiendo();
    let r;
    const inicio = Date.now();
    if (state.modoIA && !state.paso && !D.emergencia.test(texto.toLowerCase())) {
      try {
        r = await responderIA();
      } catch (e) {
        ponerModo(false);
        r = responderReglas(texto);
        if (!state.avisoRespaldo) { state.avisoRespaldo = true; r.extra = (r.extra ? r.extra + '\n\n' : '') + 'No pude conectar con la IA, así que respondo en modo demostración.'; }
      }
    } else {
      r = responderReglas(texto);
    }
    const espera = 500 + Math.min(texto.length * 8, 700) - (Date.now() - inicio);
    if (espera > 0) await pausa(espera);
    quitar();
    if (conv !== state.conv) return;   // el usuario reinició mientras esperaba

    if (r.analisis) { state.analisis = r.analisis; $btnInforme.disabled = false; }
    burbuja('bot', r.texto, r.analisis ? tarjeta(r.analisis) : null);
    state.historial.push({ role: 'assistant', content: JSON.stringify({ texto: r.texto, analisis: r.analisis || null }) });

    if (r.extra) { const q = escribiendo(); await pausa(450); q(); burbuja('bot', r.extra); }
    state.ocupado = false;
    if (window.matchMedia('(hover: hover)').matches) $input.focus({ preventScroll: true });
  }

  function reiniciar() {
    Object.assign(state, { paso: null, pendiente: {}, intentos: 0, caso: null, analisis: null, evolucion: [], historial: [], ocupado: false, conv: state.conv + 1 });
    $log.innerHTML = '';
    $btnInforme.disabled = true;
    burbuja('bot', D.saludo);
  }

  /* ---------- Informe de apoyo (revisión médica) ---------- */
  const $inf = $('informe');

  function lista(items, vacio) {
    if (!items || !items.length) return el('p', 'muted', vacio);
    const ul = el('ul');
    items.forEach((i) => ul.appendChild(el('li', null, i)));
    return ul;
  }

  function seccion(titulo, nodo) {
    const s = el('section', 'rep-sec');
    s.appendChild(el('h4', null, titulo));
    s.appendChild(nodo);
    return s;
  }

  function abrirInforme() {
    const a = state.analisis;
    if (!a) {
      burbuja('bot', 'Primero analicemos un caso simulado. Escribe "analizar un caso" para empezar.');
      return;
    }
    const cuerpo = $('repBody');
    cuerpo.innerHTML = '';
    $('repFecha').textContent = new Date().toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' });
    $('repModo').textContent = state.modoIA ? 'Generado con IA' : 'Generado en modo demostración';

    const datos = el('dl', 'rep-dl');
    [['Paciente (simulado)', a.paciente], ['Motivo de consulta', a.motivo], ['Cuadro', a.cuadro || '—']].forEach(([k, v]) => {
      datos.append(el('dt', null, k), el('dd', null, v || '—'));
    });
    cuerpo.appendChild(seccion('Resumen del caso', datos));
    cuerpo.appendChild(seccion('Datos registrados', lista(a.registrados, 'Aún no se registran datos adicionales.')));
    cuerpo.appendChild(seccion('Datos faltantes', lista(a.faltantes, 'Sin datos clave pendientes.')));

    const hip = el('table', 'rep-table');
    const thead = el('thead'); const trh = el('tr');
    trh.append(el('th', null, 'Hipótesis'), el('th', null, 'Confianza'));
    thead.appendChild(trh); hip.appendChild(thead);
    const tb = el('tbody');
    a.hipotesis.forEach((h) => { const tr = el('tr'); tr.append(el('td', null, h.nombre), el('td', null, h.confianza)); tb.appendChild(tr); });
    hip.appendChild(tb);
    const hipBox = el('div');
    hipBox.appendChild(el('p', null, 'Incertidumbre del análisis: ' + a.incertidumbre));
    if (a.hipotesis.length) hipBox.appendChild(hip);
    cuerpo.appendChild(seccion('Análisis', hipBox));
    cuerpo.appendChild(seccion('Evidencia consultada', lista(a.fuentes, 'Sin fuentes registradas.')));

    const evo = el('ol', 'rep-evo');
    state.evolucion.forEach((e) => {
      const li = el('li');
      li.append(el('span', 'rep-time', e.hora), el('span', null, e.evento));
      if (e.cambio) li.appendChild(el('span', 'rep-change', e.cambio));
      evo.appendChild(li);
    });
    cuerpo.appendChild(seccion('Análisis evolutivo', evo));

    $('repRevisado').checked = false;
    actualizarEstadoInforme();
    if ($inf.showModal) $inf.showModal(); else $inf.setAttribute('open', '');
  }

  function actualizarEstadoInforme() {
    const ok = $('repRevisado').checked && $('repMedico').value.trim().length > 2;
    const est = $('repEstado');
    est.textContent = ok ? 'Revisado y aprobado por el médico' : 'Borrador · pendiente de revisión médica';
    est.classList.toggle('ok', ok);
  }

  function textoInforme() {
    const a = state.analisis;
    const L = [];
    L.push('MEDNEXUS · Informe de apoyo (caso simulado)');
    L.push($('repFecha').textContent + ' · ' + $('repModo').textContent);
    L.push('Estado: ' + $('repEstado').textContent, '');
    L.push('Paciente (simulado): ' + a.paciente, 'Motivo: ' + a.motivo, 'Cuadro: ' + (a.cuadro || '—'), '');
    L.push('Datos registrados: ' + (a.registrados.join('; ') || 'ninguno'));
    L.push('Datos faltantes: ' + (a.faltantes.join('; ') || 'ninguno'));
    L.push('Incertidumbre: ' + a.incertidumbre);
    L.push('Hipótesis: ' + a.hipotesis.map((h) => h.nombre + ' (' + h.confianza + ')').join('; '));
    L.push('Evidencia: ' + (a.fuentes.join('; ') || '—'), '');
    L.push('Evolución:');
    state.evolucion.forEach((e) => L.push('- ' + e.hora + ' ' + e.evento + (e.cambio ? ' → ' + e.cambio : '')));
    L.push('', 'Médico revisor: ' + ($('repMedico').value.trim() || '—'));
    L.push('Nota del médico: ' + ($('repNota').value.trim() || '—'));
    L.push('', 'Apoyo educativo. No sustituye el juicio clínico.');
    return L.join('\n');
  }

  async function copiarInforme(btn) {
    const txt = textoInforme();
    try { await navigator.clipboard.writeText(txt); }
    catch (e) {
      const ta = el('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (_) { /* sin portapapeles */ }
      ta.remove();
    }
    const prev = btn.textContent; btn.textContent = 'Copiado'; setTimeout(() => { btn.textContent = prev; }, 1500);
  }

  /* ---------- Dictado por voz ---------- */
  function configurarVoz() {
    const btn = $('mic');
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { btn.hidden = true; return; }
    const rec = new SR();
    rec.lang = 'es-MX'; rec.interimResults = true; rec.continuous = false;
    let activo = false;
    rec.onresult = (ev) => { $input.value = Array.from(ev.results).map((r) => r[0].transcript).join(' '); };
    rec.onend = () => { activo = false; btn.classList.remove('rec'); btn.setAttribute('aria-pressed', 'false'); };
    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') burbuja('bot', 'No tengo permiso para usar el micrófono. Actívalo en tu navegador o escribe tu mensaje.');
    };
    btn.addEventListener('click', () => {
      if (activo) { rec.stop(); return; }
      try { rec.start(); activo = true; btn.classList.add('rec'); btn.setAttribute('aria-pressed', 'true'); } catch (e) { /* ya activo */ }
    });
  }

  /* ---------- Arranque ---------- */
  const flecha = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00C2F4" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  D.sugerencias.forEach((s) => {
    const b = el('button');
    b.type = 'button';
    b.innerHTML = '<span></span>' + flecha;
    b.firstChild.textContent = s;
    b.addEventListener('click', () => {
      if (window.matchMedia('(max-width: 900px)').matches) $('chat').scrollIntoView({ behavior: 'smooth', block: 'start' });
      enviar(s);
    });
    $suggest.appendChild(b);
  });

  document.querySelectorAll('[data-version]').forEach((n) => { n.textContent = C.etiquetaVersion || 'Prototipo'; });

  $form.addEventListener('submit', (e) => { e.preventDefault(); enviar($input.value); });
  $('reset').addEventListener('click', reiniciar);
  $btnInforme.addEventListener('click', abrirInforme);

  document.querySelectorAll('[data-soon]').forEach((b) => b.addEventListener('click', async () => {
    if (state.ocupado) return;
    state.ocupado = true;
    const q = escribiendo(); await pausa(450); q();
    burbuja('bot', '"' + b.dataset.soon + '" estará disponible en una próxima versión. Por ahora puedes escribirme los resultados, por ejemplo: "troponina negativa".');
    state.ocupado = false;
  }));

  $('repRevisado').addEventListener('change', actualizarEstadoInforme);
  $('repMedico').addEventListener('input', actualizarEstadoInforme);
  $('repImprimir').addEventListener('click', () => window.print());
  $('repCopiar').addEventListener('click', (e) => copiarInforme(e.currentTarget));
  $('repCerrar').addEventListener('click', () => ($inf.close ? $inf.close() : $inf.removeAttribute('open')));

  const bar = $('protoBar');
  $('closeBar').addEventListener('click', () => bar.remove());

  const dlg = $('about');
  $('openAbout').addEventListener('click', () => { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });
  $('closeAbout').addEventListener('click', () => (dlg.close ? dlg.close() : dlg.removeAttribute('open')));

  configurarVoz();
  reiniciar();
  verificarIA();
})();
