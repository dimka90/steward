window.TodayView = (() => {
  let prayerTimer = null;
  let prayerSecs = 15 * 60;
  let prayerRunning = false;

  const fmtClock = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const render = (root, app) => {
    const st = Store.get();
    const today = UI.todayKey();
    const checks = st.dailyChecks[today] || {};
    const doneCount = st.anchors.filter((a) => checks[a.id]).length;
    const totalAnchors = st.anchors.length;
    const d2027 = UI.daysTo2027();
    const countdownLabel = d2027 > 0 ? `${d2027} days to 2027` : `2027 · Day ${Math.abs(d2027) + 1}`;
    const totalHrs = st.timeBudget.reduce((s, b) => s + (Number(b.hours) || 0), 0);
    const fasting = UI.isFastingDay();
    const hide = !!st.profile.hideBalances;

    const survivalPocket = st.pockets.find((p) => p.id === "pk_survival") || st.pockets[1] || { balance: 0 };
    const totalBal = st.pockets.reduce((s, p) => s + (Number(p.balance) || 0), 0);
    const goalTarget = st.goals.reduce((s, g) => s + (Number(g.target) || 0), 0);
    const goalSaved = st.goals.reduce((s, g) => s + Math.min(Number(g.saved) || 0, Number(g.target) || 0), 0);
    const goalPct = goalTarget ? Math.round((goalSaved / goalTarget) * 100) : 0;

    const latestTx = st.transactions[0];
    const tickerText = latestTx
      ? `${latestTx.label} · ${latestTx.type === "in" ? "+" : "-"}${hide ? "****" : UI.fmtNGN(latestTx.amount)}`
      : `${countdownLabel} · ${doneCount}/${totalAnchors} anchors done today`;

    const leanDone = !!checks["an_lean4"];
    const nightDone = !!checks["an_night"];
    const nextAnchor = st.anchors.find((a) => !checks[a.id]) || st.anchors[0];
    const allDone = totalAnchors > 0 && doneCount === totalAnchors;
    const ids = st.identities && st.identities.length ? st.identities : [{ id: "id_def", text: st.profile.visionVerse }];
    const dayIdx = Math.floor(Date.now() / 86400000) % ids.length;
    const todayIdentity = ids[dayIdx];
    const nextGoal = st.goals.find((g) => g.saved < g.target) || st.goals[0];

    root.innerHTML = `
      <div class="view">
        <section class="balance-card tap" id="cardAvail">
          <div style="min-width:0">
            <div class="bc-lbl">Available Balance <button class="eye-btn" id="toggleEye1" aria-label="Toggle privacy">${Icons(hide ? "eyeOff" : "eye", 15)}</button></div>
            <div class="bc-val tnum">${hide ? "****" : UI.fmtNGN(totalBal)}</div>
            <div class="bc-sub">${st.tithePct}% Tithe first · Survival ${hide ? "****" : UI.fmtCompactNGN(survivalPocket.balance)}</div>
          </div>
          <button class="bc-cta" id="quickSplitBtn">+ Split</button>
        </section>

        <div class="ticker tap" id="tickerBar">
          <span class="dot-ic">${Icons(fasting ? "flame" : "check", 15)}</span>
          <span class="txt">${UI.esc(fasting ? "Fasting day (6am–3pm) · Small calm meal at 3pm" : (nextGoal ? `Next goal: ${nextGoal.title} (${UI.fmtCompactNGN(nextGoal.saved)}/${UI.fmtCompactNGN(nextGoal.target)})` : tickerText))}</span>
          <span class="lnk">2027 ${Icons("chev", 14)}</span>
        </div>

        <section class="action-card" aria-label="Primary actions">
          <button class="act-btn" id="scSplit">
            <span class="circle">${Icons("split", 19)}</span>
            Split Money
          </button>
          <button class="act-btn" id="scTimer">
            <span class="circle">${Icons("clock", 19)}</span>
            ${leanDone ? `<span class="ok-dot">${Icons("check", 10)}</span>` : ""}
            Timer
          </button>
          <button class="act-btn" id="scGoal">
            <span class="circle">${Icons("target", 19)}</span>
            2027 Goals
          </button>
          <button class="act-btn" id="scNight">
            <span class="circle">${Icons("moon", 19)}</span>
            ${nightDone ? `<span class="ok-dot">${Icons("check", 10)}</span>` : ""}
            Night Prayer
          </button>
        </section>

        <section class="util-grid" aria-label="Quick sections">
          <button class="util-item" id="uHealth"><span class="u-ic">${Icons("flame", 18)}</span>Health</button>
          <button class="util-item" id="uBooks"><span class="u-ic">${Icons("book", 18)}</span>Books</button>
          <button class="util-item" id="uTogether"><span class="u-ic">${Icons("heart", 18)}</span>Together</button>
          <button class="util-item" id="uIncome"><span class="u-ic">${Icons("briefcase", 18)}</span>Pipeline</button>
        </section>

        <section class="focus-card">
          <div class="focus-head">
            <span>${allDone ? "All anchors complete" : `Next Up · ${doneCount}/${totalAnchors} done`}</span>
            <button id="openAllAnchors">All ${totalAnchors} ${Icons("chev", 14)}</button>
          </div>
          ${nextAnchor ? `
            <div class="focus-row">
              <button class="check-btn ${checks[nextAnchor.id] ? "on" : ""}" id="checkNextAnchor" aria-label="Complete next anchor">
                ${checks[nextAnchor.id] ? Icons("check", 13) : ""}
              </button>
              <div class="what tap" id="openAllAnchorsRow">
                <b>${UI.esc(nextAnchor.title)}</b>
                <span>${UI.esc(nextAnchor.slot)}${nextAnchor.duration ? ` · ${UI.esc(nextAnchor.duration)}` : ""}</span>
              </div>
              <button class="btn small" id="addAnchorQuick">+ Add</button>
            </div>
          ` : `<div class="muted" style="font-size:12.5px">Tap + Add to create your daily anchors.</div>`}
          <div style="margin-top:11px;padding-top:9px;border-top:1px solid var(--line)">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--muted);margin-bottom:6px">
              <span>24-Hour Budget · <b class="tnum" style="color:var(--ink)">${totalHrs.toFixed(2).replace(/\.00$/, "")}h</b></span>
              <button id="editTimeBtn" style="border:0;background:none;color:var(--brand);font-weight:700;font-size:11.5px;padding:0">Customize</button>
            </div>
            <div class="time-bar" style="margin:0" role="img" aria-label="Daily 24-hour budget">
              ${st.timeBudget.map((b) => `<span style="flex:${Math.max(0.2, Number(b.hours) || 0)};background:${b.color}" title="${UI.esc(b.label)}: ${b.hours}h"></span>`).join("")}
            </div>
          </div>
        </section>

        <section class="vision-card">
          <div class="vc-top">
            <span class="vc-kicker">Who I Am Becoming · ${UI.esc(countdownLabel)}</span>
            <button class="vc-edit" id="editIdentityBtn">All (${ids.length})</button>
          </div>
          <p class="vc-verse">${UI.esc(todayIdentity.text)}</p>
          <div class="vision-stats">
            <button id="vsWeight">
              <span>Weight Goal</span>
              <b class="tnum">${(st.health.logs[st.health.logs.length - 1]?.weight || st.health.startWeight).toFixed(1)} → ${st.health.targetWeight}kg</b>
            </button>
            <button id="vsLean">
              <span>Lean 4 Streak</span>
              <b class="tnum">${st.lean4.streak} ${st.lean4.streak === 1 ? "day" : "days"}</b>
            </button>
            <button id="vsGoals">
              <span>2027 Vision</span>
              <b class="tnum">${st.goals.filter((g) => g.saved >= g.target && g.target > 0).length}/${st.goals.length} funded</b>
            </button>
          </div>
        </section>
      </div>
    `;

    const toggleHide = (e) => {
      e.stopPropagation();
      Store.update((s) => { s.profile.hideBalances = !s.profile.hideBalances; });
      app.render();
    };
    root.querySelector("#toggleEye1").addEventListener("click", toggleHide);

    root.querySelector("#quickSplitBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      app.go("money", { openSplit: true });
    });
    root.querySelector("#cardAvail").addEventListener("click", () => app.go("money"));
    root.querySelector("#tickerBar").addEventListener("click", () => app.go("goals"));

    root.querySelector("#scSplit").addEventListener("click", () => app.go("money", { openSplit: true }));
    root.querySelector("#scTimer").addEventListener("click", () => Timers.openStudio(app));
    root.querySelector("#scGoal").addEventListener("click", () => app.go("goals"));
    root.querySelector("#scNight").addEventListener("click", () => Timers.openStudio(app, { label: "Night Prayer", minutes: 20, anchorId: "an_night" }));

    root.querySelector("#uHealth").addEventListener("click", () => app.go("goals", { sub: "health" }));
    root.querySelector("#uBooks").addEventListener("click", () => app.go("learn", { sub: "books" }));
    root.querySelector("#uTogether").addEventListener("click", () => app.openSub("together"));
    root.querySelector("#uIncome").addEventListener("click", () => app.openSub("income"));

    root.querySelector("#editTimeBtn").addEventListener("click", () => openTimeSheet(app));
    root.querySelector("#editIdentityBtn").addEventListener("click", () => openIdentitySheet(app));
    root.querySelector("#vsWeight").addEventListener("click", () => app.go("goals", { sub: "health" }));
    root.querySelector("#vsLean").addEventListener("click", () => app.go("learn", { sub: "lean4" }));
    root.querySelector("#vsGoals").addEventListener("click", () => app.go("goals"));
    root.querySelector("#openAllAnchors").addEventListener("click", () => openAnchorsListSheet(app));
    const rowEl = root.querySelector("#openAllAnchorsRow");
    if (rowEl) rowEl.addEventListener("click", () => openAnchorsListSheet(app));
    const addQ = root.querySelector("#addAnchorQuick");
    if (addQ) addQ.addEventListener("click", () => openAnchorSheet(null, app));

    const nextBtn = root.querySelector("#checkNextAnchor");
    if (nextBtn && nextAnchor) {
      nextBtn.addEventListener("click", () => {
        Store.update((s) => {
          s.dailyChecks[today] = s.dailyChecks[today] || {};
          s.dailyChecks[today][nextAnchor.id] = !s.dailyChecks[today][nextAnchor.id];
        });
        UI.toast(checks[nextAnchor.id] ? "Unchecked" : `${nextAnchor.title} done!`);
        app.render();
      });
    }
  };

  const openAnchorsListSheet = (app) => {
    const today = UI.todayKey();
    const renderBody = (body, close) => {
      const st = Store.get();
      const checks = st.dailyChecks[today] || {};
      const done = st.anchors.filter((a) => checks[a.id]).length;
      body.innerHTML = `
        <div class="grab"></div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
          <div>
            <h3>Today's Anchors (${done}/${st.anchors.length})</h3>
            <p class="sheet-sub" style="margin:0">Tap circle to check off, or tap row to edit.</p>
          </div>
          <button class="btn small primary" id="shAddAnchor">+ Add</button>
        </div>
        <div class="card">
          ${st.anchors.map((a) => {
            const isDone = !!checks[a.id];
            return `
              <div class="row ${isDone ? "done" : ""}">
                <button class="check-btn ${isDone ? "on" : ""}" data-sh-tog="${UI.esc(a.id)}">${isDone ? Icons("check", 13) : ""}</button>
                <div class="what tap" data-sh-edit="${UI.esc(a.id)}">
                  <b>${UI.esc(a.title)}</b>
                  <span>${UI.esc(a.slot)}${a.duration ? ` · ${UI.esc(a.duration)}` : ""}${a.note ? ` — ${UI.esc(a.note)}` : ""}</span>
                </div>
                <span class="chev">${Icons("chev", 15)}</span>
              </div>
            `;
          }).join("")}
        </div>
      `;
      body.querySelector("#shAddAnchor").addEventListener("click", () => {
        close();
        setTimeout(() => openAnchorSheet(null, app), 60);
      });
      body.querySelectorAll("[data-sh-tog]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          Store.update((s) => {
            s.dailyChecks[today] = s.dailyChecks[today] || {};
            s.dailyChecks[today][btn.dataset.shTog] = !s.dailyChecks[today][btn.dataset.shTog];
          });
          app.render();
          renderBody(body, close);
        });
      });
      body.querySelectorAll("[data-sh-edit]").forEach((el) => {
        el.addEventListener("click", () => {
          const a = Store.get().anchors.find((x) => x.id === el.dataset.shEdit);
          if (a) {
            close();
            setTimeout(() => openAnchorSheet(a, app), 60);
          }
        });
      });
    };
    UI.openSheet("", (body, close) => renderBody(body, close));
  };

  const openIdentitySheet = (app) => {
    const renderBody = (body, close) => {
      const st = Store.get();
      const ids = st.identities || [];
      body.innerHTML = `
        <div class="grab"></div>
        <h3>Who I Am Becoming</h3>
        <p class="sheet-sub">One declaration rotates onto your Today screen daily. Speak it and live it.</p>
        <div class="card" style="margin-bottom:10px">
          ${ids.map((item) => `
            <div class="row">
              <div class="what"><b style="font-family:Lora,Georgia,serif;font-weight:500">${UI.esc(item.text)}</b></div>
              ${ids.length > 1 ? `<button class="icon-btn" data-id-del="${UI.esc(item.id)}" aria-label="Delete">${Icons("trash", 15)}</button>` : ""}
            </div>
          `).join("")}
        </div>
        <label class="label">Add a new identity declaration</label>
        <textarea class="field" id="idNew" placeholder="e.g. I walk in wisdom, peace, and financial overflow in 2027."></textarea>
        <div class="two">
          <button class="btn" id="idVerseBtn">Anchor verse</button>
          <button class="btn primary" id="idAddBtn">Add declaration</button>
        </div>
      `;
      body.querySelector("#idVerseBtn").addEventListener("click", () => {
        close();
        setTimeout(() => openVisionSheet(app), 60);
      });
      body.querySelector("#idAddBtn").addEventListener("click", () => {
        const text = body.querySelector("#idNew").value.trim();
        if (!text) return UI.toast("Write a declaration first");
        Store.update((s) => {
          s.identities = s.identities || [];
          s.identities.push({ id: UI.uid("id"), text });
        });
        UI.toast("Identity declaration added");
        app.render();
        renderBody(body, close);
      });
      body.querySelectorAll("[data-id-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          Store.update((s) => { s.identities = s.identities.filter((x) => x.id !== btn.dataset.idDel); });
          app.render();
          renderBody(body, close);
        });
      });
    };
    UI.openSheet("", (body, close) => renderBody(body, close));
  };

  const openVisionSheet = (app) => {
    const p = Store.get().profile;
    UI.openSheet(`
      <h3>2027 Vision & Anchor Verse</h3>
      <p class="sheet-sub">Habakkuk 2:2 — Write the vision and make it plain.</p>
      <div class="hero" style="margin:8px 0 12px">
        <p class="verse" style="margin:0 0 6px">${UI.esc(p.visionVerse)}</p>
        <div class="ref">${UI.esc(p.visionRef)}</div>
      </div>
      <label class="label">Customize verse or personal motto</label>
      <textarea class="field" id="vText">${UI.esc(p.visionVerse)}</textarea>
      <label class="label">Reference / Subtitle</label>
      <input class="field" id="vRef" value="${UI.esc(p.visionRef)}" />
      <div class="two">
        <button class="btn" id="vCancel">Cancel</button>
        <button class="btn primary" id="vSave">Save</button>
      </div>
    `, (body, close) => {
      body.querySelector("#vCancel").addEventListener("click", close);
      body.querySelector("#vSave").addEventListener("click", () => {
        const verse = body.querySelector("#vText").value.trim();
        const ref = body.querySelector("#vRef").value.trim();
        if (!verse) return UI.toast("Enter a verse or vision line");
        Store.update((s) => {
          s.profile.visionVerse = verse;
          s.profile.visionRef = ref || "2027 Vision";
        });
        close();
        UI.toast("Vision updated");
        app.render();
      });
    });
  };

  const openTimeSheet = (app) => {
    const items = Store.get().timeBudget;
    const renderSum = (body) => {
      let sum = 0;
      body.querySelectorAll("input[data-tb]").forEach((inp) => { sum += parseFloat(inp.value) || 0; });
      const el = body.querySelector("#tbSum");
      el.textContent = `${sum.toFixed(2).replace(/\.00$/, "")} / 24 hours`;
      el.className = Math.abs(sum - 24) < 0.05 ? "tag ok" : "tag warn";
    };

    UI.openSheet(`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <h3>24-Hour Time Budget</h3>
        <span id="tbSum" class="tag ok">24 / 24 hours</span>
      </div>
      <p class="sheet-sub">Adjust how your 24 hours divide. Always keep a real-life buffer.</p>
      ${items.map((b) => `
        <div style="display:flex;align-items:center;gap:10px;margin-top:10px">
          <span style="width:12px;height:12px;border-radius:4px;background:${b.color};flex:0 0 auto"></span>
          <span style="flex:1;font-weight:600;font-size:14px">${UI.esc(b.label)}</span>
          <input class="field tnum" data-tb="${UI.esc(b.id)}" type="number" step="0.25" min="0" max="24" value="${b.hours}" style="width:92px;text-align:right;padding:8px 10px" />
          <span class="muted" style="font-size:13px">hrs</span>
        </div>
      `).join("")}
      <div class="two sheet-sticky">
        <button class="btn" id="tbCancel">Cancel</button>
        <button class="btn primary" id="tbSave">Save budget</button>
      </div>
    `, (body, close) => {
      renderSum(body);
      body.querySelectorAll("input[data-tb]").forEach((inp) => {
        inp.addEventListener("input", () => renderSum(body));
      });
      body.querySelector("#tbCancel").addEventListener("click", close);
      body.querySelector("#tbSave").addEventListener("click", () => {
        Store.update((s) => {
          s.timeBudget.forEach((b) => {
            const inp = body.querySelector(`input[data-tb="${b.id}"]`);
            if (inp) b.hours = Math.max(0, Math.min(24, parseFloat(inp.value) || 0));
          });
        });
        close();
        UI.toast("24-hour budget saved");
        app.render();
      });
    });
  };

  const openAnchorSheet = (anchor, app) => {
    const isEdit = !!anchor;
    UI.openSheet(`
      <h3>${isEdit ? "Edit Daily Anchor" : "Add Daily Anchor"}</h3>
      <p class="sheet-sub">Customize your daily rhythm to fit your season.</p>
      <label class="label">Title</label>
      <input class="field" id="aTitle" placeholder="e.g. Evening Walk" value="${UI.esc(anchor ? anchor.title : "")}" />
      <div class="two" style="margin-top:0">
        <div>
          <label class="label">Time slot</label>
          <input class="field" id="aSlot" placeholder="e.g. 6:30 PM" value="${UI.esc(anchor ? anchor.slot : "")}" />
        </div>
        <div>
          <label class="label">Duration</label>
          <input class="field" id="aDur" placeholder="e.g. 30m" value="${UI.esc(anchor ? anchor.duration : "")}" />
        </div>
      </div>
      <label class="label">Reminder note</label>
      <input class="field" id="aNote" placeholder="Optional guardrail or tip" value="${UI.esc(anchor ? anchor.note : "")}" />
      <div class="two">
        ${isEdit ? `<button class="btn danger" id="aDel">Delete</button>` : `<button class="btn" id="aCancel">Cancel</button>`}
        <button class="btn primary" id="aSave">${isEdit ? "Save changes" : "Add anchor"}</button>
      </div>
    `, (body, close) => {
      if (isEdit) {
        body.querySelector("#aDel").addEventListener("click", async () => {
          const ok = await UI.confirm({ title: "Remove anchor?", text: `Delete "${anchor.title}" from your daily anchors?`, yes: "Delete", danger: true });
          if (!ok) return;
          Store.update((s) => { s.anchors = s.anchors.filter((x) => x.id !== anchor.id); });
          close();
          UI.toast("Anchor removed");
          app.render();
        });
      } else {
        body.querySelector("#aCancel").addEventListener("click", close);
      }
      body.querySelector("#aSave").addEventListener("click", () => {
        const title = body.querySelector("#aTitle").value.trim();
        const slot = body.querySelector("#aSlot").value.trim() || "Daily";
        const duration = body.querySelector("#aDur").value.trim();
        const note = body.querySelector("#aNote").value.trim();
        if (!title) return UI.toast("Please enter a title");
        Store.update((s) => {
          if (isEdit) {
            const target = s.anchors.find((x) => x.id === anchor.id);
            if (target) Object.assign(target, { title, slot, duration, note });
          } else {
            s.anchors.push({ id: UI.uid("an"), title, slot, duration, note });
          }
        });
        close();
        UI.toast(isEdit ? "Anchor updated" : "Anchor added");
        app.render();
      });
    });
  };

  const openNightPrayerSheet = (app) => {
    clearInterval(prayerTimer);
    prayerRunning = false;
    prayerSecs = 15 * 60;

    UI.openSheet(`
      <h3>Night Prayer Before Sleep</h3>
      <p class="sheet-sub">Close screens, read calmly, commit your healing, dreams & loved ones to God, then rest in peace (Psalm 4:8).</p>
      <div class="timer-card">
        <div class="chips" style="justify-content:center;margin-bottom:8px">
          <button class="chip on" data-mins="15">15 min</button>
          <button class="chip" data-mins="20">20 min</button>
          <button class="chip" data-mins="30">30 min watch</button>
        </div>
        <div class="timer-clock" id="npClock">${fmtClock(prayerSecs)}</div>
        <div class="timer-acts">
          <button class="btn primary" id="npToggle">${Icons("play", 16)} Start prayer</button>
          <button class="btn" id="npReset">${Icons("refresh", 16)}</button>
        </div>
      </div>
      <button class="btn gold block" id="npDone" style="margin-top:8px">${Icons("check", 17)} Mark Tonight's Prayer Done</button>
    `, (body, close) => {
      const clockEl = body.querySelector("#npClock");
      const toggleBtn = body.querySelector("#npToggle");

      const updateClock = () => {
        clockEl.textContent = fmtClock(prayerSecs);
        toggleBtn.innerHTML = prayerRunning ? `${Icons("pause", 16)} Pause` : `${Icons("play", 16)} Start prayer`;
      };

      body.querySelectorAll("[data-mins]").forEach((chip) => {
        chip.addEventListener("click", () => {
          clearInterval(prayerTimer);
          prayerRunning = false;
          prayerSecs = Number(chip.dataset.mins) * 60;
          body.querySelectorAll("[data-mins]").forEach((c) => c.classList.remove("on"));
          chip.classList.add("on");
          updateClock();
        });
      });

      toggleBtn.addEventListener("click", () => {
        if (prayerRunning) {
          clearInterval(prayerTimer);
          prayerRunning = false;
        } else {
          prayerRunning = true;
          prayerTimer = setInterval(() => {
            if (prayerSecs > 0) {
              prayerSecs--;
              clockEl.textContent = fmtClock(prayerSecs);
            } else {
              clearInterval(prayerTimer);
              prayerRunning = false;
              updateClock();
              UI.toast("Peaceful night prayer complete");
            }
          }, 1000);
        }
        updateClock();
      });

      body.querySelector("#npReset").addEventListener("click", () => {
        clearInterval(prayerTimer);
        prayerRunning = false;
        const active = body.querySelector("[data-mins].on");
        prayerSecs = (active ? Number(active.dataset.mins) : 15) * 60;
        updateClock();
      });

      body.querySelector("#npDone").addEventListener("click", () => {
        clearInterval(prayerTimer);
        prayerRunning = false;
        const today = UI.todayKey();
        Store.update((s) => {
          s.dailyChecks[today] = s.dailyChecks[today] || {};
          s.dailyChecks[today]["an_night"] = true;
        });
        close();
        UI.toast("Night prayer marked complete");
        app.render();
      });
    });
  };

  return { render };
})();
