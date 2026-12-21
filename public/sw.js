// Este worker muestra los avisos pedidos por la página. No guarda cartas ni archivos.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const day = Number(event.notification.data?.day);
  const homeUrl = new URL("./", self.location.href);
  const url = new URL(Number.isInteger(day) && day >= 1 && day <= 15 ? `./?carta=${day}#cartas` : "./#cartas", homeUrl).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const home = windows.find(client => new URL(client.url).pathname === homeUrl.pathname);
    if (home) {
      await home.navigate(url);
      await home.focus();
    } else await self.clients.openWindow(url);
  })());
});
