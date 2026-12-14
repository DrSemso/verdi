// Service worker za Verdi admin: prima notifikacije o novim porudžbinama.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: "Verdi", body: e.data && e.data.text() }; }
  e.waitUntil(
    self.registration.showNotification(d.title || "Verdi admin", {
      body: d.body || "",
      icon: "/admin-app/icon-192.png",
      badge: "/admin-app/icon-192.png",
      data: { url: d.url || "/admin/porudzbine" },
      tag: d.tag,
    })
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/admin", self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) if (c.url.startsWith(self.location.origin + "/admin")) return c.navigate(url).then((w) => w && w.focus());
      return self.clients.openWindow(url);
    })
  );
});

// Prazan fetch handler da bi Chrome ponudio instalaciju.
self.addEventListener("fetch", () => {});
