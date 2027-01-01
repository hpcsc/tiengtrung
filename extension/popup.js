(() => {
  "use strict";

  const API = typeof browser !== "undefined" ? browser : chrome;
  const input = document.getElementById("q");
  const results = document.getElementById("results");
  const toggle = document.getElementById("toggle");

  let dict = null;

  function segment(run) {
    const tokens = [];
    let i = 0;
    while (i < run.length) {
      let best = null;
      const limit = Math.min(dict.max, run.length - i);
      for (let len = limit; len >= 1; len--) {
        const word = run.slice(i, i + len);
        if (dict.words[word]) {
          best = { text: word, info: dict.words[word] };
          break;
        }
      }
      if (best) {
        tokens.push(best);
        i += best.text.length;
      } else {
        const ch = run[i];
        tokens.push({ text: ch, info: dict.chars[ch] || null });
        i += 1;
      }
    }
    return tokens;
  }

  function line(label, text) {
    const row = document.createElement("div");
    row.className = "row-line";
    const k = document.createElement("span");
    k.className = "k";
    k.textContent = label;
    const v = document.createElement("span");
    v.className = "v";
    v.textContent = text;
    row.append(k, v);
    return row;
  }

  function render(query) {
    results.textContent = "";
    if (!query.trim()) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "Nhập chữ Hán ở trên để tra nghĩa.";
      results.appendChild(empty);
      return;
    }

    const tokens = segment(query).filter((t) => t.info);
    if (tokens.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "Không tìm thấy trong từ điển.";
      results.appendChild(empty);
      return;
    }

    for (const t of tokens) {
      const info = t.info;
      const row = document.createElement("div");
      row.className = "row";

      const head = document.createElement("div");
      head.className = "row-head";
      const hz = document.createElement("span");
      hz.className = "hz";
      hz.textContent = t.text;
      const lvl = document.createElement("span");
      lvl.className = "level";
      lvl.textContent = info.level || "";
      head.append(hz, lvl);
      row.appendChild(head);

      if (info.p) row.appendChild(line("Pinyin", info.p));
      if (info.hv) row.appendChild(line("Hán-Việt", info.hv));
      if (info.vi) row.appendChild(line("Nghĩa", info.vi));

      results.appendChild(row);
    }
  }

  async function main() {
    try {
      const url = API.runtime.getURL("dict.json");
      const resp = await fetch(url);
      dict = await resp.json();
    } catch (err) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "Không thể tải từ điển.";
      results.appendChild(empty);
      return;
    }

    const stats = document.getElementById("dict-stats");
    if (stats) {
      const words = Object.keys(dict.words || {}).length;
      const chars = Object.keys(dict.chars || {}).length;
      stats.textContent = `${words.toLocaleString("vi-VN")} từ · ${chars.toLocaleString("vi-VN")} chữ`;
    }

    input.addEventListener("input", () => render(input.value.trim()));
    input.focus();

    // Toggle state.
    typeof chrome !== "undefined" &&
      chrome.storage.local.get({ enabled: true }, (obj) => {
        toggle.checked = obj.enabled !== false;
      });

    toggle.addEventListener("change", () => {
      const enabled = toggle.checked;
      if (typeof chrome !== "undefined") {
        chrome.storage.local.set({ enabled });
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          const tab = tabs && tabs[0];
          if (tab && tab.id != null) {
            try {
              chrome.tabs.sendMessage(tab.id, { type: "toggle", enabled });
            } catch (err) {
              /* tab has no content script yet */
            }
          }
        });
      }
    });
  }

  main();
})();
