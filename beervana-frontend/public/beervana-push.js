// No interceptamos fetch ni manejamos credenciales en el worker.
self.addEventListener('push', event => {
  const aviso = event.data?.json();
  const partes = /^(cerveza|promocion):([0-9]+)$/.exec(aviso?.id);
  if (!partes || !aviso.titulo) return;
  const ruta = partes[1] === 'cerveza' ? '/productos/' + partes[2] : '/productos?promocion=' + partes[2];
  event.waitUntil(Promise.all([self.registration.showNotification(aviso.titulo, {
    body: aviso.texto, icon: '/beervana-192.png', tag: aviso.id,
    requireInteraction: true, data: { ruta }
  }), guardarAviso(aviso, ruta, partes[1]).catch(() => {})]));
});

// Solo enlaces comerciales públicos. No se almacenan facturas ni datos de sesión.
async function permiteHistorial() {
  const permiso = await caches.match('/__bv_permiso', {cacheName:'bv-permiso'});
  return permiso && Number(await permiso.text()) > Date.now();
}
async function guardarAviso(aviso, ruta, tipo) {
  if (!await permiteHistorial()) return;
  const cache = await caches.open('bv-comerciales-v1');
  const fecha = Date.now();
  const titulo = tipo === 'cerveza' ? aviso.texto || aviso.titulo : aviso.titulo;
  const clave = self.location.origin + '/__bv_avisos/' + encodeURIComponent(aviso.id);
  await cache.put(clave, new Response(JSON.stringify({ titulo, ruta, fecha, hasta: fecha + 86400000 })));
  if (!await permiteHistorial()) { await caches.delete('bv-comerciales-v1'); return; }
  const refs = await cache.keys();
  for (const ref of refs) {
    const item = await cache.match(ref);
    if (item && (await item.json()).hasta <= Date.now()) await cache.delete(ref);
  }
  const ventanas = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
  ventanas.forEach(v => v.postMessage({tipo:'bv-recientes'}));
}

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const ruta = event.notification.data?.ruta;
  if (!/^\/productos(?:\/|\?promocion=)[0-9]+$/.test(ruta)) return;
  event.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const destino = new URL(ruta, self.location.origin);
    const misma = ventanas.find(v => v.url === destino.href);
    if (misma) return misma.focus();
    // Nunca interrumpir un checkout, un login o un formulario abierto.
    const tienda = ventanas.find(v => /^\/(productos(\/\d+)?)?$/.test(new URL(v.url).pathname));
    if (tienda) {
      const canal = new MessageChannel();
      const respuesta = new Promise(resolve => {
        const timer = setTimeout(() => resolve(false), 900);
        canal.port1.onmessage = () => { clearTimeout(timer); resolve(true); };
      });
      try {
        tienda.postMessage({ tipo: 'bv-abrir', ruta }, [canal.port2]);
        if (await respuesta) return tienda.focus();
      } catch { /* La pestaña se cerró. */ }
      finally { canal.port1.close(); }
    }
    // Entrar por la raíz también sirve con servidores sin fallback de SPA.
    return self.clients.openWindow(self.location.origin + '/?bvAbrir=' + encodeURIComponent(ruta));
  })());
});
