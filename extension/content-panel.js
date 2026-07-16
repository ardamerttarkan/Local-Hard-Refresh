(() => {
  if (globalThis.__localHardRefreshPanelLoaded) return;
  globalThis.__localHardRefreshPanelLoaded = true;

  const origin = location.origin;
  let host;

  function createPanel() {
    host = document.createElement("div");
    host.id = "local-hard-refresh-panel-host";
    const shadow = host.attachShadow({ mode: "closed" });
    shadow.innerHTML = `
      <style>
        :host { all: initial; }
        * { box-sizing: border-box; }
        .backdrop { position: fixed; inset: 0; z-index: 2147483646; background: rgb(15 23 42 / 25%); }
        .panel { position: fixed; z-index: 2147483647; top: 16px; right: 16px; width: min(380px, calc(100vw - 32px)); overflow: hidden; border: 1px solid #cfd7df; border-radius: 8px; background: #fff; color: #18222d; box-shadow: 0 20px 54px rgb(15 23 42 / 26%); font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 14px; line-height: 1.45; letter-spacing: 0; }
        header { display: flex; align-items: center; gap: 11px; padding: 15px 16px; border-bottom: 1px solid #e3e8ed; }
        .mark { display: grid; place-items: center; width: 38px; height: 38px; flex: 0 0 38px; border-radius: 7px; background: #166534; color: #fff; font-size: 23px; font-weight: 700; }
        .title { min-width: 0; flex: 1; }
        h2 { margin: 0; color: #18222d; font-size: 17px; line-height: 1.25; letter-spacing: 0; }
        .state { display: flex; align-items: center; gap: 6px; margin-top: 3px; color: #667482; font-size: 12px; }
        .dot { width: 7px; height: 7px; border-radius: 50%; background: #9aa5b1; }
        .dot.online { background: #16a34a; box-shadow: 0 0 0 3px rgb(22 163 74 / 12%); }
        .close { display: grid; place-items: center; width: 34px; height: 34px; border: 0; border-radius: 6px; background: transparent; color: #52606d; font: 24px/1 Arial, sans-serif; cursor: pointer; }
        .close:hover { background: #f0f2f4; }
        main { padding: 18px 16px; }
        .eyebrow { margin-bottom: 5px; color: #708090; font-size: 11px; font-weight: 700; text-transform: uppercase; }
        .origin { overflow: hidden; border: 1px solid #dce2e8; border-radius: 6px; padding: 9px 10px; background: #f6f8fa; color: #18222d; font: 13px/1.4 ui-monospace, SFMono-Regular, Consolas, monospace; text-overflow: ellipsis; white-space: nowrap; }
        .note { margin: 11px 0 0; color: #667482; font-size: 12px; }
        footer { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 12px 16px; border-top: 1px solid #e3e8ed; background: #fafbfc; }
        button.command { min-height: 40px; border-radius: 6px; padding: 0 17px; font: inherit; font-weight: 650; cursor: pointer; }
        .start { border: 0; background: #166534; color: #fff; }
        .start:hover { background: #14532d; }
        .stop { border: 1px solid #dc2626; background: #fff; color: #b91c1c; }
        .stop:hover { background: #fef2f2; }
        button:focus-visible { outline: 3px solid rgb(22 101 52 / 25%); outline-offset: 2px; }
        button[disabled] { opacity: .6; cursor: wait; }
        @media (max-width: 480px) { .panel { top: 8px; right: 8px; width: calc(100vw - 16px); } }
        @media (prefers-reduced-motion: no-preference) { .panel { animation: enter 140ms ease-out; } @keyframes enter { from { opacity: 0; transform: translateY(-6px); } } }
      </style>
      <div class="backdrop" data-close></div>
      <aside class="panel" role="dialog" aria-modal="true" aria-labelledby="lhr-title">
        <header>
          <div class="mark" aria-hidden="true">↻</div>
          <div class="title"><h2 id="lhr-title">Local Hard Refresh</h2><div class="state" role="status" aria-live="polite"><span class="dot"></span><span class="state-text">Durum kontrol ediliyor</span></div></div>
          <button class="close" type="button" aria-label="Kapat" title="Kapat" data-close>×</button>
        </header>
        <main><div class="eyebrow">Aktif site</div><div class="origin" title="${origin}">${origin}</div><p class="note">HTML, CSS ve JavaScript kaynakları otomatik takip edilir.</p></main>
        <footer><button class="command stop" type="button" hidden>Durdur</button><button class="command start" type="button">Başlat</button></footer>
      </aside>`;

    const dot = shadow.querySelector(".dot");
    const stateText = shadow.querySelector(".state-text");
    const start = shadow.querySelector(".start");
    const stop = shadow.querySelector(".stop");

    function render(running, text) {
      dot.classList.toggle("online", running);
      stateText.textContent = text || (running ? "Otomatik yenileme açık" : "Otomatik yenileme kapalı");
      start.hidden = running;
      stop.hidden = !running;
      start.disabled = false;
      stop.disabled = false;
    }

    start.addEventListener("click", async () => {
      start.disabled = true;
      stateText.textContent = "Site izni bekleniyor";
      try {
        const result = await chrome.runtime.sendMessage({ type: "enable-browser-monitor", origin });
        render(Boolean(result?.ok), result?.ok ? undefined : (result?.error || "Başlatılamadı"));
      } catch (error) {
        render(false, error.message || "Başlatılamadı");
      }
    });

    stop.addEventListener("click", async () => {
      stop.disabled = true;
      stateText.textContent = "İzleme durduruluyor";
      try {
        const result = await chrome.runtime.sendMessage({ type: "disable-browser-monitor", origin });
        render(!result?.ok, result?.ok ? undefined : (result?.error || "Durdurulamadı"));
      } catch (error) {
        render(true, error.message || "Durdurulamadı");
      }
    });

    shadow.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closePanel();
        return;
      }
      if (event.key !== "Tab") return;

      const controls = [...shadow.querySelectorAll("button:not([hidden]):not([disabled])")];
      if (!controls.length) return;
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && shadow.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && shadow.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    shadow.querySelectorAll("[data-close]").forEach((element) => element.addEventListener("click", closePanel));
    chrome.storage.sync.get({ targets: [] }).then(({ targets }) => render(targets.includes(origin)));
    document.documentElement.appendChild(host);
    shadow.querySelector(".close").focus();
  }

  function closePanel() { host?.remove(); host = undefined; }
  function togglePanel() { if (host?.isConnected) closePanel(); else createPanel(); }
  chrome.runtime.onMessage.addListener((message) => { if (message.type === "toggle-panel") togglePanel(); });
})();
