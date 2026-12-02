# MEDNEXUS · Asistente Nexus

Prototipo de un asistente inteligente de apoyo al razonamiento clínico con **casos simulados**. Nexus detecta la información que falta, reconoce su incertidumbre, explica sus hipótesis con evidencia, actualiza el análisis con cada dato nuevo y genera un informe que el médico revisa y aprueba.

**Sitio:** https://mednexus-expo.github.io/mednexus/

Proyecto de Expociencias · Categoría SM — Medicina y Salud.
Equipo: Christian Iván Ortega Juárez y Leonardo Moreno Toxqui · Asesor técnico: Alex Gael Dionicio Altamirano.
Asesora: Azalia Amaranta Guzmán Rodríguez.

> Uso educativo con casos simulados. Nexus no diagnostica, no receta y no sustituye al médico.

---

## Funciones

| Función | Descripción |
| --- | --- |
| Chat sin registro | Se abre al entrar; no pide cuenta ni guarda conversaciones. |
| Análisis de caso simulado | Con el botón o escribiendo directamente (p. ej. "Hombre de 60 años con dolor de pecho"); propone hipótesis con su nivel de confianza. |
| Detección de omisiones | Lista los datos clave que faltan y el nivel de incertidumbre. |
| Inteligencia científica | Cada análisis cita la guía o escala clínica en que se apoya. |
| Análisis evolutivo | Al escribir un dato nuevo (p. ej. "troponina negativa") el análisis se actualiza y muestra qué cambió. |
| Informe de apoyo | Resumen, datos, hipótesis, evidencia y evolución; el médico agrega su nota, lo aprueba y lo imprime o guarda en PDF. |
| Dictado por voz | Botón de micrófono (Chrome, Edge y Safari recientes). |
| Aviso de emergencia | Ante "emergencia" o "911" indica llamar al 911. |
| IA conectable | Funciona en modo demostración; con OpenAI configurado responde cualquier caso. Si la IA falla, vuelve sola al modo demostración. |

## Estructura

```
mednexus/
├── index.html                          página principal
├── css/styles.css                      estilos (paleta del cartel MEDNEXUS)
├── js/config.js                        configuración (dirección del servidor de IA)
├── js/nexus-data.js                    base de conocimiento del modo demostración
├── js/app.js                           lógica del chat, informe y voz
├── assets/favicon.svg                  ícono de Nexus
├── assets/og.png                       imagen de vista previa al compartir el enlace
├── assets/qr-mednexus.png              código QR del sitio
├── assets/fonts/                       tipografías (licencia SIL OFL)
├── supabase/functions/nexus/index.ts   servidor que conecta con OpenAI
└── README.md
```

---

## 1. Publicar el sitio en GitHub Pages (gratis)

1. Crea una cuenta en **github.com** con el usuario **`mednexus-expo`** (el QR ya apunta a ese usuario).
2. Crea un repositorio **público** llamado **`mednexus`**.
3. En el repositorio toca **Add file → Upload files** y arrastra **todo el contenido** de esta carpeta (los archivos y carpetas de adentro, no la carpeta). Toca **Commit changes**.
4. Ve a **Settings → Pages**. En *Build and deployment* elige **Deploy from a branch**, rama **main**, carpeta **/ (root)** y guarda.
5. En uno o dos minutos el sitio queda en **https://mednexus-expo.github.io/mednexus/** y el QR empieza a funcionar.

> Si el usuario `mednexus-expo` ya estuviera ocupado, usa otro y hay que regenerar el QR y cambiar la dirección en `index.html` (etiquetas `og:url`, `og:image` y `canonical`).

## 2. Activar la IA con OpenAI

El sitio **ya funciona sin IA** (modo demostración). Para conectarlo a OpenAI:

### a) Cuenta y saldo en OpenAI
1. Entra a **platform.openai.com** y crea una cuenta (es distinta de la suscripción de ChatGPT Plus).
2. Ve a **Settings → Billing**, toca **Add payment details** y registra la tarjeta.
3. Compra créditos: el mínimo es **5 USD** (sugerido 5–10 USD para la exposición).
4. Desactiva **Auto‑reload** (recarga automática) para que nunca se cobre más de lo que cargaste.
5. Opcional: en **Settings → Limits** pon un límite de gasto mensual.

