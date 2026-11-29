// popup.js

function format(n, digits = 4) {
  return Number(n).toFixed(digits);
}

function keyForDate(d) {
  return 'sust-tracker-' + d.toISOString().slice(0, 10);
}

function formatDateFriendly(isoString) {
  if (!isoString) return "No outgoing prompts yet";

  const d = new Date(isoString);
  if (isNaN(d)) return "No outgoing prompts yet";

  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function loadTodayAndHistory() {
  chrome.storage.local.get(null, function (all) {
    const todayKey = keyForDate(new Date());
    const today = all[todayKey] || { kwh: 0, liters: 0, exchanges: 0 };

    // Today’s section
    document.getElementById('today-kwh').innerText =
      format(today.kwh, 6) + ' kWh';

    document.getElementById('today-liters').innerText =
      (today.liters * 1000).toFixed(2) + ' mL';

    document.getElementById('today-ex').innerText =
      today.exchanges || 0;

    // ---- Last outgoing line ----
    const last = all['sust-tracker-last-update'];
    document.getElementById('last-outgoing').innerText =
      formatDateFriendly(last);
    // ----------------------------

    // History
    const hist = document.getElementById('history');
    hist.innerHTML = '';

    const keys = Object.keys(all)
      .filter(k => k.startsWith('sust-tracker-') && k !== 'sust-tracker-last-update')
      .sort()
      .reverse();

    keys.slice(0, 14).forEach(key => {
      const obj = all[key];

      const row = document.createElement('div');
      row.className = 'day-row';

      const day = key.replace('sust-tracker-', '');
      const kwhStr = Number(obj.kwh).toFixed(5);
      const mlStr = (Number(obj.liters) * 1000).toFixed(2);

      row.innerHTML =
        `<div>${day}</div>
         <div>${kwhStr} kWh / ${mlStr} mL</div>`;

      hist.appendChild(row);
    });

    if (keys.length === 0) {
      hist.innerHTML =
        '<div class="small">No data yet — open ChatGPT and interact.</div>';
    }
  });
}

// Reset button
document.getElementById('reset').addEventListener('click', function () {
  if (!confirm('Clear all stored prototype data?')) return;

  chrome.storage.local.get(null, function (all) {
    const keys = Object.keys(all).filter(k => k.startsWith('sust-tracker-'));
    chrome.storage.local.remove(keys, function () {
      loadTodayAndHistory();
    });
  });
});

// Autorefresh
loadTodayAndHistory();
setInterval(loadTodayAndHistory, 1500);

document.getElementById("open-efficiency").addEventListener("click", () => {
  // CHANGE THIS to match where your website lives
  const URL = "https://chrislbove1.github.io/LLM_tracker/";

  chrome.tabs.create({ url: URL });
});
