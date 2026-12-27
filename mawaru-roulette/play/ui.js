/* まわるルーレット(app16)= メニューと、そこから開く面(1 枚の面 = 下から出る)。
   メニュー / ルーレットの一覧 / ルーレットを作る・変える / まとめて入れる / 数字を入れる / 記録 / ルーレットを送る / 抽選のしくみ / フル版 / 届いたルーレット / 確かめの面。
   フル版で使える物(21 個目からの項目・4 つ目からのルーレット・読み上げ・自動・結果を送る)は、押した時にフル版の面を開く。回している画面(app.js)には、鍵の印を出さない。 */
(function (root) {
  "use strict";
  const MR = root.MR, C = MR.C, S = MR.S, h = MR.h, t = MR.t, $ = MR.$, U = MR.ui = {};

  /* ---- 1 枚の面・知らせ ---- */
  let sheetOpt = null;
  /** opt = { title, body: [..], foot: [..], back: 戻る先(関数), keep: 影を押しても閉じない } */
  MR.sheet = function (opt) {
    sheetOpt = opt;
    const sh = $("sheet"), lead = opt.back ? h("button", { class: "rbtn", "aria-label": t("back"), html: MR.icon("back"), onclick: () => { MR.tap(); opt.back(); } }) : null;
    MR.set($("sheetHead"), [lead, h("h2", { text: opt.title || "" }), h("button", { class: "rbtn", "aria-label": t("close"), html: MR.icon("close"), onclick: () => { MR.tap(); MR.closeSheet(); } })]);
    MR.set($("sheetBody"), opt.body || []); MR.set($("sheetFoot"), opt.foot || []);
    $("sheetFoot").classList.toggle("hide", !(opt.foot && opt.foot.length));
    $("sheetBody").scrollTop = opt.scroll || 0;
    /* 面の印(MR.sheetOn)と見た目(class "on")は、同じ時に変える(見た目だけを次のコマに回さない)。回していた時は、その 1 コマの間、
       印は開いているのに面は出ていなかった(開いてすぐ閉じると、面が出たまま残る事もあった)。先に置き場を 1 回 測らせる = 新しい中身の高さの下から、今までどおり出て来る */
    if (!sh.classList.contains("on")) void sh.offsetWidth;
    sh.classList.add("on"); $("shade").classList.add("on");
    MR.sheetOn = true; MR.sheetName = opt.name || ""; MR.onStore = opt.onStore || null;      // 店の様子が変わった時の描き直しは、開いている面の物だけ
  };
  MR.closeSheet = function () {
    MR.redrawn();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    $("sheet").classList.remove("on"); $("shade").classList.remove("on"); MR.sheetOn = false; MR.sheetName = ""; MR.onStore = null;
    const f = sheetOpt && sheetOpt.onClose; sheetOpt = null; if (typeof f === "function") f();
  };
  $("shade").addEventListener("click", () => { if (sheetOpt && !sheetOpt.keep) MR.closeSheet(); });
  let toastT = 0;
  MR.toast = function (text, ms) { const el = $("toast"); el.textContent = text; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), ms || 2200); };

  /* ---- 部品 ---- */
  const tag = () => (MR.owned ? null : h("span", { class: "tag", text: t("full") }));
  function row(name, sub, right, fn, cls) {
    const kids = [h("span", { class: "nm" }, name, sub ? h("small", { text: sub }) : null)].concat(right || []);
    return fn ? h("button", { class: "row " + (cls || ""), onclick: () => { MR.tap(); fn(); } }, kids) : h("div", { class: "row " + (cls || "") }, kids);
  }
  function sw(on, fn) { const b = h("button", { class: "sw" + (on ? " on" : ""), role: "switch", "aria-checked": on ? "true" : "false" }); b.addEventListener("click", () => { MR.tap(); const v = fn(!b.classList.contains("on")); b.classList.toggle("on", v); b.setAttribute("aria-checked", v ? "true" : "false"); }); return b; }
  function seg(list, cur, fn) {
    const box = h("div", { class: "seg" });
    list.forEach(([val, name]) => { const b = h("button", { class: val === cur ? "on" : "", text: name }); b.addEventListener("click", () => { MR.tap(); const v = fn(val); [...box.children].forEach((c, i) => c.classList.toggle("on", list[i][0] === v)); }); box.appendChild(b); });
    return box;
  }
  /** つまみ(0〜1)。指を置いたら、部品の外へ出ても離すまで効く */
  function slider(val, fn, end) {
    const fill = h("div", { class: "fill" }), knob = h("div", { class: "knob" }), el = h("div", { class: "slide", role: "slider", "aria-valuemin": "0", "aria-valuemax": "100" }, fill, knob);
    const paint = v => { const w = el.clientWidth || 1; fill.style.transform = `scaleX(${v})`; knob.style.transform = `translateX(${v * w}px)`; el.setAttribute("aria-valuenow", String(Math.round(v * 100))); };
    let cur = val; const at = e => { const r = el.getBoundingClientRect(); cur = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))); cur = Math.round(cur * 20) / 20; paint(cur); fn(cur); };
    el.addEventListener("pointerdown", e => { el.setPointerCapture(e.pointerId); at(e); e.preventDefault(); });
    el.addEventListener("pointermove", e => { if (el.hasPointerCapture(e.pointerId)) at(e); });
    el.addEventListener("pointerup", () => { if (end) end(cur); });
    requestAnimationFrame(() => paint(val)); setTimeout(() => paint(cur), 320);
    return el;
  }
  const sec = name => h("div", { class: "sec", text: name });
  const box = kids => h("div", { class: "box" }, kids);
  const go = () => h("span", { class: "go" });
  /** 短い行を並べる(1 行に 1 つの事)。keys = 言葉の名前の並び。bold = 太くする行の番号 */
  const tips = (keys, bold) => h("ul", { class: "tips" }, keys.map((k, i) => h("li", { class: i === bold ? "b" : "", text: t(k) })));
  const save = () => MR.save();
  /** what = 押した物の名前(フル版の面の頭に「…は、フル版で使えます」と出す) */
  function needFull(fn, back, what) { if (MR.owned) { fn(); return true; } U.pay(back, what); return false; }
  /** はい・キャンセル の面 */
  function confirm(title, body, yes, fn, back) {
    MR.sheet({ title, name: "confirm", back, body: [h("p", { class: "lead", text: body })], foot: [MR.btn("", t("cancel"), back || MR.closeSheet), MR.btn("o", yes, () => { MR.closeSheet(); fn(); })] });
  }
  const dot = c => h("i", { style: "flex:none;width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,0.2);background:" + C.COLORS[c] });
  /** 字かリンクを、ほかのアプリへ送る(アプリ = 共有の面。ブラウザ = 共有の面か、コピー) */
  function shareOut(text) {
    if (MR.native) { MR.post({ k: "share", t: text }); return; }
    MR.post({ k: "share", t: text });
    try {
      if (navigator.share) { navigator.share(/^https?:\/\//.test(text) ? { url: text } : { text }).catch(() => {}); return; }
      if (navigator.clipboard) { navigator.clipboard.writeText(text).then(() => MR.toast(t("linkCopied")), () => {}); }
    } catch (e) { /* 送れない時は、何もしない */ }
  }
  function openPage(which) {
    if (MR.native) { MR.post({ k: "open", u: which }); return; }
    MR.post({ k: "open", u: which });
    try { root.open(MR.SITE + which + ".html" + (MR.lang() === "ja" ? "" : "#en"), "_blank", "noopener"); } catch (e) { /* 開けない時は、何もしない */ }
  }

  /* ---- メニュー ---- */
  U.menu = function (scroll) {
    if (MR.phase !== "idle") return;
    const w = MR.wheel(), set = S.set, again = () => U.menu($("sheetBody").scrollTop);
    const voiceVol = h("div", { class: set.voice && MR.owned ? "" : "hide" }, row(t("voiceVol"), "", [slider(set.voiceVol, v => { set.voiceVol = v; }, () => { save(); MR.say(t("sayTest"), true); })], null));
    const offs = w.drop && w.items.some(it => it.off);
    MR.sheet({
      title: t("menu"), name: "menu", scroll: scroll || 0, onStore: changed => { if (changed) again(); },
      body: [
        sec(t("sThis")),
        box([
          row(t("stats"), t("statsSub"), [h("span", { class: "val", text: String(w.n) }), go()], () => U.stats(again)),
          row(t("send"), t("sendSub"), [go()], () => U.send(again)),
          row(t("undo"), t("undoSub"), [go()], () => { const k = w.hist[w.hist.length - 1], it = k ? C.itemOf(w, k) : null; if (!it) { MR.toast(t("undoNone")); return; } confirm(t("undo"), t("undoQ", it.t), t("undoYes"), () => { if (MR.undo()) MR.toast(t("undone", it.t)); }, again); }),
          offs ? row(t("refill"), t("refillSub"), [go()], () => { MR.closeSheet(); MR.refill(); MR.toast(t("refilled")); }) : null,
        ]),
        sec(t("sSpin")),
        box([
          row(t("speed"), "", [seg([["fast", t("fast")], ["normal", t("normal")], ["slow", t("slow")]], set.speed, v => { set.speed = v; save(); return v; })], null),
          row(t("big"), "", [sw(set.big, v => { set.big = v; save(); return v; })], null),
          row(t("auto"), t("autoSub"), [tag(), seg([[0, t("off")], [3, t("sec", 3)], [5, t("sec", 5)], [10, t("sec", 10)]], MR.owned ? set.auto : 0, v => { if (!MR.owned) { U.pay(again, t("auto")); return 0; } set.auto = v; save(); return v; })], null, "stack"),
        ]),
        sec(t("sSound")),
        box([
          row(t("vol"), "", [slider(set.vol, v => { set.vol = v; }, () => { save(); MR.sfx("hit", 1); })], null),
          row(t("voice"), "", [tag(), sw(set.voice && MR.owned, v => { if (!MR.owned) { U.pay(again, t("voice")); return false; } set.voice = v; save(); voiceVol.classList.toggle("hide", !v); if (v) MR.say(t("sayTest"), true); return v; })], null),
          voiceVol,
          MR.native ? row(t("loud"), t("loudSub"), [sw(set.loud, v => { set.loud = v; save(); MR.tellLoud(); return v; })], null) : null,
          row(t("test"), "", [go()], () => { MR.sfx("hit", 1); if (set.voice && MR.owned) setTimeout(() => MR.say(t("sayTest"), true), 500); if (MR.native) MR.toast(t("testNote"), 4200); }),
        ]),
        MR.native ? h("p", { class: "note", text: t("mixNote") }) : null,
        sec(t("sAbout")),
        box([
          MR.native ? row(t("payTitle"), "", [h("span", { class: "val", text: MR.owned ? "✓" : MR.shop.price }), go()], () => U.pay(again)) : row(t("getApp"), t("getAppSub"), [go()], () => { try { root.open(MR.STORE, "_blank", "noopener"); } catch (e) { /* 開けない */ } }),
          row(t("fair"), "", [go()], () => U.fair(again)),
          row(t("privacy"), "", [go()], () => openPage("privacy")),
          row(t("support"), "", [go()], () => openPage("support")),
          row(t("ver"), "", [h("span", { class: "val", text: (root.MR_BOOT && root.MR_BOOT.ver) || "Web" })], null),
        ]),
        h("p", { class: "note", html: "three.js (MIT) · qrcode-generator (MIT) · Anton / Barlow Condensed / Zen Kaku Gothic New (OFL) · Kenney (CC0) · GeneralUser GS<br>" + (MR.lang() === "ja" ? "QR コードは株式会社デンソーウェーブの登録商標です。" : "QR Code is a registered trademark of DENSO WAVE INCORPORATED.") }),
      ],
    });
  };

  /* ---- ルーレットの一覧 ---- */
  U.wheels = function (scroll) {
    if (MR.phase !== "idle") return;
    const again = () => U.wheels($("sheetBody").scrollTop);
    const full = () => { if (S.wheels.length < MR.capWheels()) return false; if (MR.owned || !MR.native) MR.toast(t("maxWheels")); else U.pay(again, t("w4")); return true; };
    const rows = S.wheels.map(w => h("div", { class: "row pick" + (w.id === S.cur ? " on" : "") },
      h("button", { class: "sel", onclick: () => { MR.tap(); MR.closeSheet(); if (w.id !== S.cur) MR.useWheel(w.id); } }, h("span", { class: "dot" }), h("span", { class: "nm" }, w.name || t("app"), h("small", { text: t("listCount", w.items.length) + (w.drop ? " ・ " + t("drop") : "") }))),
      h("button", { class: "ib", "aria-label": t("copy"), html: MR.icon("copy"), onclick: () => {
        MR.tap(); if (full()) return;
        MR.putWheel(C.newWheel({ name: t("copyName", w.name || t("app")), drop: w.drop, items: w.items.map(it => ({ t: it.t, w: it.w, c: it.c })) })); MR.toast(t("copied")); again();
      } }),
      h("button", { class: "ib", "aria-label": t("del"), html: MR.icon("trash"), onclick: () => {
        MR.tap(); if (S.wheels.length <= 1) { MR.toast(t("delLast")); return; }
        confirm(t("delQ"), t("delBody", w.name || t("app")), t("delYes"), () => { MR.delWheel(w.id); U.wheels(); }, again);
      } })));
    MR.sheet({ title: t("listTitle"), name: "wheels", scroll: scroll || 0, onStore: changed => { if (changed) again(); }, body: [box(rows), MR.owned || !MR.native ? null : h("p", { class: "note", text: t("payFree") })],
      foot: [MR.btn("o", t("listNew"), () => { if (full()) return; U.edit(null, again); })] });
  };

  /* ---- ルーレットを作る・変える ---- */
  let ed = null;
  /** 入力欄を「全角 max 字ぶん」で止める(半角は 2 つで 1 字ぶん = core.js の数え方)。かな漢字の変換の途中は触らず、確定した時に切る。put = 欄の字を受け取る */
  function fitInput(el, max, put) {
    const fix = ev => {
      if (!(ev && ev.isComposing)) {
        const v = C.fitText(el.value, max);
        if (v !== el.value) { const at = Math.min(v.length, el.selectionStart == null ? v.length : el.selectionStart); el.value = v; try { el.setSelectionRange(at, at); } catch (e) { /* not focusable now */ } }
      }
      put(el.value);
    };
    el.addEventListener("input", fix); el.addEventListener("compositionend", fix);
    return el;
  }
  const addRow = text => { const r = { k: 0, t: text || "", w: 1, c: "", off: false }; ed.rows.push(r); r.c = C.nextColor(ed.rows, ed.rows.length - 1); return r; };
  /** 項目を足せるか(足せない時は、訳を言う。無料で 20 個を越える時は、フル版の面)。前から 20 個より多いルーレット(届いた物)は、その数まで */
  function roomFor(again) {
    const cap = Math.max(MR.capItems(), !MR.owned && ed.src ? Math.min(C.MAX_ITEMS, ed.src.items.length) : 0);
    if (ed.rows.length < cap) return true;
    if (MR.owned || !MR.native || cap >= C.MAX_ITEMS) MR.toast(t(cap >= C.MAX_ITEMS ? "maxItems" : "tipFree")); else U.pay(again, t("w21"));
    return false;
  }
  /** w = 変えるルーレット(null なら新しく作る)/ keep = 開いたままの下書きを使う(まとめて入れる・フル版の面から戻った時) */
  U.edit = function (w, back, keep) {
    if (MR.phase !== "idle") return;
    if (!keep || !ed) {
      ed = { src: w || null, name: w ? w.name : "", rows: [], drop: w ? w.drop : false, weights: w ? w.items.some(it => it.w !== 1) : false, back };
      if (w) ed.rows = w.items.map(it => Object.assign({}, it)); else for (let i = 0; i < 3; i++) addRow("");
    }
    const again = () => U.edit(ed.src, ed.back, true);
    const list = h("div", { class: "box" }), total = h("p", { class: "note" });
    const sum = () => { if (ed) total.textContent = t("total", ed.rows.filter(r => C.cleanText(r.t)).length); };      /* 面を閉じた後に届く字(変換の確定など)でも、落ちない */
    const draw = () => {
      list.textContent = "";
      ed.rows.forEach((r, i) => {
        const mark = h("i", { style: "--bc:" + C.COLORS[r.c] });
        const col = h("button", { class: "col", "aria-label": "color", onclick: () => { MR.tap(); r.c = C.COLOR_KEYS[(C.COLOR_KEYS.indexOf(r.c) + 1) % C.COLOR_KEYS.length]; mark.style.setProperty("--bc", C.COLORS[r.c]); } }, mark);
        const name = fitInput(h("input", { class: "txt", type: "text", maxlength: String(C.MAX_TEXT * 2), placeholder: t("itemPh"), value: r.t, enterkeyhint: "done", autocomplete: "off", autocapitalize: "off", spellcheck: "false", onkeydown: ev => { if (ev.key === "Enter") ev.target.blur(); } }), C.MAX_TEXT, v => { r.t = v; sum(); });
        const wt = ed.weights ? h("input", { class: "wt", type: "text", inputmode: "numeric", pattern: "[0-9]*", maxlength: "3", "aria-label": t("weight"), value: String(r.w), oninput: ev => { r.w = Math.max(1, Math.min(C.MAX_W, parseInt(ev.target.value, 10) || 1)); }, onchange: ev => { ev.target.value = String(r.w); }, onkeydown: ev => { if (ev.key === "Enter") ev.target.blur(); } }) : null;
        const del = h("button", { class: "del", "aria-label": t("del"), html: MR.icon("trash"), onclick: () => { MR.tap(); ed.rows.splice(i, 1); draw(); } });
        list.appendChild(h("div", { class: "item" }, col, name, wt, del));
      });
      list.classList.toggle("hide", !ed.rows.length); sum();
    };
    draw();
    const nameIn = fitInput(h("input", { class: "txt", type: "text", maxlength: String(C.MAX_NAME * 2), placeholder: t("namePh"), value: ed.name, enterkeyhint: "done", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": t("name"), onkeydown: ev => { if (ev.key === "Enter") ev.target.blur(); } }), C.MAX_NAME, v => { if (ed) ed.name = v; });
    MR.sheet({
      title: t(ed.src ? "editTitle" : "editNew"), name: "edit", back: ed.back, keep: true, onStore: null,
      body: [
        box([row(t("name"), "", [nameIn], null)]),
        h("div", { style: "height:10px" }),
        list, total,
        h("div", { class: "acts" },
          MR.btn("sm", t("addRow"), () => { if (!roomFor(again)) return; addRow(""); draw(); const ins = list.querySelectorAll("input.txt"); if (ins.length) ins[ins.length - 1].focus(); }),
          MR.btn("sm", t("paste"), () => U.paste(again)),
          MR.btn("sm", t("nums"), () => U.nums(again)),
          MR.btn("sm", t("clearAll"), () => { ed.rows = []; draw(); })),
        tips(MR.owned || !MR.native ? ["tipColor"] : ["tipColor", "tipFree"]),
        sec(t("sOpt")),
        box([
          row(t("drop"), t("dropSub"), [sw(ed.drop, v => { ed.drop = v; return v; })], null),
          row(t("weights"), t("weightsSub"), [sw(ed.weights, v => { ed.weights = v; draw(); return v; })], null),
        ]),
      ],
      foot: [MR.btn("o", t("editDone"), () => {
        const items = C.cleanItems(ed.rows.map(r => ({ k: r.k, t: r.t, w: ed.weights ? r.w : 1, c: r.c, off: ed.drop && r.off })), C.MAX_ITEMS);
        if (items.length < 2) { MR.toast(t("need2")); return; }
        const src = ed.src, name = C.cleanText(ed.name, C.MAX_NAME) || (src ? "" : t("newName", S.wheels.length + 1));
        const made = src ? C.restoreWheel({ v: 1, id: src.id, name, items, drop: ed.drop, x: src.x, hist: src.hist, cnt: src.cnt, n: src.n }) : C.newWheel({ name, items, drop: ed.drop });
        ed = null; MR.closeSheet(); MR.putWheel(made);
      })],
    });
  };
  U.paste = function (back) {
    const ta = h("textarea", { class: "txt", placeholder: MR.lang() === "ja" ? "さとう\nすずき\nたかはし" : "Alex\nSam\nJordan", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
    MR.sheet({
      title: t("paste"), name: "paste", back, keep: true,
      body: [h("p", { class: "lead", text: t("pasteNote") }), ta],
      foot: [MR.btn("o", t("pasteAdd"), () => {
        ed.rows = ed.rows.filter(r => C.cleanText(r.t));
        let stop = false;
        for (const line of ta.value.split(/\r?\n/)) { const name = C.cleanText(line); if (!name) continue; if (!roomFor(back)) { stop = true; break; } addRow(name); }
        if (!stop || MR.sheetName === "paste") back();
      })],
    });
    setTimeout(() => ta.focus(), 350);
  };
  U.nums = function (back) {
    let from = 1, to = 10;
    const fi = h("input", { type: "text", inputmode: "numeric", pattern: "[0-9]*", maxlength: "4", value: String(from), "aria-label": t("numFrom") }), ti = h("input", { type: "text", inputmode: "numeric", pattern: "[0-9]*", maxlength: "4", value: String(to), "aria-label": t("numTo") });
    const count = h("p", { class: "note" });
    const norm = typing => {
      from = Math.max(0, Math.min(9999, parseInt(fi.value, 10) || 0)); to = Math.max(from, Math.min(from + C.MAX_ITEMS - 1, parseInt(ti.value, 10) || 0));
      if (!typing) { fi.value = String(from); ti.value = String(to); }
      count.innerHTML = t("numCount", "<b>" + (to - from + 1) + "</b>");
    };
    const step = (inp, d) => h("button", { text: d > 0 ? "+" : "−", "aria-label": d > 0 ? "+" : "−", onclick: () => { MR.tap(); inp.value = String(Math.max(0, (parseInt(inp.value, 10) || 0) + d)); norm(); } });
    for (const inp of [fi, ti]) { inp.addEventListener("input", () => norm(true)); inp.addEventListener("change", () => norm()); inp.addEventListener("keydown", e => { if (e.key === "Enter") inp.blur(); }); }
    norm();
    MR.sheet({
      title: t("nums"), name: "nums", back, keep: true,
      body: [box([row(t("numFrom"), "", [h("div", { class: "num" }, step(fi, -1), fi, step(fi, 1))], null), row(t("numTo"), "", [h("div", { class: "num" }, step(ti, -1), ti, step(ti, 1))], null)]), count],
      foot: [MR.btn("o", t("numAdd"), () => {
        norm(); ed.rows = ed.rows.filter(r => C.cleanText(r.t));
        let stop = false;
        for (let n = from; n <= to; n++) { if (!roomFor(back)) { stop = true; break; } addRow(String(n)); }
        if (!stop || MR.sheetName === "nums") back();
      })],
    });
  };

  /* ---- 記録 ---- */
  U.stats = function (back) {
    if (MR.phase !== "idle") return;
    const w = MR.wheel(), st = C.stats(w), again = () => U.stats(back), body = [];
    body.push(h("p", { class: "lead", html: w.n ? t("statsTotal", w.n) : t("statsNone") }));
    body.push(box(st.map(r => h("div", { class: "stat" }, h("i", { style: "--bc:" + C.COLORS[r.it.c] }), h("span", { class: "nm", text: r.it.t }), h("span", { class: "ct", html: "<b>" + r.n + "</b>" + (w.n ? " · " + Math.round(r.share * 100) + "%" : "") }),
      h("div", { class: "bar" }, h("u", { style: "width:" + (r.share * 100).toFixed(1) + "%" }), w.drop ? null : h("s", { style: "left:" + (r.p * 100).toFixed(1) + "%" }))))));
    body.push(tips(w.drop ? ["statsNote1"] : ["statsNote1", "statsNote2", "statsNote3"]));
    const send = MR.btn("", [t("statsSend"), tag()], () => needFull(() => {
      if (!w.hist.length) { MR.toast(t("sendNone")); return; }
      const base = w.n - w.hist.length, lines = [t("sendHead", w.name || t("app"))];
      w.hist.forEach((k, i) => { const it = C.itemOf(w, k); if (it) lines.push((base + i + 1) + ". " + it.t); });
      U.lastShare = lines.join("\n"); shareOut(U.lastShare);
    }, again, t("statsSend")));
    const clear = MR.btn("", t("statsClear"), () => confirm(t("clearQ"), t("clearBody"), t("clearYes"), () => { MR.reset(); MR.toast(t("cleared")); }, again), !w.n && !w.items.some(it => it.off));
    MR.sheet({ title: t("statsTitle"), name: "stats", back, onStore: changed => { if (changed) again(); }, body, foot: [h("div", { class: "wrapfoot" }, clear, send)] });
  };

  /* ---- ルーレットを送る(QR コード・リンク) ---- */
  U.linkOf = w => MR.SITE + "play/?w=" + C.encode(w);
  U.send = function (back) {
    const w = MR.wheel(), url = U.linkOf(w), body = [];
    if (url.length <= 900) {
      const q = root.qrcode(0, url.length > 420 ? "L" : "M"); q.addData(url); q.make();
      const n = q.getModuleCount(), quiet = 4, k = n > 80 ? 5 : 8, cv = h("canvas", { width: String((n + quiet * 2) * k), height: String((n + quiet * 2) * k), role: "img", "aria-label": "QR" }), c = cv.getContext("2d");
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = "#111111";
      for (let r = 0; r < n; r++) for (let x = 0; x < n; x++) if (q.isDark(r, x)) c.fillRect((x + quiet) * k, (r + quiet) * k, k, k);
      body.push(h("p", { class: "lead", text: t("sendLead") }), box([h("div", { class: "qr" }, cv, h("div", { class: "url", text: url }))]));
    } else body.push(h("p", { class: "lead", text: t("sendBig") }));
    body.push(tips(["send1", "send2", "send3"]));
    MR.sheet({ title: t("sendTitle"), name: "send", back, body, foot: [MR.btn("o", t("sendLink"), () => shareOut(url))] });
  };
  /** 届いたルーレット(w = 読めた物。読めなければ null) */
  U.incoming = function (w) {
    if (!w) { MR.toast(t("inBad")); return; }
    const code = C.encode(w), same = S.wheels.find(x => C.encode(x) === code);
    if (same) { if (same.id !== S.cur) MR.useWheel(same.id); return; }
    const name = w.name || t("app");
    const add = () => {
      if (MR.native && S.wheels.length >= MR.capWheels()) { if (MR.owned) MR.toast(t("maxWheels")); else U.pay(null, t("w4")); return; }
      if (S.wheels.length >= C.MAX_WHEELS) { MR.toast(t("maxWheels")); return; }
      MR.putWheel(w); MR.toast(t("inAdded", name));
    };
    /* Web 版では、アプリが入っている人の為に「アプリで開く」も出す(アプリは、この字を受け取って、同じ面を出す) */
    MR.sheet({ title: t("inTitle"), name: "confirm", body: [h("p", { class: "lead", text: t("inBody", name, w.items.length) }), MR.native ? null : h("div", { class: "acts" }, h("a", { class: "btn sm", href: "mawaruroulette://w/" + code, text: t("openApp") }))],
      foot: [MR.btn("", t("cancel"), MR.closeSheet), MR.btn("o", t("inYes"), () => { MR.closeSheet(); add(); })] });
  };

  /* ---- 抽選のしくみ ---- */
  U.fair = function (back) {
    MR.sheet({ title: t("fairTitle"), name: "fair", back, body: [box([h("ul", { class: "pts" }, [1, 2, 3, 4, 5].map(i => h("li", { text: t("fair" + i) })))])] });
  };

  /* ---- フル版 ---- */
  U.pay = function (back, what) {
    const body = h("div"), foot = h("div", { class: "wrapfoot" });      // ボタンが 1 行に入らない幅の時は、2 段になる
    const paint = () => {
      const s = MR.shop, owned = MR.owned;
      MR.set(body, [
        h("p", { class: "lead", text: owned ? t("payHave") : !MR.native ? t("payWeb") : what ? t("payLead", what) : t("payLeadAll") }),
        box([h("ul", { class: "pts" }, [1, 2, 3, 4, 5].map(i => h("li", { text: t("pay" + i) })))]),
        owned ? null : tips(MR.native ? ["payOnce", "payFree", "payNoAds"] : ["payFree", "payNoAds"], MR.native ? 0 : -1),
        !owned && s.note ? h("p", { class: "note", id: "payNote", text: t(s.note === "pending" ? "payPending" : s.note === "nothing" ? "payNothing" : "payFailed") }) : null,
      ]);
      MR.set(foot, owned ? [MR.btn("o", t("close"), () => (back ? back() : MR.closeSheet()))] : !MR.native ? [h("a", { class: "btn o", href: MR.STORE, target: "_blank", rel: "noopener", text: t("storeBtn") })] : [
        MR.btn("", t("restore"), () => MR.post({ k: "restore" }), s.busy),
        MR.btn("o", s.busy ? t("payBusy") : s.price ? t("payBuy", s.price) : t("payBuyNo"), () => MR.post({ k: "buy" }), s.busy),
      ]);
    };
    MR.sheet({ title: t("payTitle"), name: "pay", back, body: [body], foot: [foot], onStore: changed => { paint(); if (changed && MR.owned) MR.toast(t("payDone")); } });
    paint(); MR.post({ k: "store" });
  };

  /* ---- ぜんぶ当たった ---- */
  U.done = function () {
    MR.sheet({ title: t("done"), name: "done", body: [h("p", { class: "lead", text: t("doneBody") })], foot: [MR.btn("", t("close"), MR.closeSheet), MR.btn("o", t("again"), () => { MR.closeSheet(); MR.reset(); })] });
  };

  U.init = function () {
    $("bMenu").addEventListener("click", () => { MR.tap(); U.menu(); });
    $("bEdit").addEventListener("click", () => { MR.tap(); U.edit(MR.wheel(), null); });
    $("bList").addEventListener("click", () => { MR.tap(); U.wheels(); });
  };
})(typeof self !== "undefined" ? self : this);
