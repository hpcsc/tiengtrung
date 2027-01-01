(() => {
  "use strict";

  const API = typeof browser !== "undefined" ? browser : chrome;
  const CHINESE = /[\u4e00-\u9fff]/;
  // Tags whose text we never rewrite.
  const SKIP_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEXTAREA",
    "INPUT",
    "SELECT",
    "OPTION",
    "CODE",
    "PRE",
    "KBD",
  ]);

  let dict = null;
  let tooltip = null;
  const infoByEl = new WeakMap();

  function initTooltip() {
    if (tooltip) return tooltip;
    tooltip = document.createElement("div");
    tooltip.className = "hz-tip";
    tooltip.setAttribute("role", "tooltip");
    tooltip.style.display = "none";
    document.body.appendChild(tooltip);
    return tooltip;
  }

  function field(label, text) {
    const row = document.createElement("div");
    row.className = "hz-tip-row";
    const l = document.createElement("span");
    l.className = "hz-tip-label";
    l.textContent = label;
    const v = document.createElement("span");
    v.className = "hz-tip-value";
    v.textContent = text;
    row.append(l, v);
    return row;
  }

  function showTip(el) {
    const info = infoByEl.get(el);
    if (!info) return;

    const tip = initTooltip();
    tip.textContent = "";

    const head = document.createElement("div");
    head.className = "hz-tip-head";
    const hanzi = document.createElement("span");
    hanzi.className = "hz-tip-hanzi";
    hanzi.textContent = el.textContent;
    const level = document.createElement("span");
    level.className = "hz-tip-level";
    level.textContent = info.level || "";
    head.append(hanzi, level);
    tip.appendChild(head);

    if (info.p) tip.appendChild(field("Pinyin", info.p));
    if (info.hv) tip.appendChild(field("Hán-Việt", info.hv));
    if (info.vi) tip.appendChild(field("Nghĩa", info.vi));

    tip.style.display = "block";
    positionTip(el, tip);
  }

  function positionTip(el, tip) {
    const rect = el.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    const pad = 8;
    let left = rect.left + rect.width / 2 - tipRect.width / 2;
    let top = rect.top - tipRect.height - pad;

    // keep inside the viewport
    left = Math.max(pad, Math.min(left, window.innerWidth - tipRect.width - pad));
    if (top < pad) {
      top = rect.bottom + pad; // show below instead of above
    }

    tip.style.left = `${left + window.scrollX}px`;
    tip.style.top = `${top + window.scrollY}px`;
  }

  function hideTip() {
    if (tooltip) tooltip.style.display = "none";
  }

  // Forward maximum matching over one run of Chinese characters.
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

  function wrapRun(run) {
    const frag = document.createDocumentFragment();
    for (const token of segment(run)) {
      const span = document.createElement("span");
      span.textContent = token.text;
      if (token.info) {
        span.className = "hz";
        infoByEl.set(span, token.info);
      } else {
        // Keep unknown characters wrapped so we never re-emit a bare
        // Chinese text node, which the observer would loop on forever.
        span.className = "hz-x";
      }
      frag.appendChild(span);
    }
    return frag;
  }

  function annotateTextNode(node) {
    const text = node.nodeValue;
    const parent = node.parentElement;
    if (!parent) return;
    if (!CHINESE.test(text)) return; // nothing to wrap, leave untouched

    const frag = document.createDocumentFragment();
    let last = 0;
    const re = /[\u4e00-\u9fff]+/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) {
        frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      }
      frag.appendChild(wrapRun(m[0]));
      last = m.index + m[0].length;
    }
    if (last < text.length) {
      frag.appendChild(document.createTextNode(text.slice(last)));
    }
    node.replaceWith(frag);
  }

  function annotate(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p || SKIP_TAGS.has(p.tagName)) return NodeFilter.FILTER_REJECT;
        if (p.closest(".hz, .hz-x, .hz-tip")) return NodeFilter.FILTER_REJECT;
        return CHINESE.test(node.nodeValue)
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) annotateTextNode(n);
  }

  let enabled = true;
  let observer = null;
  let pendingNodes = [];
  let batchTimer = null;

  const BATCH_DELAY = 150;

  function processNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      annotateTextNode(node);
    } else if (
      node.nodeType === Node.ELEMENT_NODE &&
      !node.closest(".hz, .hz-x, .hz-tip") &&
      CHINESE.test(node.textContent || "")
    ) {
      annotate(node);
    }
  }

  function flushPending() {
    batchTimer = null;
    const batch = pendingNodes;
    pendingNodes = [];
    for (const node of batch) {
      if (!node.isConnected) continue;
      processNode(node);
    }
  }

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          pendingNodes.push(node);
        }
      }
      if (!batchTimer) {
        batchTimer = setTimeout(flushPending, BATCH_DELAY);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (batchTimer) {
      clearTimeout(batchTimer);
      batchTimer = null;
    }
    pendingNodes = [];
  }

  function clearAnnotations() {
    document.querySelectorAll(".hz").forEach((el) => {
      el.replaceWith(document.createTextNode(el.textContent));
    });
    hideTip();
  }

  function setEnabled(value) {
    enabled = value;
    if (enabled) {
      annotate(document.body);
      startObserver();
    } else {
      clearAnnotations();
      stopObserver();
    }
  }

  API.runtime.onMessage.addListener((message) => {
    if (message && message.type === "toggle" && typeof message.enabled === "boolean") {
      setEnabled(message.enabled);
    }
  });

  async function init() {
    if (!document.body) return;
    // Cheap check: skip pages with no Han characters at all.
    if (!CHINESE.test(document.body.textContent || "")) return;

    try {
      const url = API.runtime.getURL("dict.json");
      const resp = await fetch(url);
      dict = await resp.json();
    } catch (err) {
      return;
    }

    // Respect the persisted on/off setting.
    try {
      const stored = await new Promise((resolve) =>
        chrome.storage.local.get({ enabled: true }, resolve)
      );
      enabled = stored.enabled !== false;
    } catch (err) {
      enabled = true;
    }

    if (enabled) {
      annotate(document.body);
      startObserver();
    }
  }

  document.addEventListener(
    "mouseover",
    (e) => {
      const el = e.target.closest(".hz");
      if (el) showTip(el);
      else hideTip();
    },
    true
  );

  document.addEventListener(
    "click",
    (e) => {
      const el = e.target.closest(".hz");
      if (!el) {
        hideTip();
        return;
      }
      // toggle for touch devices
      if (tooltip && tooltip.style.display === "block" && el.dataset.open) {
        delete el.dataset.open;
        hideTip();
      } else {
        document.querySelectorAll(".hz[data-open]").forEach((n) => delete n.dataset.open);
        el.dataset.open = "1";
        showTip(el);
      }
      e.preventDefault();
    },
    true
  );

  window.addEventListener("scroll", hideTip, { passive: true });

  init();
})();
