(() => {
  if (globalThis.__localHardRefreshHttpMonitor) return;
  globalThis.__localHardRefreshHttpMonitor = true;

  const origin = location.origin;
  const fingerprints = new Map();
  let enabled = false;
  let checking = false;
  let timer;

  function localResourceUrls() {
    const urls = new Set([location.href.split("#")[0]]);
    document.querySelectorAll('link[rel="stylesheet"][href], script[src]').forEach((element) => {
      try {
        const url = new URL(element.href || element.src, location.href);
        if (url.origin === origin) urls.add(url.href.split("#")[0]);
      } catch {}
    });
    return [...urls];
  }

  function hash(value) {
    let result = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      result ^= value.charCodeAt(index);
      result = Math.imul(result, 16777619);
    }
    return (result >>> 0).toString(36);
  }

  async function fingerprint(url) {
    const response = await fetch(url, { cache: "no-store", credentials: "same-origin" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const bodyHash = hash(await response.text());
    return `${response.headers.get("etag") || ""}|${response.headers.get("last-modified") || ""}|${bodyHash}`;
  }

  async function check() {
    if (!enabled || checking || document.visibilityState === "hidden") return;
    checking = true;
    try {
      const urls = localResourceUrls();
      let changed = false;
      await Promise.all(urls.map(async (url) => {
        try {
          const next = await fingerprint(url);
          if (fingerprints.has(url) && fingerprints.get(url) !== next) changed = true;
          fingerprints.set(url, next);
        } catch {}
      }));
      for (const url of fingerprints.keys()) {
        if (!urls.includes(url)) fingerprints.delete(url);
      }
      if (changed) {
        enabled = false;
        clearInterval(timer);
        chrome.runtime.sendMessage({ type: "browser-monitor-change", origin });
      }
    } finally {
      checking = false;
    }
  }

  function setEnabled(targets) {
    const next = targets.includes(origin);
    if (next === enabled) return;
    enabled = next;
    fingerprints.clear();
    clearInterval(timer);
    if (enabled) {
      check();
      timer = setInterval(check, 1000);
    }
  }

  chrome.storage.sync.get({ targets: [] }).then(({ targets }) => setEnabled(targets));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "sync" && changes.targets) setEnabled(changes.targets.newValue || []);
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
})();
