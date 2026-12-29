window.Store = (() => {
  const KEY = "steward.state.v1"; // NEVER rename on updates — preserves all phone data!
  const IDB_NAME = "steward_backup_db";
  const IDB_STORE = "kv";
  const IDB_KEY = "state_v1";

  const defaults = () => ({
    version: 2,
    profile: {
      name: "Yilrit",
      city: "Jos, Nigeria",
      usdRate: 1550,
      hideBalances: false,
      visionVerse: "Write the vision, and make it plain upon tables, that he may run that readeth it.",
      visionRef: "Habakkuk 2:2 · 2027 Vision",
      pinHash: "",
      lockPrivate: false,
      lastBackupDate: ""
    },
    identities: [
      { id: "id_1", text: "I am a disciplined man of God — sound in health, calm in mind, and back playing football with joy." },
      { id: "id_2", text: "I steward every hour and every naira with wisdom: 10% Firstfruits first, zero leaks, lasting wealth." },
      { id: "id_3", text: "I build world-class AI and financial systems, earn steadily in USD, and give generously from overflow." },
      { id: "id_4", text: "I love intentionally — growing deeper with Jesus, my girlfriend, my family, and my community." }
    ],
    timerState: {
      label: "Deep Work",
      totalSecs: 50 * 60,
      remainingSecs: 50 * 60,
      running: false,
      endAt: 0,
      anchorId: "an_work1",
      history: []
    },
    timeBudget: [
      { id: "tb_sleep", label: "Sleep", hours: 7.5, color: "#334155" },
      { id: "tb_spirit", label: "Spirit & Body", hours: 2.5, color: "#10b981" },
      { id: "tb_meals", label: "Meals & Rest", hours: 2.5, color: "#14b8a6" },
      { id: "tb_work", label: "Deep Work", hours: 5.5, color: "#38bdf8" },
      { id: "tb_lean", label: "Lean 4", hours: 0.75, color: "#6366f1" },
      { id: "tb_people", label: "People", hours: 2.0, color: "#a78bfa" },
      { id: "tb_buffer", label: "Buffer", hours: 3.25, color: "#475569" }
    ],
    anchors: [
      { id: "an_morning", title: "Abide Quiet Time & Bible", slot: "Morning · 6:00 AM", duration: "60m", note: "Phone on airplane mode. Read, Speak It & pray first." },
      { id: "an_work1", title: "Deep Work Block 1 (#1 Priority)", slot: "9:00 – 11:30 AM", duration: "2.5h", note: "Heaviest engineering block. Phone in another room." },
      { id: "an_work2", title: "Deep Work Block 2", slot: "12:30 – 3:00 PM", duration: "2.5h", note: "Keep lighter on Wed/Fri fasting days before 3 PM break." },
      { id: "an_body", title: "Gym / Walk-Jog & Monthly Meds", slot: "Late Afternoon", duration: "45m", note: "Hernia-safe incline walk / controlled strength + 2.5L water." },
      { id: "an_lean4", title: "Lean 4 Hands-On Proving", slot: "7:00 – 7:45 PM", duration: "45m", note: "Active proving in VS Code or NNG4 — never passive browsing." },
      { id: "an_read", title: "Book Reading (Life Beyond Tech)", slot: "9:30 – 9:45 PM", duration: "15m", note: "Laptop closed by 9:30 PM. Read 10–15 calm minutes." },
      { id: "an_night", title: "Night Prayer Before Sleep", slot: "9:45 – 10:05 PM", duration: "20m", note: "Commit the day, healing, dreams & loved ones to God." }
    ],
    dailyChecks: {},
    tasks: [],
    tithePct: 10,
    pockets: [
      { id: "pk_tithe", name: "Tithe (Firstfruits)", pct: 10, balance: 0, monthlyTarget: 0, isTithe: true, note: "Always 10% first on every inflow." },
      { id: "pk_survival", name: "Daily Survival", pct: 35, balance: 0, monthlyTarget: 277000, note: "Food ₦100k, Data ₦36k, AI ₦35k, Lights ₦20k, Gas ₦15k, Gym ₦15k, Transport." },
      { id: "pk_health", name: "Health & Meds Shield", pct: 15, balance: 0, monthlyTarget: 70000, note: "₦20k monthly meds + untouchable ₦400k–₦500k emergency buffer." },
      { id: "pk_goals", name: "Rayfield & 2027 Goals", pct: 30, balance: 0, monthlyTarget: 250000, note: "House, Home Setup, Workspace, Solar, Mac, Phone, Car & Land." },
      { id: "pk_care", name: "Care & Relationships", pct: 12, balance: 0, monthlyTarget: 60000, note: "Girlfriend dates, family & friends inside a healthy monthly cap." },
      { id: "pk_usd", name: "USD / Growth Reserve", pct: 8, balance: 0, monthlyTarget: 50000, note: "Long-term reserve in USD/USDC & domain/tool buffer." }
    ],
    livingFloor: [
      { id: "fl_food", name: "Food", amount: 100000 },
      { id: "fl_data", name: "Data", amount: 36000 },
      { id: "fl_ai", name: "AI Subs", amount: 35000 },
      { id: "fl_lights", name: "Lights", amount: 20000 },
      { id: "fl_meds", name: "Meds", amount: 20000 },
      { id: "fl_gas", name: "Gas", amount: 15000 },
      { id: "fl_gym", name: "Gym", amount: 15000 },
      { id: "fl_trans", name: "Transport", amount: 36000 },
      { id: "fl_care", name: "Care", amount: 60000 },
      { id: "fl_shield", name: "Shield", amount: 50000 }
    ],
    transactions: [],
    shared: {
      holding: [],
      funds: [
        {
          id: "jf_biz",
          name: "Business Contribution",
          target: 0,
          note: "Joint business fund with my friend",
          members: ["Yilrit", "Friend"],
          entries: []
        }
      ]
    },
    goals: [
      { id: "g_desk", title: "Dental, Headset, Chair & 27\" Monitor", category: "Workspace", quarter: "Q1 2027", target: 550000, saved: 0, note: "Dental whitening + ergonomic setup for posture, migraines & remote interviews." },
      { id: "g_house", title: "Rayfield, Jos House (1st Year + Fees)", category: "Housing", quarter: "Q1–Q2 2027", target: 1000000, saved: 0, note: "Peaceful Rayfield environment; move calmly with cash in hand." },
      { id: "g_home", title: "Home Setup (Bed, Fridge, Cooker, Microwave, Fan)", category: "Housing", quarter: "Q2 2027", target: 1150000, saved: 0, note: "Quality bed for deep sleep + fridge & cooker for clean hernia-friendly meals." },
      { id: "g_solar", title: "Solar / Inverter System (1.5–2.5kVA)", category: "Workspace", quarter: "Q2 2027", target: 900000, saved: 0, note: "Zero NEPA interruptions during remote work and live builds." },
      { id: "g_mac", title: "New MacBook (M3/M4 · 16–24GB)", category: "Gadgets", quarter: "Q2–Q3 2027", target: 2200000, saved: 0, note: "Fast Rust, Soroban, Aiken & Lean 4 builds anywhere." },
      { id: "g_phone", title: "New Phone", category: "Gadgets", quarter: "Q2–Q3 2027", target: 650000, saved: 0, note: "Reliable daily driver for work, Abide & Steward." },
      { id: "g_car", title: "Clean Reliable Car", category: "Mobility", quarter: "Q3–Q4 2027", target: 6500000, saved: 0, note: "Comfortable Rayfield commute, gym, church & visiting family/friends." },
      { id: "g_land", title: "Land (Jos / Plateau Growth Corridor)", category: "Legacy", quarter: "Late 2027–2028", target: 3000000, saved: 0, note: "Turning tech & grant wins into real generational land in your name." }
    ],
    health: {
      startWeight: 97.7,
      targetWeight: 80.0,
      logs: [
        { id: "w_init", date: "2026-12-13", weight: 97.7, stomach: "Mild", migraine: "Calm", note: "Baseline logged. Believing God + steady doctor care + gentle gym." }
      ],
      footballSteps: [
        { id: "fb_1", title: "30-min brisk walk (3×/wk) with zero chest tightness", done: false },
        { id: "fb_2", title: "Reach 92 kg with hernia-safe strength & smaller meals", done: false },
        { id: "fb_3", title: "20-min easy walk/jog intervals pain-free", done: false },
        { id: "fb_4", title: "Reach 85 kg & light ball drills on the pitch", done: false },
        { id: "fb_5", title: "Play a full football game sound, strong & healthy", done: false }
      ]
    },
    lean4: {
      minutesGoal: 45,
      streak: 0,
      lastSessionDate: "",
      steps: [
        { id: "l4_1", phase: "Phase 1 · Wk 1–3", title: "Natural Number Game 4 (NNG4) — 100% worlds", note: "Master rfl, rw, induction, apply, exact, cases, omega.", done: false },
        { id: "l4_2", phase: "Phase 1 · Wk 1–3", title: "Functional Programming in Lean (FPiL) Ch. 1–4", note: "Inductive types, structures, typeclasses & monads.", done: false },
        { id: "l4_3", phase: "Phase 1 · Wk 1–3", title: "Start public lean4-journal repo (1 file/weekday)", note: "Visible daily discipline & muscle memory.", done: false },
        { id: "l4_4", phase: "Phase 2 · Wk 4–7", title: "Theorem Proving in Lean 4 (TPiL4) Ch. 1–8", note: "Dependent types, propositions as types, quantifiers & tactics.", done: false },
        { id: "l4_5", phase: "Phase 2 · Wk 4–7", title: "Mathematics in Lean (MIL) Ch. 1–4 in VS Code", note: "Practice simp, linarith, ring, rcases & aesop.", done: false },
        { id: "l4_6", phase: "Phase 3 · Wk 8–11", title: "Hitchhiker's Guide to Logical Verification (LoVe)", note: "Hoare logic, state machines & invariant proofs.", done: false },
        { id: "l4_7", phase: "Phase 3 · Wk 8–11", title: "Ship verified-treasury-lean4 (4 financial theorems, 0 sorry)", note: "Prove conservation, 24h cap, allowlist & single-use invoice.", done: false },
        { id: "l4_8", phase: "Phase 4 · Wk 12–16", title: "Connect agentdims × Lean 4 (Kernel = Proof) or Web3 FV", note: "Apply to formal-verification grants, labs & bounties.", done: false }
      ]
    },
    books: [
      { id: "bk_1", title: "The Pursuit of God", author: "A.W. Tozer", window: "Jan – Feb", category: "Faith", status: "Reading", progress: 10, note: "Fuels intimacy with Jesus & Sunday School teaching." },
      { id: "bk_2", title: "The Psychology of Money", author: "Morgan Housel", window: "Mar – Apr", category: "Money", status: "Planned", progress: 0, note: "Calm, wise wealth building & stewardship." },
      { id: "bk_3", title: "Atomic Habits", author: "James Clear", window: "May – Jun", category: "Habits", status: "Planned", progress: 0, note: "Simple daily systems that beat procrastination." },
      { id: "bk_4", title: "The 5 Love Languages", author: "Gary Chapman", window: "Jul – Aug", category: "Love", status: "Planned", progress: 0, note: "Great shared read with my girlfriend." },
      { id: "bk_5", title: "How to Win Friends & Influence People", author: "Dale Carnegie", window: "Sep – Oct", category: "People", status: "Planned", progress: 0, note: "Genuine warmth in visits, friendships & networking." },
      { id: "bk_6", title: "The 7 Habits of Highly Effective People", author: "Stephen Covey", window: "Nov – Dec", category: "Character", status: "Planned", progress: 0, note: "Aligning faith, purpose, time & whole-man leadership." }
    ],
    aiLogs: [
      { id: "ai_1", date: "2026-12-13", kind: "Build", title: "agentdims: Blind peer refutation + specialist lenses + USD cost tracking", note: "Next: record 45s demo GIF and publish publicly on GitHub, X & Show HN." }
    ],
    together: {
      partnerLabel: "Together",
      currentBook: "The 5 Love Languages — Gary Chapman",
      currentChapter: "Chapter 1",
      topics: [
        { id: "tp_1", text: "What does a peaceful, God-centered home in 2027–2028 look like to each of us?", discussed: false },
        { id: "tp_2", text: "What book or chapter should we read before our next date and discuss?", discussed: false },
        { id: "tp_3", text: "How can we encourage each other's health, faith, and personal goals this month?", discussed: false }
      ],
      notes: []
    },
    weeklyChecks: {},
    visits: [],
    calls: {
      people: [
        { id: "cl_mom", name: "Mom", relation: "Family", phone: "", cadence: "weekly", target: 2, note: "Check on her health & pray together", logs: [] },
        { id: "cl_gf", name: "Girlfriend", relation: "Love", phone: "", cadence: "weekly", target: 3, note: "Voice catch-up & shared book talk", logs: [] },
        { id: "cl_friend", name: "Close Friend", relation: "Friend", phone: "", cadence: "monthly", target: 2, note: "Real voice catch-up — don't just text", logs: [] }
      ],
      promises: []
    },
    outreach: [
      { id: "out_1", date: "2026-12-14", target: "Gean Labs Boundary Message", channel: "Direct", status: "Planned", note: "Move to paid arrangement, remote/async, or clean 2-week handover." }
    ]
  });

  // Safe forward-only schema migration: NEVER wipes user arrays or balances when new features ship
  const migrateState = (saved) => {
    const base = defaults();
    if (!saved || typeof saved !== "object") return base;
    const out = { ...base, ...saved, version: base.version };
    out.profile = { ...base.profile, ...(saved.profile || {}) };
    out.health = { ...base.health, ...(saved.health || {}) };
    out.lean4 = { ...base.lean4, ...(saved.lean4 || {}) };
    out.together = { ...base.together, ...(saved.together || {}) };
    out.calls = { ...base.calls, ...(saved.calls || {}) };
    if (!Array.isArray(out.calls.people)) out.calls.people = base.calls.people;
    if (!Array.isArray(out.calls.promises)) out.calls.promises = [];
    out.timerState = { ...base.timerState, ...(saved.timerState || {}) };
    if (!Array.isArray(out.identities) || out.identities.length === 0) out.identities = base.identities;
    if (!Array.isArray(out.timeBudget)) {
      out.timeBudget = base.timeBudget;
    } else {
      // Refresh legacy muddy/yellow default bar colors while preserving custom hours
      const paletteById = Object.fromEntries(base.timeBudget.map((b) => [b.id, b.color]));
      out.timeBudget = out.timeBudget.map((b) => (paletteById[b.id] ? { ...b, color: paletteById[b.id] } : b));
    }
    if (!Array.isArray(out.anchors)) out.anchors = base.anchors;
    if (!Array.isArray(out.tasks)) out.tasks = [];
    if (!Array.isArray(out.pockets)) out.pockets = base.pockets;
    if (!Array.isArray(out.livingFloor) || out.livingFloor.length === 0) out.livingFloor = base.livingFloor;
    if (!Array.isArray(out.goals)) out.goals = base.goals;
    if (!Array.isArray(out.books)) out.books = base.books;
    if (!Array.isArray(out.aiLogs)) out.aiLogs = base.aiLogs;
    if (!Array.isArray(out.transactions)) out.transactions = [];
    out.shared = { ...base.shared, ...(saved.shared || {}) };
    if (!Array.isArray(out.shared.holding)) out.shared.holding = [];
    if (!Array.isArray(out.shared.funds)) out.shared.funds = base.shared.funds;
    if (!Array.isArray(out.visits)) out.visits = [];
    if (!Array.isArray(out.outreach)) out.outreach = base.outreach;
    return out;
  };

  // Shadow IndexedDB backup so mobile browsers never silently lose data
  const openIDB = () =>
    new Promise((resolve, reject) => {
      if (!window.indexedDB) return resolve(null);
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

  const mirrorToIDB = (jsonStr) => {
    openIDB().then((db) => {
      if (!db) return;
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(jsonStr, IDB_KEY);
    }).catch(() => {});
  };

  const recoverFromIDB = (onRecovered) => {
    if (localStorage.getItem(KEY)) return;
    openIDB().then((db) => {
      if (!db) return;
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        if (req.result) {
          try {
            state = migrateState(JSON.parse(req.result));
            localStorage.setItem(KEY, JSON.stringify(state));
            if (onRecovered) onRecovered();
          } catch {}
        }
      };
    }).catch(() => {});
  };

  let state = (() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      return migrateState(JSON.parse(raw));
    } catch {
      return defaults();
    }
  })();

  const save = () => {
    try {
      const json = JSON.stringify(state);
      localStorage.setItem(KEY, json);
      mirrorToIDB(json);
    } catch {}
  };

  const get = () => state;

  const update = (mutator) => {
    mutator(state);
    save();
  };

  const reset = () => {
    state = defaults();
    save();
  };

  const exportJson = () => {
    state.profile.lastBackupDate = new Date().toISOString().slice(0, 10);
    save();
    return JSON.stringify(state, null, 2);
  };

  const importJson = (text) => {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.pockets)) {
      throw new Error("Invalid Steward backup file.");
    }
    state = migrateState(parsed);
    save();
  };

  const hashPin = async (pin) => {
    const str = `steward.pin::${pin}`;
    if (crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return (h >>> 0).toString(16);
  };

  // Request persistent storage permission from browser (prevents OS eviction on phones)
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }

  return { get, update, save, reset, exportJson, importJson, hashPin, recoverFromIDB };
})();
