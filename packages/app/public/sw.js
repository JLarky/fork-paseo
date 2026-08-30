self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  if (!event.data) {
    console.warn("[sw] push event with no data");
    return;
  }

  try {
    const data = event.data.json();
    const title = data.title || "Paseo";
    const options = {
      body: data.body || "",
      tag: data.tag || "paseo",
      renotify: true,
      icon: data.icon || "/pwa-icon-192.png",
      badge: data.badge || "/pwa-icon-192.png",
      data: {
        serverId: data.serverId,
        agentId: data.agentId,
        workspaceId: data.workspaceId,
        url: data.url || "/",
      },
    };
    event.waitUntil(self.registration.showNotification(title, options));
  } catch (err) {
    console.error("[sw] failed to handle push:", err);
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const url = data.url || "/";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(url) && "focus" in client) {
            return client.focus();
          }
        }
        return clients.openWindow(url);
      })
      .then((client) => {
        if (client && data.serverId) {
          client.postMessage(
            {
              type: "paseo:notification-click",
              data: {
                serverId: data.serverId,
                agentId: data.agentId,
                workspaceId: data.workspaceId,
              },
            },
            client.url.split("/").slice(0, 3).join("/"),
          );
        }
        return undefined;
      }),
  );
});
