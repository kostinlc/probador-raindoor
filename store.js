// Probador · "base de datos" simulada en el navegador (localStorage).
// Solo para el prototipo: cada celular guarda lo suyo, nada sale del dispositivo.
// v2: suma la cuenta (correo / RUT con consentimiento) y las prendas separadas desde la web.
(function () {
  const KEY = 'probador.v1';          // misma clave que v1: lo escaneado sigue sirviendo
  const KEY_CUENTA = 'probador.cuenta';
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY)) || {};
      d.items = d.items || []; d.reservas = d.reservas || [];
      return d;
    } catch (e) { return { items: [], reservas: [] }; }
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }

  window.Probador = {
    // ---------- prendas escaneadas en tienda ----------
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

    // ---------- web → tienda: prendas separadas para probarse ----------
    reservas() { return load().reservas; },
    reserva(id) { return load().reservas.find(r => r.id === id) || null; },
    reservar(it) {
      const d = load(); const now = new Date();
      d.reservas = d.reservas.filter(r => r.id !== it.id);
      const hasta = new Date(now.getTime() + 48 * 3600 * 1000);
      const codigo = 'RD-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      const r = Object.assign({ fecha: now.toISOString(), hasta: hasta.toISOString(), codigo }, it);
      d.reservas.unshift(r); save(d); return r;
    },
    cancelarReserva(id) { const d = load(); d.reservas = d.reservas.filter(r => r.id !== id); save(d); },

    // ---------- cuenta: lo que une tienda y web ----------
    cuenta() { try { return JSON.parse(localStorage.getItem(KEY_CUENTA)); } catch (e) { return null; } },
    setCuenta(c) { try { localStorage.setItem(KEY_CUENTA, JSON.stringify(Object.assign({ fecha: new Date().toISOString() }, c))); } catch (e) {} },

    // borra lo escaneado y lo separado (la cuenta se mantiene)
    reset() { try { localStorage.removeItem(KEY); } catch (e) {} },
    // deja el celular como nuevo (para empezar otra sesión de testeo)
    resetTodo() { try { localStorage.removeItem(KEY); localStorage.removeItem(KEY_CUENTA); } catch (e) {} },

    // "hoy" o "26 nov"
    cuando(iso) {
      const f = new Date(iso), h = new Date();
      if (f.toDateString() === h.toDateString()) return 'Hoy';
      return f.toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }).replace('.', '');
    },
    hora(iso) { return new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }); }
  };
})();
