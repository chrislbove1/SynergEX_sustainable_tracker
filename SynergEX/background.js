// background.js (service worker)

// Keep SW alive on install/activate
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', () => self.clients.claim());

// Listen for deltas from the content script and update storage here
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'sust-add-delta') return;

  const dateISO = message.dateISO;
  const delta = message.delta || {};
  if (!dateISO) return;

  const key = 'sust-tracker-' + dateISO;

  chrome.storage.local.get([key], (res) => {
    const cur = res[key] ? res[key] : { kwh: 0, liters: 0, exchanges: 0 };

    cur.kwh = (cur.kwh || 0) + (delta.kwh || 0);
    cur.liters = (cur.liters || 0) + (delta.liters || 0);
    cur.exchanges = (cur.exchanges || 0) + (delta.exchanges || 1);

    const out = {};
    out[key] = cur;
    out['sust-tracker-last-update'] = new Date().toISOString();

    chrome.storage.local.set(out, () => {
      if (chrome.runtime.lastError) {
        console.warn('[sust-tracker bg] storage error', chrome.runtime.lastError);
      } else {
        console.log('[sust-tracker bg] updated', key, cur);
      }
      sendResponse(cur);
    });
  });

  // Tell Chrome we'll respond asynchronously
  return true;
});
