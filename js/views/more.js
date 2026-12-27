window.MoreView = (() => {
  let peopleTab = "calls";
  let outreachFilter = "All";

  const periodCount = (p) => {
    const logs = Array.isArray(p.logs) ? p.logs : [];
    if (p.cadence === "monthly") {
      const mk = UI.monthKey();
      return logs.filter((l) => (l.date || "").slice(0, 7) === mk).length;
    }
    const wk = UI.weekKey();
    return logs.filter((l) => {
      if (!l.date) return false;
      return UI.weekKey(new Date(l.date + "T12:00:00")) === wk;
    }).length;
  };

  const getCallSummary = (st) => {
    const calls = st.calls || { people: [], promises: [] };
    const people = calls.people || [];
    const promises = calls.promises || [];
    let weeklyDone = 0, weeklyTarget = 0, monthlyDone = 0, monthlyTarget = 0;
    const duePeople = [];
    people.forEach((p) => {
      const t = Math.max(1, Number(p.target) || 1);
      const c = periodCount(p);
      const capped = Math.min(c, t);
      if (p.cadence === "monthly") {
        monthlyDone += capped;
        monthlyTarget += t;
      } else {
        weeklyDone += capped;
        weeklyTarget += t;
      }
      if (c < t) duePeople.push({ person: p, done: c, target: t });
    });
    duePeople.sort((a, b) => {
      if (a.person.cadence !== b.person.cadence) return a.person.cadence === "weekly" ? -1 : 1;
      return (a.done / a.target) - (b.done / b.target);
    });
    return { weeklyDone, weeklyTarget, monthlyDone, monthlyTarget, promises, duePeople };
  };

  const renderHub = (root, app) => {
    const st = Store.get();
    const wk = UI.weekKey();
    const wc = st.weeklyChecks[wk] || {};
    const weekTicks = ["date", "visit", "sundaySchool", "network"].filter((k) => wc[k]).length;
    const openTopics = st.together.topics.filter((t) => !t.discussed).length;
    const sentThisWeek = st.outreach.filter((o) => o.status !== "Planned" && o.date && UI.weekKey(new Date(o.date + "T12:00:00")) === wk).length;
    const cs = getCallSummary(st);
    const callSub = `${cs.weeklyDone}/${cs.weeklyTarget} weekly calls${cs.promises.length ? ` · ${cs.promises.length} promised` : ""} · ${weekTicks}/4 rhythms`;

    root.innerHTML = `
      <div class="view">
        <div class="h" style="margin-top:10px"><span>People & Calling</span></div>
        <div class="card">
          <div class="row tap" data-page="together">
            <div class="ico-box gold">${Icons("heart", 19)}</div>
            <div class="what">
              <b>Together · Girlfriend & Book Club</b>
              <span>${UI.esc(st.together.currentBook)} · ${openTopics} topics queued</span>
            </div>
            <span class="chev">${Icons("chev", 17)}</span>
          </div>
          <div class="row tap" data-page="people">
            <div class="ico-box">${Icons("phone", 19)}</div>
            <div class="what">
              <b>People, Calls & Visits</b>
              <span>${UI.esc(callSub)}</span>
            </div>
            <span class="chev">${Icons("chev", 17)}</span>
          </div>
        </div>

        <div class="h"><span>Income Engine</span></div>
        <div class="card">
          <div class="row tap" data-page="income">
            <div class="ico-box ok">${Icons("briefcase", 19)}</div>
            <div class="what">
              <b>Income Pipeline & Tue/Thu Outreach</b>
              <span>Target: 6 surgical touches/week · ${sentThisWeek}/6 sent this week</span>
            </div>
            <span class="chev">${Icons("chev", 17)}</span>
          </div>
        </div>

        <div class="h"><span>Daily Reminders & Timers</span></div>
        <div class="card">
          <div class="row tap" id="openTimersFromMore">
            <div class="ico-box">${Icons("clock", 19)}</div>
            <div class="what">
              <b>Focus & Routine Timers</b>
              <span>Deep Work 50m/90m, Lean 4 45m, Night Prayer & custom</span>
            </div>
            <span class="chev">${Icons("chev", 17)}</span>
          </div>
          <div class="row tap" id="addCalRemindersMore">
            <div class="ico-box gold">${Icons("star", 19)}</div>
            <div class="what">
              <b>Add Daily Reminders to Phone Calendar</b>
              <span>Downloads .ics alerts for Morning, Deep Work, Outreach, Lean 4 & Night Prayer</span>
            </div>
            <span class="chev">${Icons("download", 17)}</span>
          </div>
        </div>

        <div class="h"><span>App, Privacy & Backup</span></div>
        <div class="card">
          <div class="row tap" data-page="settings">
            <div class="ico-box">${Icons("settings", 19)}</div>
            <div class="what">
              <b>Settings, 4-Digit PIN & Backup</b>
              <span>${st.profile.lockPrivate ? "PIN lock enabled" : "Updates never wipe data · Export/restore JSON"}</span>
            </div>
            <span class="chev">${Icons("chev", 17)}</span>
          </div>
        </div>
      </div>
    `;

    root.querySelector("#openTimersFromMore").addEventListener("click", () => Timers.openStudio(app));
    root.querySelector("#addCalRemindersMore").addEventListener("click", () => Timers.downloadCalendarReminders());
    root.querySelectorAll("[data-page]").forEach((el) => {
      el.addEventListener("click", () => app.openSub(el.dataset.page));
    });
  };

  const renderTogether = (root, app) => {
    const t = Store.get().together;
    root.innerHTML = `
      <div class="view">
        <section class="hero">
          <div class="kicker">Shared Book Before Our Next Date</div>
          <div class="big" style="font-size:22px">${UI.esc(t.currentBook)}</div>
          <p class="sub">${UI.esc(t.currentChapter || "Read together, then talk deeply about life.")}</p>
          <div class="foot">
            <span>Intentional love & growth</span>
            <button class="pill-btn solid" id="editSharedBook">Change book</button>
          </div>
        </section>

        <div class="h">
          <span>Life Topics to Discuss</span>
          <button id="addTopicBtn">+ Add topic</button>
        </div>
        <div class="card">
          ${t.topics.length === 0 ? `<div class="empty">Add questions about faith, books, dreams, or life before you meet.</div>` : t.topics.map((tp) => `
            <div class="row ${tp.discussed ? "done" : ""}">
              <button class="check-btn ${tp.discussed ? "on" : ""}" data-tp-toggle="${UI.esc(tp.id)}">${tp.discussed ? Icons("check", 14) : ""}</button>
              <div class="what"><b>${UI.esc(tp.text)}</b></div>
              <button class="icon-btn" data-tp-del="${UI.esc(tp.id)}" aria-label="Delete topic">${Icons("trash", 16)}</button>
            </div>
          `).join("")}
        </div>

        <div class="h">
          <span>Conversation Notes</span>
          <button id="addNoteBtn">+ Save note</button>
        </div>
        <div class="card">
          ${t.notes.length === 0
            ? `<div class="empty">Save highlights from your best dates, book discussions & prayers together.</div>`
            : t.notes.map((n) => `
              <div class="row">
                <div class="what">
                  <b>${UI.esc(n.title)}</b>
                  <span>${UI.fmtDate(n.date)} — ${UI.esc(n.body)}</span>
                </div>
                <button class="icon-btn" data-note-del="${UI.esc(n.id)}" aria-label="Delete note">${Icons("trash", 16)}</button>
              </div>
            `).join("")}
        </div>
      </div>
    `;

    root.querySelector("#editSharedBook").addEventListener("click", () => {
      UI.openSheet(`
        <h3>Shared Book & Chapter</h3>
        <label class="label">Book we're reading together</label>
        <input class="field" id="sbName" value="${UI.esc(t.currentBook)}" />
        <label class="label">Chapter / goal before next meetup</label>
        <input class="field" id="sbChap" value="${UI.esc(t.currentChapter)}" placeholder="e.g. Chapters 1–2 by Saturday" />
        <div class="two">
          <button class="btn" id="sbCancel">Cancel</button>
          <button class="btn primary" id="sbSave">Save</button>
        </div>
      `, (body, close) => {
        body.querySelector("#sbCancel").addEventListener("click", close);
        body.querySelector("#sbSave").addEventListener("click", () => {
          Store.update((s) => {
            s.together.currentBook = body.querySelector("#sbName").value.trim() || "Shared Book";
            s.together.currentChapter = body.querySelector("#sbChap").value.trim();
          });
          close();
          UI.toast("Shared book updated");
          app.render();
        });
      });
    });

    root.querySelector("#addTopicBtn").addEventListener("click", () => {
      UI.openSheet(`
        <h3>Add Life Topic to Discuss</h3>
        <label class="label">Question or topic</label>
        <textarea class="field" id="tpText" placeholder="e.g. What did Chapter 2 teach us about communication?"></textarea>
        <div class="two">
          <button class="btn" id="tpCancel">Cancel</button>
          <button class="btn primary" id="tpSave">Add topic</button>
        </div>
      `, (body, close) => {
        body.querySelector("#tpCancel").addEventListener("click", close);
        body.querySelector("#tpSave").addEventListener("click", () => {
          const text = body.querySelector("#tpText").value.trim();
          if (!text) return UI.toast("Enter a topic");
          Store.update((s) => { s.together.topics.unshift({ id: UI.uid("tp"), text, discussed: false }); });
          close();
          UI.toast("Topic added");
          app.render();
        });
      });
    });

    root.querySelector("#addNoteBtn").addEventListener("click", () => {
      UI.openSheet(`
        <h3>Save Conversation Note</h3>
        <label class="label">Title / Date</label>
        <input class="field" id="cnTitle" placeholder="e.g. Saturday talk on 2027 dreams" />
        <label class="label">What stood out</label>
        <textarea class="field" id="cnBody" placeholder="Key takeaways, promises, prayer points..."></textarea>
        <div class="two">
          <button class="btn" id="cnCancel">Cancel</button>
          <button class="btn primary" id="cnSave">Save note</button>
        </div>
      `, (body, close) => {
        body.querySelector("#cnCancel").addEventListener("click", close);
        body.querySelector("#cnSave").addEventListener("click", () => {
          const title = body.querySelector("#cnTitle").value.trim();
          const b = body.querySelector("#cnBody").value.trim();
          if (!title) return UI.toast("Enter a title");
          Store.update((s) => { s.together.notes.unshift({ id: UI.uid("cn"), date: UI.todayKey(), title, body: b }); });
          close();
          UI.toast("Note saved");
          app.render();
        });
      });
    });

    root.querySelectorAll("[data-tp-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.update((s) => {
          const x = s.together.topics.find((i) => i.id === btn.dataset.tpToggle);
          if (x) x.discussed = !x.discussed;
        });
        renderTogether(root, app);
      });
    });
    root.querySelectorAll("[data-tp-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const ok = await UI.confirm({ title: "Delete topic?", text: "Remove this topic from your Together list?", yes: "Delete", danger: true });
        if (!ok) return;
        Store.update((s) => { s.together.topics = s.together.topics.filter((i) => i.id !== btn.dataset.tpDel); });
        renderTogether(root, app);
      });
    });
    root.querySelectorAll("[data-note-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const ok = await UI.confirm({ title: "Delete note?", text: "Remove this conversation note?", yes: "Delete", danger: true });
        if (!ok) return;
        Store.update((s) => { s.together.notes = s.together.notes.filter((i) => i.id !== btn.dataset.noteDel); });
        renderTogether(root, app);
      });
    });
  };

  const renderPeople = (root, app, opts = {}) => {
    if (opts.sub) peopleTab = opts.sub;
    const st = Store.get();
    const cs = getCallSummary(st);

    root.innerHTML = `
      <div class="view">
        <div class="seg" style="margin-top:6px">
          <button class="${peopleTab === "calls" ? "on" : ""}" data-ptab="calls">Call Circle${cs.duePeople.length + cs.promises.length > 0 ? ` (${cs.duePeople.length + cs.promises.length})` : ""}</button>
          <button class="${peopleTab === "rhythm" ? "on" : ""}" data-ptab="rhythm">Rhythm & Visits</button>
        </div>
        <div id="peopleSlot"></div>
      </div>
    `;

    root.querySelectorAll("[data-ptab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        peopleTab = btn.dataset.ptab;
        renderPeople(root, app);
      });
    });

    const slot = root.querySelector("#peopleSlot");
    if (peopleTab === "calls") renderCallsTab(slot, st, app);
    else renderRhythmTab(slot, st, app);
  };

  const renderCallsTab = (slot, st, app) => {
    const cs = getCallSummary(st);
    const people = (st.calls && st.calls.people) || [];
    const promises = (st.calls && st.calls.promises) || [];
    const weekly = people.filter((p) => p.cadence !== "monthly");
    const monthly = people.filter((p) => p.cadence === "monthly");

    const renderPersonRow = (p) => {
      const target = Math.max(1, Number(p.target) || 1);
      const done = periodCount(p);
      const complete = done >= target;
      const lastDate = p.logs && p.logs.length ? p.logs[0].date : "";
      const cleanPhone = (p.phone || "").replace(/[^\d+]/g, "");
      const metaParts = [UI.daysAgoLabel(lastDate)];
      if (p.note) metaParts.push(p.note);

      return `
        <div class="row call-row ${complete ? "is-complete" : ""}">
          <div class="what tap" data-cl-edit="${UI.esc(p.id)}">
            <b>
              <span>${UI.esc(p.name)}</span>
              ${p.relation ? `<span class="tag plain">${UI.esc(p.relation)}</span>` : ""}
            </b>
            <span class="clamp1">${UI.esc(metaParts.join(" · "))}</span>
          </div>
          <div class="call-acts">
            <div class="call-dots" role="group" aria-label="${UI.esc(p.name)} calls: ${done} of ${target}">
              ${Array.from({ length: target }).map((_, idx) => {
                const filled = idx < done;
                return `<button class="call-dot ${filled ? "on" : ""}" data-cl-tick="${UI.esc(p.id)}" data-filled="${filled ? "1" : "0"}" aria-label="${filled ? `Undo call for ${UI.esc(p.name)}` : `Log call for ${UI.esc(p.name)}`}">${filled ? Icons("check", 12) : ""}</button>`;
              }).join("")}
            </div>
            ${cleanPhone ? `<a class="call-dial" href="tel:${UI.esc(cleanPhone)}" aria-label="Call ${UI.esc(p.name)}">${Icons("phone", 15)}</a>` : ""}
          </div>
        </div>
      `;
    };

    slot.innerHTML = `
      <section class="call-summary" aria-label="Call progress summary">
        <div class="cs-cell">
          <span>This Week</span>
          <b class="tnum ${cs.weeklyTarget > 0 && cs.weeklyDone >= cs.weeklyTarget ? "ok" : ""}">${cs.weeklyDone}/${cs.weeklyTarget}</b>
        </div>
        <div class="cs-cell">
          <span>This Month</span>
          <b class="tnum ${cs.monthlyTarget > 0 && cs.monthlyDone >= cs.monthlyTarget ? "ok" : ""}">${cs.monthlyDone}/${cs.monthlyTarget}</b>
        </div>
        <div class="cs-cell">
          <span>Promised</span>
          <b class="tnum ${promises.length > 0 ? "gold" : ""}">${promises.length}</b>
        </div>
      </section>

      <div class="two" style="margin-top:10px">
        <button class="btn" id="addPromiseBtn">${Icons("clock", 15)} I'll call...</button>
        <button class="btn primary" id="addCallPersonBtn">${Icons("plus", 15)} Add person</button>
      </div>

      ${promises.length > 0 ? `
        <div class="h">
          <span>Promised to Call <small>${promises.length} waiting</small></span>
        </div>
        <div class="card">
          ${promises.map((pr) => {
            const cleanPhone = (pr.phone || "").replace(/[^\d+]/g, "");
            return `
              <div class="row">
                <button class="check-btn promise-chk" data-pr-done="${UI.esc(pr.id)}" aria-label="Mark call to ${UI.esc(pr.name)} done"></button>
                <div class="what">
                  <b>${UI.esc(pr.name)}</b>
                  <span>${UI.esc(pr.when || "Soon")}${pr.note ? ` · ${UI.esc(pr.note)}` : ""}</span>
                </div>
                ${cleanPhone ? `<a class="call-dial" href="tel:${UI.esc(cleanPhone)}" aria-label="Call ${UI.esc(pr.name)}">${Icons("phone", 15)}</a>` : ""}
                <button class="icon-btn" data-pr-del="${UI.esc(pr.id)}" aria-label="Remove promise">${Icons("trash", 15)}</button>
              </div>
            `;
          }).join("")}
        </div>
      ` : ""}

      ${people.length === 0 ? `
        <div class="card" style="margin-top:12px">
          <div class="empty">
            Build your calling habit gently. Tap <b>+ Add person</b> to set who you want to call weekly (2×–3×/wk) or monthly (1×–2×/mo).
          </div>
        </div>
      ` : `
        ${weekly.length > 0 ? `
          <div class="h">
            <span>Weekly Circle <small class="tnum">${cs.weeklyDone}/${cs.weeklyTarget} this week</small></span>
            <small>Resets Mondays</small>
          </div>
          <div class="card">
            ${weekly.map(renderPersonRow).join("")}
          </div>
        ` : ""}

        ${monthly.length > 0 ? `
          <div class="h">
            <span>Monthly Circle <small class="tnum">${cs.monthlyDone}/${cs.monthlyTarget} this month</small></span>
            <small>Resets monthly</small>
          </div>
          <div class="card">
            ${monthly.map(renderPersonRow).join("")}
          </div>
        ` : ""}
        <p class="note">Counts reset automatically every Monday (weekly) and 1st of the month (monthly). Tap a circle to tick, or tap a name to edit.</p>
        <div class="cal-sync-row">
          <span>Want phone notifications? Sync a 15m Call Window to your phone calendar.</span>
          <button class="btn small" id="syncCallCalBtn">${Icons("download", 14)} Calendar</button>
        </div>
      `}
    `;

    slot.querySelector("#addCallPersonBtn").addEventListener("click", () => openCallPersonSheet(null, app));
    slot.querySelector("#addPromiseBtn").addEventListener("click", () => openCallPromiseSheet(app));
    const syncCal = slot.querySelector("#syncCallCalBtn");
    if (syncCal) syncCal.addEventListener("click", () => Timers.downloadCalendarReminders());

    slot.querySelectorAll("[data-cl-edit]").forEach((el) => {
      el.addEventListener("click", () => {
        const p = (Store.get().calls.people || []).find((x) => x.id === el.dataset.clEdit);
        if (p) openCallPersonSheet(p, app);
      });
    });

    slot.querySelectorAll("[data-cl-tick]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.clTick;
        const isUndo = btn.dataset.filled === "1";
        let toastMsg = "";
        Store.update((s) => {
          const p = (s.calls.people || []).find((x) => x.id === id);
          if (!p) return;
          p.logs = Array.isArray(p.logs) ? p.logs : [];
          if (isUndo) {
            const idx = p.logs.findIndex((l) => {
              if (!l.date) return false;
              return p.cadence === "monthly"
                ? l.date.slice(0, 7) === UI.monthKey()
                : UI.weekKey(new Date(l.date + "T12:00:00")) === UI.weekKey();
            });
            if (idx >= 0) {
              p.logs.splice(idx, 1);
              toastMsg = `Undid call for ${p.name}`;
            }
          } else {
            p.logs.unshift({ id: UI.uid("clg"), date: UI.todayKey(), ts: Date.now() });
            p.logs = p.logs.slice(0, 50);
            const nowCount = periodCount(p);
            const t = Math.max(1, Number(p.target) || 1);
            toastMsg = nowCount >= t
              ? `${p.name} done (${nowCount}/${t} this ${p.cadence === "monthly" ? "month" : "week"})!`
              : `Logged call with ${p.name} (${nowCount}/${t})`;
          }
        });
        if (toastMsg) UI.toast(toastMsg);
        app.render();
      });
    });

    slot.querySelectorAll("[data-pr-done]").forEach((btn) => {
      btn.addEventListener("click", () => {
        let label = "";
        Store.update((s) => {
          const pr = (s.calls.promises || []).find((x) => x.id === btn.dataset.prDone);
          if (!pr) return;
          label = pr.name;
          s.calls.promises = s.calls.promises.filter((x) => x.id !== pr.id);
          const match = (s.calls.people || []).find((p) => p.name.trim().toLowerCase() === pr.name.trim().toLowerCase());
          if (match) {
            match.logs = Array.isArray(match.logs) ? match.logs : [];
            match.logs.unshift({ id: UI.uid("clg"), date: UI.todayKey(), ts: Date.now() });
            match.logs = match.logs.slice(0, 50);
          }
        });
        UI.toast(`Promise kept — called ${label}!`);
        app.render();
      });
    });

    slot.querySelectorAll("[data-pr-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const ok = await UI.confirm({ title: "Remove promise?", text: "Remove this call promise without logging a call?", yes: "Remove", danger: true });
        if (!ok) return;
        Store.update((s) => {
          s.calls.promises = (s.calls.promises || []).filter((x) => x.id !== btn.dataset.prDel);
        });
        app.render();
      });
    });
  };

  const openCallPromiseSheet = (app) => {
    const people = (Store.get().calls && Store.get().calls.people) || [];
    UI.openSheet(`
      <h3>I Said I'll Call</h3>
      <p class="sheet-sub">Pin a promise so you never forget to follow through.</p>
      ${people.length > 0 ? `
        <div class="chips" style="margin:4px 0 8px">
          ${people.slice(0, 6).map((p) => `<button class="chip" data-pick-p="${UI.esc(p.id)}">${UI.esc(p.name)}</button>`).join("")}
        </div>
      ` : ""}
      <label class="label">Who did you promise to call?</label>
      <input class="field" id="prName" placeholder="e.g. Uncle Dan, Pastor, David" />
      <div class="two" style="margin-top:0">
        <div>
          <label class="label">When</label>
          <select class="field" id="prWhen">
            ${["Today", "Tonight", "Tomorrow", "This Weekend", "Next Week"].map((w) => `<option>${w}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="label">Phone (optional)</label>
          <input class="field tnum" id="prPhone" type="tel" placeholder="080..." />
        </div>
      </div>
      <label class="label">What about (optional)</label>
      <input class="field" id="prNote" placeholder="e.g. Follow up on his travel" />
      <div class="two">
        <button class="btn" id="prCancel">Cancel</button>
        <button class="btn primary" id="prSave">Pin promise</button>
      </div>
    `, (body, close) => {
      body.querySelectorAll("[data-pick-p]").forEach((chip) => {
        chip.addEventListener("click", () => {
          const p = people.find((x) => x.id === chip.dataset.pickP);
          if (!p) return;
          body.querySelector("#prName").value = p.name;
          if (p.phone) body.querySelector("#prPhone").value = p.phone;
        });
      });
      body.querySelector("#prCancel").addEventListener("click", close);
      body.querySelector("#prSave").addEventListener("click", () => {
        const name = body.querySelector("#prName").value.trim();
        if (!name) return UI.toast("Enter who you promised to call");
        Store.update((s) => {
          s.calls = s.calls || { people: [], promises: [] };
          s.calls.promises.unshift({
            id: UI.uid("pr"),
            name,
            when: body.querySelector("#prWhen").value.trim() || "Today",
            phone: body.querySelector("#prPhone").value.trim(),
            note: body.querySelector("#prNote").value.trim(),
            createdAt: UI.todayKey()
          });
        });
        close();
        UI.toast(`Pinned: call ${name}`);
        app.render();
      });
    });
  };

  const openCallPersonSheet = (person, app) => {
    const isEdit = !!person;
    let cadence = person ? (person.cadence || "weekly") : "weekly";
    let target = person ? Math.max(1, Number(person.target) || 1) : 2;
    const logs = person && Array.isArray(person.logs) ? person.logs : [];
    const relOptions = ["Family", "Love", "Friend", "Mentor", "Church", "Work", "Other"];
    const curRel = person && person.relation ? person.relation : "Family";
    if (curRel && !relOptions.includes(curRel)) relOptions.unshift(curRel);

    UI.openSheet(`
      <h3>${isEdit ? "Edit Call Circle Person" : "Add to Call Circle"}</h3>
      <p class="sheet-sub">Pick how often you want to call them — Steward resets the ticks automatically.</p>
      <label class="label">Name</label>
      <input class="field" id="cpName" value="${UI.esc(person ? person.name : "")}" placeholder="e.g. Mom, Dad, Best Friend" />
      <div class="two" style="margin-top:0">
        <div>
          <label class="label">Relation</label>
          <select class="field" id="cpRel">
            ${relOptions.map((r) => `<option ${curRel === r ? "selected" : ""}>${UI.esc(r)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="label">Phone (optional · 1-tap dial)</label>
          <input class="field tnum" id="cpPhone" type="tel" value="${UI.esc(person ? person.phone : "")}" placeholder="080..." />
        </div>
      </div>
      <label class="label">Cadence</label>
      <div class="seg" style="margin-top:2px">
        <button type="button" class="${cadence === "weekly" ? "on" : ""}" data-cad="weekly">Weekly</button>
        <button type="button" class="${cadence === "monthly" ? "on" : ""}" data-cad="monthly">Monthly</button>
      </div>
      <label class="label" id="cpTargetLbl">Calls per ${cadence === "monthly" ? "month" : "week"}</label>
      <div class="chips" style="margin-top:2px">
        ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="chip ${target === n ? "on" : ""}" data-tgt="${n}">${n}×</button>`).join("")}
      </div>
      <label class="label">Memory note (what to ask next time)</label>
      <input class="field" id="cpNote" value="${UI.esc(person ? person.note : "")}" placeholder="e.g. Ask how work & health are going" />
      ${isEdit && logs.length > 0 ? `
        <div class="h" style="margin:14px 0 6px"><span>Recent Calls</span><small>${logs.length} total</small></div>
        <div class="card compact-list">
          ${logs.slice(0, 4).map((l) => `
            <div class="row">
              <div class="what"><b>Called ${UI.fmtDate(l.date)}</b></div>
              <span class="tag ok">${UI.daysAgoLabel(l.date)}</span>
            </div>
          `).join("")}
        </div>
      ` : ""}
      <div class="two sheet-sticky">
        ${isEdit ? `<button class="btn danger" id="cpDel">Delete</button>` : `<button class="btn" id="cpCancel">Cancel</button>`}
        <button class="btn primary" id="cpSave">${isEdit ? "Save changes" : "Add person"}</button>
      </div>
    `, (body, close) => {
      body.querySelectorAll("[data-cad]").forEach((btn) => {
        btn.addEventListener("click", () => {
          cadence = btn.dataset.cad;
          body.querySelectorAll("[data-cad]").forEach((b) => b.classList.remove("on"));
          btn.classList.add("on");
          body.querySelector("#cpTargetLbl").textContent = `Calls per ${cadence === "monthly" ? "month" : "week"}`;
        });
      });
      body.querySelectorAll("[data-tgt]").forEach((chip) => {
        chip.addEventListener("click", () => {
          target = Number(chip.dataset.tgt) || 1;
          body.querySelectorAll("[data-tgt]").forEach((c) => c.classList.remove("on"));
          chip.classList.add("on");
        });
      });
      if (isEdit) {
        body.querySelector("#cpDel").addEventListener("click", async () => {
          const ok = await UI.confirm({ title: "Remove person?", text: `Remove "${person.name}" from your Call Circle?`, yes: "Delete", danger: true });
          if (!ok) return;
          Store.update((s) => {
            s.calls.people = (s.calls.people || []).filter((x) => x.id !== person.id);
            const norm = person.name.trim().toLowerCase();
            s.calls.promises = (s.calls.promises || []).filter((pr) => pr.name.trim().toLowerCase() !== norm);
          });
          close();
          UI.toast("Removed from Call Circle");
          app.render();
        });
      } else {
        body.querySelector("#cpCancel").addEventListener("click", close);
      }
      body.querySelector("#cpSave").addEventListener("click", () => {
        const name = body.querySelector("#cpName").value.trim();
        if (!name) return UI.toast("Enter a name");
        const rec = {
          name,
          relation: body.querySelector("#cpRel").value.trim(),
          phone: body.querySelector("#cpPhone").value.trim(),
          cadence,
          target,
          note: body.querySelector("#cpNote").value.trim()
        };
        Store.update((s) => {
          s.calls = s.calls || { people: [], promises: [] };
          if (isEdit) {
            const existing = s.calls.people.find((x) => x.id === person.id);
            if (existing) Object.assign(existing, rec);
          } else {
            s.calls.people.push({ id: UI.uid("cl"), ...rec, logs: [] });
          }
        });
        close();
        UI.toast(isEdit ? "Person updated" : `${name} added to Call Circle`);
        app.render();
      });
    });
  };

  const renderRhythmTab = (slot, st, app) => {
    const wk = UI.weekKey();
    const wc = st.weeklyChecks[wk] || {};
    const items = [
      { key: "date", title: "Intentional Date with Girlfriend", sub: "Phone-away quality time & shared book/life talk" },
      { key: "visit", title: "Visit Family or a Friend", sub: "Show up in person — don't stay isolated" },
      { key: "sundaySchool", title: "Sunday School Lesson Prep", sub: "60 calm minutes Friday evening or Saturday morning" },
      { key: "network", title: "2 Builder / Founder Network Touches", sub: "Genuine X/GitHub conversations or local Jos meetup" }
    ];

    slot.innerHTML = `
      <div class="h" style="margin-top:12px"><span>This Week's Rhythm</span><small>${UI.esc(wk)}</small></div>
      <div class="card">
        ${items.map((it) => `
          <div class="row ${wc[it.key] ? "done" : ""}">
            <button class="check-btn ${wc[it.key] ? "on" : ""}" data-wk="${it.key}">${wc[it.key] ? Icons("check", 14) : ""}</button>
            <div class="what"><b>${it.title}</b><span>${it.sub}</span></div>
          </div>
        `).join("")}
      </div>

      <div class="h">
        <span>Visit Log</span>
        <button id="addVisitBtn">+ Log visit</button>
      </div>
      <div class="card">
        ${st.visits.length === 0
          ? `<div class="empty">Log family & friends you visit so intentionality becomes a joyful habit.</div>`
          : st.visits.map((v) => `
            <div class="row">
              <div class="ico-box">${Icons("home", 18)}</div>
              <div class="what">
                <b>${UI.esc(v.who)}</b>
                <span>${UI.fmtDate(v.date)}${v.note ? ` · ${UI.esc(v.note)}` : ""}</span>
              </div>
              <button class="icon-btn" data-vdel="${UI.esc(v.id)}" aria-label="Delete">${Icons("trash", 16)}</button>
            </div>
          `).join("")}
      </div>
    `;

    slot.querySelectorAll("[data-wk]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.update((s) => {
          s.weeklyChecks[wk] = s.weeklyChecks[wk] || {};
          s.weeklyChecks[wk][btn.dataset.wk] = !s.weeklyChecks[wk][btn.dataset.wk];
        });
        renderRhythmTab(slot, Store.get(), app);
      });
    });

    slot.querySelector("#addVisitBtn").addEventListener("click", () => {
      UI.openSheet(`
        <h3>Log a Visit</h3>
        <label class="label">Who did you visit?</label>
        <input class="field" id="vWho" placeholder="e.g. Uncle, Mom, close friend" />
        <label class="label">Note</label>
        <input class="field" id="vNote" placeholder="How did it go?" />
        <div class="two">
          <button class="btn" id="vCancel">Cancel</button>
          <button class="btn primary" id="vSave">Save visit</button>
        </div>
      `, (body, close) => {
        body.querySelector("#vCancel").addEventListener("click", close);
        body.querySelector("#vSave").addEventListener("click", () => {
          const who = body.querySelector("#vWho").value.trim();
          if (!who) return UI.toast("Enter who you visited");
          Store.update((s) => {
            s.visits.unshift({ id: UI.uid("vs"), date: UI.todayKey(), who, note: body.querySelector("#vNote").value.trim() });
            s.weeklyChecks[wk] = s.weeklyChecks[wk] || {};
            s.weeklyChecks[wk].visit = true;
          });
          close();
          UI.toast("Visit logged");
          app.render();
        });
      });
    });

    slot.querySelectorAll("[data-vdel]").forEach((b) => {
      b.addEventListener("click", async () => {
        const ok = await UI.confirm({ title: "Delete visit?", text: "Remove this entry from your visit log?", yes: "Delete", danger: true });
        if (!ok) return;
        Store.update((s) => { s.visits = s.visits.filter((x) => x.id !== b.dataset.vdel); });
        renderRhythmTab(slot, Store.get(), app);
      });
    });
  };

  const renderIncome = (root, app) => {
    const st = Store.get();
    const wk = UI.weekKey();
    const sentThisWeek = st.outreach.filter((o) => o.status !== "Planned" && o.date && UI.weekKey(new Date(o.date + "T12:00:00")) === wk).length;
    const totalSent = st.outreach.filter((o) => o.status !== "Planned").length;
    const statuses = ["All", "Planned", "Sent", "Replied", "Interview", "Won"];
    const list = outreachFilter === "All" ? st.outreach : st.outreach.filter((o) => o.status === outreachFilter);

    root.innerHTML = `
      <div class="view">
        <section class="hero">
          <div class="kicker">Remote USD & Grant Engine</div>
          <div class="big" style="font-size:24px">6 Surgical Touches / Week</div>
          <p class="sub">Every Tue & Thu (30 min): send 3 sharp messages featuring agentdims, LintelFi, 10kobo & Lean 4 Lens.</p>
          <div class="foot">
            <span class="tnum">${sentThisWeek}/6 this week · ${totalSent} total sent</span>
            <button class="pill-btn solid" id="addOutBtn">+ Log outreach</button>
          </div>
        </section>

        <div class="chips">
          ${statuses.map((s) => `<button class="chip ${outreachFilter === s ? "on" : ""}" data-of="${s}">${s}</button>`).join("")}
        </div>

        <div class="h"><span>Outreach & Opportunity Pipeline</span></div>
        <div class="card">
          ${list.length === 0
            ? `<div class="empty">${outreachFilter === "All" ? "Log remote roles, founder DMs, bounties, and ecosystem grants here." : `No opportunities with status "${UI.esc(outreachFilter)}".`}</div>`
            : list.map((o) => {
              const cls = o.status === "Interview" || o.status === "Won" ? "ok" : o.status === "Sent" ? "brand" : "gold";
              return `
                <div class="row tap" data-out="${UI.esc(o.id)}">
                  <div class="what">
                    <b>${UI.esc(o.target)}</b>
                    <span>${UI.esc(o.channel)} · ${UI.fmtDate(o.date)}${o.note ? ` — ${UI.esc(o.note)}` : ""}</span>
                  </div>
                  <span class="tag ${cls}">${UI.esc(o.status)}</span>
                </div>
              `;
            }).join("")}
        </div>
      </div>
    `;

    root.querySelector("#addOutBtn").addEventListener("click", () => openOutreachSheet(null, app));
    root.querySelectorAll("[data-of]").forEach((btn) => {
      btn.addEventListener("click", () => {
        outreachFilter = btn.dataset.of;
        renderIncome(root, app);
      });
    });
    root.querySelectorAll("[data-out]").forEach((row) => {
      row.addEventListener("click", () => {
        const item = Store.get().outreach.find((x) => x.id === row.dataset.out);
        if (item) openOutreachSheet(item, app);
      });
    });
  };

  const openOutreachSheet = (item, app) => {
    const isEdit = !!item;
    const chanOpts = ["X DM", "Email", "Direct", "LinkedIn", "GitHub", "In Person"];
    const curChan = item && item.channel ? item.channel : "X DM";
    if (curChan && !chanOpts.includes(curChan)) chanOpts.unshift(curChan);
    UI.openSheet(`
      <h3>${isEdit ? "Update Opportunity" : "Log Outreach / Grant / Bounty"}</h3>
      <label class="label">Company, Founder, Grant or Bounty</label>
      <input class="field" id="oTarget" value="${UI.esc(item ? item.target : "")}" placeholder="e.g. Stellar Community Fund / AI Startup CTO" />
      <div class="two" style="margin-top:0">
        <div>
          <label class="label">Channel</label>
          <select class="field" id="oChan">
            ${chanOpts.map((c) => `<option ${curChan === c ? "selected" : ""}>${UI.esc(c)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="label">Status</label>
          <select class="field" id="oStat">
            ${["Planned", "Sent", "Replied", "Interview", "Won"].map((s) => `<option ${item && item.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </div>
      </div>
      <label class="label">Note / Follow-up</label>
      <input class="field" id="oNote" value="${UI.esc(item ? item.note : "")}" placeholder="Links shared or next action" />
      <div class="two">
        ${isEdit ? `<button class="btn danger" id="oDel">Delete</button>` : `<button class="btn" id="oCancel">Cancel</button>`}
        <button class="btn primary" id="oSave">${isEdit ? "Save" : "Add"}</button>
      </div>
    `, (body, close) => {
      if (isEdit) {
        body.querySelector("#oDel").addEventListener("click", async () => {
          const ok = await UI.confirm({ title: "Remove opportunity?", text: `Delete "${item.target}" from your pipeline?`, yes: "Delete", danger: true });
          if (!ok) return;
          Store.update((s) => { s.outreach = s.outreach.filter((x) => x.id !== item.id); });
          close();
          UI.toast("Removed");
          app.render();
        });
      } else {
        body.querySelector("#oCancel").addEventListener("click", close);
      }
      body.querySelector("#oSave").addEventListener("click", () => {
        const target = body.querySelector("#oTarget").value.trim();
        if (!target) return UI.toast("Enter a target");
        const rec = {
          target,
          channel: body.querySelector("#oChan").value.trim() || "Direct",
          status: body.querySelector("#oStat").value,
          note: body.querySelector("#oNote").value.trim(),
          date: item ? item.date : UI.todayKey()
        };
        Store.update((s) => {
          if (isEdit) {
            const x = s.outreach.find((o) => o.id === item.id);
            if (x) Object.assign(x, rec);
          } else {
            s.outreach.unshift({ id: UI.uid("out"), ...rec });
          }
        });
        close();
        UI.toast("Pipeline saved");
        app.render();
      });
    });
  };

  const renderSettings = (root, app) => {
    const st = Store.get();
    const isDark = document.documentElement.dataset.theme === "dark";

    root.innerHTML = `
      <div class="view">
        <div class="h" style="margin-top:10px"><span>Profile & Currency</span></div>
        <div class="card pad">
          <label class="label" style="margin-top:0">Your Name</label>
          <input class="field" id="setName" value="${UI.esc(st.profile.name)}" />
          <label class="label">NGN per $1 USD (for estimates & splitter)</label>
          <input class="field tnum" id="setRate" type="number" value="${st.profile.usdRate}" />
          <button class="btn primary block" id="saveProfBtn" style="margin-top:14px">Save settings</button>
        </div>

        <div class="h"><span>Privacy & Appearance</span></div>
        <div class="card">
          <div class="row">
            <div class="what"><b>Dark Mode</b><span>Easier on your eyes & migraines at night</span></div>
            <button class="switch ${isDark ? "on" : ""}" id="darkSwitch" aria-label="Toggle dark mode"></button>
          </div>
          <div class="row">
            <div class="what"><b>4-Digit PIN Lock</b><span>Lock Money & Together private notes on this phone</span></div>
            <button class="switch ${st.profile.lockPrivate ? "on" : ""}" id="pinSwitch" aria-label="Toggle PIN lock"></button>
          </div>
        </div>

        <div class="h"><span>Install, Reminders & Data Safety</span></div>
        <div class="card pad">
          <button class="btn primary block" id="installBtn">Install on this phone</button>
          <p class="note hidden" id="installHelp" style="margin-bottom:4px"></p>
          <div style="height:10px"></div>
          <button class="btn block" id="setCalBtn" style="margin-bottom:10px">${Icons("clock", 16)} Add Daily Reminders to Calendar (.ics)</button>
          <div class="two" style="margin-top:0">
            <button class="btn" id="exportBtn">${Icons("download", 16)} Export JSON</button>
            <button class="btn" id="importBtn">${Icons("upload", 16)} Restore JSON</button>
          </div>
          <p class="note" style="margin-top:10px">Future app updates NEVER clear your data — saved in persistent localStorage + IndexedDB shadow backup.${st.profile.lastBackupDate ? ` Last JSON backup: ${UI.fmtDate(st.profile.lastBackupDate)}.` : ""}</p>
          <input type="file" id="importFile" accept="application/json" class="hidden" />
          <button class="btn danger block" id="resetBtn" style="margin-top:12px">Reset all data to defaults</button>
        </div>
      </div>
    `;

    root.querySelector("#saveProfBtn").addEventListener("click", () => {
      const name = root.querySelector("#setName").value.trim() || "Dimka";
      const rate = Math.max(100, Math.round(Number(root.querySelector("#setRate").value) || 1550));
      Store.update((s) => { s.profile.name = name; s.profile.usdRate = rate; });
      UI.toast("Settings saved");
      app.render();
    });

    root.querySelector("#darkSwitch").addEventListener("click", () => {
      app.toggleTheme();
      renderSettings(root, app);
    });

    root.querySelector("#pinSwitch").addEventListener("click", () => {
      if (st.profile.lockPrivate) {
        UI.openSheet(`
          <h3>Turn Off 4-Digit PIN</h3>
          <p class="sheet-sub">Enter your current 4-digit PIN to disable the lock.</p>
          <label class="label">Current 4-digit PIN</label>
          <input class="field tnum" id="curPin" type="password" inputmode="numeric" maxlength="4" placeholder="••••" style="letter-spacing:0.4em;text-align:center;font-size:22px" />
          <div class="two">
            <button class="btn" id="pCancel">Cancel</button>
            <button class="btn danger" id="pDisable">Disable PIN</button>
          </div>
        `, (body, close) => {
          body.querySelector("#pCancel").addEventListener("click", close);
          body.querySelector("#pDisable").addEventListener("click", async () => {
            const pin = body.querySelector("#curPin").value.trim();
            if (!/^\d{4}$/.test(pin)) return UI.toast("Enter your 4-digit PIN");
            const hash = await Store.hashPin(pin);
            if (hash !== Store.get().profile.pinHash) return UI.toast("Wrong PIN");
            Store.update((s) => { s.profile.lockPrivate = false; s.profile.pinHash = ""; });
            close();
            UI.toast("PIN lock turned off");
            renderSettings(root, app);
          });
        });
      } else {
        UI.openSheet(`
          <h3>Set 4-Digit PIN</h3>
          <p class="sheet-sub">Protects Money pockets and Together conversation notes on this phone.</p>
          <label class="label">Enter 4 digits</label>
          <input class="field tnum" id="newPin" type="password" inputmode="numeric" maxlength="4" placeholder="••••" style="letter-spacing:0.4em;text-align:center;font-size:22px" />
          <div class="two">
            <button class="btn" id="pCancel">Cancel</button>
            <button class="btn primary" id="pSave">Enable PIN</button>
          </div>
        `, (body, close) => {
          body.querySelector("#pCancel").addEventListener("click", close);
          body.querySelector("#pSave").addEventListener("click", async () => {
            const pin = body.querySelector("#newPin").value.trim();
            if (!/^\d{4}$/.test(pin)) return UI.toast("Enter exactly 4 digits");
            const hash = await Store.hashPin(pin);
            Store.update((s) => { s.profile.pinHash = hash; s.profile.lockPrivate = true; });
            close();
            UI.toast("4-digit PIN enabled");
            app.render();
          });
        });
      }
    });

    root.querySelector("#installBtn").addEventListener("click", () => app.triggerInstall());
    app.syncInstallBtn();
    root.querySelector("#setCalBtn").addEventListener("click", () => Timers.downloadCalendarReminders());

    root.querySelector("#exportBtn").addEventListener("click", () => {
      const blob = new Blob([Store.exportJson()], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `steward-backup-${UI.todayKey()}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      UI.toast("Backup JSON downloaded");
    });

    const fileInput = root.querySelector("#importFile");
    root.querySelector("#importBtn").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        Store.importJson(text);
        UI.toast("Backup restored!");
        app.render();
      } catch (e) {
        UI.toast(e.message || "Invalid backup file");
      } finally {
        fileInput.value = "";
      }
    });

    root.querySelector("#resetBtn").addEventListener("click", async () => {
      const ok = await UI.confirm({
        title: "Reset Steward?",
        text: "This restores your default 2027 goals, pockets, Lean 4 steps, and books. Export a backup first if needed.",
        yes: "Reset",
        danger: true
      });
      if (!ok) return;
      Store.reset();
      UI.toast("Reset to defaults");
      app.render();
    });
  };

  return { renderHub, renderTogether, renderPeople, renderIncome, renderSettings, getCallSummary };
})();
