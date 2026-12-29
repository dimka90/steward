window.TodayView = (() => {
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
    const leanDone = !!checks["an_lean4"];
    const nightDone = !!checks["an_night"];
    const nextAnchor = st.anchors.find((a) => !checks[a.id]) || st.anchors[0];
    const allDone = totalAnchors > 0 && doneCount === totalAnchors;
    const ids = st.identities && st.identities.length ? st.identities : [{ id: "id_def", text: st.profile.visionVerse }];
    const dayIdx = Math.floor(Date.now() / 86400000) % ids.length;
    const todayIdentity = ids[dayIdx];
    const nextGoal = st.goals.find((g) => g.saved < g.target) || st.goals[0];
    const callSummary = window.MoreView && MoreView.getCallSummary ? MoreView.getCallSummary(st) : { promises: [], duePeople: [] };
    const topPromise = callSummary.promises[0];
    const dueNames = callSummary.duePeople.slice(0, 2).map((d) => d.person.name).join(", ");

    // Priority Tasks for Today (sorted P1 -> P4, overdue first)
    const allTasks = Array.isArray(st.tasks) ? st.tasks : [];
    const openTasks = allTasks
      .filter((t) => !t.done)
      .sort((a, b) => {
        const aOver = a.due && a.due < today ? 0 : 1;
        const bOver = b.due && b.due < today ? 0 : 1;
        if (aOver !== bOver) return aOver - bOver;
        return (Number(a.priority) || 4) - (Number(b.priority) || 4);
      });
    const overdueCount = openTasks.filter((t) => t.due && t.due < today).length;
    const doneTodayTasks = allTasks.filter((t) => t.done && t.doneDate === today).length;
    const visibleTasks = openTasks.slice(0, 5);

    // Single smart contextual ticker (zero stacked duplicate nudges)
    let ticker = { icon: "target", text: `${countdownLabel} · ${doneCount}/${totalAnchors} anchors done`, link: "2027", action: "goals", gold: false };
    if (fasting) {
      ticker = { icon: "flame", text: "Fasting day (6am–3pm) · Small calm meal at 3pm", link: "Health", action: "health", gold: true };
    } else if (topPromise) {
      ticker = { icon: "phone", text: `Promised to call ${topPromise.name} · ${topPromise.when || "Soon"}`, link: "Calls", action: "calls", gold: true };
    } else if (latestTx && latestTx.date === today) {
      ticker = { icon: "wallet", text: `${latestTx.label} · ${latestTx.type === "in" ? "+" : "-"}${hide ? "****" : UI.fmtNGN(latestTx.amount)}`, link: "Money", action: "money", gold: false };
    } else if (callSummary.duePeople.length > 0) {
      ticker = { icon: "phone", text: `Call Circle: ${dueNames}${callSummary.duePeople.length > 2 ? ` +${callSummary.duePeople.length - 2}` : ""} due`, link: "Calls", action: "calls", gold: false };
    } else if (nextGoal) {
      ticker = { icon: "target", text: `Next goal: ${nextGoal.title} (${UI.fmtCompactNGN(nextGoal.saved)}/${UI.fmtCompactNGN(nextGoal.target)})`, link: "2027", action: "goals", gold: false };
    }

    root.innerHTML = `
      <div class="view">
        <section class="balance-card tap" id="cardAvail">
          <div style="min-width:0">
            <div class="bc-lbl">Available Balance <button class="eye-btn" id="toggleEye1" aria-label="Toggle privacy">${Icons(hide ? "eyeOff" : "eye", 15)}</button></div>
            <div class="bc-val tnum">${hide ? "****" : UI.fmtNGN(totalBal)}</div>
            <div class="bc-sub">${totalBal === 0 ? "Tap + Split to log income, or tap card to set pocket balances" : `${st.tithePct}% Tithe first · Survival ${hide ? "****" : UI.fmtCompactNGN(survivalPocket.balance)}`}</div>
          </div>
          <button class="bc-cta" id="quickSplitBtn">+ Split</button>
        </section>

        <button class="call-nudge ${ticker.gold ? "is-promise" : ""}" id="tickerBar">
          <span class="cn-ic">${Icons(ticker.icon, 15)}</span>
          <span class="cn-txt">${UI.esc(ticker.text)}</span>
          <span class="cn-lnk">${UI.esc(ticker.link)} ${Icons("chev", 14)}</span>
        </button>

        <section class="action-card" aria-label="Primary actions">
          <button class="act-btn" id="scTimer">
            <span class="circle">${Icons("clock", 19)}</span>
            ${leanDone ? `<span class="ok-dot">${Icons("check", 10)}</span>` : ""}
            Timer
          </button>
          <button class="act-btn" id="scCalls">
            <span class="circle">${Icons("phone", 19)}</span>
            ${topPromise ? `<span class="ok-dot">${Icons("star", 10)}</span>` : ""}
            Calls
          </button>
          <button class="act-btn" id="scTogether">
            <span class="circle">${Icons("heart", 19)}</span>
            Together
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
          <button class="util-item" id="uIncome"><span class="u-ic">${Icons("briefcase", 18)}</span>Pipeline</button>
          <button class="util-item" id="uVisits"><span class="u-ic">${Icons("users", 18)}</span>Visits</button>
        </section>

        <div class="h" style="margin:14px 0 8px">
          <span>Today's Tasks <small class="tnum">${openTasks.length} open${doneTodayTasks ? ` · ${doneTodayTasks} done` : ""}</small></span>
          <div style="display:flex;align-items:center;gap:12px">
            ${overdueCount > 0 ? `<button id="rescheduleOverdueBtn" style="color:var(--warn)">Reschedule (${overdueCount})</button>` : ""}
            <button id="addTaskBtn">+ Add task</button>
          </div>
        </div>
        <div class="card">
          ${visibleTasks.length === 0
            ? `<div class="empty">No priority tasks yet. Tap <b>+ Add task</b> to plan your day by priority (P1–P4).</div>`
            : visibleTasks.map((t) => {
              const pr = Math.min(4, Math.max(1, Number(t.priority) || 4));
              const isOver = t.due && t.due < today;
              const isToday = !t.due || t.due === today;
              const dueLabel = isOver ? UI.fmtDate(t.due) : isToday ? "Today" : UI.fmtDate(t.due);
              const subs = Array.isArray(t.subtasks) ? t.subtasks : [];
              const subDone = subs.filter((x) => x.done).length;
              return `
                <div class="row">
                  <button class="check-btn p${pr}" data-tk-done="${UI.esc(t.id)}" aria-label="Complete ${UI.esc(t.title)}"></button>
                  <div class="what tap" data-tk-open="${UI.esc(t.id)}">
                    <b>${UI.esc(t.title)}</b>
                    <div class="task-meta">
                      <span class="task-due ${isOver ? "overdue" : isToday ? "today" : ""}">${Icons("calendar", 12)} ${UI.esc(dueLabel)}</span>
                      ${pr < 4 ? `<span class="tnum" style="font-weight:700;color:${pr === 1 ? "#ef4444" : pr === 2 ? "#f59e0b" : "#3b82f6"}">P${pr}</span>` : ""}
                      ${subs.length > 0 ? `<span class="tnum">${subDone}/${subs.length}</span>` : ""}
                      <span class="task-cat">${UI.esc(t.category || "Inbox")}</span>
                    </div>
                  </div>
                </div>
              `;
            }).join("")}
          ${openTasks.length > 5 ? `
            <div class="row tap" id="viewAllTasksRow" style="justify-content:center;color:var(--brand);font-weight:600;font-size:var(--text-meta)">
              View all ${openTasks.length} tasks ${Icons("chev", 14)}
            </div>
          ` : ""}
        </div>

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
          <div class="tb-wrap">
            <div class="tb-head">
              <div class="tb-title">
                <span id="tbActiveLbl">24-Hour Budget</span>
                <span class="tag ${Math.abs(totalHrs - 24) < 0.05 ? "ok" : "warn"} tnum" id="tbTotalTag">${totalHrs.toFixed(2).replace(/\.00$/, "")}h</span>
              </div>
              <button class="tb-edit" id="editTimeBtn">Customize</button>
            </div>
            <div class="time-bar" id="timeBar" role="img" aria-label="Daily 24-hour budget">
              ${st.timeBudget.map((b) => `<button type="button" class="tb-seg" data-tbid="${UI.esc(b.id)}" data-tblbl="${UI.esc(b.label)}" data-tbhrs="${b.hours}" style="flex:${Math.max(0.25, Number(b.hours) || 0)};background:${b.color}" title="${UI.esc(b.label)}: ${b.hours}h" aria-label="${UI.esc(b.label)} ${b.hours} hours"></button>`).join("")}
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
    root.querySelector("#tickerBar").addEventListener("click", () => {
      if (ticker.action === "calls") app.openSub("people", { sub: "calls" });
      else if (ticker.action === "health") app.go("goals", { sub: "health" });
      else if (ticker.action === "money") app.go("money");
      else app.go("goals");
    });

    root.querySelector("#scTimer").addEventListener("click", () => Timers.openStudio(app));
    root.querySelector("#scCalls").addEventListener("click", () => app.openSub("people", { sub: "calls" }));
    root.querySelector("#scTogether").addEventListener("click", () => app.openSub("together"));
    root.querySelector("#scNight").addEventListener("click", () => Timers.openStudio(app, { label: "Night Prayer", minutes: 20, anchorId: "an_night" }));

    root.querySelector("#uHealth").addEventListener("click", () => app.go("goals", { sub: "health" }));
    root.querySelector("#uBooks").addEventListener("click", () => app.go("learn", { sub: "books" }));
    root.querySelector("#uIncome").addEventListener("click", () => app.openSub("income"));
    root.querySelector("#uVisits").addEventListener("click", () => app.openSub("people", { sub: "rhythm" }));

    root.querySelector("#addTaskBtn").addEventListener("click", () => openTaskComposer(app));
    const reschedBtn = root.querySelector("#rescheduleOverdueBtn");
    if (reschedBtn) {
      reschedBtn.addEventListener("click", () => {
        Store.update((s) => {
          (s.tasks || []).forEach((t) => {
            if (!t.done && t.due && t.due < today) t.due = today;
          });
        });
        UI.toast("Overdue tasks moved to Today");
        app.render();
      });
    }
    const allTasksRow = root.querySelector("#viewAllTasksRow");
    if (allTasksRow) allTasksRow.addEventListener("click", () => openAllTasksSheet(app));

    root.querySelectorAll("[data-tk-done]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        let title = "";
        Store.update((s) => {
          const t = (s.tasks || []).find((x) => x.id === btn.dataset.tkDone);
          if (!t) return;
          title = t.title;
          t.done = true;
          t.doneDate = today;
        });
        if (title) UI.toast(`Done: ${title}`);
        app.render();
      });
    });

    root.querySelectorAll("[data-tk-open]").forEach((el) => {
      el.addEventListener("click", () => {
        const t = (Store.get().tasks || []).find((x) => x.id === el.dataset.tkOpen);
        if (t) openTaskDetailSheet(t, app);
      });
    });

    root.querySelector("#editTimeBtn").addEventListener("click", () => openTimeSheet(app));

    // Tap any bar segment to peek its label + hours right in the header (zero extra height)
    let activeTb = null;
    const tbWrap = root.querySelector(".tb-wrap");
    const tbLbl = root.querySelector("#tbActiveLbl");
    const tbTag = root.querySelector("#tbTotalTag");
    const defaultTotalText = `${totalHrs.toFixed(2).replace(/\.00$/, "")}h`;
    if (tbWrap) {
      tbWrap.querySelectorAll("[data-tbid]").forEach((el) => {
        el.addEventListener("click", () => {
          activeTb = activeTb === el.dataset.tbid ? null : el.dataset.tbid;
          tbWrap.classList.toggle("has-active", !!activeTb);
          tbWrap.querySelectorAll("[data-tbid]").forEach((s) => s.classList.toggle("active", s.dataset.tbid === activeTb));
          if (activeTb) {
            tbLbl.textContent = el.dataset.tblbl;
            tbTag.textContent = `${el.dataset.tbhrs}h`;
          } else {
            tbLbl.textContent = "24-Hour Budget";
            tbTag.textContent = defaultTotalText;
          }
        });
      });
    }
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

  const offsetDate = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return UI.todayKey(d);
  };

  const openTaskComposer = (app) => {
    const dueCycle = [
      { label: "Today", val: UI.todayKey() },
      { label: "Tomorrow", val: offsetDate(1) },
      { label: "Next Week", val: offsetDate(7) }
    ];
    const cats = ["Inbox", "Work", "Personal", "Faith", "Health", "Money"];
    let dueIdx = 0;
    let priority = 2; // Default P2 (High) so tasks stand out cleanly
    let catIdx = 0;

    UI.openSheet(`
      <input class="composer-title" id="tkTitle" placeholder="What do you want to get done?" autocomplete="off" />
      <textarea class="composer-sub" id="tkNote" rows="2" placeholder="Description or quick note..."></textarea>
      <div class="composer-bar">
        <div class="composer-chips">
          <button type="button" class="cchip active" id="tkDueChip">${Icons("calendar", 14)} <span>Today</span></button>
          <button type="button" class="cchip p2" id="tkPrChip">${Icons("flag", 14)} <span>P2</span></button>
          <button type="button" class="cchip" id="tkCatChip"><span>Inbox</span></button>
        </div>
        <button type="button" class="composer-send" id="tkSend" aria-label="Add task">${Icons("send", 18)}</button>
      </div>
    `, (body, close) => {
      const titleEl = body.querySelector("#tkTitle");
      const dueChip = body.querySelector("#tkDueChip");
      const prChip = body.querySelector("#tkPrChip");
      const catChip = body.querySelector("#tkCatChip");

      dueChip.addEventListener("click", () => {
        dueIdx = (dueIdx + 1) % dueCycle.length;
        dueChip.querySelector("span").textContent = dueCycle[dueIdx].label;
      });
      prChip.addEventListener("click", () => {
        priority = priority >= 4 ? 1 : priority + 1;
        prChip.className = `cchip ${priority < 4 ? `p${priority}` : ""}`;
        prChip.querySelector("span").textContent = `P${priority}`;
      });
      catChip.addEventListener("click", () => {
        catIdx = (catIdx + 1) % cats.length;
        catChip.querySelector("span").textContent = cats[catIdx];
      });

      const submit = () => {
        const title = titleEl.value.trim();
        if (!title) return UI.toast("Type a task first");
        const note = body.querySelector("#tkNote").value.trim();
        Store.update((s) => {
          s.tasks = Array.isArray(s.tasks) ? s.tasks : [];
          s.tasks.unshift({
            id: UI.uid("tk"),
            title,
            note,
            priority,
            due: dueCycle[dueIdx].val,
            category: cats[catIdx],
            done: false,
            doneDate: "",
            subtasks: [],
            createdAt: UI.todayKey()
          });
        });
        close();
        UI.toast(`Added (P${priority})`);
        app.render();
      };

      body.querySelector("#tkSend").addEventListener("click", submit);
      titleEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); submit(); }
      });
    });
  };

  const openTaskDetailSheet = (task, app) => {
    const dueCycle = [
      { label: "Today", val: UI.todayKey() },
      { label: "Tomorrow", val: offsetDate(1) },
      { label: "Next Week", val: offsetDate(7) }
    ];
    const cats = ["Inbox", "Work", "Personal", "Faith", "Health", "Money"];

    const renderBody = (body, close) => {
      const latest = (Store.get().tasks || []).find((x) => x.id === task.id);
      if (!latest) return close();
      const pr = Math.min(4, Math.max(1, Number(latest.priority) || 4));
      const today = UI.todayKey();
      const isOver = latest.due && latest.due < today;
      const dueLabel = !latest.due || latest.due === today ? "Today" : latest.due === offsetDate(1) ? "Tomorrow" : UI.fmtDate(latest.due);
      const subs = Array.isArray(latest.subtasks) ? latest.subtasks : [];

      body.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
          <span class="tag plain">${UI.esc(latest.category || "Inbox")}</span>
          <button class="icon-btn" id="tdDel" aria-label="Delete task" style="color:var(--warn)">${Icons("trash", 17)}</button>
        </div>
        <div style="display:flex;align-items:flex-start;gap:12px">
          <button class="check-btn p${pr} ${latest.done ? "on" : ""}" id="tdDone" style="margin-top:6px" aria-label="Toggle task complete">${latest.done ? Icons("check", 13) : ""}</button>
          <div style="flex:1;min-width:0">
            <input class="composer-title" id="tdTitle" value="${UI.esc(latest.title)}" />
            <textarea class="composer-sub" id="tdNote" rows="2" placeholder="Add a description or note...">${UI.esc(latest.note || "")}</textarea>
          </div>
        </div>
        <div class="composer-chips" style="margin:6px 0 12px">
          <button type="button" class="cchip ${isOver ? "p1" : "active"}" id="tdDue">${Icons("calendar", 14)} <span>${UI.esc(dueLabel)}</span></button>
          <button type="button" class="cchip ${pr < 4 ? `p${pr}` : ""}" id="tdPr">${Icons("flag", 14)} <span>Priority P${pr}</span></button>
          <button type="button" class="cchip" id="tdCat"><span>${UI.esc(latest.category || "Inbox")}</span></button>
        </div>
        ${subs.length > 0 ? `
          <div class="card compact-list" style="margin-bottom:8px">
            ${subs.map((st) => `
              <div class="row ${st.done ? "done" : ""}">
                <button class="check-btn ${st.done ? "on" : ""}" data-sub-tog="${UI.esc(st.id)}">${st.done ? Icons("check", 12) : ""}</button>
                <div class="what"><b>${UI.esc(st.title)}</b></div>
                <button class="icon-btn" data-sub-del="${UI.esc(st.id)}" aria-label="Remove sub-task">${Icons("close", 14)}</button>
              </div>
            `).join("")}
          </div>
        ` : ""}
        <div class="subtask-add">
          ${Icons("plus", 15)}
          <input id="tdSubIn" placeholder="Add sub-task and press Enter..." />
          <button type="button" class="btn small" id="tdSubBtn">Add</button>
        </div>
        <div class="two" style="margin-top:14px">
          <button class="btn" id="tdClose">Close</button>
          <button class="btn primary" id="tdSave">Save changes</button>
        </div>
      `;

      const persistFields = () => {
        const title = body.querySelector("#tdTitle").value.trim() || latest.title;
        const note = body.querySelector("#tdNote").value.trim();
        Store.update((s) => {
          const t = (s.tasks || []).find((x) => x.id === latest.id);
          if (t) { t.title = title; t.note = note; }
        });
      };

      body.querySelector("#tdDone").addEventListener("click", () => {
        persistFields();
        Store.update((s) => {
          const t = (s.tasks || []).find((x) => x.id === latest.id);
          if (t) { t.done = !t.done; t.doneDate = t.done ? UI.todayKey() : ""; }
        });
        app.render();
        renderBody(body, close);
      });

      body.querySelector("#tdDue").addEventListener("click", () => {
        persistFields();
        const curIdx = dueCycle.findIndex((d) => d.val === latest.due);
        const nextDue = dueCycle[(curIdx + 1) % dueCycle.length].val;
        Store.update((s) => {
          const t = (s.tasks || []).find((x) => x.id === latest.id);
          if (t) t.due = nextDue;
        });
        app.render();
        renderBody(body, close);
      });

      body.querySelector("#tdPr").addEventListener("click", () => {
        persistFields();
        const nextPr = pr >= 4 ? 1 : pr + 1;
        Store.update((s) => {
          const t = (s.tasks || []).find((x) => x.id === latest.id);
          if (t) t.priority = nextPr;
        });
        app.render();
        renderBody(body, close);
      });

      body.querySelector("#tdCat").addEventListener("click", () => {
        persistFields();
        const idx = cats.indexOf(latest.category || "Inbox");
        const nextCat = cats[(idx + 1) % cats.length];
        Store.update((s) => {
          const t = (s.tasks || []).find((x) => x.id === latest.id);
          if (t) t.category = nextCat;
        });
        app.render();
        renderBody(body, close);
      });

      const addSub = () => {
        const subTitle = body.querySelector("#tdSubIn").value.trim();
        if (!subTitle) return;
        persistFields();
        Store.update((s) => {
          const t = (s.tasks || []).find((x) => x.id === latest.id);
          if (!t) return;
          t.subtasks = Array.isArray(t.subtasks) ? t.subtasks : [];
          t.subtasks.push({ id: UI.uid("st"), title: subTitle, done: false });
        });
        app.render();
        renderBody(body, close);
      };
      body.querySelector("#tdSubBtn").addEventListener("click", addSub);
      body.querySelector("#tdSubIn").addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); addSub(); }
      });

      body.querySelectorAll("[data-sub-tog]").forEach((btn) => {
        btn.addEventListener("click", () => {
          persistFields();
          Store.update((s) => {
            const t = (s.tasks || []).find((x) => x.id === latest.id);
            const sub = t && (t.subtasks || []).find((x) => x.id === btn.dataset.subTog);
            if (sub) sub.done = !sub.done;
          });
          app.render();
          renderBody(body, close);
        });
      });

      body.querySelectorAll("[data-sub-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          persistFields();
          Store.update((s) => {
            const t = (s.tasks || []).find((x) => x.id === latest.id);
            if (t) t.subtasks = (t.subtasks || []).filter((x) => x.id !== btn.dataset.subDel);
          });
          app.render();
          renderBody(body, close);
        });
      });

      body.querySelector("#tdDel").addEventListener("click", async () => {
        const ok = await UI.confirm({ title: "Delete task?", text: `Delete "${latest.title}"?`, yes: "Delete", danger: true });
        if (!ok) return;
        Store.update((s) => { s.tasks = (s.tasks || []).filter((x) => x.id !== latest.id); });
        close();
        UI.toast("Task deleted");
        app.render();
      });

      body.querySelector("#tdClose").addEventListener("click", close);
      body.querySelector("#tdSave").addEventListener("click", () => {
        persistFields();
        close();
        UI.toast("Task saved");
        app.render();
      });
    };

    UI.openSheet("", (body, close) => renderBody(body, close));
  };

  const openAllTasksSheet = (app) => {
    const today = UI.todayKey();
    const renderBody = (body, close) => {
      const tasks = Array.isArray(Store.get().tasks) ? Store.get().tasks : [];
      const open = tasks.filter((t) => !t.done).sort((a, b) => (Number(a.priority) || 4) - (Number(b.priority) || 4));
      const done = tasks.filter((t) => t.done).slice(0, 8);
      body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
          <h3>All Tasks (${open.length})</h3>
          <button class="btn small primary" id="atAdd">+ Add</button>
        </div>
        <div class="card">
          ${open.length === 0 ? `<div class="empty">All caught up!</div>` : open.map((t) => {
            const pr = Math.min(4, Math.max(1, Number(t.priority) || 4));
            return `
              <div class="row">
                <button class="check-btn p${pr}" data-at-done="${UI.esc(t.id)}"></button>
                <div class="what tap" data-at-open="${UI.esc(t.id)}">
                  <b>${UI.esc(t.title)}</b>
                  <span>${UI.esc(t.due === today ? "Today" : UI.fmtDate(t.due || today))} · P${pr} · ${UI.esc(t.category || "Inbox")}</span>
                </div>
              </div>
            `;
          }).join("")}
        </div>
        ${done.length > 0 ? `
          <div class="h" style="margin:14px 0 6px"><span>Completed</span><button id="atClearDone">Clear</button></div>
          <div class="card">
            ${done.map((t) => `
              <div class="row done">
                <button class="check-btn on" data-at-undo="${UI.esc(t.id)}">${Icons("check", 12)}</button>
                <div class="what"><b>${UI.esc(t.title)}</b></div>
              </div>
            `).join("")}
          </div>
        ` : ""}
      `;
      body.querySelector("#atAdd").addEventListener("click", () => {
        close();
        setTimeout(() => openTaskComposer(app), 60);
      });
      body.querySelectorAll("[data-at-done]").forEach((b) => {
        b.addEventListener("click", () => {
          Store.update((s) => {
            const t = (s.tasks || []).find((x) => x.id === b.dataset.atDone);
            if (t) { t.done = true; t.doneDate = today; }
          });
          app.render();
          renderBody(body, close);
        });
      });
      body.querySelectorAll("[data-at-undo]").forEach((b) => {
        b.addEventListener("click", () => {
          Store.update((s) => {
            const t = (s.tasks || []).find((x) => x.id === b.dataset.atUndo);
            if (t) { t.done = false; t.doneDate = ""; }
          });
          app.render();
          renderBody(body, close);
        });
      });
      body.querySelectorAll("[data-at-open]").forEach((el) => {
        el.addEventListener("click", () => {
          const t = (Store.get().tasks || []).find((x) => x.id === el.dataset.atOpen);
          if (t) { close(); setTimeout(() => openTaskDetailSheet(t, app), 60); }
        });
      });
      const clr = body.querySelector("#atClearDone");
      if (clr) {
        clr.addEventListener("click", () => {
          Store.update((s) => { s.tasks = (s.tasks || []).filter((t) => !t.done); });
          app.render();
          renderBody(body, close);
        });
      }
    };
    UI.openSheet("", (body, close) => renderBody(body, close));
  };

  return { render };
})();
