/* お得検定(app18)= 図鑑・設定・計算のしくみ・フル版の面。 */
(function (root) {
  "use strict";
  const OT = root.OT, C = OT.C, W = OT.W, t = OT.t, h = OT.h, $ = OT.$, S = OT.S;
  const LANG = OT.lang(), JA = LANG === "ja";
  const U = OT.ui = {};
  const zOf = n => W.Z[n - 1], no = n => ("0" + n).slice(-2);
  const fresh = {};      /* この回に入ったばかりの図鑑(まだ開いていない物) */

  /** 図鑑に入れる。入ったばかりなら true。how = "toast" なら、一言で知らせる */
  U.find = function (n, how) {
    n = n | 0; if (!(n >= 1 && n <= C.ZUKAN) || S.zukan[n]) return false;
    S.zukan[n] = OT.now(); fresh[n] = true; OT.save();
    if (how === "toast") { OT.toast(t("foundNo", no(n)) + " " + zOf(n)[LANG].name + " — " + t("found")); OT.sfx("found", 0.6); }
    return true;
  };
  U.foundCount = () => { let c = 0; for (let n = 1; n <= C.ZUKAN; n++) if (S.zukan[n]) c++; return c; };

  /* ---- 図鑑 ---- */
  U.zukan = function () {
    if (!OT.ready || S.tab !== "zukan") return;
    const kids = [], cnt = U.foundCount();
    kids.push(h("div", { class: "zhead" }, h("h1", { text: t("zTitle") }), h("div", { class: "zc", id: "zCount" }, String(cnt), h("small", { text: "/ " + C.ZUKAN }))));
    kids.push(h("div", { class: "zbar" }, h("i", { style: "width:" + (cnt / C.ZUKAN * 100).toFixed(1) + "%" })));
    kids.push(h("p", { class: "note", text: t("zLead") }));
    const grid = (from, to) => {
      const g = h("div", { class: "zgrid" });
      for (let n = from; n <= to; n++) {
        const z = zOf(n), have = !!S.zukan[n];
        const b = OT.btn("zt" + (have ? (fresh[n] ? " new" : "") : " no"), [h("span", { class: "zn", text: "NO." + no(n) }), h("span", { class: "zm", text: have ? z[LANG].name : "?" })], () => { if (have) U.zukanDetail(n); else OT.toast(n === 3 && !JA ? t("zHowTax") : z.lv ? t("zHowNum", z.lv) : t("zHowDaily")); });
        b.setAttribute("data-z", String(n));
        g.appendChild(b);
      }
      return g;
    };
    kids.push(h("div", { class: "secT", text: t("zKind1") })); kids.push(grid(1, C.NUMERIC));
    kids.push(h("div", { class: "secT", text: t("zKind2") })); kids.push(grid(C.NUMERIC + 1, C.ZUKAN));
    OT.fill($("zukanScroll"), kids);
  };
  /* 図鑑の「この仕掛けを計算する」で入れる見本 */
  const TAXJ = { mode: "in", rate: 10 };
  const DEMO = {
    ja: {
      1: [{ price: 298, qty: 500, unit: "g", tax: TAXJ }, { price: 498, qty: 1, unit: "kg", tax: TAXJ }],
      2: [{ price: 4980, tax: TAXJ, mods: [{ t: "off", p: 20 }] }, { price: 4980, tax: TAXJ, mods: [{ t: "yen", a: 800 }] }],
      3: [{ price: 298, tax: { mode: "ex", rate: 8 } }],
      4: [{ price: 248, count: 2, tax: TAXJ }, { price: 280, count: 2, tax: TAXJ, mods: [{ t: "bundle", n: 2, a: 500 }] }],
      5: [{ price: 200, count: 3, tax: TAXJ, mods: [{ t: "vol", n: 3, p: 10 }] }],
      6: [{ price: 500, count: 3, tax: TAXJ, mods: [{ t: "free", n: 2, m: 1 }] }],
      7: [{ price: 400, qty: 500, unit: "g", tax: TAXJ, mods: [{ t: "bonus", p: 20 }] }, { price: 400, qty: 500, unit: "g", tax: TAXJ, mods: [{ t: "off", p: 20 }] }],
      8: [{ price: 10000, tax: TAXJ, mods: [{ t: "point", p: 10 }] }, { price: 10000, tax: TAXJ, mods: [{ t: "off", p: 10 }] }],
      9: [{ price: 10000, tax: TAXJ, mods: [{ t: "off", p: 30 }, { t: "off", p: 20 }] }],
      10: [{ price: 1980, tax: TAXJ }, { price: 1480, tax: TAXJ, mods: [{ t: "ship", a: 550 }] }],
      11: [{ price: 5000, tax: TAXJ, mods: [{ t: "yen", a: 500, min: 3000 }] }],
      12: [{ price: 980, qty: 1, unit: "tsuki", tax: TAXJ }, { price: 9800, qty: 12, unit: "tsuki", tax: TAXJ }],
      13: [{ price: 600, qty: 1, unit: "kai", tax: TAXJ }, { price: 6000, qty: 11, unit: "kai", tax: TAXJ }],
      14: [{ price: 438, qty: 8, unit: "roll", tax: TAXJ }, { price: 808, qty: 12, unit: "roll", tax: TAXJ }],
      15: [{ price: 99, qty: 1, unit: "nichi", tax: TAXJ }, { price: 2800, qty: 30, unit: "nichi", tax: TAXJ }],
    },
    en: {
      1: [{ price: 6.99, qty: 16, unit: "floz" }, { price: 11.99, qty: 34, unit: "floz" }],
      2: [{ price: 49.8, mods: [{ t: "off", p: 20 }] }, { price: 49.8, mods: [{ t: "yen", a: 8 }] }],
      4: [{ price: 2.48, count: 2 }, { price: 2.8, count: 2, mods: [{ t: "bundle", n: 2, a: 5 }] }],
      5: [{ price: 2, count: 3, mods: [{ t: "vol", n: 3, p: 10 }] }],
      6: [{ price: 5, count: 3, mods: [{ t: "free", n: 2, m: 1 }] }],
      7: [{ price: 4, qty: 16, unit: "oz", mods: [{ t: "bonus", p: 20 }] }, { price: 4, qty: 16, unit: "oz", mods: [{ t: "off", p: 20 }] }],
      8: [{ price: 100, mods: [{ t: "point", p: 10 }] }, { price: 100, mods: [{ t: "off", p: 10 }] }],
      9: [{ price: 100, mods: [{ t: "off", p: 30 }, { t: "off", p: 20 }] }],
      10: [{ price: 19.8 }, { price: 14.8, mods: [{ t: "ship", a: 5.5 }] }],
      11: [{ price: 50, mods: [{ t: "yen", a: 5, min: 30 }] }],
      12: [{ price: 9.99, qty: 1, unit: "tsuki" }, { price: 99, qty: 12, unit: "tsuki" }],
      13: [{ price: 6, qty: 1, unit: "kai" }, { price: 60, qty: 11, unit: "kai" }],
      14: [{ price: 10.99, qty: 6, unit: "roll" }, { price: 15.99, qty: 8, unit: "roll" }],
      15: [{ price: 0.99, qty: 1, unit: "nichi" }, { price: 28, qty: 30, unit: "nichi" }],
    },
  };
  U.DEMO = DEMO;
  U.zukanDetail = function (n) {
    const z = zOf(n); if (!z || !S.zukan[n]) return;
    const x = z[LANG], body = h("div", { class: "zd" });
    delete fresh[n];
    body.appendChild(h("div", { class: "looks" }, h("span", { text: t("zLooks") }), h("b", { text: x.looks })));
    const blk = (title, lines) => h("div", { class: "blk" }, h("h3", { text: title }), lines.map((s, i) => h("p", { class: i === 0 ? "main" : "", text: s })));
    body.appendChild(blk(t("zTruth"), x.truth));
    body.appendChild(blk(t("zTip"), x.tip));
    const demo = DEMO[LANG][n];
    if (demo) body.appendChild(OT.btn("pill k", [t("zTry")], () => { if (OT.quiz && OT.quiz.state()) OT.quiz.close(); OT.demo(demo); }));
    OT.sheet("No." + no(n) + " " + x.name, [body], { name: "zukan", onClose: () => { if (S.tab === "zukan") U.zukan(); } });
  };

  /* ---- 設定 ---- */
  const VOLS = [0, 0.35, 0.7, 1];
  /** 消す確かめのボタンは、出てから ms たつまで押せない(入口の行と同じ所に出る = 入口を続けて押した指が、そのまま当たらないように) */
  function armLater(b, ms) { b.disabled = true; setTimeout(() => { b.disabled = false; }, ms); return b; }
  function sw(on, fn) { const b = h("button", { class: "sw" + (on ? " on" : ""), role: "switch", "aria-checked": on ? "true" : "false" }); b.addEventListener("click", () => { OT.tap(); fn(!b.classList.contains("on")); }); return b; }
  function seg(items, cur, fn) { const box = h("div", { class: "seg" }); items.forEach(it => { const b = h("button", { class: it[0] === cur ? "on" : "", text: it[1] }); b.addEventListener("click", () => { if (it[0] === cur) return; OT.tap(); fn(it[0]); }); box.appendChild(b); }); return box; }
  const row = (title, right, sub) => h("div", { class: "rowb" }, h("div", { class: "tt" }, title, sub ? h("small", { text: sub }) : null), right);
  const link = (title, fn, right) => { const b = OT.btn("rowb", [h("div", { class: "tt", text: title }), right ? h("span", { class: "rv", text: right }) : null, (() => { const s = OT.ico("go"); s.setAttribute("class", "go"); return s; })()], fn); return b; };
  U.settings = function () {
    /* A switch or a segment redraws the list in place: the controls stay where they are, so this is not a screen change for the double-tap guard, and the list keeps its scroll position. */
    const redo = () => { const el = $("sheetBody"), y = el.scrollTop; OT.fill(el, build()); el.scrollTop = y; };
    function build() {
      const k = [];
      k.push(h("div", { class: "secT", text: t("sSound") }));
      const vi = VOLS.reduce((b, v, i) => (Math.abs(v - S.set.vol) < Math.abs(VOLS[b] - S.set.vol) ? i : b), 0);
      k.push(h("div", { class: "rows" },
        row(t("sVol"), seg(VOLS.map((v, i) => [i, JA ? ["切", "小", "中", "大"][i] : ["Off", "Low", "Mid", "High"][i]]), vi, i => { S.set.vol = VOLS[i]; OT.save(); redo(); OT.sfx("ok", 0.8); })),
        row(t("sHap"), sw(S.set.hap, on => { S.set.hap = on; OT.save(); redo(); OT.hap("medium"); })),
        row(t("sLoud"), sw(S.set.loud, on => { S.set.loud = on; OT.tellLoud(); OT.save(); redo(); }))));
      k.push(h("div", { class: "secT", text: t("sTax") }));
      if (JA) {
        k.push(h("div", { class: "rows" },
          row(t("sTaxMode"), seg([["in", t("taxIn")], ["ex", t("taxEx")]], S.set.taxMode, v => { S.set.taxMode = v; OT.save(); redo(); })),
          row(t("sTaxRate"), seg([[10, "10%"], [8, "8%"]], S.set.taxRate, v => { S.set.taxRate = v; OT.save(); redo(); }))));
      } else {
        /* Sales tax differs by place (8.875, 10.35 …): typed on the keypad, not stepped. */
        const r = link(t("sTaxRate"), () => { OT.closeSheet(); OT.editTax(); }, C.plain(S.set.taxRate) + "%");
        r.querySelector(".rv").id = "taxNow";
        k.push(h("div", { class: "rows" }, r));
      }
      const rows2 = h("div", { class: "rows" });
      rows2.appendChild(link(t("sHow"), () => U.how()));
      if (OT.native) {
        rows2.appendChild(link(t("sFull"), () => U.full("settings"), OT.owned ? t("sOwned") : (OT.shop.price || "")));
        if (!OT.owned) rows2.appendChild(link(t("sRestore"), () => { OT.post({ k: "restore" }); U.full("settings"); }));
      }
      rows2.appendChild(link(t("sPrivacy"), () => OT.post({ k: "open", u: "privacy" })));
      rows2.appendChild(link(t("sSupport"), () => OT.post({ k: "open", u: "support" })));
      rows2.appendChild(link(t("sAbout"), () => U.about()));
      k.push(h("div", { class: "secT", text: t("app") })); k.push(rows2);
      const rows3 = h("div", { class: "rows" });
      rows3.appendChild(link(t("sReset"), () => {
        OT.sheet(t("sReset"), [h("p", { class: "lead", text: t("sResetAsk") }), h("div", { class: "toolBtns" }, OT.btn("pill w wide", [t("cancel")], () => U.settings()), armLater(OT.btn("pill k wide", [t("sResetYes")], () => { S.quiz.pass = {}; S.quiz.tries = {}; S.quiz.master = 0; S.quiz.daily = { day: "", score: 0, marks: "", streak: 0 }; for (const key of Object.keys(S.zukan)) delete S.zukan[key]; OT.save(); OT.closeSheet(); if (OT.quiz) OT.quiz.draw(); U.zukan(); }), 600))], { back: () => U.settings(), name: "reset" });
      }));
      k.push(rows3);
      return k;
    }
    OT.sheet(t("settings"), build(), { name: "settings" });
  };
  U.how = function () {
    const body = [h("p", { class: "lead", text: JA ? "条件は、上から順に当てます。" : "Terms are applied from top to bottom." })], rows = h("div", { class: "rows" });
    for (let i = 1; i <= 7; i++) rows.appendChild(h("div", { class: "rowb" }, h("span", { class: "tag", text: String(i) }), h("div", { class: "tt" }, t("how" + i), h("small", { text: t("how" + i + "b") }))));
    body.push(rows);
    OT.sheet(t("howTitle"), body, { back: () => U.settings(), name: "how" });
  };
  U.about = function () {
    const ver = (root.OT_BOOT && root.OT_BOOT.ver) || "—";
    const body = [h("p", { class: "lead", text: t("aboutBody") }), h("p", { class: "note pre", text: t("aboutNote") }), h("p", { class: "note pre", text: t("aboutMaker") }), h("p", { class: "note pre", text: t("aboutData") }),
      h("div", { class: "rows" }, h("div", { class: "rowb" }, h("div", { class: "tt", text: t("sVer") }), h("span", { class: "rv", id: "verText", text: ver }))),
      h("p", { class: "note pre fine", text: t("aboutCredits") })];
    OT.sheet(t("sAbout"), body, { back: () => U.settings(), name: "about" });
  };

  /* ---- フル版 ---- */
  U.full = function (why) {
    const build = () => {
      const k = [], shop = OT.shop;
      k.push(h("div", { class: "fullHero" }, h("b", { text: t("fullAnchor") }), h("small", { text: t("fullLead") })));
      const list = h("div", null);
      [[JA ? "級" : "LV", "full1"], ["+", "full2"], ["4", "full3"]].forEach(x => list.appendChild(h("div", { class: "fl" }, h("i", { text: x[0] }), h("div", null, h("b", { text: t(x[1]) }), h("small", { text: t(x[1] + "b") })))));
      k.push(list);
      k.push(h("p", { class: "fullNote", text: t("fullFree") }));
      if (OT.owned) k.push(h("p", { class: "lead", id: "fullThanks", text: t("fullThanks") }));
      else if (!OT.native) {      /* ブラウザで開いた時(サイトの Web 版)= 店のページへの入口だけ */
        k.push(h("p", { class: "lead", text: t("webFull") }));
        const a = h("a", { class: "pill o", href: OT.STORE, target: "_blank", rel: "noopener", text: t("webStore") }); a.style.cssText = "width:100%;text-decoration:none"; a.id = "storeLink";
        k.push(a);
      }
      else {
        const buy = OT.btn("pill o wide", [shop.busy ? t("buyBusy") : shop.price ? t("buy", shop.price) : t("buyNoPrice")], () => { if (OT.once("buy", 1500)) OT.post({ k: "buy" }); }, shop.busy);
        buy.id = "buyBtn"; buy.style.width = "100%";
        k.push(buy);
        k.push(h("p", { class: "shopMsg", id: "shopMsg", text: shop.note ? t("note_" + shop.note) : "" }));
        const links = h("div", { class: "links" });
        const rs = h("button", { text: t("restore"), id: "restoreBtn" }); rs.addEventListener("click", () => { if (OT.shop.busy || !OT.once("restore", 1500)) return; OT.tap(); OT.post({ k: "restore" }); });
        const pp = h("button", { text: t("sPrivacy") }); pp.addEventListener("click", () => { OT.tap(); OT.post({ k: "open", u: "privacy" }); });
        links.appendChild(rs); links.appendChild(pp);
        k.push(links);
      }
      return k;
    };
    OT.sheet(t("fullTitle"), build(), { name: "full", back: why === "settings" ? () => U.settings() : null, onClose: () => { OT.onStore = null; } });
    OT.onStore = () => { if (OT.sheetOn && OT.sheetName === "full") OT.fill($("sheetBody"), build()); };
    OT.post({ k: "store" });
  };

  U.init = function () { /* 図鑑は、開いた時に描く */ };
})(typeof self !== "undefined" ? self : this);