### b) Crear la clave (API key)
1. Ve a **platform.openai.com/api-keys** → **Create new secret key**. Nómbrala `mednexus`.
2. Cópiala en ese momento (empieza con `sk-`); OpenAI no la vuelve a mostrar.
3. **Nunca** la pegues en este repositorio ni la mandes por chat: si se publica, cualquiera puede gastar el saldo.

### c) Crear el servidor en Supabase (gratis)
1. Crea una cuenta en **supabase.com** (de preferencia con el mismo correo de la cuenta del proyecto) y un proyecto nuevo.
2. Ve a **Edge Functions → Deploy a new function → Via Editor**. Nómbrala **`nexus`**, borra el ejemplo, pega todo el contenido de `supabase/functions/nexus/index.ts` y despliega.
3. Abre la función y **desactiva la verificación JWT** (Verify JWT / Enforce JWT verification). El sitio es público y no usa inicio de sesión; sin este paso el chat recibe error 401.
4. En **Edge Functions → Secrets** agrega:

| Nombre | Valor |
| --- | --- |
| `NEXUS_API_KEY` | la clave de OpenAI (`sk-…`) |
| `NEXUS_PROVIDER` | `openai` |
| `NEXUS_ALLOWED_ORIGINS` | `https://mednexus-expo.github.io` |
| `NEXUS_MODEL` | opcional; por defecto `gpt-6-luna` |
| `NEXUS_RATE_LIMIT` | opcional; mensajes por persona cada 10 min (30 por defecto) |

5. Copia la URL de la función (por ejemplo `https://abcd1234.supabase.co/functions/v1/nexus`).

### d) Conectar el sitio
En GitHub abre `js/config.js`, toca el lápiz (editar), pega la URL en `apiUrl` y guarda:

```js
apiUrl: 'https://abcd1234.supabase.co/functions/v1/nexus',
```

En uno o dos minutos, el chat mostrará **"IA conectada"** en lugar de "Respuestas de demostración".

### e) Probar
Abre el sitio, escribe "Hombre de 60 años con dolor de pecho" y revisa que responda con análisis. Si algo falla, el chat sigue en modo demostración; en Supabase → la función `nexus` → **Logs** se ve el error (401 = falta desactivar JWT; `openai 401` = clave incorrecta; `openai 429` = sin saldo).

### Costo aproximado
El modelo `gpt-6-luna` cuesta 0.10 USD por millón de tokens de entrada y 0.50 USD por millón de salida. Un mensaje de Nexus usa del orden de 2,000 tokens de entrada y 500 de salida, así que **5 USD alcanzan para varios miles de mensajes**. El límite por persona de la función evita gastos inesperados.

### Seguridad incluida en la función
- La clave vive solo en el servidor.
- Solo acepta peticiones del dominio del sitio.
- Límite de mensajes por persona.
- No guarda ni registra el contenido de las conversaciones.
- Instrucciones fijas para Nexus: pedir datos faltantes, indicar incertidumbre, citar evidencia, no diagnosticar ni recetar y remitir al 911 en emergencias.
- Si OpenAI rechaza un parámetro, la función reintenta con opciones más simples.

## 3. Editar lo que sabe Nexus en modo demostración

Todo está en `js/nexus-data.js`, comentado: sugerencias de inicio, preguntas frecuentes y cuadros clínicos simulados con sus datos clave y reglas.

## Probar en tu computadora

Abre `index.html` con doble clic, o con un servidor local para probar el micrófono y la IA:

```
python -m http.server 8000
```

y entra a `http://localhost:8000`.

---

Uso educativo. El contenido clínico es ilustrativo y debe revisarse con profesionales de la salud antes de usarse en una evaluación formal. Tipografías Barlow Semi Condensed y Roboto bajo licencia SIL Open Font License (ver `assets/fonts`).
