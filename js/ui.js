window.UI = (() => {
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const todayKey = (d = new Date()) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const weekKey = (d = new Date()) => {
    const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((tmp - yearStart) / 86400000 + 1) / 7);
    return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
  };

  const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

  const daysAgoLabel = (iso) => {
    if (!iso) return "Not called yet";
    const then = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
    if (isNaN(then)) return "";
    const now = new Date();
    const diff = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(then.getFullYear(), then.getMonth(), then.getDate())) / 86400000);
    if (diff <= 0) return "Called today";
    if (diff === 1) return "Called yesterday";
    return `${diff}d ago`;
  };

  const isFastingDay = (d = new Date()) => {
    const day = d.getDay(); // 3 = Wed, 5 = Fri
    return day === 3 || day === 5;
  };

  const greeting = (name = "Dimka") => {
    const h = new Date().getHours();
    const part = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
    return `${part}, ${name}`;
  };

  const daysTo2027 = () => {
    const now = new Date();
    const target = new Date(2027, 0, 1);
    const diff = Math.ceil((target - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    return diff;
  };

  const fmtNGN = (n) => {
    const val = Math.round(Number(n) || 0);
    return "₦" + val.toLocaleString("en-NG");
  };

  const fmtCompactNGN = (n) => {
    const v = Number(n) || 0;
    if (v >= 1_000_000) return `₦${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 2)}M`;
    if (v >= 1_000) return `₦${Math.round(v / 1_000)}k`;
    return `₦${Math.round(v)}`;
  };

  const fmtUSD = (ngn, rate = 1550) => {
    const usd = (Number(ngn) || 0) / Math.max(1, Number(rate) || 1550);
    return "$" + Math.round(usd).toLocaleString("en-US");
  };

  const fmtDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  };

  let toastTimer = null;
  const toast = (msg) => {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  };

  const closeAllDrops = (except = null) => {
    document.querySelectorAll(".cselect.open").forEach((el) => {
      if (el !== except) {
        el.classList.remove("open");
        const trig = el.querySelector(".cselect-btn");
        if (trig) trig.setAttribute("aria-expanded", "false");
      }
    });
  };

  const enhanceSelects = (container) => {
    container.querySelectorAll("select.field").forEach((sel) => {
      if (sel.dataset.enhanced) return;
      sel.dataset.enhanced = "1";
      sel.classList.add("cselect-native");

      const wrap = document.createElement("div");
      wrap.className = "cselect";
      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cselect-btn";
      btn.setAttribute("aria-haspopup", "listbox");
      btn.setAttribute("aria-expanded", "false");

      const menu = document.createElement("div");
      menu.className = "cselect-menu";
      menu.setAttribute("role", "listbox");

      const sync = () => {
        const curOpt = sel.options[sel.selectedIndex];
        btn.innerHTML = `<span class="cselect-val">${esc(curOpt ? curOpt.textContent : "")}</span><span class="cselect-ic">${Icons("chevDown", 16)}</span>`;
        menu.innerHTML = Array.from(sel.options).map((opt, i) => `
          <button type="button" class="cselect-opt ${i === sel.selectedIndex ? "on" : ""}" role="option" aria-selected="${i === sel.selectedIndex ? "true" : "false"}" data-idx="${i}">
            <span>${esc(opt.textContent)}</span>
            ${i === sel.selectedIndex ? `<span class="cselect-chk">${Icons("check", 14)}</span>` : ""}
          </button>
        `).join("");

        menu.querySelectorAll(".cselect-opt").forEach((optBtn) => {
          optBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            sel.selectedIndex = Number(optBtn.dataset.idx);
            sel.dispatchEvent(new Event("change", { bubbles: true }));
            sync();
            closeAllDrops();
            btn.focus();
          });
        });
      };

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !wrap.classList.contains("open");
        closeAllDrops(wrap);
        wrap.classList.toggle("open", willOpen);
        btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        if (willOpen) {
          // Flip menu upward if near bottom of sheet panel
          const rect = btn.getBoundingClientRect();
          const spaceBelow = window.innerHeight - rect.bottom;
          wrap.classList.toggle("drop-up", spaceBelow < 220);
        }
      });

      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const dir = e.key === "ArrowDown" ? 1 : -1;
          const next = Math.max(0, Math.min(sel.options.length - 1, sel.selectedIndex + dir));
          if (next !== sel.selectedIndex) {
            sel.selectedIndex = next;
            sel.dispatchEvent(new Event("change", { bubbles: true }));
            sync();
          }
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          btn.click();
        }
      });

      wrap.appendChild(btn);
      wrap.appendChild(menu);
      sync();
    });
  };

  let lastFocus = null;

  const openSheet = (html, bindFn) => {
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const scrim = document.getElementById("scrim");
    const sheet = document.getElementById("sheet");
    const body = document.getElementById("sheetBody");
    body.innerHTML = html;
    enhanceSelects(body);
    scrim.classList.add("open");
    sheet.classList.add("open");
    if (bindFn) bindFn(body, closeSheet);
    // Keep keyboard/a11y focus inside the sheet WITHOUT triggering the mobile virtual keyboard on inputs
    const closeBtn = document.getElementById("sheetCloseBtn");
    if (closeBtn) setTimeout(() => closeBtn.focus({ preventScroll: true }), 50);
  };

  const closeSheet = () => {
    closeAllDrops();
    document.getElementById("scrim").classList.remove("open");
    document.getElementById("sheet").classList.remove("open");
    if (lastFocus && document.contains(lastFocus)) {
      lastFocus.focus({ preventScroll: true });
      lastFocus = null;
    }
  };

  let askResolve = null;
  const confirm = ({ title, text, yes = "Confirm", no = "Go back", danger = false }) =>
    new Promise((resolve) => {
      askResolve = resolve;
      const box = document.getElementById("ask");
      document.getElementById("askTitle").textContent = title;
      document.getElementById("askText").textContent = text;
      document.getElementById("askYes").textContent = yes;
      document.getElementById("askNo").textContent = no;
      box.classList.toggle("danger", !!danger);
      document.getElementById("askScrim").classList.add("open");
      box.classList.add("open");
    });

  const closeAsk = (result) => {
    document.getElementById("askScrim").classList.remove("open");
    document.getElementById("ask").classList.remove("open");
    if (askResolve) {
      const fn = askResolve;
      askResolve = null;
      fn(result);
    }
  };

  const initModals = () => {
    document.getElementById("scrim").addEventListener("click", closeSheet);
    const closeBtn = document.getElementById("sheetCloseBtn");
    if (closeBtn) {
      closeBtn.innerHTML = Icons("close", 18);
      closeBtn.addEventListener("click", closeSheet);
    }
    document.getElementById("askScrim").addEventListener("click", () => closeAsk(false));
    document.getElementById("askNo").addEventListener("click", () => closeAsk(false));
    document.getElementById("askYes").addEventListener("click", () => closeAsk(true));
    document.addEventListener("click", () => closeAllDrops());
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (document.querySelector(".cselect.open")) return closeAllDrops();
      if (document.getElementById("ask").classList.contains("open")) return closeAsk(false);
      if (document.getElementById("sheet").classList.contains("open")) closeSheet();
    });
  };

  const uid = (prefix = "id") => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  return {
    esc, todayKey, weekKey, monthKey, daysAgoLabel, isFastingDay, greeting, daysTo2027,
    fmtNGN, fmtCompactNGN, fmtUSD, fmtDate, toast, openSheet, closeSheet, enhanceSelects, confirm, initModals, uid
  };
})();
