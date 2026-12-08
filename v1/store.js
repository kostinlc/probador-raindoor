// Probador · "base de datos" simulada en el navegador (localStorage).
// Solo para el prototipo: cada celular guarda lo suyo, nada sale del dispositivo.
(function () {
  const KEY = 'probador.v1';
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { items: [] }; }
    catch (e) { return { items: [] }; }
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }

  window.Probador = {
    // todas las prendas escaneadas
    items() { return load().items; },
    // registra un escaneo; devuelve true si es la primera vez
    scan(it) {
      const d = load(); const now = new Date().toISOString();
      const x = d.items.find(i => i.id === it.id);
      if (x) { x.fecha = now; x.tienda = it.tienda; save(d); return false; }
      d.items.unshift(Object.assign({ comprado: false, fit: null, fecha: now }, it));
      save(d); return true;
    },
    update(id, patch) {
      const d = load(); const x = d.items.find(i => i.id === id);
      if (x) { Object.assign(x, patch); save(d); }
    },
    get(id) { return load().items.find(i => i.id === id) || null; },
    reset() { try { localStorage.removeItem(KEY); } catch (e) {} },
    // "hoy" o "26 nov"
    cuando(iso) {
      const f = new Date(iso), h = new Date();
      if (f.toDateString() === h.toDateString()) return 'Hoy';
      return f.toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }).replace('.', '');
    }
  };
})();
