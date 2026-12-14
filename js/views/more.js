window.MoreView = (() => {
  const renderHub = (root, app) => {
    const st = Store.get();
    const wk = UI.weekKey();
    const wc = st.weeklyChecks[wk] || {};
    const weekTicks = ["date", "visit", "sundaySchool", "network"].filter((k) => wc[k]).length;
    const openTopics = st.together.topics.filter((t) => !t.discussed).length;
    const sentThisWeek = st.outreach.length;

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
            <div class="ico-box">${Icons("users", 19)}</div>
            <div class="what">
              <b>People, Visits & Sunday School</b>
              <span>${weekTicks}/4 weekly relationship rhythms checked · ${st.visits.length} visits logged</span>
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
              <span>Target: 6 surgical touches/week · ${sentThisWeek} tracked</span>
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
      btn.addEventListener("click", () => {
        Store.update((s) => { s.together.topics = s.together.topics.filter((i) => i.id !== btn.dataset.tpDel); });
        renderTogether(root, app);
      });
    });
    root.querySelectorAll("[data-note-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.update((s) => { s.together.notes = s.together.notes.filter((i) => i.id !== btn.dataset.noteDel); });
        renderTogether(root, app);
      });
    });
  };

  const renderPeople = (root, app) => {
    const st = Store.get();
    const wk = UI.weekKey();
    const wc = st.weeklyChecks[wk] || {};
    const items = [
      { key: "date", title: "Intentional Date with Girlfriend", sub: "Phone-away quality time & shared book/life talk" },
      { key: "visit", title: "Visit Family or a Friend", sub: "Show up in person — don't stay isolated" },
      { key: "sundaySchool", title: "Sunday School Lesson Prep", sub: "60 calm minutes Friday evening or Saturday morning" },
      { key: "network", title: "2 Builder / Founder Network Touches", sub: "Genuine X/GitHub conversations or local Jos meetup" }
    ];

    root.innerHTML = `
      <div class="view">
        <div class="h" style="margin-top:10px"><span>This Week's Rhythm</span><small>${UI.esc(wk)}</small></div>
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
      </div>
    `;

    root.querySelectorAll("[data-wk]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.update((s) => {
          s.weeklyChecks[wk] = s.weeklyChecks[wk] || {};
          s.weeklyChecks[wk][btn.dataset.wk] = !s.weeklyChecks[wk][btn.dataset.wk];
        });
        renderPeople(root, app);
      });
    });

    root.querySelector("#addVisitBtn").addEventListener("click", () => {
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

    root.querySelectorAll("[data-vdel]").forEach((b) => {
      b.addEventListener("click", () => {
        Store.update((s) => { s.visits = s.visits.filter((x) => x.id !== b.dataset.vdel); });
        renderPeople(root, app);
      });
    });
  };

  const renderIncome = (root, app) => {
    const st = Store.get();
    const sent = st.outreach.filter((o) => o.status !== "Planned").length;
    root.innerHTML = `
      <div class="view">
        <section class="hero">
          <div class="kicker">Remote USD & Grant Engine</div>
          <div class="big" style="font-size:24px">6 Surgical Touches / Week</div>
          <p class="sub">Every Tue & Thu (30 min): send 3 sharp messages featuring agentdims, LintelFi, 10kobo & Lean 4 Lens.</p>
          <div class="foot">
            <span>${sent} outreach sent</span>
            <button class="pill-btn solid" id="addOutBtn">+ Log outreach</button>
          </div>
        </section>

        <div class="h"><span>Outreach & Opportunity Pipeline</span></div>
        <div class="card">
          ${st.outreach.length === 0
            ? `<div class="empty">Log remote roles, founder DMs, bounties, and ecosystem grants here.</div>`
            : st.outreach.map((o) => {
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
    root.querySelectorAll("[data-out]").forEach((row) => {
      row.addEventListener("click", () => {
        const item = Store.get().outreach.find((x) => x.id === row.dataset.out);
        if (item) openOutreachSheet(item, app);
      });
    });
  };

  const openOutreachSheet = (item, app) => {
    const isEdit = !!item;
    UI.openSheet(`
      <h3>${isEdit ? "Update Opportunity" : "Log Outreach / Grant / Bounty"}</h3>
      <label class="label">Company, Founder, Grant or Bounty</label>
      <input class="field" id="oTarget" value="${UI.esc(item ? item.target : "")}" placeholder="e.g. Stellar Community Fund / AI Startup CTO" />
      <div class="two" style="margin-top:0">
        <div>
          <label class="label">Channel</label>
          <input class="field" id="oChan" value="${UI.esc(item ? item.channel : "X DM / Email")}" />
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
        body.querySelector("#oDel").addEventListener("click", () => {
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
        Store.update((s) => { s.profile.lockPrivate = false; s.profile.pinHash = ""; });
        UI.toast("PIN lock turned off");
        renderSettings(root, app);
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

  return { renderHub, renderTogether, renderPeople, renderIncome, renderSettings };
})();
