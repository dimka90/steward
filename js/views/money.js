window.MoneyView = (() => {
  let breakdownOpen = false;
  let tabMode = "pockets";
  let showAllTx = false;

  const render = (root, app, opts = {}) => {
    const st = Store.get();
    const rate = st.profile.usdRate || 1550;
    const hide = !!st.profile.hideBalances;
    const totalBal = st.pockets.reduce((s, p) => s + (Number(p.balance) || 0), 0);
    const tithePocket = st.pockets.find((p) => p.isTithe);
    const otherPockets = st.pockets.filter((p) => !p.isTithe);
    const pctSum = otherPockets.reduce((s, p) => s + (Number(p.pct) || 0), 0);

    const floorItems = st.livingFloor || [];
    const floorTotal = floorItems.reduce((s, f) => s + (Number(f.amount) || 0), 0);
    const visibleTx = showAllTx ? st.transactions : st.transactions.slice(0, 12);

    root.innerHTML = `
      <div class="view">
        <section class="wealth-wrap">
          <div class="wealth-top">
            <div>
              <div class="wealth-lbl">
                Total Balance
                <button class="eye-btn" id="moneyEyeBtn" aria-label="Toggle privacy">${Icons(hide ? "eyeOff" : "eye", 15)}</button>
              </div>
              <div class="wealth-big tnum">${hide ? "****" : UI.fmtNGN(totalBal)}</div>
            </div>
            <div class="wealth-right">
              <div class="r-lbl">Tithe (${st.tithePct}% First)</div>
              <button class="wealth-tithe-btn tnum" id="openTitheBtn" aria-label="Manage Tithe pocket">${hide ? "****" : UI.fmtNGN(tithePocket ? tithePocket.balance : 0)} ${Icons("chev", 14)}</button>
              <div style="margin-top:8px">
                <button class="wealth-cta" id="splitIncomeBtn">+ Split Income</button>
              </div>
            </div>
          </div>
          <button class="wealth-dock ${breakdownOpen ? "open" : ""}" id="toggleBreakdownBtn">
            View Pockets Breakdown ${Icons("chevDown", 15)}
          </button>
          ${breakdownOpen ? `
            <div class="wealth-drop">
              ${st.pockets.map((p) => `
                <div class="row" style="padding:8px 14px">
                  <div class="what"><b>${UI.esc(p.name)}</b></div>
                  <b class="tnum" style="font-size:13px">${hide ? "****" : UI.fmtNGN(p.balance)}</b>
                </div>
              `).join("")}
              <div class="row" style="padding:8px 14px;background:var(--surface-2)">
                <div class="what"><span class="tnum" style="margin:0">≈ ${hide ? "****" : UI.fmtUSD(totalBal, rate)} USD at ₦${rate.toLocaleString()}/$</span></div>
              </div>
            </div>
          ` : ""}
        </section>

        <div class="seg" style="margin-top:12px">
          <button class="${tabMode === "pockets" ? "on" : ""}" data-mtab="pockets">Pockets (${st.pockets.length})</button>
          <button class="${tabMode === "floor" ? "on" : ""}" data-mtab="floor">Floor ${UI.fmtCompactNGN(floorTotal)}</button>
          <button class="${tabMode === "activity" ? "on" : ""}" data-mtab="activity">Activity</button>
        </div>

        ${tabMode === "pockets" ? `
          <div class="h" style="margin:12px 0 4px">
            <span>All Pockets <small>${pctSum}% split</small></span>
            <button id="addPocketBtn">+ Add pocket</button>
          </div>
          <div class="pocket-grid">
            ${st.pockets.map((p) => `
              <button class="pk-tile ${p.isTithe ? "tithe" : ""}" data-pocket="${UI.esc(p.id)}">
                <div class="pt-top">
                  <span class="pt-name">${UI.esc(p.name.replace(" (Firstfruits)", ""))}</span>
                  <span class="tag ${p.isTithe ? "gold" : "plain"}">${p.isTithe ? `${st.tithePct}%` : `${p.pct}%`}</span>
                </div>
                <div class="pt-val tnum">${hide ? "****" : UI.fmtNGN(p.balance)}</div>
                <div class="pt-sub">${p.isTithe ? "Firstfruits · Tap" : (p.monthlyTarget ? `Goal ${UI.fmtCompactNGN(p.monthlyTarget)}/mo` : "Tap to manage")}</div>
              </button>
            `).join("")}
          </div>
        ` : tabMode === "floor" ? `
          <div class="h" style="margin:12px 0 4px">
            <span>Monthly Living Floor <small class="tnum">${UI.fmtCompactNGN(floorTotal)}/mo · ~${UI.fmtUSD(floorTotal, rate)}</small></span>
            <button id="addFloorBtn">+ Add item</button>
          </div>
          <div class="floor-grid">
            ${floorItems.map((f) => `<button class="fl-tile tap" style="text-align:left" data-fl="${UI.esc(f.id)}"><span>${UI.esc(f.name)}</span><b class="tnum">${UI.fmtCompactNGN(f.amount)}</b></button>`).join("")}
          </div>
          <p class="note">Tap any item to adjust. Never keep all money in one account — split every inflow the same day it lands.</p>
        ` : `
          <div class="card" style="margin-top:10px">
            ${st.transactions.length === 0
              ? `<div class="empty">No splits or expenses logged yet. Tap <b>+ Split Income</b> above.</div>`
              : visibleTx.map((tx) => `
                <div class="row tap" data-tx="${UI.esc(tx.id)}">
                  <div class="ico-box ${tx.type === "in" ? "ok" : "warn"}">${Icons(tx.type === "in" ? "split" : "wallet", 16)}</div>
                  <div class="what">
                    <b>${UI.esc(tx.label)}</b>
                    <span class="clamp1">${UI.fmtDate(tx.date)}${tx.note ? ` · ${UI.esc(tx.note)}` : ""}</span>
                  </div>
                  <b class="tnum" style="font-size:13.5px;color:${tx.type === "in" ? "var(--ok)" : "var(--ink)"}">${tx.type === "in" ? "+" : "-"}${hide ? "****" : UI.fmtNGN(tx.amount)}</b>
                  <span class="chev">${Icons("chev", 15)}</span>
                </div>
              `).join("")}
          </div>
          ${st.transactions.length > 12 ? `<button class="btn block" id="toggleAllTxBtn" style="margin-top:10px">${showAllTx ? "Show recent 12" : `Show all ${st.transactions.length} entries`}</button>` : ""}
          ${st.transactions.length > 0 ? `<p class="note">Tap any entry to edit or delete &amp; undo its balance change.</p>` : ""}
        `}
      </div>
    `;

    root.querySelector("#moneyEyeBtn").addEventListener("click", () => {
      Store.update((s) => { s.profile.hideBalances = !s.profile.hideBalances; });
      app.render();
    });
    root.querySelector("#toggleBreakdownBtn").addEventListener("click", () => {
      breakdownOpen = !breakdownOpen;
      render(root, app);
    });
    const titheBtn = root.querySelector("#openTitheBtn");
    if (titheBtn && tithePocket) titheBtn.addEventListener("click", () => openPocketManageSheet(tithePocket, app));
    root.querySelector("#splitIncomeBtn").addEventListener("click", () => openSplitSheet(app));
    const toggleTxBtn = root.querySelector("#toggleAllTxBtn");
    if (toggleTxBtn) toggleTxBtn.addEventListener("click", () => { showAllTx = !showAllTx; render(root, app); });
    const addBtn = root.querySelector("#addPocketBtn");
    if (addBtn) addBtn.addEventListener("click", () => openPocketEditSheet(null, app));
    const addFloorBtn = root.querySelector("#addFloorBtn");
    if (addFloorBtn) addFloorBtn.addEventListener("click", () => openFloorEditSheet(null, app));

    root.querySelectorAll("[data-fl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = (Store.get().livingFloor || []).find((f) => f.id === btn.dataset.fl);
        if (item) openFloorEditSheet(item, app);
      });
    });

    root.querySelectorAll("[data-mtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        tabMode = btn.dataset.mtab;
        render(root, app);
      });
    });

    root.querySelectorAll("[data-qp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pocket = Store.get().pockets.find((p) => p.id === btn.dataset.qp);
        if (pocket) openPocketManageSheet(pocket, app);
      });
    });

    root.querySelectorAll("[data-pocket]").forEach((row) => {
      row.addEventListener("click", () => {
        const pocket = Store.get().pockets.find((p) => p.id === row.dataset.pocket);
        if (pocket) openPocketManageSheet(pocket, app);
      });
    });

    root.querySelectorAll("[data-tx]").forEach((row) => {
      row.addEventListener("click", () => {
        const tx = Store.get().transactions.find((t) => t.id === row.dataset.tx);
        if (tx) openTxEditSheet(tx, app);
      });
    });

    if (opts.openSplit) {
      setTimeout(() => openSplitSheet(app), 40);
    }
  };

  const openSplitSheet = (app) => {
    const st = Store.get();
    const rate = st.profile.usdRate || 1550;
    let currency = "NGN";

    const computePreview = (rawAmt) => {
      const n = Math.max(0, Number(rawAmt) || 0);
      const ngn = currency === "USD" ? Math.round(n * rate) : Math.round(n);
      const tithe = Math.round(ngn * (st.tithePct / 100));
      const rem = ngn - tithe;
      const others = st.pockets.filter((p) => !p.isTithe);
      const pctTotal = others.reduce((s, p) => s + (Number(p.pct) || 0), 0) || 100;
      const lines = others.map((p) => ({
        id: p.id,
        name: p.name,
        pct: p.pct,
        amount: Math.round(rem * ((Number(p.pct) || 0) / pctTotal))
      }));
      // Assign any ₦1-2 rounding remainder to the largest pocket so tithe + lines === ngn exactly
      if (lines.length > 0 && ngn > 0) {
        const diff = rem - lines.reduce((s, l) => s + l.amount, 0);
        if (diff !== 0) {
          const biggest = lines.reduce((best, cur) => (cur.amount > best.amount ? cur : best), lines[0]);
          biggest.amount = Math.max(0, biggest.amount + diff);
        }
      }
      return { ngn, tithe, rem, lines };
    };

    UI.openSheet(`
      <h3>Income Splitter</h3>
      <p class="sheet-sub">Deducts ${st.tithePct}% Tithe Firstfruits first, then splits the remaining ${100 - st.tithePct}% across your pockets.</p>
      <div class="seg" style="margin-bottom:10px">
        <button class="on" data-cur="NGN">Naira (₦)</button>
        <button data-cur="USD">USD ($) @ ₦${rate.toLocaleString()}</button>
      </div>
      <label class="label" id="spAmtLabel">Amount received (₦)</label>
      <input class="field tnum" id="spAmt" type="number" inputmode="decimal" placeholder="e.g. 500000" />
      <label class="label">Source (optional)</label>
      <input class="field" id="spSrc" placeholder="e.g. Remote retainer, bounty, 10kobo" />
      <div class="card compact-list" id="spPreview" style="margin-top:12px"></div>
      <div class="two sheet-sticky">
        <button class="btn" id="spCancel">Cancel</button>
        <button class="btn primary" id="spApply">Apply split</button>
      </div>
    `, (body, close) => {
      const amtInput = body.querySelector("#spAmt");
      const previewEl = body.querySelector("#spPreview");

      const refresh = () => {
        const res = computePreview(amtInput.value);
        if (res.ngn <= 0) {
          previewEl.innerHTML = `<div class="empty" style="padding:16px">Enter an amount above to preview your exact split.</div>`;
          return;
        }
        previewEl.innerHTML = `
          <div class="row" style="background:var(--gold-soft)">
            <div class="what"><b>Tithe (Firstfruits · ${st.tithePct}%)</b><span>Set aside first</span></div>
            <b class="tnum" style="color:var(--gold)">${UI.fmtNGN(res.tithe)}</b>
          </div>
          ${res.lines.map((l) => `
            <div class="row">
              <div class="what"><b>${UI.esc(l.name)}</b><span>${l.pct}% of post-tithe</span></div>
              <b class="tnum">${UI.fmtNGN(l.amount)}</b>
            </div>
          `).join("")}
        `;
      };

      body.querySelectorAll("[data-cur]").forEach((btn) => {
        btn.addEventListener("click", () => {
          currency = btn.dataset.cur;
          body.querySelectorAll("[data-cur]").forEach((b) => b.classList.remove("on"));
          btn.classList.add("on");
          body.querySelector("#spAmtLabel").textContent = currency === "USD" ? "Amount received ($ USD)" : "Amount received (₦)";
          amtInput.placeholder = currency === "USD" ? "e.g. 1000" : "e.g. 500000";
          refresh();
        });
      });

      amtInput.addEventListener("input", refresh);
      refresh();

      body.querySelector("#spCancel").addEventListener("click", close);
      body.querySelector("#spApply").addEventListener("click", () => {
        const res = computePreview(amtInput.value);
        if (res.ngn <= 0) return UI.toast("Enter an amount greater than 0");
        const src = body.querySelector("#spSrc").value.trim() || "Income split";
        Store.update((s) => {
          const deltas = [];
          const tp = s.pockets.find((p) => p.isTithe);
          if (tp) {
            tp.balance += res.tithe;
            deltas.push({ pocketId: tp.id, delta: res.tithe });
          }
          res.lines.forEach((l) => {
            const pk = s.pockets.find((p) => p.id === l.id);
            if (pk) {
              pk.balance += l.amount;
              deltas.push({ pocketId: pk.id, delta: l.amount });
            }
          });
          s.transactions.unshift({
            id: UI.uid("tx"),
            type: "in",
            date: UI.todayKey(),
            amount: res.ngn,
            label: src,
            note: `Tithe ${UI.fmtNGN(res.tithe)} + split across ${res.lines.length} pockets`,
            deltas
          });
        });
        close();
        UI.toast(`Split ${UI.fmtNGN(res.ngn)} cleanly`);
        app.render();
      });
    });
  };

  const openPocketManageSheet = (pocket, app) => {
    UI.openSheet(`
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h3>${UI.esc(pocket.name)}</h3>
        <button class="btn small" id="pmEdit">${Icons("edit", 14)} Edit</button>
      </div>
      <p class="sheet-sub">Current balance: <b class="tnum" style="color:var(--ink)">${UI.fmtNGN(pocket.balance)}</b></p>
      <div class="seg" style="margin-bottom:8px">
        <button class="on" data-dir="out">${pocket.isTithe ? "Tithe Paid" : "Spend / Out"}</button>
        <button data-dir="in">Add Deposit</button>
        <button data-dir="set">Set Exact</button>
      </div>
      <label class="label" id="pmAmtLbl">Amount (₦)</label>
      <input class="field tnum" id="pmAmt" type="number" inputmode="decimal" placeholder="e.g. 25000" />
      <label class="label">Note</label>
      <input class="field" id="pmNote" placeholder="${pocket.isTithe ? "e.g. Sunday Tithe transfer" : "e.g. Monthly groceries / JEDC lights"}" />
      <div class="two">
        <button class="btn" id="pmCancel">Cancel</button>
        <button class="btn primary" id="pmSave">Save entry</button>
      </div>
    `, (body, close) => {
      let dir = "out";
      const amtInput = body.querySelector("#pmAmt");
      const amtLbl = body.querySelector("#pmAmtLbl");
      body.querySelectorAll("[data-dir]").forEach((btn) => {
        btn.addEventListener("click", () => {
          dir = btn.dataset.dir;
          body.querySelectorAll("[data-dir]").forEach((b) => b.classList.remove("on"));
          btn.classList.add("on");
          if (dir === "set") {
            amtLbl.textContent = "New exact balance (₦ — enter 0 to clear)";
            amtInput.value = pocket.balance;
          } else {
            amtLbl.textContent = "Amount (₦)";
            amtInput.value = "";
          }
        });
      });
      body.querySelector("#pmEdit").addEventListener("click", () => {
        close();
        setTimeout(() => openPocketEditSheet(pocket, app), 60);
      });
      body.querySelector("#pmCancel").addEventListener("click", close);
      body.querySelector("#pmSave").addEventListener("click", () => {
        const raw = body.querySelector("#pmAmt").value;
        const amt = Math.max(0, Math.round(Number(raw) || 0));
        const note = body.querySelector("#pmNote").value.trim();
        if (dir !== "set" && amt <= 0) return UI.toast("Enter a valid amount");
        if (dir === "set" && raw.trim() === "") return UI.toast("Enter a balance (or 0)");
        Store.update((s) => {
          const pk = s.pockets.find((p) => p.id === pocket.id);
          if (!pk) return;
          const prev = Number(pk.balance) || 0;
          const next = dir === "set" ? amt : dir === "in" ? prev + amt : Math.max(0, prev - amt);
          const diff = next - prev;
          pk.balance = next;
          if (diff !== 0) {
            s.transactions.unshift({
              id: UI.uid("tx"),
              type: diff > 0 ? "in" : "out",
              date: UI.todayKey(),
              amount: Math.abs(diff),
              label: dir === "set" ? `${pocket.name} adjusted` : `${pocket.name}${dir === "out" ? (pocket.isTithe ? " paid" : " spend") : " deposit"}`,
              note,
              pocketId: pk.id,
              deltas: [{ pocketId: pk.id, delta: diff }]
            });
          }
        });
        close();
        UI.toast("Pocket updated");
        app.render();
      });
    });
  };

  const openTxEditSheet = (tx, app) => {
    const canEditSingle = tx.deltas && tx.deltas.length === 1;
    UI.openSheet(`
      <h3>Edit or Delete Entry</h3>
      <p class="sheet-sub">${UI.fmtDate(tx.date)} · ${tx.type === "in" ? "Inflow" : "Outflow"} of <b class="tnum" style="color:var(--ink)">${UI.fmtNGN(tx.amount)}</b></p>
      <label class="label">Label</label>
      <input class="field" id="txLabel" value="${UI.esc(tx.label)}" />
      ${canEditSingle ? `
        <label class="label">Amount (₦ — updates pocket balance automatically)</label>
        <input class="field tnum" id="txAmt" type="number" min="0" value="${tx.amount}" />
      ` : ""}
      <label class="label">Note</label>
      <input class="field" id="txNote" value="${UI.esc(tx.note || "")}" />
      <div class="two">
        <button class="btn danger" id="txDel">Delete &amp; Undo</button>
        <button class="btn primary" id="txSave">Save changes</button>
      </div>
    `, (body, close) => {
      body.querySelector("#txDel").addEventListener("click", async () => {
        const ok = await UI.confirm({
          title: "Delete & undo this entry?",
          text: tx.deltas && tx.deltas.length
            ? `This removes "${tx.label}" and reverses its ${UI.fmtNGN(tx.amount)} balance change across your pocket(s).`
            : `Remove "${tx.label}" from your activity history? (You can also edit pocket balances directly.)`,
          yes: "Delete & Undo",
          danger: true
        });
        if (!ok) return;
        Store.update((s) => {
          const target = s.transactions.find((t) => t.id === tx.id);
          if (target && Array.isArray(target.deltas)) {
            target.deltas.forEach((d) => {
              const pk = s.pockets.find((p) => p.id === d.pocketId);
              if (pk) pk.balance = Math.max(0, (Number(pk.balance) || 0) - d.delta);
            });
          }
          s.transactions = s.transactions.filter((t) => t.id !== tx.id);
        });
        close();
        UI.toast("Entry deleted & balance reversed");
        app.render();
      });

      body.querySelector("#txSave").addEventListener("click", () => {
        const label = body.querySelector("#txLabel").value.trim() || tx.label;
        const note = body.querySelector("#txNote").value.trim();
        const newAmt = canEditSingle ? Math.max(0, Math.round(Number(body.querySelector("#txAmt").value) || 0)) : tx.amount;
        Store.update((s) => {
          const target = s.transactions.find((t) => t.id === tx.id);
          if (!target) return;
          if (canEditSingle && newAmt !== target.amount) {
            const oldDelta = target.deltas[0].delta;
            const sign = oldDelta >= 0 ? 1 : -1;
            const newDelta = sign * newAmt;
            const pk = s.pockets.find((p) => p.id === target.deltas[0].pocketId);
            if (pk) pk.balance = Math.max(0, (Number(pk.balance) || 0) + (newDelta - oldDelta));
            target.amount = newAmt;
            target.deltas[0].delta = newDelta;
          }
          target.label = label;
          target.note = note;
        });
        close();
        UI.toast("Entry updated");
        app.render();
      });
    });
  };

  const openPocketEditSheet = (pocket, app) => {
    const isEdit = !!pocket;
    const isTithe = pocket && pocket.isTithe;
    UI.openSheet(`
      <h3>${isEdit ? "Edit Pocket" : "New Money Pocket"}</h3>
      <p class="sheet-sub">${isTithe ? "Adjust your Firstfruits Tithe percentage or current balance." : "Customize your pocket name, post-tithe split %, and monthly target."}</p>
      <label class="label">Pocket name</label>
      <input class="field" id="peName" value="${UI.esc(pocket ? pocket.name : "")}" placeholder="e.g. Emergency / Land Fund" />
      <div class="two" style="margin-top:0">
        <div>
          <label class="label">${isTithe ? "Tithe % (of gross)" : "Split % (of post-tithe)"}</label>
          <input class="field tnum" id="pePct" type="number" min="0" max="100" value="${isTithe ? Store.get().tithePct : (pocket ? pocket.pct : 10)}" />
        </div>
        <div>
          <label class="label">Current balance (₦)</label>
          <input class="field tnum" id="peBal" type="number" min="0" value="${pocket ? pocket.balance : 0}" />
        </div>
      </div>
      ${!isTithe ? `
        <label class="label">Monthly target (₦, optional)</label>
        <input class="field tnum" id="peTarget" type="number" min="0" value="${pocket ? pocket.monthlyTarget : 0}" />
      ` : ""}
      <label class="label">Description / What it covers</label>
      <input class="field" id="peNote" value="${UI.esc(pocket ? pocket.note : "")}" placeholder="What belongs in this pocket?" />
      <div class="two">
        ${isEdit && !isTithe ? `<button class="btn danger" id="peDel">Delete</button>` : `<button class="btn" id="peCancel">Cancel</button>`}
        <button class="btn primary" id="peSave">${isEdit ? "Save changes" : "Add pocket"}</button>
      </div>
    `, (body, close) => {
      if (isEdit && !isTithe) {
        body.querySelector("#peDel").addEventListener("click", async () => {
          if ((Number(pocket.balance) || 0) > 0) {
            return UI.toast("Set balance to ₦0 before deleting this pocket");
          }
          const ok = await UI.confirm({ title: "Delete pocket?", text: `Remove "${pocket.name}" from your money pockets?`, yes: "Delete", danger: true });
          if (!ok) return;
          Store.update((s) => { s.pockets = s.pockets.filter((p) => p.id !== pocket.id); });
          close();
          UI.toast("Pocket deleted");
          app.render();
        });
      } else {
        body.querySelector("#peCancel").addEventListener("click", close);
      }
      body.querySelector("#peSave").addEventListener("click", () => {
        const name = body.querySelector("#peName").value.trim();
        const pct = Math.max(0, Math.min(100, Number(body.querySelector("#pePct").value) || 0));
        const balance = Math.max(0, Math.round(Number(body.querySelector("#peBal").value) || 0));
        const note = body.querySelector("#peNote").value.trim();
        const monthlyTarget = isTithe ? 0 : Math.max(0, Math.round(Number(body.querySelector("#peTarget").value) || 0));
        if (!name) return UI.toast("Enter a pocket name");
        Store.update((s) => {
          if (isEdit) {
            const pk = s.pockets.find((p) => p.id === pocket.id);
            if (pk) {
              const prevBal = Number(pk.balance) || 0;
              Object.assign(pk, { name, pct, balance, monthlyTarget, note });
              if (balance !== prevBal) {
                const diff = balance - prevBal;
                s.transactions.unshift({
                  id: UI.uid("tx"),
                  type: diff > 0 ? "in" : "out",
                  date: UI.todayKey(),
                  amount: Math.abs(diff),
                  label: `${name} adjusted`,
                  note: "Balance updated in pocket settings",
                  pocketId: pk.id,
                  deltas: [{ pocketId: pk.id, delta: diff }]
                });
              }
            }
            if (isTithe) s.tithePct = pct;
          } else {
            const newId = UI.uid("pk");
            s.pockets.push({ id: newId, name, pct, balance, monthlyTarget, isTithe: false, note });
            if (balance > 0) {
              s.transactions.unshift({
                id: UI.uid("tx"),
                type: "in",
                date: UI.todayKey(),
                amount: balance,
                label: `${name} opening balance`,
                note: "",
                pocketId: newId,
                deltas: [{ pocketId: newId, delta: balance }]
              });
            }
          }
        });
        close();
        UI.toast(isEdit ? "Pocket saved" : "Pocket created");
        app.render();
      });
    });
  };

  const openFloorEditSheet = (item, app) => {
    const isEdit = !!item;
    UI.openSheet(`
      <h3>${isEdit ? "Edit Floor Item" : "Add Living Floor Item"}</h3>
      <p class="sheet-sub">Keep your monthly survival baseline accurate.</p>
      <label class="label">Category name</label>
      <input class="field" id="flName" value="${UI.esc(item ? item.name : "")}" placeholder="e.g. Transport, Rent, Food" />
      <label class="label">Monthly amount (₦)</label>
      <input class="field tnum" id="flAmt" type="number" min="0" value="${item ? item.amount : ""}" placeholder="e.g. 30000" />
      <div class="two">
        ${isEdit ? `<button class="btn danger" id="flDel">Delete</button>` : `<button class="btn" id="flCancel">Cancel</button>`}
        <button class="btn primary" id="flSave">${isEdit ? "Save changes" : "Add item"}</button>
      </div>
    `, (body, close) => {
      if (isEdit) {
        body.querySelector("#flDel").addEventListener("click", async () => {
          const ok = await UI.confirm({ title: "Remove item?", text: `Delete "${item.name}" from your monthly living floor?`, yes: "Delete", danger: true });
          if (!ok) return;
          Store.update((s) => { s.livingFloor = (s.livingFloor || []).filter((f) => f.id !== item.id); });
          close();
          UI.toast("Floor item removed");
          app.render();
        });
      } else {
        body.querySelector("#flCancel").addEventListener("click", close);
      }
      body.querySelector("#flSave").addEventListener("click", () => {
        const name = body.querySelector("#flName").value.trim();
        const amount = Math.max(0, Math.round(Number(body.querySelector("#flAmt").value) || 0));
        if (!name) return UI.toast("Enter a category name");
        Store.update((s) => {
          s.livingFloor = s.livingFloor || [];
          if (isEdit) {
            const f = s.livingFloor.find((x) => x.id === item.id);
            if (f) Object.assign(f, { name, amount });
          } else {
            s.livingFloor.push({ id: UI.uid("fl"), name, amount });
          }
        });
        close();
        UI.toast(isEdit ? "Floor item updated" : "Floor item added");
        app.render();
      });
    });
  };

  return { render };
})();
