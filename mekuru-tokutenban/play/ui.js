/* めくる得点板(app19)= 下から出る面: メニュー・新しい試合・競技と形式・チームと色・数字の形・数字を直す・記録・結果・設定・フル版。
   土台(記録・殻との口・連打よけ・FS.sheet)は app.js。面を出す所は FS.sheet を通る(連打よけが数える)。 */
(function (root) {
  "use strict";
  const FS = root.FS, C = FS.C, t = FS.t, h = FS.h, S = FS.S, $ = FS.$, ico = FS.ico;
  const UI = FS.ui = {};
  const JA = FS.LANG === "ja";
  const lockTag = () => h("span", { class: "lockTag" }, ico("lock"), t("lock"));
  const copy = o => JSON.parse(JSON.stringify(o));

  /** 並ぶ行 1 つ。o = { ic, title, sub, val, lock, fn, sw(入・切), go } */
  function row(o) {
    const kids = [];
    if (o.ic) kids.push(h("span", { class: "ic" }, ico(o.ic)));
    kids.push(h("span", { class: "tx" }, h("b", { text: o.title }), o.sub ? h("i", { text: o.sub }) : null));
    if (o.val) kids.push(h("span", { class: "val", text: o.val }));
    if (o.lock) kids.push(lockTag());
    if (o.sw != null) kids.push(h("span", { class: "sw" + (o.sw ? " on" : "") }));
    else if (o.go !== false && o.fn) kids.push(ico("go"));
    const b = h("button", { class: "row", id: o.id || null }, kids);
    if (o.sw != null) { b.setAttribute("role", "switch"); b.setAttribute("aria-checked", o.sw ? "true" : "false"); }
    if (o.fn) b.addEventListener("click", () => { FS.tap(); o.fn(b); });
    return b;
  }
  const rows = list => h("div", { class: "rows" }, list.filter(Boolean));
  const need = fn => (FS.owned ? fn : () => UI.pay());

  /* ---- メニュー ---- */
  UI.menu = function () {
    const r = FS.rule(), n = S.log.length;
    const list = [
      row({ ic: "mNew", title: t("m_new"), sub: t("m_new_sub"), fn: () => UI.askNew() }),
      row({ ic: "mSport", title: t("m_sport"), val: t("sp_" + r.id), fn: () => UI.sport() }),
      row({ ic: "mTeam", title: t("m_team"), fn: () => UI.team() }),
      row({ ic: "mLook", title: t("m_look"), val: FS.FACE_NAMES[FS.LANG][FS.faceId()], fn: () => UI.look() }),
      r.set ? null : row({ ic: "mEdit", title: t("m_edit"), fn: () => UI.edit() }),
      row({ ic: "mLog", title: t("m_log"), val: n ? t("g_all", n) : "", fn: () => UI.log() }),
      row({ ic: "mSet", title: t("m_set"), fn: () => UI.settings() }),
    ];
    FS.sheet(t("m_title"), rows(list), { name: "menu" });
  };

  /* ---- 新しい試合 ---- */
  UI.askNew = function () {
    if (!C.touched(FS.rule(), S.m.ev)) { FS.newMatch(); FS.closeSheet(); return; }
    const go = FS.btn("pill o", t("new_go"), () => { const kept = FS.newMatch(); FS.closeSheet(); if (kept) FS.toast(t("toast_saved")); });
    FS.sheet(t("m_new"), [h("p", { class: "lead", text: t("new_q") }), h("p", { class: "note", text: t("new_keep") }),
      h("div", { class: "btns" }, FS.btn("pill g", t("new_stay"), () => FS.closeSheet()), go)], { name: "new", back: () => UI.menu() });
  };

  /* ---- 競技と形式 ---- */
  UI.sport = function (draft) {
    const cur = { sport: S.m.sport, opt: copy(S.m.opt) };
    const d = draft || copy(cur);
    const base = C.SPORTS[d.sport], word = t("w_" + base.word);
    const again = () => UI.sport(d);
    const kids = [];
    kids.push(h("h3", { text: t("s_sport") }));
    kids.push(h("div", { class: "opts grid" }, C.ORDER.map(id => {
      const b = h("button", { class: "opt" + (id === d.sport ? " on" : ""), "data-sport": id }, t("sp_" + id));
      b.addEventListener("click", () => { if (id === d.sport) return; FS.tap(); d.sport = id; d.opt = FS.cleanOpt(id, id === cur.sport ? cur.opt : null); again(); });
      return b;
    })));
    if (d.sport === "free") kids.push(h("p", { class: "note", text: t("sp_free_note") }));
    const own = !!d.opt.own;
    if (base.pts.length > 1 && !own) {
      kids.push(h("h3", { text: base.set ? t("s_games") : t(base.word === "set" ? "s_pt_set" : "s_pt") }));
      kids.push(h("div", { class: "opts" }, base.pts.map((p, i) => {
        const b = h("button", { class: "opt" + (i === d.opt.pi ? " on" : ""), "data-pi": String(i) }, base.set ? t("f_tn", p.sg) : t("f_pt", p.pt));
        b.addEventListener("click", () => { if (i === d.opt.pi) return; FS.tap(); d.opt.pi = i; again(); });
        return b;
      })));
    }
    if (base.counts.length > 1 && !own) {
      kids.push(h("h3", { text: t("s_count") }));
      kids.push(h("div", { class: "opts" }, base.counts.map(n => {
        const b = h("button", { class: "opt" + (n === d.opt.n ? " on" : ""), "data-n": String(n) }, n === 1 ? t("f_one", word) : (JA ? t("f_match", n * 2 - 1, word) : t("f_match", n * 2 - 1)), n > 1 ? h("small", { text: JA ? t("f_first", n, word) : t("f_first", n, word) }) : null);
        b.addEventListener("click", () => { if (n === d.opt.n) return; FS.tap(); d.opt.n = n; again(); });
        return b;
      })));
    }
    const sw = [];
    if (base.tennis) sw.push(row({ title: t("s_noad"), sw: d.opt.noAd, fn: () => { d.opt.noAd = !d.opt.noAd; again(); } }));
    if (base.swap) { sw.push(row({ title: t("s_auto"), sw: d.opt.auto, fn: () => { d.opt.auto = !d.opt.auto; again(); } })); sw.push(h("div", { class: "row sub" }, h("i", { text: t("s_auto_note") }))); }
    if (sw.length) { kids.push(h("h3", { text: " " })); kids.push(rows(sw)); }
    /* 数字を自分で決める(フル版・ゲームごとに止まる競技だけ) */
    if (!base.set && base.unit === "game" && d.sport !== "free") {
      kids.push(h("h3", { text: " " }));
      if (!own) kids.push(rows([row({ id: "ownRow", title: t("s_own"), lock: !FS.owned, fn: need(() => { const r = C.rule(d.sport, d.opt); d.opt.own = { pt: r.pt, lead: r.lead, cap: r.cap, games: r.games, lastPt: r.lastPt, serveN: r.serveN || 2 }; d.showOwn = true; again(); }) })]));
      else {
        const w = d.opt.own;
        const step = (label, key, lo, hi, show) => {
          const minus = h("button", { "aria-label": "-", "data-step": key + "-" }, ico("minus")), plus = h("button", { "aria-label": "+", "data-step": key + "+" }, ico("plus"));
          const num = h("div", { class: "num" });
          const paint = () => { const s = show ? show(w[key]) : null; num.textContent = ""; if (s && s[1]) { num.appendChild(document.createTextNode(s[0])); num.appendChild(h("small", { text: s[1] })); } else num.textContent = s ? s[0] : String(w[key]); minus.disabled = w[key] <= lo; plus.disabled = w[key] >= hi; };
          minus.addEventListener("click", () => { if (w[key] > lo) { FS.tap(); w[key]--; fix(key); paint(); refresh(); } });
          plus.addEventListener("click", () => { if (w[key] < hi) { FS.tap(); w[key]++; fix(key); paint(); refresh(); } });
          paint();
          return h("div", { class: "step" }, h("div", { class: "lb", text: label }), minus, num, plus);
        };
        const fix = key => { if (key === "pt" && w.cap && w.cap < w.pt) w.cap = 0; };
        const box = h("div", { class: "rows", style: "padding: 2px 12px;" }, [
          step(t("s_own_pt"), "pt", 1, 99),
          step(t("s_own_lead"), "lead", 1, 2),
          step(t("s_own_cap"), "cap", 0, 199, v => (v ? [String(v), ""] : ["-", t("s_own_none")])),
          step(t("s_own_games"), "games", 0, 9, v => (v ? [String(v), ""] : ["-", t("s_own_free")])),
          step(t("s_own_last"), "lastPt", 0, 99, v => (v ? [String(v), ""] : ["-", t("s_own_same")])),
          base.serve === "alt" ? step(t("s_own_serve"), "serveN", 1, 9) : null,
        ].filter(Boolean));
        box.id = "ownBox";
        kids.push(box);
        kids.push(h("div", { class: "btns" }, FS.btn("pill g", t("back"), () => { d.opt.own = null; again(); })));
      }
    }
    /* いま選んでいる形(数字の +・− は、面を描き直さずに変わる = 押した時に、その時の数字で作る) */
    const pick = () => { const next = FS.cleanOpt(d.sport, d.opt); return { next, same: d.sport === cur.sport && JSON.stringify(next) === JSON.stringify(FS.cleanOpt(cur.sport, cur.opt)) }; };
    const touched = C.touched(FS.rule(), S.m.ev);
    const warn = h("p", { class: "note", text: t("s_change") });
    const use = FS.btn("pill o wide", "", () => {
      const x = pick(); if (x.same) return;
      if (touched) { const kept = FS.newMatch(d.sport, x.next); FS.closeSheet(); if (kept) FS.toast(t("toast_saved")); }
      else { S.m.sport = d.sport; S.m.opt = x.next; S.m.ev = []; S.m.redo = []; FS.redrawn(); FS.layout(); FS.save(true); FS.closeSheet(); }
    });
    use.id = "useFormat";
    function refresh() { const x = pick(); use.disabled = x.same; use.textContent = x.same ? t("s_same") : t("s_use"); warn.classList.toggle("hide", x.same || !touched); }
    refresh();
    kids.push(warn);
    kids.push(h("div", { class: "btns" }, use));
    const top = $("sheetBody").scrollTop, was = FS.sheetName === "sport";
    FS.sheet(t("s_title"), kids, { name: "sport" });
    if (was) $("sheetBody").scrollTop = top;
    /* 「数字を自分で決める」を開いた直後は、その数字の並びが見える所へ(面の中身だけを送る) */
    if (d.showOwn) { d.showOwn = false; const box = document.getElementById("ownBox"); if (box) $("sheetBody").scrollTop = Math.max(0, box.offsetTop - $("sheetBody").offsetTop - 8); }
  };

  /* ---- チームと色 ---- */
  UI.team = function (focus) {
    const v = FS.lastView || FS.view(), left = v.swapped ? 1 : 0, order = [left, 1 - left];
    const kids = [];
    for (const tm of order) {
      const sample = h("div", { class: "sample", text: tm === 0 ? "A" : "B" });
      const paint = () => { const c = FS.COLS[FS.colId(tm)]; sample.style.setProperty("--c", c.c); sample.style.setProperty("--k", c.k); };
      const input = h("input", { type: "text", maxlength: String(C.MAX_NAME), placeholder: t("c_" + S.m.cols[tm]), value: S.m.names[tm], autocomplete: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "done", "aria-label": t("t_name"), "data-team": String(tm) });
      const commit = () => { S.m.names[tm] = C.cleanName(input.value, ""); FS.draw("none"); FS.save(); };
      input.addEventListener("input", commit);
      input.addEventListener("change", () => { commit(); input.value = S.m.names[tm]; });
      input.addEventListener("keydown", e => { if (e.key === "Enter") input.blur(); });
      const cols = h("div", { class: "cols" }, FS.COL_ORDER.map(id => {
        const c = FS.COLS[id], free = FS.FREE_COLS.indexOf(id) >= 0;
        const b = h("button", { class: "col" + (S.m.cols[tm] === id ? " on" : ""), "aria-label": t("c_" + id), "data-col": id }, !free && !FS.owned ? ico("lock") : null);
        b.style.setProperty("--c", c.c); b.style.setProperty("--k", c.k);
        if (b.firstChild) b.firstChild.setAttribute("class", "lk");
        b.addEventListener("click", () => {
          if (!free && !FS.owned) { FS.tap(); UI.pay(); return; }
          if (S.m.cols[tm] === id) return;
          FS.tap(); S.m.cols[tm] = id;
          for (const x of cols.children) x.classList.toggle("on", x === b);
          input.setAttribute("placeholder", t("c_" + id)); paint(); FS.draw("none"); FS.save();
        });
        return b;
      }));
      paint();
      kids.push(h("div", { class: "team" }, h("div", { class: "hd" }, sample, input), cols));
    }
    kids.push(h("h3", { text: t("t_title_line") }));
    if (FS.owned) {
      const ti = h("input", { class: "field", type: "text", maxlength: String(C.MAX_TITLE), placeholder: t("t_title_ph"), value: S.m.title, autocomplete: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "done", "aria-label": t("t_title_line"), id: "titleIn" });
      const commit = () => { S.m.title = C.cleanText(ti.value, C.MAX_TITLE, ""); ti.value = S.m.title; FS.layout(); FS.save(); };
      ti.addEventListener("change", commit);
      ti.addEventListener("keydown", e => { if (e.key === "Enter") ti.blur(); });
      kids.push(ti); kids.push(h("p", { class: "note", text: t("t_title_note") }));
    } else kids.push(rows([row({ title: t("t_title_line"), sub: t("t_title_note"), lock: true, fn: () => UI.pay() })]));
    kids.push(h("div", { class: "btns" }, FS.btn("pill k wide", t("t_done"), () => FS.closeSheet())));
    FS.sheet(t("t_title"), kids, { name: "team", onClose: () => { const a = document.activeElement; if (a && a.blur) a.blur(); FS.draw("none"); FS.save(true); } });
    void focus;
  };

  /* ---- 数字の形 ---- */
  UI.look = function () {
    const fonts = root.FS_FONTS || [], cur = FS.faceId();
    const grid = h("div", { class: "looks" }, fonts.map(f => {
      const free = FS.FREE_FACES.indexOf(f.id) >= 0, lock = !free && !FS.owned;
      const cd = (cls, ch) => { const e = h("div", { class: "cd " + cls, text: ch }); e.style.fontFamily = f.fam; e.style.fontSize = Math.min(52 * 0.72 / (Math.max(f.top, f.ltop || 0) - f.bot), 34 * 0.86 / f.adv).toFixed(1) + "px"; return e; };
      const b = h("button", { class: "look" + (f.id === cur ? " on" : ""), "data-face": f.id }, h("div", { class: "cds" }, cd("a", "2"), cd("b", "5")), h("div", { class: "nm" }, lock ? ico("lock") : null, FS.FACE_NAMES[FS.LANG][f.id] || f.id));
      b.addEventListener("click", () => {
        FS.tap();
        if (lock) { UI.pay(); return; }
        S.set.face = f.id; FS.build(); FS.save();
        for (const x of grid.children) x.classList.toggle("on", x === b);
      });
      return b;
    }));
    FS.sheet(t("l_title"), [grid, h("div", { class: "btns" }, FS.btn("pill k wide", t("t_done"), () => FS.closeSheet()))], { name: "look", back: () => UI.menu() });
  };

  /* ---- 数字を直す ---- */
  UI.edit = function () {
    const r = FS.rule(), v = FS.view(), left = v.swapped ? 1 : 0, order = [left, 1 - left];
    if (r.set || v.win >= 0) { FS.closeSheet(); return; }
    const d = { p: v.pts.slice(), g: v.games.slice() };
    const step = (label, arr, tm, hi) => {
      const minus = h("button", { "aria-label": "-", "data-edit": label + tm + "-" }, ico("minus")), plus = h("button", { "aria-label": "+", "data-edit": label + tm + "+" }, ico("plus")), num = h("div", { class: "num" });
      const paint = () => { num.textContent = String(arr[tm]); minus.disabled = arr[tm] <= 0; plus.disabled = arr[tm] >= hi; };
      minus.addEventListener("click", () => { if (arr[tm] > 0) { FS.tap(); arr[tm]--; paint(); } });
      plus.addEventListener("click", () => { if (arr[tm] < hi) { FS.tap(); arr[tm]++; paint(); } });
      paint();
      return h("div", { class: "step" }, h("div", { class: "lb", text: FS.name(tm) }), minus, num, plus);
    };
    const kids = [h("h3", { text: t("e_pts") }), h("div", { class: "rows", style: "padding: 2px 12px;" }, order.map(tm => step("p", d.p, tm, C.MAX_PT)))];
    kids.push(h("h3", { text: t(r.word === "set" ? "e_sets" : "e_games") }));
    kids.push(h("div", { class: "rows", style: "padding: 2px 12px;" }, order.map(tm => step("g", d.g, tm, r.games ? r.games : 99))));
    kids.push(h("p", { class: "note", text: t("e_note") }));
    kids.push(h("div", { class: "btns" }, FS.btn("pill g", t("cancel"), () => FS.closeSheet()), FS.btn("pill o", t("e_done"), () => { FS.act({ k: "e", p: d.p.slice(), g: d.g.slice() }, "fwd"); FS.closeSheet(); })));
    FS.sheet(t("e_title"), kids, { name: "edit", back: () => UI.menu() });
  };

  /* ---- 記録 ---- */
  const two = n => (n < 10 ? "0" : "") + n;
  function dateText(ms) { const d = new Date(ms); return JA ? d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate() + " " + d.getHours() + ":" + two(d.getMinutes()) : (d.getMonth() + 1) + "/" + d.getDate() + "/" + d.getFullYear() + " " + d.getHours() + ":" + two(d.getMinutes()); }
  FS.dateText = dateText;
  FS.partsText = g => g.parts.map(p => (p.sets ? "(" + p.a + "-" + p.b + ")" : p.a + "-" + p.b + (p.tb != null ? "(" + p.tb + ")" : ""))).join("  ");
  function gameCard(g, fn) {
    const b = h("button", { class: "game", "data-game": String(g.id) },
      h("div", { class: "meta" }, dateText(g.t), " ・ ", t("sp_" + g.sport), g.form && !g.free ? " ・ " + g.form : "", !g.done && !g.free ? h("span", { class: "live", text: " ・ " + t("g_live") }) : null),
      h("div", { class: "sc" }, h("div", { class: "n" + (g.w === 0 ? " w" : ""), text: g.names[0] }), h("div", { class: "v", text: g.score[0] + " - " + g.score[1] }), h("div", { class: "n r" + (g.w === 1 ? " w" : ""), text: g.names[1] })),
      g.parts.length ? h("div", { class: "pts", text: FS.partsText(g) }) : null);
    if (fn) b.addEventListener("click", () => { FS.tap(); fn(g); });
    return b;
  }
  UI.log = function () {
    const all = S.log, shownN = FS.owned ? all.length : Math.min(all.length, C.FREE_LOG), kids = [];
    if (!all.length) kids.push(h("div", { class: "empty" }, h("b", { text: t("g_none") }), h("i", { text: t("g_none_sub") })));
    for (let i = 0; i < shownN; i++) kids.push(gameCard(all[i], g => UI.result(g)));
    if (all.length > shownN) {
      const m = h("button", { class: "more", id: "logMore" }, h("span", { class: "tx" }, h("b", { text: t("g_more", all.length - shownN) }), h("i", { text: t("g_more_sub") })), lockTag());
      m.addEventListener("click", () => { FS.tap(); UI.pay(); });
      kids.push(m);
    }
    FS.sheet(t("g_title"), kids, { name: "log", back: () => UI.menu() });
  };

  /* ---- 結果の札(絵にして送れる) ----
     1600 × 900 の絵。黒い台・左右に名前と札・まん中に区切りの点・下にゲームごとの点・すみに小さくアプリの名前。
     字はインクの幅を測って置く(まん中合わせは、絵の幅の半分から)。 */
  const CW = 1600, CH = 900;
  function rr(g, x, y, w, hh, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fitText(g, text, font, size, maxW, minSize) { let s = size; g.font = font.replace("{}", s); while (g.measureText(text).width > maxW && s > (minSize || 12)) { s -= 2; g.font = font.replace("{}", s); } return s; }
  /** g = 記録 1 件の形(names・cols・score・parts・w・sport・form・t・title)。返り = canvas */
  FS.resultCard = function (g) {
    const cv = document.createElement("canvas"); cv.width = CW; cv.height = CH;
    const x = cv.getContext("2d"), F = (root.FS_FONTS || []).find(f => f.id === FS.faceId()) || (root.FS_FONTS || [])[0];
    const UFONT = "800 {}px -apple-system, 'Hiragino Sans', 'Yu Gothic UI', 'Segoe UI', sans-serif", JFONT = "{}px FSD, FSJ, 'Hiragino Sans', sans-serif", MFONT = "{}px FSD, FSM, 'Hiragino Sans', sans-serif";
    const grad = x.createRadialGradient(CW / 2, CH * 0.42, 60, CW / 2, CH * 0.42, CW * 0.7);
    grad.addColorStop(0, "#1d1c1a"); grad.addColorStop(1, "#090909");
    x.fillStyle = grad; x.fillRect(0, 0, CW, CH);
    /* 上: 競技と形式・日付 */
    x.textBaseline = "alphabetic"; x.textAlign = "center"; x.fillStyle = "#a39e94";
    const head = [g.title, t("sp_" + g.sport) + (g.form && !g.free ? " ・ " + g.form : "")].filter(Boolean).join("   ");
    fitText(x, head, MFONT, 34, CW - 240); x.fillText(head, CW / 2, 84);
    /* 札: 左右に 1 組ずつ(点が 2 けたなら 2 枚) */
    const cardH = 400, cardW = 250, gap = 16, top = 190;
    const sides = [0, 1].map(i => ({ col: FS.COLS[g.cols[i]] || FS.COLS.orange, digits: Array.from(String(g.score[i])) }));
    const sideW = i => sides[i].digits.length * cardW + (sides[i].digits.length - 1) * gap;
    const mid = 150, total = sideW(0) + mid + sideW(1), x0 = (CW - total) / 2;
    const fam = F ? F.fam : "FSN0", ftop = F ? Math.max(F.top, F.ltop || 0) : 0.7, fbot = F ? F.bot : 0, fadv = F ? F.adv : 0.5;
    const fs = Math.min(cardH * 0.72 / (ftop - fbot), cardW * 0.86 / fadv);
    let cx = x0;
    const centers = [];
    for (let i = 0; i < 2; i++) {
      const sx = i === 0 ? x0 : x0 + sideW(0) + mid;
      centers.push(sx + sideW(i) / 2);
      sides[i].digits.forEach((ch, k) => {
        const px = sx + k * (cardW + gap);
        x.fillStyle = "rgba(0,0,0,0.55)"; rr(x, px + 4, top + 16, cardW - 8, cardH, 20); x.fill();
        x.fillStyle = sides[i].col.c; rr(x, px, top, cardW, cardH, 20); x.fill();
        const lg = x.createLinearGradient(0, top, 0, top + cardH); lg.addColorStop(0, "rgba(255,255,255,0.13)"); lg.addColorStop(0.3, "rgba(255,255,255,0)"); lg.addColorStop(1, "rgba(0,0,0,0.1)");
        x.fillStyle = lg; rr(x, px, top, cardW, cardH, 20); x.fill();
        x.fillStyle = "#0b0b0a"; for (const hx of [0.27, 0.73]) { x.beginPath(); x.arc(px + cardW * hx, top + cardH * 0.07, cardW * 0.047, 0, Math.PI * 2); x.fill(); }
        x.fillStyle = sides[i].col.k; x.textAlign = "center"; x.font = fs.toFixed(1) + "px " + fam;
        x.fillText(ch, px + cardW / 2, top + cardH * 0.555 + (ftop + fbot) / 2 * fs);
      });
      cx = sx;
    }
    void cx;
    /* まん中の区切り */
    x.fillStyle = "#a39e94"; const mx = x0 + sideW(0) + mid / 2;
    rr(x, mx - 26, top + cardH / 2 - 7, 52, 14, 7); x.fill();
    /* 名前(札の下)。勝った側に橙の丸 */
    x.fillStyle = "#f6f3ec";
    for (let i = 0; i < 2; i++) {
      const maxW = Math.max(sideW(i) + 110, 420), size = fitText(x, g.names[i], UFONT, 58, maxW, 26);
      x.textAlign = "center"; x.fillStyle = "#f6f3ec"; x.fillText(g.names[i], centers[i], top + cardH + 92);
      if (g.w === i) { const tw = x.measureText(g.names[i]).width; x.fillStyle = "#f4580b"; x.beginPath(); x.arc(centers[i] + tw / 2 + 30, top + cardH + 92 - size * 0.34, 12, 0, Math.PI * 2); x.fill(); }
    }
    /* ゲームごとの点 */
    if (g.parts.length) {
      const line = FS.partsText(g);
      x.fillStyle = "#cfcac0"; x.textAlign = "center"; fitText(x, line, "{}px FSD, sans-serif", 54, CW - 200, 22); x.fillText(line, CW / 2, top + cardH + 190);
    }
    /* すみ: 日付と、アプリの名前 */
    x.fillStyle = "#77736b"; x.textAlign = "left"; x.font = MFONT.replace("{}", 28); x.fillText(dateText(g.t) + (g.min ? "   " + t("r_min", g.min) : ""), 60, CH - 44);
    x.textAlign = "right"; x.fillText(t("r_made"), CW - 60, CH - 44);
    return cv;
  };
  /** いまの試合を、記録と同じ形に */
  FS.currentGame = function () {
    const r = FS.rule(), res = C.result(r, S.m.ev);
    return { id: S.m.id, t: FS.now(), sport: r.id, word: r.word, form: FS.formText(S.m.sport, S.m.opt), names: [FS.name(0), FS.name(1)], cols: [FS.colId(0), FS.colId(1)], score: res.score, parts: res.parts, w: res.w, done: res.done, free: res.free,
      min: S.m.t0 ? Math.max(1, Math.round((FS.now() - S.m.t0) / 60000)) : 0, title: FS.owned ? S.m.title : "" };
  };
  FS.shareText = g => t("share_text", g.names[0], g.score[0], g.score[1], g.names[1]) + (g.parts.length ? "(" + FS.partsText(g) + ")" : "") + " #" + t("share_tail").replace(/\s+/g, "");
  /** 結果の面。g = 記録の 1 件(無い時は、いまの試合) */
  UI.result = function (g) {
    const live = !g, game = g || FS.currentGame();
    const cv = FS.resultCard(game);
    const share = FS.btn("pill k", [ico("share"), t("r_share")], () => {
      if (!FS.once("share", 1200)) return;
      let png = ""; try { png = cv.toDataURL("image/png").split(",")[1] || ""; } catch (e) { png = ""; }
      if (png) FS.post({ k: "shareImg", png, t: FS.shareText(game) }); else FS.post({ k: "share", t: FS.shareText(game) });
    });
    share.id = "shareBtn";
    const kids = [h("div", { id: "cardWrap" }, cv)];
    if (live) kids.push(h("div", { class: "btns" }, share, FS.btn("pill o", t("r_new"), () => { const kept = FS.newMatch(); FS.closeSheet(); if (kept) FS.toast(t("toast_saved")); })));
    else {
      const del = FS.btn("pill g", [ico("trash"), t("g_del")], () => UI.askDelete(game));
      kids.push(h("div", { class: "btns" }, del, share));
    }
    FS.sheet(t("r_title"), kids, { name: "result", back: live ? null : () => UI.log(), onClose: replaced => { if (live && !replaced) FS.askLater(); } });
  };
  UI.askDelete = function (g) {
    const del = FS.btn("pill k", t("g_del"), () => { const i = S.log.findIndex(x => x.id === g.id && x.t === g.t); if (i >= 0) S.log.splice(i, 1); FS.save(true); UI.log(); }, true);
    del.id = "delYes";
    setTimeout(() => { del.disabled = false; }, 600);      /* 出てすぐの 2 度押しで消えないように */
    FS.sheet(t("g_title"), [h("p", { class: "lead", text: t("g_del_q") }), gameCard(g, null), h("div", { class: "btns" }, FS.btn("pill g", t("cancel"), () => UI.result(g)), del)], { name: "del", back: () => UI.result(g) });
  };

  /* ---- 設定 ---- */
  UI.settings = function () {
    const again = () => { const top = $("sheetBody").scrollTop; UI.settings(); $("sheetBody").scrollTop = top; };
    const kids = [];
    const vol = h("input", { type: "range", min: "0", max: "100", step: "5", value: String(Math.round(S.set.vol * 100)), "aria-label": t("c_vol"), id: "volIn" });
    const paintVol = () => vol.style.setProperty("--fill", vol.value + "%");
    vol.addEventListener("input", () => { S.set.vol = Number(vol.value) / 100; paintVol(); FS.save(); });
    vol.addEventListener("change", () => { FS.sfx("flip1", 0.9); });
    paintVol();
    kids.push(rows([
      h("div", { class: "row" }, h("span", { class: "tx" }, h("b", { text: t("c_sound") })), vol),
      row({ title: t("c_loud"), sw: S.set.loud, fn: () => { S.set.loud = !S.set.loud; FS.tellLoud(); FS.save(); again(); } }),
      row({ title: t("c_hap"), sw: S.set.hap, fn: () => { S.set.hap = !S.set.hap; FS.save(); if (S.set.hap) FS.hap("rigid"); again(); } }),
      row({ title: t("c_voice"), sw: FS.owned ? S.set.voice : null, lock: !FS.owned, go: false, fn: need(() => { S.set.voice = !S.set.voice; FS.tellVoice(); FS.save(); if (S.set.voice) FS.say(); else FS.post({ k: "hush" }); again(); }) }),
      h("div", { class: "row sub" }, h("i", { text: t("c_voice_note") })),
    ]));
    kids.push(h("h3", { text: " " }));
    kids.push(rows([
      row({ title: t("c_zero"), sub: t("c_zero_note"), sw: S.set.zero, fn: () => { S.set.zero = !S.set.zero; FS.draw("none"); FS.save(); again(); } }),
      row({ title: t("c_mark"), sw: S.set.mark, fn: () => { S.set.mark = !S.set.mark; FS.draw("none"); FS.save(); again(); } }),
    ]));
    kids.push(h("h3", { text: t("c_full") }));
    kids.push(rows([
      FS.owned ? row({ title: t("c_full_have") }) : row({ title: t("c_full"), val: FS.shop.price || "", fn: () => UI.pay() }),
      FS.native && !FS.owned ? row({ title: t("c_restore"), go: false, fn: () => { if (FS.once("restore", 1500)) { FS.post({ k: "restore" }); UI.pay(); } } }) : null,
    ]));
    kids.push(h("h3", { text: t("c_other") }));
    kids.push(rows([
      row({ title: t("c_bingo"), sub: t("c_bingo_sub"), fn: () => FS.post({ k: "open", u: "bingo" }) }),
      row({ title: t("c_wheel"), sub: t("c_wheel_sub"), fn: () => FS.post({ k: "open", u: "wheel" }) }),
    ]));
    kids.push(h("h3", { text: " " }));
    kids.push(rows([
      row({ title: t("c_rate"), fn: () => FS.post({ k: "open", u: "review" }) }),
      row({ title: t("c_privacy"), fn: () => FS.post({ k: "open", u: "privacy" }) }),
      row({ title: t("c_support"), fn: () => FS.post({ k: "open", u: "support" }) }),
      row({ title: t("c_ver"), val: (root.FS_BOOT && root.FS_BOOT.ver) || "web" }),
    ]));
    FS.sheet(t("c_title"), kids, { name: "set", back: () => UI.menu() });
  };

  /* ---- フル版 ----
     「開く」(UI.pay = 描いて、殻へ店の様子を 1 回だけ聞く)と「描く」(drawPay)は別。
     殻からの知らせ(FS.store → FS.onStore)で描き直す時に、殻へ聞き返さない = 値段が読めない間(通信なし など)に、行ったり来たりが止まらなくなる(シミュレータの確かめで見つけた)。 */
  UI.pay = function () {
    drawPay();
    if (!FS.shop.price && FS.native && !FS.owned) FS.post({ k: "store" });
  };
  function drawPay() {
    const shop = FS.shop, kids = [];
    if (FS.owned) {
      kids.push(h("p", { class: "lead", text: t("p_thanks") }));
      kids.push(h("div", { class: "btns" }, FS.btn("pill k wide", t("ok"), () => FS.closeSheet())));
    } else {
      kids.push(h("p", { class: "lead", text: t("p_head") }));
      kids.push(h("ul", { class: "perks" }, [1, 2, 3, 4, 5].map(i => h("li", null, h("span", { class: "n", text: String(i) }), h("span", null, h("b", { text: t("p_" + i) }), h("i", { text: t("p_" + i + "s") }))))));
      kids.push(h("p", { class: "once", text: t("p_once") }));
      if (shop.note) kids.push(h("p", { class: "msg", id: "payMsg", text: t("p_" + shop.note) }));
      if (FS.native) {
        const can = !!shop.price && !shop.busy;
        const buy = FS.btn("pill o wide", shop.busy ? t("p_wait") : (shop.price ? t("p_buy") + "  " + shop.price : t("p_no")), () => { if (FS.once("buy", 1500)) FS.post({ k: "buy" }); }, !can);
        buy.id = "buyBtn";
        kids.push(h("div", { class: "btns" }, buy));
        const res = FS.btn("pill g wide", t("c_restore"), () => { if (FS.once("restore", 1500)) FS.post({ k: "restore" }); }, shop.busy);
        res.id = "restoreBtn";
        kids.push(h("div", { class: "btns" }, res));
      } else {
        const a = h("a", { class: "pill o wide", href: FS.STORE, target: "_blank", rel: "noopener", text: "App Store" });
        a.style.textDecoration = "none";
        kids.push(h("div", { class: "btns" }, a));
      }
      kids.push(h("p", { class: "note", text: t("p_free") }));
    }
    FS.sheet(t("p_title"), kids, { name: "pay" });
  }
  /* 店の様子が変わったら、開いている面を描き直す(聞き返さない) */
  FS.onStore = function () {
    if (!FS.sheetOn) return;
    if (FS.sheetName === "pay") drawPay();
    else if (FS.sheetName === "set") { const top = $("sheetBody").scrollTop; UI.settings(); $("sheetBody").scrollTop = top; }
  };

  FS.start();
})(window);
