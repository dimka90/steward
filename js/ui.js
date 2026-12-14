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

  const openSheet = (html, bindFn) => {
    const scrim = document.getElementById("scrim");
    const sheet = document.getElementById("sheet");
    const body = document.getElementById("sheetBody");
    body.innerHTML = `<div class="grab"></div>${html}`;
    scrim.classList.add("open");
    sheet.classList.add("open");
    if (bindFn) bindFn(body, closeSheet);
  };

  const closeSheet = () => {
    document.getElementById("scrim").classList.remove("open");
    document.getElementById("sheet").classList.remove("open");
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
    document.getElementById("askScrim").addEventListener("click", () => closeAsk(false));
    document.getElementById("askNo").addEventListener("click", () => closeAsk(false));
    document.getElementById("askYes").addEventListener("click", () => closeAsk(true));
  };

  const uid = (prefix = "id") => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  return {
    esc, todayKey, weekKey, isFastingDay, greeting, daysTo2027,
    fmtNGN, fmtCompactNGN, fmtUSD, fmtDate, toast, openSheet, closeSheet, confirm, initModals, uid
  };
})();
