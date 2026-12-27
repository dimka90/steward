(() => {
  let tab = "today";
  let subPage = null;
  let unlocked = false;
  let installPrompt = null;

  const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const wasInstalled = () => { try { return localStorage.getItem("steward.installed") === "1"; } catch { return false; } };

  const syncInstallBtn = () => {
    const btn = document.getElementById("installBtn");
    const help = document.getElementById("installHelp");
    if (!btn) return;
    if (isStandalone() || wasInstalled()) {
      btn.textContent = isStandalone() ? "Installed ✓" : "Installed ✓ · open from your home screen";
      btn.disabled = true;
      if (help) help.classList.add("hidden");
    } else {
      btn.textContent = "Install on this phone";
      btn.disabled = false;
    }
  };

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installPrompt = e;
    try { localStorage.removeItem("steward.installed"); } catch {}
    syncInstallBtn();
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    try { localStorage.setItem("steward.installed", "1"); } catch {}
    UI.toast("Steward installed!");
    syncInstallBtn();
  });

  const triggerInstall = async () => {
    if (installPrompt) {
      const p = installPrompt;
      installPrompt = null;
      try {
        p.prompt();
        await p.userChoice;
      } catch {}
      syncInstallBtn();
      return;
    }
    const help = document.getElementById("installHelp");
    if (!help) return;
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    help.textContent = isIOS
      ? "In Safari: tap the Share button at the bottom, then tap Add to Home Screen."
      : "In Chrome: tap the ⋮ menu in the top corner, then tap Install app (or Add to Home screen).";
    help.classList.remove("hidden");
  };

  const titles = {
    today: "Today",
    money: "Money",
    goals: "2027 Vision",
    learn: "Learn & Grow",
    more: "More",
    together: "Together",
    people: "People & Calls",
    income: "Income Pipeline",
    settings: "Settings"
  };

  const renderThemeBtn = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    const btn = document.getElementById("themeBtn");
    btn.innerHTML = Icons(dark ? "sun" : "moon", 19);
    const meta = document.getElementById("themeColor");
    if (meta) meta.content = dark ? "#0d1012" : "#f6f7f6";
  };

  const toggleTheme = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    if (dark) {
      delete document.documentElement.dataset.theme;
      localStorage.setItem("steward.theme", "light");
    } else {
      document.documentElement.dataset.theme = "dark";
      localStorage.setItem("steward.theme", "dark");
    }
    renderThemeBtn();
  };

  const renderPinGate = (root, onSuccess) => {
    let entry = "";
    root.innerHTML = `
      <div class="lock view">
        <div class="ic">${Icons("lock", 26)}</div>
        <h3 style="margin:0 0 4px">Private Space</h3>
        <div class="muted" style="font-size:13.5px">Enter your 4-digit PIN to continue</div>
        <div class="dots" id="pinDots"><i></i><i></i><i></i><i></i></div>
        <div class="msg" id="pinMsg"></div>
        <div class="keypad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-k="${n}">${n}</button>`).join("")}
          <button class="blank"></button>
          <button data-k="0">0</button>
          <button data-k="del" aria-label="Backspace">⌫</button>
        </div>
      </div>
    `;
    const dots = root.querySelectorAll("#pinDots i");
    const msg = root.querySelector("#pinMsg");
    const sync = () => dots.forEach((d, i) => d.classList.toggle("on", i < entry.length));

    root.querySelectorAll("[data-k]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const k = btn.dataset.k;
        if (k === "del") {
          entry = entry.slice(0, -1);
          msg.textContent = "";
          sync();
          return;
        }
        if (entry.length >= 4) return;
        entry += k;
        sync();
        if (entry.length === 4) {
          const hash = await Store.hashPin(entry);
          if (hash === Store.get().profile.pinHash) {
            unlocked = true;
            onSuccess();
          } else {
            msg.textContent = "Wrong PIN — try again";
            const box = root.querySelector("#pinDots");
            box.classList.add("shake");
            setTimeout(() => { box.classList.remove("shake"); entry = ""; sync(); }, 360);
          }
        }
      });
    });
  };

  const app = {
    go(nextTab, opts = {}) {
      tab = nextTab;
      subPage = null;
      app.render(opts);
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    openSub(page, opts = {}) {
      subPage = page;
      app.render(opts);
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    toggleTheme,
    triggerInstall,
    syncInstallBtn,
    render(opts = {}) {
      const st = Store.get();
      const header = document.getElementById("appHeader");
      const backBtn = document.getElementById("backBtn");
      const appIcon = document.getElementById("appIcon");
      const hello = document.getElementById("hello");
      const pageTitle = document.getElementById("pageTitle");
      const main = document.getElementById("main");

      const isHome = tab === "today" && !subPage;
      header.classList.toggle("home-head", isHome);
      appIcon.classList.toggle("hidden", !isHome);
      backBtn.classList.toggle("hidden", !subPage);

      hello.textContent = isHome ? UI.greeting(st.profile.name) : "";
      hello.classList.toggle("hidden", !isHome);
      pageTitle.textContent = titles[subPage || tab] || "Steward";

      const activeNav = subPage ? "more" : tab;
      document.querySelectorAll("nav button").forEach((b) => {
        b.classList.toggle("on", b.dataset.tab === activeNav);
      });

      const needsPin = st.profile.lockPrivate && st.profile.pinHash && !unlocked && (tab === "money" || subPage === "together");
      if (needsPin) {
        renderPinGate(main, () => app.render(opts));
        return;
      }

      if (subPage === "together") return MoreView.renderTogether(main, app);
      if (subPage === "people") return MoreView.renderPeople(main, app, opts);
      if (subPage === "income") return MoreView.renderIncome(main, app);
      if (subPage === "settings") return MoreView.renderSettings(main, app);

      if (tab === "today") return TodayView.render(main, app);
      if (tab === "money") return MoneyView.render(main, app, opts);
      if (tab === "goals") return GoalsView.render(main, app, opts);
      if (tab === "learn") return LearnView.render(main, app, opts);
      if (tab === "more") return MoreView.renderHub(main, app);
    }
  };

  // Mount icons & listeners
  document.querySelectorAll("nav button [data-icon]").forEach((sp) => {
    sp.innerHTML = Icons(sp.dataset.icon, 21);
  });
  document.getElementById("backBtn").innerHTML = Icons("back", 20);
  document.getElementById("backBtn").addEventListener("click", () => {
    subPage = null;
    app.render();
  });
  document.getElementById("themeBtn").addEventListener("click", toggleTheme);
  document.querySelectorAll("nav button").forEach((b) => {
    b.addEventListener("click", () => app.go(b.dataset.tab));
  });

  UI.initModals();
  renderThemeBtn();
  document.getElementById("timerPill").addEventListener("click", () => Timers.openStudio(app));
  Timers.ensureLoop(app);
  Timers.updateFloatingPill();
  Store.recoverFromIDB(() => app.render());
  app.render();

  document.addEventListener("visibilitychange", () => {
    const st = Store.get();
    if (!st.profile.lockPrivate || !st.profile.pinHash) return;
    if (document.visibilityState === "hidden") {
      unlocked = false;
    } else if (document.visibilityState === "visible" && (tab === "money" || subPage === "together")) {
      app.render();
    }
  });

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js").then((reg) => {
      const showUpdate = (worker) => {
        const bar = document.getElementById("updateBar");
        if (!bar) return;
        bar.classList.remove("hidden");
        bar.onclick = () => {
          if (worker) worker.postMessage({ type: "SKIP_WAITING" });
          location.reload();
        };
      };
      if (reg.waiting) showUpdate(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const next = reg.installing;
        if (!next) return;
        next.addEventListener("statechange", () => {
          if (next.state === "installed" && navigator.serviceWorker.controller) {
            showUpdate(next);
          }
        });
      });
    }).catch(() => {});
  }
})();
