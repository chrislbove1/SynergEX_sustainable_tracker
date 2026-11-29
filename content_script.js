// content_script.js
(function () {
  'use strict';

  try {
    function todayKeyISO(d) {
      d = d || new Date();
      return d.toISOString().slice(0, 10);
    }

    // Send delta to background for storage
    function sendDeltaToBackground(dateISO, delta) {
      if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.sendMessage) {
        console.warn('[sust-tracker] chrome.runtime not available, cannot store data.');
        return;
      }

      chrome.runtime.sendMessage(
        {
          type: 'sust-add-delta',
          dateISO,
          delta,
        },
        (resp) => {
          if (chrome.runtime.lastError) {
            console.warn('[sust-tracker] bg error', chrome.runtime.lastError);
          } else {
            console.log('[sust-tracker] added estimate', resp);
          }
        }
      );
    }

    // Last outgoing prompt and timestamp
    let __sust_outgoing = null;
    let __sust_debounce_timer = null;
    let responseObserver = null;

    function getVisibleEditables() {
      try {
        const els = Array.from(
          document.querySelectorAll('textarea, [contenteditable="true"]')
        );
        return els.filter((el) => el.offsetParent || el.getClientRects().length);
      } catch (e) {
        return [];
      }
    }

    function readEditableValue(el) {
      try {
        return el.value !== undefined ? el.value : el.innerText || '';
      } catch (e) {
        return '';
      }
    }

    function calculateAndStore() {
      if (!__sust_outgoing) return;

      try {
        const allMsgs = document.querySelectorAll(
          '[data-message-author-role="assistant"]'
        );
        if (!allMsgs.length) {
          __sust_outgoing = null;
          return;
        }

        const lastMsg = allMsgs[allMsgs.length - 1];
        const responseText = (lastMsg.innerText || '').trim();
        if (responseText.length < 10) {
          __sust_outgoing = null;
          return;
        }

        const promptText = __sust_outgoing.text || '';
        const approxTokens = Math.max(
          1,
          Math.round((promptText.length + responseText.length) / 4)
        );

        const kwh = 5e-5 + approxTokens * 3e-7;
        const liters = kwh * 0.2;

        // 👉 send to background instead of using chrome.storage here
        sendDeltaToBackground(todayKeyISO(), {
          kwh: kwh,
          liters: liters,
          exchanges: 1,
        });
      } catch (e) {
        console.error('[sust-tracker] Error in calculateAndStore', e);
      } finally {
        __sust_outgoing = null;
      }
    }

    function attachEditableListeners() {
      try {
        const editables = getVisibleEditables();
        editables.forEach((el) => {
          if (el.__sust_attached) return;
          el.__sust_attached = true;

          el.addEventListener(
            'keydown',
            function (ev) {
              if (ev.key === 'Enter' && !ev.shiftKey) {
                setTimeout(() => {
                  __sust_outgoing = {
                    text: readEditableValue(el),
                    ts: Date.now(),
                  };

                  // Fallback timer: run once even if observer misses changes
                  clearTimeout(__sust_debounce_timer);
                  __sust_debounce_timer = setTimeout(
                    calculateAndStore,
                    5000
                  );
                }, 50);
              }
            },
            true
          );
        });
      } catch (e) {}
    }

    function attachResponseObserver() {
      try {
        const root = document.querySelector('main') || document.body;
        if (!root) return;

        if (responseObserver) responseObserver.disconnect();

        responseObserver = new MutationObserver(() => {
          if (!__sust_outgoing) return;

          if (Date.now() - (__sust_outgoing.ts || 0) > 30000) {
            __sust_outgoing = null;
            return;
          }

          clearTimeout(__sust_debounce_timer);
          __sust_debounce_timer = setTimeout(calculateAndStore, 1200);
        });

        responseObserver.observe(root, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      } catch (e) {}
    }

    function heartbeat() {
      attachEditableListeners();
      attachResponseObserver();
      setTimeout(heartbeat, 1500);
    }
    heartbeat();

    console.log('[sust-tracker] content script loaded.');
  } catch (e) {
    console.error('[sust-tracker] global error', e);
  }
})();

