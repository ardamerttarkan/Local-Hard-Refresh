const DEFAULTS = { targets: [] };
const refreshCooldowns = new Map();
const REFRESH_COOLDOWN_MS = 1000;

function permissionPattern(url) {
  const parsed = new URL(url);
  return `${parsed.protocol}//${parsed.hostname}/*`;
}

function monitorScriptId(pattern) {
  let value = 0;
  for (const character of pattern) value = Math.imul(31, value) + character.charCodeAt(0) | 0;
  return `local-hard-refresh-${Math.abs(value)}`;
}

async function registerMonitorScript(pattern) {
  const id = monitorScriptId(pattern);
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [id] });
  if (existing.length) return;

  await chrome.scripting.registerContentScripts([{
    id,
    js: ["page-monitor.js"],
    matches: [pattern],
    runAt: "document_idle",
    persistAcrossSessions: true
  }]);
}

async function hardRefreshOrigin(origin) {
  const { targets } = await chrome.storage.sync.get(DEFAULTS);
  if (!targets.includes(origin)) return;

  const now = Date.now();
  if (now - (refreshCooldowns.get(origin) || 0) < REFRESH_COOLDOWN_MS) return;
  refreshCooldowns.set(origin, now);

  const tabs = await chrome.tabs.query({});
  const matches = tabs.filter((tab) => {
    try { return tab.id && new URL(tab.url).origin === origin; } catch { return false; }
  });
  if (!matches.length) return;

  await Promise.allSettled(matches.map((tab) => chrome.tabs.reload(tab.id, { bypassCache: true })));
}

chrome.runtime.onInstalled.addListener(async () => {
  const settings = await chrome.storage.sync.get(DEFAULTS);
  const permittedTargets = [];
  for (const target of settings.targets) {
    const pattern = permissionPattern(target);
    if (await chrome.permissions.contains({ origins: [pattern] })) {
      permittedTargets.push(target);
      await registerMonitorScript(pattern);
    }
  }
  await chrome.storage.sync.set({ targets: permittedTargets });
});

chrome.runtime.onStartup.addListener(async () => {
  const { targets } = await chrome.storage.sync.get(DEFAULTS);
  for (const target of targets) {
    const pattern = permissionPattern(target);
    if (await chrome.permissions.contains({ origins: [pattern] })) await registerMonitorScript(pattern);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "enable-browser-monitor") {
    (async () => {
      const pattern = permissionPattern(message.origin);
      const granted = await chrome.permissions.request({ origins: [pattern] });
      if (!granted) return { ok: false, error: "Site izni verilmedi." };

      await registerMonitorScript(pattern);
      const { targets } = await chrome.storage.sync.get(DEFAULTS);
      const nextTargets = [...new Set([...targets, message.origin])];
      await chrome.storage.sync.set({ targets: nextTargets });
      if (sender.tab?.id) {
        await chrome.scripting.executeScript({ target: { tabId: sender.tab.id }, files: ["page-monitor.js"] });
      }
      return { ok: true };
    })().then(sendResponse).catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "disable-browser-monitor") {
    (async () => {
      const { targets } = await chrome.storage.sync.get(DEFAULTS);
      await chrome.storage.sync.set({ targets: targets.filter((target) => target !== message.origin) });
      return { ok: true };
    })().then(sendResponse).catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "browser-monitor-change") {
    hardRefreshOrigin(message.origin).catch(console.error);
  }
});

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !tab.url || !/^https?:/.test(tab.url)) return;

  try {
    await chrome.tabs.sendMessage(tab.id, { type: "toggle-panel" });
  } catch {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content-panel.js"] });
    await chrome.tabs.sendMessage(tab.id, { type: "toggle-panel" });
  }
});
