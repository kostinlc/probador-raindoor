// Probador · registro del testeo (solo para el equipo).
// Anota en el mismo celular qué pantallas abre la participante, qué toca, en qué orden y cuánto se demora.
// Nada sale del celular. Se ve y se exporta en registro.html.
(function () {
  const KEY = 'probador.log';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }

  const pag = (() => {
    const p = location.pathname;
    if (/\/tienda\/?(index\.html)?$/.test(p)) return 'web';
    const f = p.split('/').pop() || 'index.html';
    return f.replace('.html', '') || 'index';
  })();

  window.Reg = {
    activa() { const d = load(); return !!(d && d.sesion && !d.sesion.fin); },
    sesion() { const d = load(); return d ? d.sesion : null; },
    eventos() { const d = load(); return d ? d.eventos : []; },
    iniciar(codigo) {
      save({ sesion: { codigo, inicio: new Date().toISOString(), fin: null }, eventos: [] });
    },
    terminar() { const d = load(); if (d && d.sesion) { d.sesion.fin = new Date().toISOString(); save(d); } },
    borrar() { try { localStorage.removeItem(KEY); } catch (e) {} },
    // ev = qué pasó (ej. "activar"), det = detalle corto (ej. "jeans 38")
    log(ev, det) {
      const d = load(); if (!d || !d.sesion || d.sesion.fin) return;   // solo registra con sesión abierta
      d.eventos.push({ ts: new Date().toISOString(), pag, ev, det: det == null ? '' : String(det).slice(0, 120) });
      save(d);
    }
  };

  if (pag === 'registro' || pag === 'etiquetas') return;

  // vista de pantalla (y si llegó escaneando el QR)
  const q = new URLSearchParams(location.search);
  const extra = [q.get('p'), q.get('t')].filter(Boolean).join(' ');
  Reg.log(q.get('src') === 'qr' ? 'escaneo_qr' : 'abre_pantalla', extra);

  // todo lo que toca (botones y links), con su texto
  document.addEventListener('click', e => {
    const el = e.target.closest('button, a'); if (!el) return;
    const txt = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    Reg.log('toca', txt);
  }, true);

  // cuánto rato estuvo en la pantalla
  const t0 = Date.now();
  addEventListener('pagehide', () => Reg.log('sale_de_pantalla', Math.round((Date.now() - t0) / 1000) + ' s'));
})();
