window.GoalsView = (() => {
  let sub = "vision";
  let cat = "All";

  const render = (root, app, opts = {}) => {
    if (opts.sub) sub = opts.sub;
    const st = Store.get();

    root.innerHTML = `
      <div class="view">
        <div class="seg">
          <button class="${sub === "vision" ? "on" : ""}" data-sub="vision">2027 Vision</button>
          <button class="${sub === "health" ? "on" : ""}" data-sub="health">Health & Football</button>
        </div>
        <div id="goalsSlot"></div>
      </div>
    `;

    root.querySelectorAll("[data-sub]").forEach((b) => {
      b.addEventListener("click", () => {
        sub = b.dataset.sub;
        render(root, app);
      });
    });

    const slot = root.querySelector("#goalsSlot");
    if (sub === "vision") renderVision(slot, st, app);
    else renderHealth(slot, st, app);
  };

  const renderVision = (slot, st, app) => {
    const rate = st.profile.usdRate || 1550;
    const totalTarget = st.goals.reduce((s, g) => s + (Number(g.target) || 0), 0);
    const totalSaved = st.goals.reduce((s, g) => s + Math.min(Number(g.saved) || 0, Number(g.target) || 0), 0);
    const doneGoals = st.goals.filter((g) => (Number(g.saved) || 0) >= (Number(g.target) || 1)).length;
    const pct = totalTarget ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

    const cats = ["All", ...Array.from(new Set(st.goals.map((g) => g.category).filter(Boolean)))];
    if (!cats.includes(cat)) cat = "All";
    const list = cat === "All" ? st.goals : st.goals.filter((g) => g.category === cat);

    slot.innerHTML = `
      <section class="hero" style="margin-top:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <div class="kicker">2027 Vision · ${doneGoals}/${st.goals.length} achieved</div>
          <span class="tnum" style="font-size:12px;font-weight:700;opacity:.85">${pct}%</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin:8px 0 6px">
          <div class="big tnum" style="margin:0">${UI.fmtCompactNGN(totalSaved)} <span style="font-size:14px;font-weight:500;opacity:.75">/ ${UI.fmtCompactNGN(totalTarget)}</span></div>
          <button class="pill-btn solid" id="addGoalBtn">+ Add goal</button>
        </div>
        <div class="sub tnum" style="margin-bottom:10px">≈ ${UI.fmtUSD(totalSaved, rate)} / ${UI.fmtUSD(totalTarget, rate)} USD</div>
        <div style="height:5px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden">
          <i style="display:block;height:100%;width:${pct}%;background:#fde68a;border-radius:4px"></i>
        </div>
      </section>

      <div class="chips">
        ${cats.map((c) => `<button class="chip ${cat === c ? "on" : ""}" data-cat="${UI.esc(c)}">${UI.esc(c)}</button>`).join("")}
      </div>

      <div class="desk-cards" style="margin-top:10px">
        ${list.length === 0 ? `<div class="card"><div class="empty">No goals in this category yet.</div></div>` : list.map((g) => {
          const gp = g.target ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
          const done = g.saved >= g.target && g.target > 0;
          return `
            <div class="goal-tile tap" data-goal="${UI.esc(g.id)}">
              <div class="goal-top">
                <div>
                  <b>${UI.esc(g.title)}</b>
                  <span class="sub">${UI.esc(g.category)} · ${UI.esc(g.quarter)}</span>
                </div>
                <span class="tag ${done ? "ok" : "brand"}">${done ? "Funded" : `${gp}%`}</span>
              </div>
              <div class="goal-nums">
                <span>Saved <b>${UI.fmtNGN(g.saved)}</b></span>
                <span>Target ${UI.fmtNGN(g.target)}</span>
              </div>
              ${g.note ? `<div style="font-size:12.5px;color:var(--muted);margin-bottom:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${UI.esc(g.note)}</div>` : ""}
              <div class="progress"><i style="width:${gp}%"></i></div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    slot.querySelector("#addGoalBtn").addEventListener("click", () => openGoalEditSheet(null, app));
    slot.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        cat = btn.dataset.cat;
        renderVision(slot, Store.get(), app);
      });
    });
    slot.querySelectorAll("[data-goal]").forEach((card) => {
      card.addEventListener("click", () => {
        const g = Store.get().goals.find((x) => x.id === card.dataset.goal);
        if (g) openGoalFundSheet(g, app);
      });
    });
  };

  const openGoalFundSheet = (goal, app) => {
    const rem = Math.max(0, goal.target - goal.saved);
    UI.openSheet(`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <h3>${UI.esc(goal.title)}</h3>
        <button class="btn small" id="gfEdit">${Icons("edit", 14)} Edit</button>
      </div>
      <p class="sheet-sub">Saved <b class="tnum" style="color:var(--ink)">${UI.fmtNGN(goal.saved)}</b> of ${UI.fmtNGN(goal.target)} · Remaining ${UI.fmtNGN(rem)}</p>
      <div class="seg" style="margin-bottom:8px">
        <button class="on" data-gmode="add">+ Add</button>
        <button data-gmode="sub">- Remove</button>
        <button data-gmode="set">Set Exact</button>
      </div>
      <label class="label" id="gfLbl">Add savings toward this goal (₦)</label>
      <input class="field tnum" id="gfAmt" type="number" inputmode="decimal" placeholder="e.g. 100000" />
      <div class="two">
        <button class="btn" id="gfCancel">Cancel</button>
        <button class="btn primary" id="gfAdd">Save amount</button>
      </div>
    `, (body, close) => {
      let mode = "add";
      const inp = body.querySelector("#gfAmt");
      const lbl = body.querySelector("#gfLbl");
      body.querySelectorAll("[data-gmode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          mode = btn.dataset.gmode;
          body.querySelectorAll("[data-gmode]").forEach((b) => b.classList.remove("on"));
          btn.classList.add("on");
          if (mode === "add") { lbl.textContent = "Add savings toward this goal (₦)"; inp.value = ""; }
          else if (mode === "sub") { lbl.textContent = "Remove amount from saved (₦)"; inp.value = ""; }
          else { lbl.textContent = "Set exact saved amount (₦ — enter 0 to clear)"; inp.value = goal.saved; }
        });
      });
      body.querySelector("#gfEdit").addEventListener("click", () => {
        close();
        setTimeout(() => openGoalEditSheet(goal, app), 60);
      });
      body.querySelector("#gfCancel").addEventListener("click", close);
      body.querySelector("#gfAdd").addEventListener("click", () => {
        const raw = inp.value;
        const amt = Math.max(0, Math.round(Number(raw) || 0));
        if (mode !== "set" && amt <= 0) return UI.toast("Enter an amount greater than 0");
        if (mode === "set" && raw.trim() === "") return UI.toast("Enter a saved amount (or 0)");
        Store.update((s) => {
          const g = s.goals.find((x) => x.id === goal.id);
          if (!g) return;
          const cur = Number(g.saved) || 0;
          g.saved = mode === "set" ? amt : mode === "add" ? cur + amt : Math.max(0, cur - amt);
        });
        close();
        UI.toast(mode === "sub" ? `Removed ${UI.fmtNGN(amt)}` : mode === "set" ? `Saved set to ${UI.fmtNGN(amt)}` : `Added ${UI.fmtNGN(amt)}`);
        app.render();
      });
    });
  };

  const openGoalEditSheet = (goal, app) => {
    const isEdit = !!goal;
    const catOpts = ["Housing", "Workspace", "Gadgets", "Mobility", "Legacy", "Health", "Personal"];
    const curCat = goal && goal.category ? goal.category : "Personal";
    if (curCat && !catOpts.includes(curCat)) catOpts.unshift(curCat);
    UI.openSheet(`
      <h3>${isEdit ? "Edit 2027 Goal" : "Add New Goal"}</h3>
      <p class="sheet-sub">Write the vision plainly — customize any item, amount, or quarter.</p>
      <label class="label">Goal title</label>
      <input class="field" id="geTitle" placeholder="e.g. Plot of Land in Jos" value="${UI.esc(goal ? goal.title : "")}" />
      <div class="two" style="margin-top:0">
        <div>
          <label class="label">Category</label>
          <select class="field" id="geCat">
            ${catOpts.map((c) => `<option ${curCat === c ? "selected" : ""}>${UI.esc(c)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="label">Target window</label>
          <input class="field" id="geQ" placeholder="e.g. Q2 2027" value="${UI.esc(goal ? goal.quarter : "2027")}" />
        </div>
      </div>
      <div class="two" style="margin-top:0">
        <div>
          <label class="label">Target cost (₦)</label>
          <input class="field tnum" id="geTarget" type="number" min="0" value="${goal ? goal.target : 500000}" />
        </div>
        <div>
          <label class="label">Saved so far (₦)</label>
          <input class="field tnum" id="geSaved" type="number" min="0" value="${goal ? goal.saved : 0}" />
        </div>
      </div>
      <label class="label">Why this matters / note</label>
      <input class="field" id="geNote" value="${UI.esc(goal ? goal.note : "")}" placeholder="Optional detail" />
      <div class="two">
        ${isEdit ? `<button class="btn danger" id="geDel">Delete</button>` : `<button class="btn" id="geCancel">Cancel</button>`}
        <button class="btn primary" id="geSave">${isEdit ? "Save changes" : "Add goal"}</button>
      </div>
    `, (body, close) => {
      if (isEdit) {
        body.querySelector("#geDel").addEventListener("click", async () => {
          const ok = await UI.confirm({ title: "Delete goal?", text: `Remove "${goal.title}" from your vision list?`, yes: "Delete", danger: true });
          if (!ok) return;
          Store.update((s) => { s.goals = s.goals.filter((x) => x.id !== goal.id); });
          close();
          UI.toast("Goal removed");
          app.render();
        });
      } else {
        body.querySelector("#geCancel").addEventListener("click", close);
      }
      body.querySelector("#geSave").addEventListener("click", () => {
        const title = body.querySelector("#geTitle").value.trim();
        const category = body.querySelector("#geCat").value.trim() || "Personal";
        const quarter = body.querySelector("#geQ").value.trim() || "2027";
        const target = Math.max(0, Math.round(Number(body.querySelector("#geTarget").value) || 0));
        const saved = Math.max(0, Math.round(Number(body.querySelector("#geSaved").value) || 0));
        const note = body.querySelector("#geNote").value.trim();
        if (!title) return UI.toast("Please enter a goal title");
        Store.update((s) => {
          if (isEdit) {
            const g = s.goals.find((x) => x.id === goal.id);
            if (g) Object.assign(g, { title, category, quarter, target, saved, note });
          } else {
            s.goals.push({ id: UI.uid("g"), title, category, quarter, target, saved, note });
          }
        });
        close();
        UI.toast(isEdit ? "Goal saved" : "Goal added");
        app.render();
      });
    });
  };

  const renderHealth = (slot, st, app) => {
    const h = st.health;
    const logs = h.logs || [];
    const latest = logs[logs.length - 1] || { weight: h.startWeight, stomach: "Calm", migraine: "Calm", date: UI.todayKey() };
    const lost = Math.max(0, +(h.startWeight - latest.weight).toFixed(1));
    const toGo = Math.max(0, +(latest.weight - h.targetWeight).toFixed(1));
    const recent = logs.slice(-7);
    const maxW = Math.max(...recent.map((r) => r.weight), h.startWeight, 100);
    const minW = Math.min(...recent.map((r) => r.weight), h.targetWeight, 75);

    slot.innerHTML = `
      <div class="desk-grid" style="margin-top:10px">
        <div class="desk-col">
          <section class="hero" style="margin-top:0">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div class="kicker">Weight & Recovery</div>
              <span style="font-size:11.5px;opacity:.85">Stomach: ${UI.esc(latest.stomach)} · Migraine: ${UI.esc(latest.migraine)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:8px">
              <div class="big tnum" style="margin:0">${latest.weight.toFixed(1)} kg <span style="font-size:14px;font-weight:500;opacity:.75">→ ${h.targetWeight} kg</span></div>
              <button class="pill-btn solid" id="logHealthBtn">Log check-in</button>
            </div>
          </section>

          <div class="h">
            <span>Weight & Calm Trend</span>
            <button id="editTargetWeightBtn">Edit target</button>
          </div>
          <div class="card pad">
            <div class="bars">
              ${Array.from({ length: 7 }).map((_, idx) => {
                const r = recent[idx];
                if (!r) return `<div><i class="ghost" style="height:18%"></i><span>—</span></div>`;
                const pct = Math.max(22, Math.round(((r.weight - (minW - 4)) / Math.max(1, maxW - (minW - 4))) * 100));
                const isLast = idx === recent.length - 1;
                return `<div><i class="${isLast ? "latest" : ""}" style="height:${pct}%"></i><span>${r.weight.toFixed(1)}</span></div>`;
              }).join("")}
            </div>
            <p class="note" style="margin-top:8px">Dropping belly weight (~1.5 kg/month) directly relieves hiatal hernia upward pressure, trims chest fat, and restores breathing for football.</p>
          </div>
          <div class="h">
            <span>Recent Check-Ins <small>${logs.length} logged</small></span>
          </div>
          <div class="card">
            ${logs.length === 0
              ? `<div class="empty">Tap <b>Log check-in</b> above to record your weight, stomach comfort, and migraine status.</div>`
              : logs.slice().reverse().slice(0, 6).map((lg) => `
                <div class="row tap" data-hlog="${UI.esc(lg.id)}">
                  <div class="what">
                    <b class="tnum">${Number(lg.weight).toFixed(1)} kg <span class="tag plain">${UI.fmtDate(lg.date)}</span></b>
                    <span class="clamp1">Stomach: ${UI.esc(lg.stomach || "Calm")} · Migraine: ${UI.esc(lg.migraine || "Calm")}${lg.note ? ` · ${UI.esc(lg.note)}` : ""}</span>
                  </div>
                  <span class="chev">${Icons("chev", 15)}</span>
                </div>
              `).join("")}
          </div>
        </div>

        <div class="desk-col">
          <div class="h">
            <span>Back to Football Milestones</span>
            <button id="addFbStepBtn">+ Add</button>
          </div>
          <div class="card">
            ${h.footballSteps.map((fs) => `
              <div class="row ${fs.done ? "done" : ""}">
                <button class="check-btn ${fs.done ? "on" : ""}" data-fb="${UI.esc(fs.id)}">${fs.done ? Icons("check", 13) : ""}</button>
                <div class="what tap" data-fb-edit="${UI.esc(fs.id)}"><b>${UI.esc(fs.title)}</b></div>
                <span class="chev">${Icons("chev", 15)}</span>
              </div>
            `).join("")}
          </div>

          <div class="h"><span>Hernia & Migraine Daily Guardrails</span></div>
          <div class="card pad" style="font-size:13px;color:var(--ink-2);line-height:1.5">
            <div>• Eat smaller, calmer meals — especially when breaking Wed/Fri fasts at 3 PM.</div>
            <div>• Stay upright 2–3 hours after meals; avoid max-strain breath-holding lifts.</div>
            <div>• Hydrate well (2.5–3L), take monthly meds faithfully, and close screens by 9:30 PM.</div>
          </div>
        </div>
      </div>
    `;

    slot.querySelector("#logHealthBtn").addEventListener("click", () => openHealthLogSheet(null, latest.weight, app));
    slot.querySelector("#editTargetWeightBtn").addEventListener("click", () => openTargetWeightSheet(app));
    slot.querySelector("#addFbStepBtn").addEventListener("click", () => openFbSheet(null, app));
    slot.querySelectorAll("[data-hlog]").forEach((row) => {
      row.addEventListener("click", () => {
        const lg = Store.get().health.logs.find((x) => x.id === row.dataset.hlog);
        if (lg) openHealthLogSheet(lg, lg.weight, app);
      });
    });
    slot.querySelectorAll("[data-fb]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        Store.update((s) => {
          const step = s.health.footballSteps.find((x) => x.id === b.dataset.fb);
          if (step) step.done = !step.done;
        });
        renderHealth(slot, Store.get(), app);
      });
    });
    slot.querySelectorAll("[data-fb-edit]").forEach((el) => {
      el.addEventListener("click", () => {
        const step = Store.get().health.footballSteps.find((x) => x.id === el.dataset.fbEdit);
        if (step) openFbSheet(step, app);
      });
    });
  };

  const openHealthLogSheet = (entry, lastW, app) => {
    const isEdit = !!entry;
    UI.openSheet(`
      <h3>${isEdit ? "Edit Health Check-In" : "Log Health Check-In"}</h3>
      <p class="sheet-sub">${isEdit ? UI.fmtDate(entry.date) : "Track weight, stomach comfort (hiatal hernia), and migraines."}</p>
      <label class="label">Weight (kg)</label>
      <input class="field tnum" id="hlW" type="number" step="0.1" value="${isEdit ? entry.weight : lastW}" />
      <div class="two" style="margin-top:0">
        <div>
          <label class="label">Stomach / Hernia</label>
          <select class="field" id="hlStomach">
            ${["Calm", "Mild", "Flared"].map((v) => `<option ${isEdit && entry.stomach === v ? "selected" : ""}>${v}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="label">Migraine</label>
          <select class="field" id="hlMig">
            ${["Calm", "Mild", "Strong"].map((v) => `<option ${isEdit && entry.migraine === v ? "selected" : ""}>${v}</option>`).join("")}
          </select>
        </div>
      </div>
      <label class="label">Note (food, workout, trigger)</label>
      <input class="field" id="hlNote" value="${UI.esc(isEdit ? entry.note || "" : "")}" placeholder="e.g. 30-min incline walk, felt great" />
      <div class="two">
        ${isEdit ? `<button class="btn danger" id="hlDel">Delete</button>` : `<button class="btn" id="hlCancel">Cancel</button>`}
        <button class="btn primary" id="hlSave">${isEdit ? "Save changes" : "Save check-in"}</button>
      </div>
    `, (body, close) => {
      if (isEdit) {
        body.querySelector("#hlDel").addEventListener("click", async () => {
          const ok = await UI.confirm({ title: "Delete check-in?", text: `Remove the ${entry.weight} kg check-in from ${UI.fmtDate(entry.date)}?`, yes: "Delete", danger: true });
          if (!ok) return;
          Store.update((s) => { s.health.logs = s.health.logs.filter((x) => x.id !== entry.id); });
          close();
          UI.toast("Check-in removed");
          app.render();
        });
      } else {
        body.querySelector("#hlCancel").addEventListener("click", close);
      }
      body.querySelector("#hlSave").addEventListener("click", () => {
        const weight = parseFloat(body.querySelector("#hlW").value);
        if (!weight || weight < 30 || weight > 250) return UI.toast("Enter a valid weight in kg");
        const rec = {
          weight,
          stomach: body.querySelector("#hlStomach").value,
          migraine: body.querySelector("#hlMig").value,
          note: body.querySelector("#hlNote").value.trim()
        };
        Store.update((s) => {
          if (isEdit) {
            const target = s.health.logs.find((x) => x.id === entry.id);
            if (target) Object.assign(target, rec);
          } else {
            s.health.logs.push({ id: UI.uid("w"), date: UI.todayKey(), ...rec });
          }
        });
        close();
        UI.toast(isEdit ? "Check-in updated" : "Health check-in saved");
        app.render();
      });
    });
  };

  const openTargetWeightSheet = (app) => {
    const h = Store.get().health;
    UI.openSheet(`
      <h3>Target Weight</h3>
      <label class="label">Goal weight (kg)</label>
      <input class="field tnum" id="twVal" type="number" step="0.5" value="${h.targetWeight}" />
      <div class="two">
        <button class="btn" id="twCancel">Cancel</button>
        <button class="btn primary" id="twSave">Save</button>
      </div>
    `, (body, close) => {
      body.querySelector("#twCancel").addEventListener("click", close);
      body.querySelector("#twSave").addEventListener("click", () => {
        const val = parseFloat(body.querySelector("#twVal").value);
        if (!val || val < 40) return UI.toast("Enter a valid target weight");
        Store.update((s) => { s.health.targetWeight = val; });
        close();
        UI.toast("Target updated");
        app.render();
      });
    });
  };

  const openFbSheet = (step, app) => {
    const isEdit = !!step;
    UI.openSheet(`
      <h3>${isEdit ? "Edit Fitness Milestone" : "Add Football / Fitness Milestone"}</h3>
      <label class="label">Milestone</label>
      <input class="field" id="fbTitle" value="${UI.esc(isEdit ? step.title : "")}" placeholder="e.g. Complete 10 days without soda" />
      <div class="two">
        ${isEdit ? `<button class="btn danger" id="fbDel">Delete</button>` : `<button class="btn" id="fbCancel">Cancel</button>`}
        <button class="btn primary" id="fbSave">${isEdit ? "Save" : "Add"}</button>
      </div>
    `, (body, close) => {
      if (isEdit) {
        body.querySelector("#fbDel").addEventListener("click", async () => {
          const ok = await UI.confirm({ title: "Remove milestone?", text: `Delete "${step.title}"?`, yes: "Delete", danger: true });
          if (!ok) return;
          Store.update((s) => { s.health.footballSteps = s.health.footballSteps.filter((x) => x.id !== step.id); });
          close();
          UI.toast("Milestone removed");
          app.render();
        });
      } else {
        body.querySelector("#fbCancel").addEventListener("click", close);
      }
      body.querySelector("#fbSave").addEventListener("click", () => {
        const title = body.querySelector("#fbTitle").value.trim();
        if (!title) return UI.toast("Enter a milestone");
        Store.update((s) => {
          if (isEdit) {
            const t = s.health.footballSteps.find((x) => x.id === step.id);
            if (t) t.title = title;
          } else {
            s.health.footballSteps.push({ id: UI.uid("fb"), title, done: false });
          }
        });
        close();
        UI.toast(isEdit ? "Milestone updated" : "Milestone added");
        app.render();
      });
    });
  };

  return { render };
})();
