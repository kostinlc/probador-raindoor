// Probador · "base de datos" simulada en el navegador (localStorage).
// Solo para el prototipo: cada celular guarda lo suyo, nada sale del dispositivo.
// v2: cuenta, prendas separadas desde la web, carro online, pedidos simulados,
// solicitudes al probador, favoritos y avisos de stock.
(function () {
  const KEY = 'probador.v1';          // misma clave que v1: lo escaneado sigue sirviendo
  const KEY_CUENTA = 'probador.cuenta';

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY)) || {};
      d.items = d.items || [];
      d.reservas = d.reservas || [];
      d.carro = d.carro || [];
      d.pedidos = d.pedidos || [];
      d.solicitudes = d.solicitudes || [];
      d.favoritos = d.favoritos || [];
      d.avisos = d.avisos || [];
      return d;
    } catch (e) {
      return { items: [], reservas: [], carro: [], pedidos: [], solicitudes: [], favoritos: [], avisos: [] };
    }
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function normFoto(f) { return f ? String(f).replace(/^\.\.\//, '') : ''; }

  function syncBadges() {
    const n = window.Probador ? window.Probador.carroCount() : 0;
    document.querySelectorAll('[data-cart-badge]').forEach(el => {
      el.textContent = n;
      el.hidden = el.hasAttribute('data-hide-zero') && n === 0;
    });
    const fn = window.Probador ? window.Probador.favoritos().length : 0;
    document.querySelectorAll('[data-fav-badge]').forEach(el => {
      el.textContent = fn;
      el.hidden = fn === 0;
    });
  }

  window.Probador = {
    // ---------- prendas escaneadas en tienda ----------
    items() { return load().items; },
    // registra un escaneo; devuelve true si es la primera vez
    scan(it) {
      const d = load(); const now = new Date().toISOString();
      const x = d.items.find(i => i.id === it.id);
      if (x) {
        x.fecha = now; x.tienda = it.tienda; x.soloOnline = false;
        if (it.foto) x.foto = normFoto(it.foto);
        save(d); return false;
      }
      d.items.unshift(Object.assign({ comprado: false, fit: null, fecha: now }, it, { foto: normFoto(it.foto) }));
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
      const r = Object.assign({ fecha: now.toISOString(), hasta: hasta.toISOString(), codigo }, it, { foto: normFoto(it.foto) });
      d.reservas.unshift(r); save(d); return r;
    },
    cancelarReserva(id) { const d = load(); d.reservas = d.reservas.filter(r => r.id !== id); save(d); },

    // ---------- carro online ----------
    carro() { return load().carro; },
    carroCount() { return load().carro.reduce((s, x) => s + (x.cant || 1), 0); },
    carroTotal() { return load().carro.reduce((s, x) => s + (x.precio || 0) * (x.cant || 1), 0); },
    enCarro(id, talla) {
      const k = id + '__' + talla;
      return load().carro.some(x => x.key === k);
    },
    addCarro(it) {
      const d = load();
      const talla = String(it.talla || '');
      const key = it.id + '__' + talla;
      const ex = d.carro.find(x => x.key === key);
      if (ex) {
        ex.cant = (ex.cant || 1) + (it.cant || 1);
      } else {
        d.carro.unshift({
          key,
          id: it.id,
          n: it.n,
          foto: normFoto(it.foto),
          precio: Number(it.precio) || 0,
          talla,
          cant: it.cant || 1,
          origen: it.origen || 'web',
          fecha: new Date().toISOString()
        });
      }
      save(d); syncBadges();
      return d.carro;
    },
    cambiarCantCarro(key, delta) {
      const d = load();
      const ex = d.carro.find(x => x.key === key);
      if (!ex) return d.carro;
      ex.cant = (ex.cant || 1) + delta;
      if (ex.cant <= 0) d.carro = d.carro.filter(x => x.key !== key);
      save(d); syncBadges();
      return d.carro;
    },
    quitarCarro(key) {
      const d = load();
      d.carro = d.carro.filter(x => x.key !== key);
      save(d); syncBadges();
      return d.carro;
    },
    pedidos() { return load().pedidos; },
    pagarCarro(opts) {
      const d = load();
      if (!d.carro.length) return null;
      const now = new Date().toISOString();
      const codigo = 'PED-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      const subtotal = d.carro.reduce((s, x) => s + (x.precio || 0) * (x.cant || 1), 0);
      const modo = (opts && opts.modo) || 'Despacho a domicilio';
      const envio = opts && typeof opts.envio === 'number'
        ? opts.envio
        : (modo.includes('Retiro') || subtotal >= 18990 ? 0 : 3990);
      const pedido = {
        codigo,
        fecha: now,
        plazo: '6 a 8 días hábiles',
        modo,
        subtotal,
        envio,
        total: subtotal + envio,
        items: d.carro.map(x => Object.assign({}, x))
      };
      d.pedidos.unshift(pedido);
      // Pasa las prendas compradas a Mi probador › Compraste
      pedido.items.forEach(it => {
        const ex = d.items.find(x => x.id === it.id);
        if (ex) {
          ex.comprado = true;
          ex.talla = it.talla || ex.talla;
          ex.fecha = now;
          ex.tienda = 'Online · raindoor.cl';
          ex.pedido = codigo;
          ex.plazo = '6 a 8 días hábiles';
          ex.modo = modo;
          ex.cant = it.cant || 1;
        } else {
          d.items.unshift({
            id: it.id,
            n: it.n,
            foto: normFoto(it.foto),
            precio: it.precio,
            talla: it.talla,
            tienda: 'Online · raindoor.cl',
            comprado: true,
            soloOnline: true,
            fit: null,
            fecha: now,
            pedido: codigo,
            plazo: '6 a 8 días hábiles',
            modo,
            cant: it.cant || 1
          });
        }
      });
      d.carro = [];
      save(d); syncBadges();
      return pedido;
    },

    // ---------- solicitudes al probador ("pedir la talla al probador") ----------
    solicitudes() { return load().solicitudes; },
    solicitud(id, talla) {
      const k = id + '__' + talla;
      return load().solicitudes.find(s => s.key === k) || null;
    },
    pedirAlProbador(it) {
      const d = load();
      const key = it.id + '__' + it.talla;
      d.solicitudes = d.solicitudes.filter(s => s.key !== key);
      const sol = {
        key,
        id: it.id,
        n: it.n,
        foto: normFoto(it.foto),
        talla: String(it.talla),
        tienda: it.tienda || 'Mall Plaza Egaña',
        estado: 'La vendedora va en camino',
        fecha: new Date().toISOString()
      };
      d.solicitudes.unshift(sol);
      save(d);
      return sol;
    },
    cerrarSolicitud(key) {
      const d = load();
      d.solicitudes = d.solicitudes.filter(s => s.key !== key);
      save(d);
    },

    // ---------- favoritos ----------
    favoritos() { return load().favoritos; },
    esFavorito(id) { return load().favoritos.some(f => f.id === id); },
    toggleFavorito(it) {
      const d = load();
      const idx = d.favoritos.findIndex(f => f.id === it.id);
      if (idx >= 0) {
        d.favoritos.splice(idx, 1);
        save(d); syncBadges();
        return false;
      }
      d.favoritos.unshift({
        id: it.id,
        n: it.n,
        foto: normFoto(it.foto),
        precio: Number(it.precio) || 0,
        talla: String(it.talla || ''),
        fecha: new Date().toISOString()
      });
      save(d); syncBadges();
      return true;
    },
    quitarFavorito(id) {
      const d = load();
      d.favoritos = d.favoritos.filter(f => f.id !== id);
      save(d); syncBadges();
    },

    // ---------- avisos de stock ----------
    avisos() { return load().avisos; },
    tieneAviso(id, talla) { return load().avisos.some(a => a.key === id + '__' + talla); },
    toggleAviso(it) {
      const d = load();
      const key = it.id + '__' + it.talla;
      const idx = d.avisos.findIndex(a => a.key === key);
      if (idx >= 0) {
        d.avisos.splice(idx, 1);
        save(d);
        return false;
      }
      d.avisos.unshift({
        key,
        id: it.id,
        n: it.n,
        talla: String(it.talla || ''),
        fecha: new Date().toISOString()
      });
      save(d);
      return true;
    },

    // ---------- cuenta: lo que une tienda y web ----------
    cuenta() { try { return JSON.parse(localStorage.getItem(KEY_CUENTA)); } catch (e) { return null; } },
    setCuenta(c) { try { localStorage.setItem(KEY_CUENTA, JSON.stringify(Object.assign({ fecha: new Date().toISOString() }, c))); } catch (e) {} },

    // borra lo escaneado, separado, carro, favoritos y solicitudes (la cuenta se mantiene)
    reset() { try { localStorage.removeItem(KEY); } catch (e) {} syncBadges(); },
    // deja el celular como nuevo (para empezar otra sesión de testeo)
    resetTodo() { try { localStorage.removeItem(KEY); localStorage.removeItem(KEY_CUENTA); } catch (e) {} syncBadges(); },

    // utilidades de rutas y fechas
    img(foto, sub) {
      if (!foto) return '';
      if (/^https?:\/\//.test(foto)) return foto;
      const clean = normFoto(foto);
      return sub ? '../' + clean : clean;
    },
    syncBadges,
    // "hoy" o "26 nov"
    cuando(iso) {
      const f = new Date(iso), h = new Date();
      if (f.toDateString() === h.toDateString()) return 'Hoy';
      return f.toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }).replace('.', '');
    },
    hora(iso) { return new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncBadges);
  else syncBadges();
  addEventListener('pageshow', syncBadges);
})();
