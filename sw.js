// sw.js — lets FixIt show notifications (js/updates.js sends them). It does not save
// pages or touch anything the site loads

self.addEventListener("install", function () { self.skipWaiting(); });

// pressing a notification opens the report it is about, in a FixIt tab if there is one
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  const url = event.notification.data.url;
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then(async function (tabs) {
      if (tabs.length) {
        try {
          const tab = await tabs[0].navigate(url);
          return await tab.focus();
        } catch (error) {}   // this tab is not ours to move, so open another
      }
      return self.clients.openWindow(url);
    })
  );
});
