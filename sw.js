/* Retira el programa de la antigua versión con contraseña y recarga la página. No hace nada más. */
"use strict";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  try { indexedDB.deleteDatabase("acceso") } catch { }
  const paginas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  await self.registration.unregister();
  for (const p of paginas) p.navigate(p.url).catch(() => {});
})()));
