window.LearnView = (() => {
  let sub = "lean4";
  let bookFilter = "All";

  const render = (root, app, opts = {}) => {
    if (opts.sub) sub = opts.sub;
    const st = Store.get();

    root.innerHTML = `
      <div class="view">
        <div class="seg">
          <button class="${sub === "lean4" ? "on" : ""}" data-sub="lean4">Lean 4</button>
          <button class="${sub === "books" ? "on" : ""}" data-sub="books">Books</button>
          <button class="${sub === "ai" ? "on" : ""}" data-sub="ai">AI Growth</button>
        </div>
        <div id="learnSlot"></div>
      </div>
    `;

    root.querySelectorAll("[data-sub]").forEach((b) => {
      b.addEventListener("click", () => {
        sub = b.dataset.sub;
        render(root, app);
      });
    });

    const slot = root.querySelector("#learnSlot");
    if (sub === "lean4") renderLean4(slot, st, app);
    else if (sub === "books") renderBooks(slot, st, app);
    else renderAI(slot, st, app);
  };

  const renderLean4 = (slot, st, app) => {
    const l4 = st.lean4;
    const goalMins = l4.minutesGoal || 45;
    const t = st.timerState || {};
    const isLeanTimer = t.anchorId === "an_lean4";
    const isRunning = isLeanTimer && !!t.running;
    const displaySecs = isLeanTimer ? Timers.getRemaining() : goalMins * 60;
    const done = l4.steps.filter((s) => s.done).length;
    const pct = l4.steps.length ? Math.round((done / l4.steps.length) * 100) : 0;

    slot.innerHTML = `
      <div class="desk-grid" style="margin-top:10px">
        <div class="desk-col">
          <div class="card timer-card">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span class="tag brand">${goalMins}-Min Daily Slot</span>
              <span class="tag ok">${l4.streak} day streak</span>
            </div>
            <div class="timer-clock" id="l4Clock">${Timers.fmt(displaySecs)}</div>
            <div class="muted" style="font-size:var(--text-meta)">Hands-on proving · VS Code or NNG4</div>
            <div class="timer-acts">
              <button class="btn primary" id="l4Toggle">${isRunning ? `${Icons("pause", 16)} Pause` : `${Icons("play", 16)} Start ${goalMins}m`}</button>
              <button class="btn" id="l4Reset" aria-label="Reset timer">${Icons("refresh", 16)}</button>
              <button class="btn gold" id="l4Finish">${Icons("check", 16)} Done</button>
            </div>
          </div>
        </div>

        <div class="desk-col">
          <div class="h">
            <span>16-Week Lean 4 Roadmap <small>${done}/${l4.steps.length} · ${pct}%</small></span>
            <button id="addL4Btn">+ Add step</button>
          </div>
          <div class="card">
            ${l4.steps.map((step) => `
              <div class="row ${step.done ? "done" : ""}">
                <button class="check-btn ${step.done ? "on" : ""}" data-l4-toggle="${UI.esc(step.id)}">${step.done ? Icons("check", 13) : ""}</button>
                <div class="what tap" data-l4-edit="${UI.esc(step.id)}">
                  <b>${UI.esc(step.title)}</b>
                  <span class="clamp1">${UI.esc(step.phase)}${step.note ? ` · ${UI.esc(step.note)}` : ""}</span>
                </div>
                <span class="chev">${Icons("chev", 15)}</span>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;

    slot.querySelector("#l4Toggle").addEventListener("click", () => {
      const cur = Store.get().timerState || {};
      if (cur.anchorId !== "an_lean4") {
        Timers.setPreset("Lean 4", goalMins, "an_lean4");
      }
      Timers.toggle(app);
      renderLean4(slot, Store.get(), app);
    });

    slot.querySelector("#l4Reset").addEventListener("click", () => {
      Timers.setPreset("Lean 4", goalMins, "an_lean4");
      renderLean4(slot, Store.get(), app);
    });

    slot.querySelector("#l4Finish").addEventListener("click", () => {
      const cur = Store.get().timerState || {};
      if (cur.anchorId === "an_lean4") {
        Timers.complete(app);
        return;
      }
      const today = UI.todayKey();
      Store.update((s) => {
        if (s.lean4.lastSessionDate !== today) {
          s.lean4.streak = (s.lean4.streak || 0) + 1;
          s.lean4.lastSessionDate = today;
        }
        s.dailyChecks[today] = s.dailyChecks[today] || {};
        s.dailyChecks[today]["an_lean4"] = true;
        s.timerState.history = s.timerState.history || [];
        s.timerState.history.unshift({ id: UI.uid("tm"), date: today, label: "Lean 4", mins: goalMins });
        s.timerState.history = s.timerState.history.slice(0, 30);
      });
      UI.toast("Lean 4 session logged! Anchor checked.");
      app.render();
    });

    slot.querySelector("#addL4Btn").addEventListener("click", () => openLeanStepSheet(null, app));
    slot.querySelectorAll("[data-l4-toggle]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        Store.update((s) => {
          const t = s.lean4.steps.find((x) => x.id === btn.dataset.l4Toggle);
          if (t) t.done = !t.done;
        });
        renderLean4(slot, Store.get(), app);
      });
    });
    slot.querySelectorAll("[data-l4-edit]").forEach((el) => {
      el.addEventListener("click", () => {
        const step = Store.get().lean4.steps.find((x) => x.id === el.dataset.l4Edit);
        if (step) openLeanStepSheet(step, app);
      });
    });
  };

  const openLeanStepSheet = (step, app) => {
    const isEdit = !!step;
    UI.openSheet(`
      <h3>${isEdit ? "Edit Lean 4 Step" : "Add Lean 4 Milestone"}</h3>
      <label class="label">Milestone title</label>
      <input class="field" id="lsTitle" value="${UI.esc(step ? step.title : "")}" placeholder="e.g. Finish Multiplication World in NNG4" />
      <label class="label">Phase / Week</label>
      <input class="field" id="lsPhase" value="${UI.esc(step ? step.phase : "Custom")}" placeholder="e.g. Phase 1 · Wk 2" />
      <label class="label">Note</label>
      <input class="field" id="lsNote" value="${UI.esc(step ? step.note : "")}" placeholder="Key tactics or link" />
      <div class="two">
        ${isEdit ? `<button class="btn danger" id="lsDel">Delete</button>` : `<button class="btn" id="lsCancel">Cancel</button>`}
        <button class="btn primary" id="lsSave">${isEdit ? "Save" : "Add step"}</button>
      </div>
    `, (body, close) => {
      if (isEdit) {
        body.querySelector("#lsDel").addEventListener("click", async () => {
          const ok = await UI.confirm({ title: "Remove step?", text: `Delete "${step.title}" from your Lean 4 roadmap?`, yes: "Delete", danger: true });
          if (!ok) return;
          Store.update((s) => { s.lean4.steps = s.lean4.steps.filter((x) => x.id !== step.id); });
          close();
          UI.toast("Step removed");
          app.render();
        });
      } else {
        body.querySelector("#lsCancel").addEventListener("click", close);
      }
      body.querySelector("#lsSave").addEventListener("click", () => {
        const title = body.querySelector("#lsTitle").value.trim();
        const phase = body.querySelector("#lsPhase").value.trim() || "Custom";
        const note = body.querySelector("#lsNote").value.trim();
        if (!title) return UI.toast("Enter a milestone title");
        Store.update((s) => {
          if (isEdit) {
            const t = s.lean4.steps.find((x) => x.id === step.id);
            if (t) Object.assign(t, { title, phase, note });
          } else {
            s.lean4.steps.push({ id: UI.uid("l4"), phase, title, note, done: false });
          }
        });
        close();
        UI.toast(isEdit ? "Step updated" : "Step added");
        app.render();
      });
    });
  };

  const renderBooks = (slot, st, app) => {
    const doneCount = st.books.filter((b) => b.status === "Finished").length;
    const statuses = ["All", "Reading", "Planned", "Finished"];
    const filtered = bookFilter === "All" ? st.books : st.books.filter((b) => b.status === bookFilter);
    slot.innerHTML = `
      <section class="hero" style="margin-top:10px">
        <div class="kicker">Life Beyond Tech · ${doneCount}/${st.books.length} finished</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:8px">
          <div style="font-size:15px;font-weight:600;line-height:1.35">10–15 calm mins before night prayer</div>
          <button class="pill-btn solid" id="addBookBtn">+ Add book</button>
        </div>
      </section>

      <div class="chips">
        ${statuses.map((s) => `<button class="chip ${bookFilter === s ? "on" : ""}" data-bkf="${s}">${s}</button>`).join("")}
      </div>

      <div class="h"><span>2027 Reading List</span><small>Tap any book to update</small></div>
      <div class="desk-cards">
        ${filtered.length === 0 ? `<div class="card"><div class="empty">No books marked "${UI.esc(bookFilter)}" yet.</div></div>` : filtered.map((b) => {
          const badgeCls = b.status === "Finished" ? "ok" : b.status === "Reading" ? "gold" : "plain";
          const pct = b.status === "Finished" ? 100 : (b.progress || 0);
          return `
            <div class="goal-tile tap" data-book="${UI.esc(b.id)}">
              <div class="goal-top">
                <div>
                  <b>${UI.esc(b.title)}</b>
                  <span class="sub">${UI.esc(b.author)} · ${UI.esc(b.category)} · ${UI.esc(b.window)}</span>
                </div>
                <span class="tag ${badgeCls}">${UI.esc(b.status)}</span>
              </div>
              <div class="goal-nums">
                <span>Progress</span>
                <b class="tnum">${pct}%</b>
              </div>
              <div class="progress"><i style="width:${pct}%"></i></div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    slot.querySelector("#addBookBtn").addEventListener("click", () => openBookSheet(null, app));
    slot.querySelectorAll("[data-bkf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        bookFilter = btn.dataset.bkf;
        renderBooks(slot, Store.get(), app);
      });
    });
    slot.querySelectorAll("[data-book]").forEach((el) => {
      el.addEventListener("click", () => {
        const b = Store.get().books.find((x) => x.id === el.dataset.book);
        if (b) openBookSheet(b, app);
      });
    });
  };

  const openBookSheet = (book, app) => {
    const isEdit = !!book;
    const catOpts = ["Faith", "Money", "Habits", "Love", "People", "Character", "Tech", "Growth"];
    const curCat = book && book.category ? book.category : "Faith";
    if (curCat && !catOpts.includes(curCat)) catOpts.unshift(curCat);
    UI.openSheet(`
      <h3>${isEdit ? "Update Book" : "Add Book to Reading List"}</h3>
      <label class="label">Book title</label>
      <input class="field" id="bkTitle" value="${UI.esc(book ? book.title : "")}" placeholder="e.g. Good Morning, Holy Spirit" />
      <div class="two" style="margin-top:0">
        <div>
          <label class="label">Author</label>
          <input class="field" id="bkAuthor" value="${UI.esc(book ? book.author : "")}" placeholder="Author name" />
        </div>
        <div>
          <label class="label">Category</label>
          <select class="field" id="bkCat">
            ${catOpts.map((c) => `<option ${curCat === c ? "selected" : ""}>${UI.esc(c)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="two" style="margin-top:0">
        <div>
          <label class="label">Status</label>
          <select class="field" id="bkStatus">
            ${["Planned", "Reading", "Finished"].map((s) => `<option ${book && book.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="label">Progress (%)</label>
          <input class="field tnum" id="bkProg" type="number" min="0" max="100" value="${book ? book.progress : 0}" />
        </div>
      </div>
      <label class="label">Target months</label>
      <input class="field" id="bkWin" value="${UI.esc(book ? book.window : "2027")}" placeholder="e.g. Jan – Feb" />
      <label class="label">Key takeaway / reflection</label>
      <textarea class="field" id="bkNote" placeholder="Lessons to live out or discuss with your girlfriend">${UI.esc(book ? book.note : "")}</textarea>
      <div class="two">
        ${isEdit ? `<button class="btn danger" id="bkDel">Delete</button>` : `<button class="btn" id="bkCancel">Cancel</button>`}
        <button class="btn primary" id="bkSave">${isEdit ? "Save changes" : "Add book"}</button>
      </div>
    `, (body, close) => {
      if (isEdit) {
        body.querySelector("#bkDel").addEventListener("click", async () => {
          const ok = await UI.confirm({ title: "Remove book?", text: `Delete "${book.title}"?`, yes: "Delete", danger: true });
          if (!ok) return;
          Store.update((s) => { s.books = s.books.filter((x) => x.id !== book.id); });
          close();
          UI.toast("Book removed");
          app.render();
        });
      } else {
        body.querySelector("#bkCancel").addEventListener("click", close);
      }
      body.querySelector("#bkSave").addEventListener("click", () => {
        const title = body.querySelector("#bkTitle").value.trim();
        if (!title) return UI.toast("Enter a book title");
        const status = body.querySelector("#bkStatus").value;
        const progress = status === "Finished" ? 100 : Math.max(0, Math.min(100, Number(body.querySelector("#bkProg").value) || 0));
        const rec = {
          title,
          author: body.querySelector("#bkAuthor").value.trim() || "Unknown",
          category: body.querySelector("#bkCat").value.trim() || "Growth",
          window: body.querySelector("#bkWin").value.trim() || "2027",
          status,
          progress,
          note: body.querySelector("#bkNote").value.trim()
        };
        Store.update((s) => {
          if (isEdit) {
            const target = s.books.find((x) => x.id === book.id);
            if (target) Object.assign(target, rec);
          } else {
            s.books.push({ id: UI.uid("bk"), ...rec });
          }
        });
        close();
        UI.toast(isEdit ? "Book updated" : "Book added");
        app.render();
      });
    });
  };

  const renderAI = (slot, st, app) => {
    slot.innerHTML = `
      <section class="hero" style="margin-top:10px">
        <div class="kicker">Weekly AI Evolution · 2 hrs / week</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:8px">
          <div style="font-size:15px;font-weight:600;line-height:1.35">1 deep read/wk · 1 real build/mo</div>
          <button class="pill-btn solid" id="addAiBtn">+ Log note</button>
        </div>
      </section>

      <div class="h"><span>AI Learning & Build Log</span></div>
      <div class="card">
        ${st.aiLogs.length === 0
          ? `<div class="empty">Log your weekly deep read or monthly agentdims/AI experiment.</div>`
          : st.aiLogs.map((item) => `
            <div class="row tap" data-ai="${UI.esc(item.id)}">
              <div class="ico-box ${item.kind === "Build" ? "ok" : ""}">${Icons(item.kind === "Build" ? "cpu" : "book", 18)}</div>
              <div class="what">
                <b>${UI.esc(item.title)}</b>
                <span class="clamp1">${UI.esc(item.kind)} · ${UI.fmtDate(item.date)}${item.note ? ` · ${UI.esc(item.note)}` : ""}</span>
              </div>
              <span class="chev">${Icons("chev", 15)}</span>
            </div>
          `).join("")}
      </div>
    `;

    slot.querySelector("#addAiBtn").addEventListener("click", () => openAiSheet(null, app));
    slot.querySelectorAll("[data-ai]").forEach((el) => {
      el.addEventListener("click", () => {
        const item = Store.get().aiLogs.find((x) => x.id === el.dataset.ai);
        if (item) openAiSheet(item, app);
      });
    });
  };

  const openAiSheet = (item, app) => {
    const isEdit = !!item;
    UI.openSheet(`
      <h3>${isEdit ? "Edit AI Log" : "Log AI Paper or Build"}</h3>
      <label class="label">Type</label>
      <select class="field" id="aiKind">
        ${["Build", "Paper / Post", "Tool / MCP", "Idea"].map((k) => `<option ${item && item.kind === k ? "selected" : ""}>${k}</option>`).join("")}
      </select>
      <label class="label">Title</label>
      <input class="field" id="aiTitle" value="${UI.esc(item ? item.title : "")}" placeholder="e.g. Verified MCP tool sandboxing" />
      <label class="label">Takeaway or next step</label>
      <textarea class="field" id="aiNote" placeholder="What did you learn or ship?">${UI.esc(item ? item.note : "")}</textarea>
      <div class="two">
        ${isEdit ? `<button class="btn danger" id="aiDel">Delete</button>` : `<button class="btn" id="aiCancel">Cancel</button>`}
        <button class="btn primary" id="aiSave">${isEdit ? "Save" : "Save log"}</button>
      </div>
    `, (body, close) => {
      if (isEdit) {
        body.querySelector("#aiDel").addEventListener("click", async () => {
          const ok = await UI.confirm({ title: "Delete AI log?", text: `Remove "${item.title}"?`, yes: "Delete", danger: true });
          if (!ok) return;
          Store.update((s) => { s.aiLogs = s.aiLogs.filter((x) => x.id !== item.id); });
          close();
          UI.toast("Entry deleted");
          app.render();
        });
      } else {
        body.querySelector("#aiCancel").addEventListener("click", close);
      }
      body.querySelector("#aiSave").addEventListener("click", () => {
        const title = body.querySelector("#aiTitle").value.trim();
        if (!title) return UI.toast("Enter a title");
        const rec = {
          kind: body.querySelector("#aiKind").value,
          title,
          note: body.querySelector("#aiNote").value.trim(),
          date: item ? item.date : UI.todayKey()
        };
        Store.update((s) => {
          if (isEdit) {
            const target = s.aiLogs.find((x) => x.id === item.id);
            if (target) Object.assign(target, rec);
          } else {
            s.aiLogs.unshift({ id: UI.uid("ai"), ...rec });
          }
        });
        close();
        UI.toast(isEdit ? "AI log updated" : "AI log saved");
        app.render();
      });
    });
  };

  return { render };
})();
