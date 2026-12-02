/*
 * MEDNEXUS · Base de conocimiento de Nexus (modo demostración)
 * ------------------------------------------------------------
 * Este archivo se puede editar sin tocar la lógica del chat.
 *
 * CUADROS: casos clínicos simulados que Nexus reconoce.
 *   - re:         palabras que activan el cuadro (expresión regular).
 *   - hipotesis:  [nombre, confianza inicial]  (Baja | Media | Alta).
 *   - faltantes:  datos clave que Nexus pide. Cada uno tiene:
 *       re        → palabras que indican que el usuario está dando ese dato,
 *       ejemplo   → cómo escribirlo,
 *       efectos   → reglas que cambian las hipótesis según el valor (la primera que coincide gana):
 *                   ['set', 'Hipótesis', 'Alta']   fija la confianza
 *                   ['bump', 'Hipótesis', +1 / -1] sube o baja un nivel
 *                   ['add', 'Hipótesis', 'Media']  agrega una hipótesis nueva
 *                   nota → explicación que Nexus muestra al usuario.
 *
 * Contenido con fines EDUCATIVOS sobre casos SIMULADOS. No es una guía clínica.
 */
window.NEXUS_DATA = {

  saludo: 'Hola, soy Nexus, el asistente de MEDNEXUS. Puedo explicarte el proyecto o analizar contigo un caso clínico simulado. ¿Por dónde empezamos?',

  sugerencias: [
    'Analizar un caso simulado',
    '¿Qué es MEDNEXUS?',
    '¿Cómo funciona?',
    '¿Reemplaza al médico?'
  ],

  emergencia: /\b(911|urgencia|emergencia)\b|no puedo respirar|me estoy muriendo|me desmay|dolor insoportable|suicid|me quiero morir/,

  respuestaEmergencia: 'Si se trata de una emergencia real, llama de inmediato al 911 o acude al servicio de urgencias más cercano. Nexus solo trabaja con casos simulados con fines educativos y no puede atender emergencias.',

  intenciones: [
    { re: /reempla|sustitu|decide|diagn[oó]stic|receta|medicamento|dosis|tratamiento/, r: 'No. Nexus es una herramienta de apoyo: organiza la información, señala lo que falta y explica su razonamiento, pero no diagnostica ni receta. La decisión clínica siempre es del médico.' },
    { re: /prototipo|versi[oó]n|avance|etapa|demo/, r: 'Esta es la versión prototipo de MEDNEXUS. Ya puedo analizar casos simulados, detectar datos faltantes, actualizar el análisis cuando me das datos nuevos y generar un informe para revisión médica. La conexión con un modelo de IA ya está programada y se activa en cuanto el equipo configure su clave.' },
    { re: /funciona|pasos|proceso|c[oó]mo (te )?uso|c[oó]mo empiezo|instrucciones|ayuda/, r: '1. Describe un caso simulado: edad, sexo y síntoma principal.\n2. Te digo qué datos faltan, qué tan seguro estoy y qué hipótesis considero, con su evidencia.\n3. Escríbeme los datos que faltan (por ejemplo: "troponina negativa") y actualizo el análisis.\n4. Toca "Informe" para generar un informe de apoyo que el médico revisa y aprueba.' },
    { re: /qu[eé] casos|qu[eé] (s[ií]ntomas|cuadros)|qu[eé] puedes analizar|qu[eé] sabes/, r: 'En esta versión reconozco cuatro cuadros simulados: dolor torácico, síntomas respiratorios (fiebre o tos), dolor de cabeza y dolor abdominal. Escribe "analizar un caso" para empezar.' },
    { re: /privacidad|datos personales|guardas|almacen|confidencial/, r: 'No guardo nada: no hay registro ni base de datos, y la conversación se borra al recargar la página. Aun así, usa solo casos simulados y no escribas nombres ni datos reales de pacientes.' },
    { re: /evoluti|seguimiento|actualiza/, r: 'El análisis evolutivo funciona así: cada vez que me das un dato nuevo del caso, lo registro con la hora, recalculo la incertidumbre y te digo qué hipótesis cambiaron y por qué. Todo queda en el informe.' },
    { re: /informe|reporte|imprimir|pdf/, r: 'Cuando tengamos un caso analizado, toca el botón "Informe" arriba del chat. Genero un informe de apoyo con el resumen, los datos registrados y faltantes, las hipótesis, la evidencia y la evolución del caso. Queda como borrador hasta que el médico lo revisa y lo aprueba.' },
    { re: /hip[oó]tesis/, r: 'La hipótesis del proyecto: si un sistema de IA identifica datos faltantes, detecta incertidumbre y da explicaciones basadas en evidencia, mejorará la organización y calidad del análisis de casos clínicos simulados.' },
    { re: /objetivo/, r: 'El objetivo general es evaluar el potencial de un sistema inteligente para apoyar el análisis de casos clínicos simulados.' },
    { re: /metodolog|variable|medir|eval[uú]a/, r: 'La investigación compara el análisis de casos simulados de complejidad similar, con la misma información inicial y el mismo tiempo. Se mide la completitud del análisis, las omisiones detectadas y la utilidad percibida por profesionales de la salud.' },
    { re: /pregunta de investigaci/, r: 'La pregunta de investigación es: ¿cómo influye un sistema de IA que detecta información faltante y genera explicaciones basadas en evidencia en la calidad del análisis de casos clínicos simulados?' },
    { re: /equipo|autor|integrantes|asesor|qui[eé]n(es)? (lo )?(hizo|hicieron|cre[oó]|crearon|desarroll|program)/, r: 'El proyecto es de Christian Iván Ortega Juárez y Leonardo Moreno Toxqui, con Alex Gael Dionicio Altamirano como asesor técnico. La asesora del proyecto es Azalia Amaranta Guzmán Rodríguez.' },
    { re: /qu[eé] es (mednexus|nexus|esto|este proyecto|este sitio)|mednexus|proyecto|qui[eé]n eres|de qu[eé] trata|^nexus/, r: 'MEDNEXUS es un proyecto de investigación de Expociencias (Medicina y Salud). Yo, Nexus, soy su asistente: apoyo el análisis de casos clínicos simulados identificando información faltante, reconociendo mi incertidumbre y explicando con evidencia.' },
    { re: /noticia|novedad|fuente|evidencia|bibliograf/, r: 'Me apoyo en guías clínicas y escalas reconocidas, que cito en cada análisis. En la sección "Novedades en salud digital" de esta página hay noticias e investigaciones sobre IA aplicada a la salud en México.' },
    { re: /^(h?o+l+a+s?|buen[oa]s|hey|qu[eé] (tal|onda|hay)|saludos|hi\b|hello)/, r: '¡Hola! ¿Quieres que analicemos un caso simulado o prefieres que te explique cómo funciono?' },
    { re: /gracias|excelente|genial|perfecto/, r: 'Con gusto. Si quieres, podemos analizar otro caso simulado o generar el informe del caso actual.' },
    { re: /adi[oó]s|hasta luego|bye/, r: '¡Hasta luego! Recuerda que en una emergencia real debes llamar al 911.' }
  ],

  cuadros: [
    {
      id: 'toracico',
      nombre: 'Dolor torácico',
      re: /pecho|tor[aá]c|coraz[oó]n|opresi|angina/,
      hipotesis: [['Síndrome coronario agudo', 'Media'], ['Tromboembolia pulmonar', 'Baja'], ['Reflujo gastroesofágico', 'Baja']],
      fuentes: ['Guía ESC 2023 de síndromes coronarios agudos', 'Escala HEART para dolor torácico'],
      faltantes: [
        { id: 'ecg', nombre: 'Electrocardiograma', re: /ecg|electro/, ejemplo: 'ECG con elevación del ST',
          efectos: [
            { re: /normal|sin (cambios|alteraci)/, acciones: [], nota: 'Un ECG normal no descarta por sí solo un síndrome coronario agudo.' },
            { re: /elevaci|desnivel|\bst\b|anormal|alterad|isquem|onda q/, acciones: [['set', 'Síndrome coronario agudo', 'Alta']], nota: 'Las alteraciones del ECG sugieren isquemia.' }
          ] },
        { id: 'troponina', nombre: 'Troponina', re: /tropon/, ejemplo: 'troponina negativa',
          efectos: [
            { re: /negativ|normal|baja/, acciones: [['bump', 'Reflujo gastroesofágico', 1]], nota: 'Una sola troponina negativa no descarta un síndrome coronario agudo, sobre todo en las primeras horas; se recomienda repetirla (troponina seriada).' },
            { re: /positiv|elevad|alta|aument/, acciones: [['set', 'Síndrome coronario agudo', 'Alta']], nota: 'Una troponina elevada indica daño miocárdico.' }
          ] },
        { id: 'riesgo', nombre: 'Factores de riesgo cardiovascular', re: /fuma|tabaq|diabet|colesterol|obes|antecedente|factores? de riesgo|hipertens/, ejemplo: 'fuma y es diabético',
          efectos: [
            { re: /\bno\b|ning[uú]n|sin /, acciones: [], nota: 'Sin factores de riesgo adicionales.' },
            { re: /./, acciones: [['bump', 'Síndrome coronario agudo', 1]], nota: 'Los factores de riesgo aumentan la probabilidad de origen cardiaco.' }
          ] }
      ]
    },
    {
      id: 'respiratorio',
      nombre: 'Síntomas respiratorios',
      re: /fiebre|tos|garganta|flema|gripa|gripe|resfr/,
      hipotesis: [['Infección respiratoria alta', 'Media'], ['Neumonía adquirida en la comunidad', 'Baja']],
      fuentes: ['Guías de práctica clínica de infecciones respiratorias', 'Escala CURB-65 de gravedad de neumonía'],
      faltantes: [
        { id: 'sat', nombre: 'Saturación de oxígeno', re: /satura|spo2|ox[ií]geno/, ejemplo: 'saturación de 91%',
          efectos: [
            { re: /\b(8\d|9[0-3])\b|baja/, acciones: [['set', 'Neumonía adquirida en la comunidad', 'Alta']], nota: 'Una saturación baja es un dato de gravedad.' },
            { re: /\b(9[4-9]|100)\b|normal/, acciones: [['bump', 'Infección respiratoria alta', 1]], nota: 'Saturación normal.' }
          ] },
        { id: 'fr', nombre: 'Frecuencia respiratoria', re: /frecuencia respiratoria|respiraciones|\bfr\b|taquipn/, ejemplo: 'frecuencia respiratoria de 26',
          efectos: [
            { re: /taquipn|elevad|alta|\b(2[2-9]|[3-5]\d)\b/, acciones: [['bump', 'Neumonía adquirida en la comunidad', 1]], nota: 'La respiración acelerada apoya una afección pulmonar.' },
            { re: /normal|\b(1[2-9]|20)\b/, acciones: [], nota: 'Frecuencia respiratoria normal.' }
          ] },
        { id: 'auscultacion', nombre: 'Auscultación pulmonar', re: /auscult|pulmon|estertor|crepit/, ejemplo: 'crepitantes en la base derecha',
          efectos: [
            { re: /normal|limpi|sin agregados/, acciones: [['set', 'Neumonía adquirida en la comunidad', 'Baja'], ['set', 'Infección respiratoria alta', 'Alta']], nota: 'Una auscultación normal hace menos probable la neumonía.' },
            { re: /crepit|estertor|soplo|disminu/, acciones: [['set', 'Neumonía adquirida en la comunidad', 'Alta']], nota: 'Los ruidos agregados sugieren afección del pulmón.' }
          ] }
      ]
    },
    {
      id: 'cefalea',
      nombre: 'Dolor de cabeza',
      re: /cabeza|cefalea|migra/,
      hipotesis: [['Cefalea tensional', 'Media'], ['Migraña', 'Baja']],
      fuentes: ['Clasificación Internacional de Cefaleas (ICHD-3)', 'Criterios SNOOP de alarma en cefalea'],
      faltantes: [
        { id: 'alarma', nombre: 'Signos de alarma neurológicos', re: /alarma|rigidez|confus|debilidad|d[eé]bil|visi[oó]n|convuls|neurol|fiebre/, ejemplo: 'sin signos de alarma',
          efectos: [
            { re: /\bno\b|ning[uú]n|sin /, acciones: [], nota: 'Sin signos de alarma neurológicos en la exploración.' },
            { re: /./, acciones: [['add', 'Cefalea secundaria (valoración urgente)', 'Alta']], nota: 'Un signo de alarma requiere valoración médica inmediata.' }
          ] },
        { id: 'presion', nombre: 'Presión arterial', re: /presi[oó]n|\bta\b|\bpa\b|\d{2,3}\s*\/\s*\d{2,3}/, ejemplo: 'presión de 120/80',
          efectos: [
            { re: /(1[89]\d|2\d\d)\s*\/|alta|elevad/, acciones: [['add', 'Crisis hipertensiva', 'Media']], nota: 'La presión elevada puede explicar la cefalea.' },
            { re: /normal|\b1[0-3]\d\s*\/|controlad/, acciones: [], nota: 'Presión arterial normal.' }
          ] },
        { id: 'inicio', nombre: 'Forma de inicio (súbito o gradual)', re: /s[uú]bit|repentin|gradual|progresiv|poco a poco|inicio|empez[oó]/, ejemplo: 'inicio gradual',
          efectos: [
            { re: /s[uú]bit|repentin|trueno|explosiv/, acciones: [['add', 'Hemorragia subaracnoidea', 'Alta'], ['bump', 'Cefalea tensional', -1], ['bump', 'Migraña', -1]], nota: 'Un inicio súbito e intenso (en trueno) es un dato de alarma: requiere valoración médica urgente.' },
            { re: /gradual|progresiv|poco a poco/, acciones: [['bump', 'Cefalea tensional', 1]], nota: 'El inicio gradual es más propio de cefaleas primarias.' }
          ] }
      ]
    },
    {
      id: 'abdominal',
      nombre: 'Dolor abdominal',
      re: /est[oó]mago|abdom|panza|v[oó]mit|diarrea|n[aá]usea/,
      hipotesis: [['Gastroenteritis aguda', 'Media'], ['Apendicitis aguda', 'Baja']],
      fuentes: ['Guías de práctica clínica de dolor abdominal agudo', 'Escala de Alvarado para apendicitis'],
      faltantes: [
        { id: 'localizacion', nombre: 'Localización exacta del dolor', re: /localiz|derech|izquierd|fosa|ombligo|epigastr|difus|generaliz|todo el abdomen|lado|boca del est/, ejemplo: 'dolor en la fosa iliaca derecha',
          efectos: [
            { re: /derech|fosa iliaca|\bfid\b/, acciones: [['bump', 'Apendicitis aguda', 1]], nota: 'El dolor en el cuadrante inferior derecho orienta a apendicitis.' },
            { re: /difus|generaliz|todo/, acciones: [['bump', 'Gastroenteritis aguda', 1]], nota: 'El dolor difuso es más propio de gastroenteritis.' },
            { re: /epigastr|boca del est/, acciones: [['add', 'Gastritis', 'Media']], nota: 'El dolor en la boca del estómago orienta a gastritis.' }
          ] },
        { id: 'temperatura', nombre: 'Temperatura', re: /temperatura|fiebre|febril|afebril|\b3[5-9](\.\d)?\b/, ejemplo: 'temperatura de 38.5',
          efectos: [
            { re: /afebril|sin fiebre|\bno\b|normal|\b3[5-7](\.\d)?\b/, acciones: [], nota: 'Sin fiebre.' },
            { re: /fiebre|febril|\b3[89](\.\d)?\b/, acciones: [['bump', 'Apendicitis aguda', 1]], nota: 'La fiebre apoya un proceso inflamatorio.' }
          ] },
        { id: 'exploracion', nombre: 'Exploración abdominal', re: /exploraci|rebote|blumberg|rigid|defensa|blando|depresible|palpa/, ejemplo: 'rebote positivo',
          efectos: [
            { re: /rebote|blumberg|rigid|defensa/, acciones: [['set', 'Apendicitis aguda', 'Alta']], nota: 'Los signos de irritación peritoneal requieren valoración quirúrgica.' },
            { re: /blando|depresible|normal|sin dolor/, acciones: [['bump', 'Apendicitis aguda', -1]], nota: 'Un abdomen blando hace menos probable la apendicitis.' }
          ] }
      ]
    }
  ]
};
