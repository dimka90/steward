window.Timers = (() => {
  let tickId = null;

  const fmt = (secs) => {
    const s = Math.max(0, Math.floor(secs));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`
      : `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  };

  // Gentle Web Audio chime when timer completes (zero external audio files needed)
  const playChime = () => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + i * 0.18;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.65);
      });
    } catch {}
  };

  const getRemaining = () => {
    const t = Store.get().timerState;
    if (!t) return 0;
    if (t.running && t.endAt) {
      return Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000));
    }
    return Math.max(0, Math.floor(t.remainingSecs || 0));
  };

  const complete = (app, silent = false) => {
    const t = Store.get().timerState;
    const mins = Math.max(1, Math.round((t.totalSecs || 60) / 60));
    const label = t.label || "Focus Session";
    const anchorId = t.anchorId || "";
    const today = UI.todayKey();

    Store.update((s) => {
      s.timerState.running = false;
      s.timerState.endAt = 0;
      s.timerState.remainingSecs = s.timerState.totalSecs;
      s.timerState.history = s.timerState.history || [];
      s.timerState.history.unshift({ id: UI.uid("tm"), date: today, label, mins });
      s.timerState.history = s.timerState.history.slice(0, 30);

      if (anchorId) {
        s.dailyChecks[today] = s.dailyChecks[today] || {};
        s.dailyChecks[today][anchorId] = true;
      }
      if (anchorId === "an_lean4" && s.lean4.lastSessionDate !== today) {
        s.lean4.streak = (s.lean4.streak || 0) + 1;
        s.lean4.lastSessionDate = today;
      }
    });

    if (!silent) {
      playChime();
      UI.toast(`${label} (${mins}m) complete!`);
    }
    updateFloatingPill();
    if (app) app.render();
  };

  const setPreset = (label, minutes, anchorId = "") => {
    const secs = Math.max(60, Math.round(minutes * 60));
    Store.update((s) => {
      s.timerState.label = label;
      s.timerState.totalSecs = secs;
      s.timerState.remainingSecs = secs;
      s.timerState.running = false;
      s.timerState.endAt = 0;
      s.timerState.anchorId = anchorId;
    });
    updateFloatingPill();
  };

  const toggle = (app) => {
    const t = Store.get().timerState;
    if (t.running) {
      const rem = getRemaining();
      Store.update((s) => {
        s.timerState.running = false;
        s.timerState.endAt = 0;
        s.timerState.remainingSecs = rem;
      });
    } else {
      const rem = getRemaining() || t.totalSecs || 25 * 60;
      Store.update((s) => {
        s.timerState.running = true;
        s.timerState.remainingSecs = rem;
        s.timerState.endAt = Date.now() + rem * 1000;
      });
    }
    ensureLoop(app);
    updateFloatingPill();
  };

  const reset = () => {
    Store.update((s) => {
      s.timerState.running = false;
      s.timerState.endAt = 0;
      s.timerState.remainingSecs = s.timerState.totalSecs || 25 * 60;
    });
    updateFloatingPill();
  };

  const updateFloatingPill = () => {
    const pill = document.getElementById("timerPill");
    if (!pill) return;
    const t = Store.get().timerState;
    if (t && t.running) {
      pill.classList.remove("hidden");
      pill.querySelector("#tpLabel").textContent = t.label;
      pill.querySelector("#tpClock").textContent = fmt(getRemaining());
    } else {
      pill.classList.add("hidden");
    }
  };

  const ensureLoop = (app) => {
    if (tickId) return;
    tickId = setInterval(() => {
      const t = Store.get().timerState;
      if (!t || !t.running) return;
      const rem = getRemaining();
      const sheetClock = document.getElementById("ftClock");
      if (sheetClock) sheetClock.textContent = fmt(rem);
      const l4Clock = document.getElementById("l4Clock");
      if (l4Clock && t.anchorId === "an_lean4") l4Clock.textContent = fmt(rem);
      updateFloatingPill();
      if (rem <= 0) {
        complete(app);
        const modal = document.getElementById("ftToggle");
        if (modal) modal.innerHTML = `${Icons("play", 16)} Start`;
      }
    }, 500);
  };

  const openStudio = (app, presetOpt = null) => {
    if (presetOpt) {
      const cur = Store.get().timerState;
      if (!cur.running) setPreset(presetOpt.label, presetOpt.minutes, presetOpt.anchorId || "");
    }
    ensureLoop(app);

    const presets = [
      { label: "Deep Work", mins: 50, anchorId: "an_work1" },
      { label: "Deep Sprint", mins: 90, anchorId: "an_work1" },
      { label: "Lean 4", mins: 45, anchorId: "an_lean4" },
      { label: "Book Read", mins: 15, anchorId: "an_read" },
      { label: "Night Prayer", mins: 20, anchorId: "an_night" },
      { label: "Workout", mins: 30, anchorId: "an_body" }
    ];

    const renderBody = (body, close) => {
      const t = Store.get().timerState;
      const rem = getRemaining();
      body.innerHTML = `
        <h3>Focus & Routine Timers</h3>
        <p class="sheet-sub">Runs accurately even if you switch tabs or lock your phone.</p>
        <div class="chips" style="margin-top:8px">
          ${presets.map((p, i) => `
            <button class="chip ${t.label === p.label && Math.round(t.totalSecs / 60) === p.mins ? "on" : ""}" data-pr="${i}">${p.label} · ${p.mins}m</button>
          `).join("")}
        </div>
        <div class="timer-card" style="padding:16px 8px 10px">
          <div class="muted" style="font-size:12.5px;font-weight:700;text-transform:uppercase;letter-spacing:.08em">${UI.esc(t.label)}</div>
          <div class="timer-clock" id="ftClock">${fmt(rem)}</div>
          <div class="timer-acts">
            <button class="btn primary" id="ftToggle">${t.running ? `${Icons("pause", 16)} Pause` : `${Icons("play", 16)} Start`}</button>
            <button class="btn" id="ftReset" aria-label="Reset">${Icons("refresh", 16)}</button>
            <button class="btn gold" id="ftDone">${Icons("check", 16)} Complete</button>
          </div>
        </div>
        <div style="border-top:1px solid var(--line);padding-top:10px;margin-top:8px">
          <div class="label" style="margin-top:0">Custom timer (any label & minutes)</div>
          <div style="display:flex;gap:8px">
            <input class="field" id="ctLabel" placeholder="e.g. TekPay Sprint" style="flex:1" />
            <input class="field tnum" id="ctMins" type="number" min="1" max="240" value="25" style="width:74px;text-align:center" />
            <button class="btn" id="ctSet">Set</button>
          </div>
        </div>
        ${(t.history && t.history.length > 0) ? `
          <div class="h" style="margin:14px 0 6px"><span>Recent Sessions</span><small>${t.history.length} logged</small></div>
          <div class="card compact-list">
            ${t.history.slice(0, 3).map((h) => `
              <div class="row">
                <div class="what"><b>${UI.esc(h.label)}</b><span>${UI.fmtDate(h.date)}</span></div>
                <span class="tag ok">${h.mins} min</span>
              </div>
            `).join("")}
          </div>
        ` : ""}
      `;

      body.querySelectorAll("[data-pr]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const p = presets[Number(btn.dataset.pr)];
          setPreset(p.label, p.mins, p.anchorId);
          renderBody(body, close);
        });
      });

      body.querySelector("#ftToggle").addEventListener("click", () => {
        toggle(app);
        renderBody(body, close);
      });

      body.querySelector("#ftReset").addEventListener("click", () => {
        reset();
        renderBody(body, close);
      });

      body.querySelector("#ftDone").addEventListener("click", () => {
        complete(app);
        close();
      });

      body.querySelector("#ctSet").addEventListener("click", () => {
        const lbl = body.querySelector("#ctLabel").value.trim() || "Custom Focus";
        const mins = Math.max(1, Math.min(240, Number(body.querySelector("#ctMins").value) || 25));
        setPreset(lbl, mins, "");
        UI.toast(`Set ${lbl} (${mins}m)`);
        renderBody(body, close);
      });
    };

    UI.openSheet("", (body, close) => renderBody(body, close));
  };

  // Export native phone calendar reminders (.ics) — reliable daily alerts even when PWA is closed
  const downloadCalendarReminders = () => {
    const st = Store.get();
    const firstGoal = st.goals.find((g) => g.saved < g.target) || st.goals[0];
    const goalLine = firstGoal ? `Focus goal: ${firstGoal.title}` : "Stay faithful to your 2027 vision.";
    const pad = (n) => String(n).padStart(2, "0");
    const now = new Date();
    const ymd = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;

    const callNames = ((st.calls && st.calls.people) || []).map((p) => p.name).join(", ");
    const callDesc = callNames
      ? `Open Call Circle in Steward and check in with: ${callNames}.`
      : "Open Call Circle in Steward, fulfill any call promises, and check in with family & friends.";

    const events = [
      { uid: "steward-morning", h: 6, m: 0, dur: 60, rrule: "FREQ=DAILY", title: "Steward · Quiet Time, Identity & Abide", desc: `Phone away first. Read Abide, speak who you are becoming, and pray. ${goalLine}` },
      { uid: "steward-work1", h: 9, m: 0, dur: 150, rrule: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR", title: "Steward · Deep Work Block 1 (#1 Priority)", desc: `Phone in another room. Build what grows your income and 2027 vision. ${goalLine}` },
      { uid: "steward-outreach", h: 16, m: 0, dur: 30, rrule: "FREQ=WEEKLY;BYDAY=TU,TH", title: "Steward · 3 Income & Remote Outreach Touches", desc: "Send 3 surgical founder/client/grant messages with your live links." },
      { uid: "steward-calls", h: 18, m: 30, dur: 15, rrule: "FREQ=WEEKLY;BYDAY=MO,WE,SA", title: "Steward · Call Circle Window (15m)", desc: callDesc },
      { uid: "steward-lean4", h: 19, m: 0, dur: 45, rrule: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR", title: "Steward · Lean 4 (45m Hands-On Proving)", desc: "Open VS Code or NNG4 and prove actively for 45 minutes." },
      { uid: "steward-night", h: 21, m: 30, dur: 35, rrule: "FREQ=DAILY", title: "Steward · Close Laptop, Read & Night Prayer", desc: "Screens off. Read 10–15 calm minutes, pray over healing & tomorrow, sleep on time." },
      { uid: "steward-sunday", h: 18, m: 0, dur: 20, rrule: "FREQ=WEEKLY;BYDAY=SU", title: "Steward · Weekly Goals & Money Check-In", desc: "Review 5 pockets, log weight check-in, plan girlfriend date & 1 family/friend visit." }
    ];

    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Steward//Personal Companion//EN", "CALSCALE:GREGORIAN"];
    events.forEach((ev) => {
      const endMins = ev.h * 60 + ev.m + ev.dur;
      const eh = Math.floor(endMins / 60) % 24;
      const em = endMins % 60;
      lines.push(
        "BEGIN:VEVENT",
        `UID:${ev.uid}@steward.local`,
        `DTSTAMP:${ymd}T060000Z`,
        `DTSTART:${ymd}T${pad(ev.h)}${pad(ev.m)}00`,
        `DTEND:${ymd}T${pad(eh)}${pad(em)}00`,
        `RRULE:${ev.rrule}`,
        `SUMMARY:${ev.title}`,
        `DESCRIPTION:${ev.desc}`,
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${ev.title}`,
        "TRIGGER:-PT5M",
        "END:VALARM",
        "END:VEVENT"
      );
    });
    lines.push("END:VCALENDAR");

    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "steward-daily-reminders.ics";
    a.click();
    URL.revokeObjectURL(a.href);
    UI.toast("Calendar reminders (.ics) downloaded!");
  };

  return { fmt, getRemaining, setPreset, toggle, reset, complete, openStudio, ensureLoop, updateFloatingPill, downloadCalendarReminders };
})();
