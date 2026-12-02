/*
 * MEDNEXUS · Configuración del sitio
 * ------------------------------------------------------------
 * apiUrl: dirección de la función en la nube que conecta a Nexus con la IA.
 *   - Vacío ('')  → Nexus funciona en modo demostración (respuestas programadas).
 *   - Con URL     → Nexus usa la IA real y, si falla, regresa solo al modo demostración.
 *   Ejemplo: 'https://abcdefghijkl.supabase.co/functions/v1/nexus'
 *
 * NUNCA pongas aquí la clave (API key) del proveedor de IA:
 * este archivo es público. La clave vive únicamente en el servidor.
 */
window.NEXUS_CONFIG = {
  apiUrl: '',
  version: '1.0',
  etiquetaVersion: 'Prototipo v1.0',
  timeoutMs: 25000,      // tiempo máximo de espera de la IA
  maxHistorial: 12       // mensajes recientes que se envían como contexto
};
