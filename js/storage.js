/* Almacenamiento local y carga de JSON. Nunca guarda tokens ni contraseñas. */
const DBDStorage = (() => {
  const KEY = 'dbd-prestige-showcase:collection:v1';

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      console.warn('[DBD] No se pudo leer localStorage:', err.message);
      return null;
    }
  }

  function write(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (err) {
      console.warn('[DBD] No se pudo escribir localStorage:', err.message);
      return false;
    }
  }

  function clear() {
    try { localStorage.removeItem(KEY); } catch (err) { /* sin acceso a almacenamiento */ }
  }

  async function fetchJSON(url) {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
    return res.json();
  }

  return { read, write, clear, fetchJSON };
})();
