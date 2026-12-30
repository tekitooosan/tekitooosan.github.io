/* お得検定(app18)= 画面の土台。記録・言葉・殻との口・音と振動・連打よけ・下から出る面・数字のキー・「くらべる」の画面。
   画面は 3 枚に分けてある: app.js(ここ)/ quiz.js(検定)/ ui.js(図鑑・設定・フル版)。
   殻との口 = 読み込みの頭に window.OT_BOOT = { state, ver, lang, st, sb, sl, sr(画面の端の幅。分かっている時だけ) }
     ページ → 殻(webkit.messageHandlers.ot):
       { k: "h", n, i }(振動)・{ k: "s", n, v }(音)・{ k: "loud", on }(マナーモードでも鳴らすか)・{ k: "save", s }・{ k: "store" }・{ k: "buy" }・{ k: "restore" }
       { k: "open", u }(規約のページ)・{ k: "share", t }(字を共有の面へ)・{ k: "shareImg", png, t }(絵を共有の面へ)・{ k: "review" }(評価のお願い)
       { k: "bar", light }(時計の所の字の色。黒い台の時は白い字)・{ k: "report", name, d }(試しの組み立てだけ = 場面の中の様子)
     殻 → ページ: OT.insets(上, 下, 左, 右)・OT.active(前に出ているか)・OT.store({ owned, price, busy, note })・OT.asked(評価をお願いしたか)
   ブラウザで開いた時(殻なし)= 記録は localStorage・購入は無い。
   PC で確かめる時 = ?native=1(アプリと同じ面)・?own=1(フル版)・?lang=en・?st=59&sb=34(画面の端の使えない幅)・?fresh=1(記録なし)・?day=2026-12-30(きょうの日付)・?skew=ミリ秒(時計を進める) */
(function (root) {
  "use strict";
  const C = root.OT_CORE, W = root.OT_WORDS;
  const BOOT = root.OT_BOOT || {}, Q = new URLSearchParams(location.search);
  const OT = root.OT = { C, W, Q, sent: [] };
  const $ = OT.$ = id => document.getElementById(id);
  const shell = root.webkit && root.webkit.messageHandlers && root.webkit.messageHandlers.ot;
  OT.native = !!shell || Q.get("native") === "1";
  OT.SITE = "https://tekitooosan.github.io/otoku-kentei/";
  OT.STORE = "https://apps.apple.com/app/id6846950066";

  /* ---- 言葉 ---- */
  OT.lang = function () { const l = Q.get("lang") || BOOT.lang || (navigator.language || "en"); return String(l).slice(0, 2) === "ja" ? "ja" : "en"; };
  const LANG = OT.lang(), JA = LANG === "ja";
  const t = OT.t = function (key) { let s = W[LANG][key]; if (s == null) s = W.ja[key] != null ? W.ja[key] : key; for (let i = 1; i < arguments.length; i++) s = s.split("{" + (i - 1) + "}").join(arguments[i]); return s; };
  OT.unit = k => (k === "none" ? "" : t("u_" + k));
  OT.money = v => C.money(v, LANG);
  OT.unitMoney = v => C.unitMoney(v, LANG);

  /* ---- 記録 ---- */
  const defTax = () => ({ mode: JA ? "in" : "ex", rate: JA ? 10 : 0 });
  const FRESH = () => ({ v: 1, set: { vol: 0.7, hap: true, loud: false, taxMode: "in", taxRate: JA ? 10 : 0 }, tool: { deals: [C.blank(defTax())] }, tab: "tool",
    quiz: { pass: {}, tries: {}, master: 0, daily: { day: "", score: 0, marks: "", streak: 0 } }, zukan: {}, stat: { passes: 0, asked: 0, askedAt: 0, ripe: false, mark: 0 } });
  const unit01 = (v, d) => (typeof v === "number" && v >= 0 && v <= 1 ? v : d);
  const posInt = (v, hi) => (typeof v === "number" && isFinite(v) && v >= 0 ? Math.min(hi, Math.floor(v)) : 0);
  function load() {
    let s = null;
    try { const raw = shell ? BOOT.state : (Q.get("fresh") ? "" : localStorage.getItem("ot.state")); if (raw) s = JSON.parse(raw); } catch (e) { s = null; }
    const f = FRESH();
    if (s && typeof s === "object" && s.v === 1) {
      const a = s.set && typeof s.set === "object" ? s.set : {};
      f.set.vol = unit01(a.vol, 0.7); f.set.hap = a.hap !== false; f.set.loud = a.loud === true;
      f.set.taxMode = a.taxMode === "ex" ? "ex" : "in"; f.set.taxRate = typeof a.taxRate === "number" && a.taxRate >= 0 && a.taxRate <= 30 ? Math.round(a.taxRate * 1000) / 1000 : f.set.taxRate;
      const ds = s.tool && Array.isArray(s.tool.deals) ? s.tool.deals : [];
      f.tool.deals = [];
      for (const d of ds) { if (f.tool.deals.length >= C.MAX_DEALS) break; if (d && typeof d === "object") f.tool.deals.push(C.clean(d)); }
      if (!f.tool.deals.length) f.tool.deals.push(C.blank({ mode: f.set.taxMode, rate: f.set.taxRate }));
      if (["tool", "quiz", "zukan"].indexOf(s.tab) >= 0) f.tab = s.tab;
      const q = s.quiz && typeof s.quiz === "object" ? s.quiz : {};
      if (q.pass && typeof q.pass === "object") for (const L of C.LEVELS) { const p = q.pass[L.id]; if (p && typeof p === "object") f.quiz.pass[L.id] = { n: Math.max(C.PASS, Math.min(C.RUN, posInt(p.n, C.RUN))), sec: typeof p.sec === "number" && p.sec >= 0 && p.sec < 100 ? Math.round(p.sec * 10) / 10 : 0, day: typeof p.day === "string" ? p.day.slice(0, 10) : "" }; }
      if (q.tries && typeof q.tries === "object") for (const L of C.LEVELS) f.quiz.tries[L.id] = posInt(q.tries[L.id], 1e6);
      f.quiz.master = posInt(q.master, 1e6);
      const dd = q.daily && typeof q.daily === "object" ? q.daily : {};
      if (typeof dd.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dd.day)) { f.quiz.daily.day = dd.day; f.quiz.daily.score = Math.min(C.DAILY, posInt(dd.score, C.DAILY)); f.quiz.daily.marks = typeof dd.marks === "string" && /^[01]{0,5}$/.test(dd.marks) ? dd.marks : ""; f.quiz.daily.streak = posInt(dd.streak, 1e5); }
      if (s.zukan && typeof s.zukan === "object") for (let n = 1; n <= C.ZUKAN; n++) { const v = s.zukan[n]; if (typeof v === "number" && v > 0) f.zukan[n] = Math.floor(v); }
      const st = s.stat && typeof s.stat === "object" ? s.stat : {};
      for (const k of ["passes", "asked", "askedAt", "mark"]) f.stat[k] = posInt(st[k], 1e15);
      f.stat.ripe = st.ripe === true;
    }
    return f;
  }
  const S = OT.S = load();
  OT.save = function () {
    let text = "";
    try { text = JSON.stringify(S); } catch (e) { return; }
    if (shell) post({ k: "save", s: text }); else { try { localStorage.setItem("ot.state", text); } catch (e) { /* 入らない時は、あきらめる */ } }
  };
  OT.owned = Q.get("own") === "1";
  OT.shop = { owned: OT.owned, price: "", busy: false, note: "" };
  OT.skew = Number(Q.get("skew")) || 0;
  OT.now = () => Date.now() + (OT.skew || 0);
  /** きょうの日付("2026-12-30" の形) */
  OT.today = () => (Q.get("day") && /^\d{4}-\d{2}-\d{2}$/.test(Q.get("day")) ? Q.get("day") : C.dayKey(new Date(OT.now())));

  /* ---- DOM ---- */
  /** h("div", { class: "x", onclick: fn, html: "…" }, 子…) */
  const h = OT.h = function (tag, attrs) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) { const v = attrs[k]; if (v == null || v === false) continue; if (k === "class") e.className = v; else if (k === "html") e.innerHTML = v; else if (k === "text") e.textContent = v; else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v); else if (k === "style") e.style.cssText = v; else e.setAttribute(k, v === true ? "" : v); }
    for (let i = 2; i < arguments.length; i++) { const c = arguments[i]; if (c == null || c === false) continue; if (Array.isArray(c)) c.forEach(x => x != null && x !== false && e.appendChild(typeof x === "string" || typeof x === "number" ? document.createTextNode(String(x)) : x)); else e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c); }
    return e;
  };
  /* ---- double-tap guard (same idea as slots/app14 and app16; notes in English so that a font check never counts them as on-screen text) ----
     Right after the screen changes under the finger (OT.set, a sheet or the keypad opening or closing, a tab switch, a card added or removed, the quiz moving on),
     drop a tap that lands on the same spot as the tap before it (within 28 pt) less than 0.3 s after the change; while taps keep coming, for 0.9 s at most.
     The 0.3 s runs from the end of the handler that changed the screen (or from the second frame after it, when that frame is slow), and a tap is timed by
     when the finger went down, not by when a busy page got round to it. Repeated taps with no screen change in between pass as before (the keypad keys). Trusted taps only.
     A new screen change must call OT.redrawn() (or go through OT.set). Live number updates while typing must not. */
  let redraws = 0, chT = -1e9, tapT0 = -1e9, tapX = 0, tapY = 0, tapSeen = 0, downT = -1e9;
  OT.redrawn = function () {
    const g = ++redraws; chT = performance.now();
    requestAnimationFrame(() => requestAnimationFrame(() => { if (g === redraws) chT = Math.max(chT, performance.now()); }));
  };
  document.addEventListener("pointerdown", e => { if (e.isTrusted) { downT = e.timeStamp; OT.touched = performance.now(); } }, { capture: true, passive: true });
  const NOGUARD = Q.get("noguard") === "1";      /* PC check only (tools/rough.py --noguard): shows which double taps the guard is stopping. The app shell never passes it. */
  document.addEventListener("click", e => {
    if (!e.isTrusted || NOGUARD) return;
    /* A sheet that is sliding away stays under the finger for 0.26 s. Its controls belong to a screen that is gone: drop the tap. Same for the keypad. */
    if (!OT.sheetOn && e.target && e.target.closest && e.target.closest("#sheet")) { e.stopPropagation(); e.preventDefault(); return; }
    if (!OT.padOn && e.target && e.target.closest && e.target.closest("#pad")) { e.stopPropagation(); e.preventDefault(); return; }
    const now = performance.now(), tt = now - downT >= 0 && now - downT < 2000 ? downT : now;
    if (redraws !== tapSeen && tt - chT < 300 && tt - tapT0 < 900 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 28) { chT = Math.max(chT, tt); e.stopPropagation(); e.preventDefault(); return; }
    tapT0 = tt; tapX = e.clientX; tapY = e.clientY; tapSeen = redraws;
  }, true);
  document.addEventListener("click", e => { if (e.isTrusted && redraws !== tapSeen) chT = tapT0 = performance.now(); });
  const fill = (el, kids) => { el.textContent = ""; (Array.isArray(kids) ? kids : [kids]).forEach(c => c != null && c !== false && el.appendChild(typeof c === "string" ? document.createTextNode(c) : c)); };
  OT.fill = fill;
  OT.set = function (el, kids) { OT.redrawn(); fill(el, kids); };
  const ICONS = {
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.1"/><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2L5.5 5.5"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5l-7 7 7 7"/></svg>',
    go: '<svg viewBox="0 0 9 15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 1.5l6 6-6 6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9.2L3 12l6.2 7H21zM12.5 9.5l5 5M17.5 9.5l-5 5"/></svg>',
    lock: '<svg viewBox="0 0 12 13" fill="currentColor"><path d="M2.6 5.4V3.9a3.4 3.4 0 0 1 6.8 0v1.5h.5c.6 0 1.1.5 1.1 1.1v5.4c0 .6-.5 1.1-1.1 1.1H2.1c-.6 0-1.1-.5-1.1-1.1V6.5c0-.6.5-1.1 1.1-1.1zm1.7 0h3.4V3.9a1.7 1.7 0 0 0-3.4 0z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>',
    tabTool: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="2.8" y="5" width="7.6" height="14" rx="1.4"/><rect x="13.6" y="5" width="7.6" height="14" rx="1.4" fill="currentColor"/></svg>',
    tabQuiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9.2" r="5.6"/><path d="M8.6 13.8L7 21l5-2.6 5 2.6-1.6-7.2"/></svg>',
    tabZukan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3.4" y="3.4" width="7" height="7" rx="1.2"/><rect x="13.6" y="3.4" width="7" height="7" rx="1.2"/><rect x="3.4" y="13.6" width="7" height="7" rx="1.2"/><rect x="13.6" y="13.6" width="7" height="7" rx="1.2" fill="currentColor"/></svg>',
  };
  OT.icon = n => ICONS[n] || "";
  const ico = n => { const s = h("span", { html: ICONS[n] || "" }); return s.firstChild; };
  OT.ico = ico;

  /* ---- 殻・音・振動 ---- */
  function post(m) { if (shell) { try { shell.postMessage(m); } catch (e) { /* 殻が居ない */ } } else { OT.sent.push(m); if (OT.sent.length > 600) OT.sent.splice(0, 300); if (m.k === "s") webSound(m.n, m.v); } }
  OT.post = post;
  /* ブラウザで開いた時の音 = 同じ .wav を、ブラウザの音の仕組みで鳴らす(最初に画面を触った時に用意する) */
  let actx = null; const bufs = {};
  const SOUNDS = ["key", "ok", "ng", "pass", "miss", "stamp", "found"];
  function webSound(name, v) {
    const b = actx && bufs[name]; if (!b) return;
    try { const src = actx.createBufferSource(), g = actx.createGain(); src.buffer = b; g.gain.value = Math.max(0, Math.min(1, v == null ? 1 : v)); src.connect(g); g.connect(actx.destination); src.start(); } catch (e) { /* 鳴らせない時は、黙る */ }
  }
  function webAudio() {
    if (actx || OT.native) return;
    const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
    try { actx = new AC(); } catch (e) { actx = null; return; }
    for (const n of SOUNDS) fetch(n + ".wav").then(r => r.arrayBuffer()).then(a => actx.decodeAudioData(a, b => { bufs[n] = b; }, () => {})).catch(() => {});
  }
  document.addEventListener("pointerdown", () => { webAudio(); if (actx && actx.state === "suspended") actx.resume().catch(() => {}); }, { capture: true, passive: true });
  const lastBy = {}; let lastH = 0;
  /** 音。gap = 同じ名前を続けて鳴らさない間(ミリ秒) */
  OT.sfx = function (name, v, gap) {
    if (!(S.set.vol > 0)) return;
    const now = performance.now();
    if (gap && lastBy[name] && now - lastBy[name] < gap) return;
    lastBy[name] = now;
    post({ k: "s", n: name, v: Math.max(0.02, Math.min(1, (v == null ? 1 : v) * S.set.vol)) });
  };
  OT.hap = function (name, i) { if (!S.set.hap) return; const now = performance.now(); if (now - lastH < 24 && name !== "error" && name !== "success") return; lastH = now; post({ k: "h", n: name, i: i == null ? 1 : Math.max(0.1, Math.min(1, i)) }); };
  OT.tap = function () { OT.sfx("key", 0.6, 30); OT.hap("light", 0.6); };
  OT.tellLoud = function () { post({ k: "loud", on: !!S.set.loud }); };
  OT.insets = function (top, bottom, left, right) {
    const st = document.documentElement.style;
    st.setProperty("--st", (top || 0) + "px"); st.setProperty("--sb", (bottom || 0) + "px"); st.setProperty("--sl", (left || 0) + "px"); st.setProperty("--sr", (right || 0) + "px");
  };
  /* 殻が、読み込みの頭で画面の端の幅を渡して来た時は、最初の 1 コマから使う(後から OT.insets でも届く) */
  if (typeof BOOT.st === "number") OT.insets(BOOT.st, BOOT.sb, BOOT.sl, BOOT.sr);
  OT.front = true;
  OT.active = function (on) {
    OT.front = !!on;
    if (!on) { OT.save(); if (OT.quiz && OT.quiz.away) OT.quiz.away(); return; }
    if (OT.quiz && OT.quiz.back) OT.quiz.back();
  };
  OT.store = function (info) {
    if (!info) return;
    OT.shop = { owned: !!info.owned, price: info.price || "", busy: !!info.busy, note: info.note || "" };
    const was = OT.owned; OT.owned = OT.shop.owned || Q.get("own") === "1";
    if (OT.onStore) OT.onStore(was !== OT.owned);
    if (was !== OT.owned) { drawTool(false); if (OT.quiz) OT.quiz.draw(); }
  };
  /** 続けて 2 回 頼まない物(共有の面・購入)= 同じ名前は、ms の間に 1 回だけ */
  const lastDo = {};
  OT.once = function (key, ms) { const now = performance.now(); if (lastDo[key] && now - lastDo[key] < (ms || 1000)) return false; lastDo[key] = now; return true; };
  /** 押した時に 1 回だけ効くボタン(押した音と振動つき) */
  OT.btn = function (cls, kids, fn, off) {
    const b = h("button", { class: cls, disabled: !!off }, kids);
    b.addEventListener("click", () => { if (b.disabled) return; OT.tap(); fn(b); });
    return b;
  };

  /* ---- 一言の知らせ ---- */
  let toastT = 0;
  OT.toast = function (text) { const el = $("toast"); el.textContent = text; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 2400); };

  /* ---- 下から出る面 ---- */
  OT.sheetOn = false; let sheetClose = null, sheetGen = 0;
  /** title = 題・body = 中身(要素か、要素の並び)・opt.back = 戻る先(関数)・opt.onClose */
  OT.sheet = function (title, body, opt) {
    opt = opt || {};
    closePad(true);
    OT.redrawn(); sheetGen++;
    const head = $("sheetHead");
    fill(head, [opt.back ? OT.btn("", ico("back"), opt.back) : h("div", { class: "sp" }), h("h2", { text: title }), OT.btn("", ico("close"), () => OT.closeSheet())]);
    head.firstChild.setAttribute("aria-label", t("back")); head.lastChild.setAttribute("aria-label", t("close"));
    fill($("sheetBody"), body);
    $("sheetBody").scrollTop = 0;
    $("sheet").classList.add("on"); $("shade").classList.add("on");
    OT.sheetOn = true; sheetClose = opt.onClose || null; OT.sheetName = opt.name || "";
  };
  OT.closeSheet = function () {
    if (!OT.sheetOn) return;
    OT.redrawn(); OT.sheetOn = false; OT.sheetName = "";
    $("sheet").classList.remove("on"); $("shade").classList.remove("on");
    const fn = sheetClose; sheetClose = null; if (fn) fn();
  };

  /* ---- 画面の切り替え(くらべる・検定・図鑑) ---- */
  const TABS = [["tool", "tabTool", "vTool"], ["quiz", "tabQuiz", "vQuiz"], ["zukan", "tabZukan", "vZukan"]];
  OT.tab = function (name, quiet) {
    if (TABS.every(x => x[0] !== name)) name = "tool";
    closePad(true);
    if (!quiet) OT.redrawn();
    S.tab = name;
    for (const x of TABS) { $(x[2]).classList.toggle("on", x[0] === name); const b = document.querySelector('#tabs button[data-tab="' + x[0] + '"]'); if (b) b.classList.toggle("on", x[0] === name); }
    if (name === "tool") drawTool(false); else if (name === "quiz" && OT.quiz) OT.quiz.draw(); else if (name === "zukan" && OT.ui) OT.ui.zukan();
    if (!quiet) OT.save();
  };

  /* ---- 数字のキー ----
     fields = [{ pre: 前に付く字, suf: 後ろに付く字, tx: 欄の前の言葉, get(): 今の値, set(v): 入れる, dec: 小数の桁, max: 上限, min: 下限 }]
     opt.onDel = 消すボタン(条件を消す)・opt.onNext = 最後の欄の「つぎ」・opt.el = 画面の中で、いま入れている所(見える位置へ送る) */
  OT.padOn = false;
  let pad = null;
  function padFmt(f, buf) {
    if (buf === "") return C.plain(f.get());
    const p = buf.split("."); return C.comma(p[0] === "" ? "0" : p[0]) + (p.length > 1 ? "." + p[1] : "");
  }
  function padDraw() {
    if (!pad) return;
    const ctx = $("padCtx"), kids = [];
    pad.fields.forEach((f, i) => {
      if (f.tx) kids.push(h("span", { class: "tx", text: f.tx }));
      const on = i === pad.idx, buf = on ? pad.buf : "", zero = buf === "" && !(f.get() > 0);
      const b = h("button", { class: "pf" + (on ? " on" : "") + (zero || (on && buf === "") ? " zero" : ""), "data-pf": String(i) }, f.pre ? h("small", { text: f.pre }) : null, padFmt(f, buf), f.suf ? h("small", { text: f.suf }) : null);
      b.addEventListener("click", () => { if (pad && pad.idx !== i) { OT.tap(); pad.idx = i; pad.buf = ""; padDraw(); } });
      kids.push(b);
      if (f.after) kids.push(h("span", { class: "tx", text: f.after }));
    });
    if (pad.onDel) { const d = OT.btn("mini", [t("remove")], () => { const fn = pad.onDel; pad.fields = []; closePad(); fn(); }); d.style.marginLeft = "auto"; d.id = "padDel"; kids.push(d); }
    fill(ctx, kids);
    const f = pad.fields[pad.idx], last = pad.idx === pad.fields.length - 1;
    $("kDot").disabled = !(f.dec > 0);
    $("kNext").disabled = last && !pad.onNext;
  }
  function padKey(k) {
    if (!pad) return;
    const f = pad.fields[pad.idx];
    let b = pad.buf;
    if (k === "back") { if (b === "") { b = String(C.plain(f.get())).replace(/,/g, ""); } b = b.slice(0, -1); if (b === "") b = "0"; }
    else if (k === "clear") b = "0";
    else if (k === "dot") { if (!(f.dec > 0)) return; if (b === "") b = "0"; if (b.indexOf(".") >= 0) return; b += "."; }
    else {
      if (b === "0") b = "";
      const cand = b + k, p = cand.split(".");
      if (p.length > 1 && p[1].length > f.dec) return;
      if (p[0].replace(/^0+(?=\d)/, "").length > 7) return;
      if (parseFloat(cand) > (f.max != null ? f.max : C.MAX_PRICE)) return;
      b = cand.replace(/^0+(?=\d)/, "");
      if (b === "") b = "0";
    }
    pad.buf = b;
    const v = parseFloat(b);
    f.set(isFinite(v) ? v : 0);
    padDraw();
    drawTool(false, true);
  }
  function openPad(spec) {
    const was = OT.padOn;
    /* キーを出したまま別の欄へ移った時 = 前の欄の値を、決まりの幅に直してから(内容量 0・個数 0 を残さない) */
    if (pad) for (const f of pad.fields) if (f.fix) f.fix();
    pad = { fields: spec.fields, idx: spec.idx || 0, buf: "", onDel: spec.onDel || null, onNext: spec.onNext || null, key: spec.key || "" };
    if (!was) { OT.redrawn(); $("pad").classList.add("on"); document.body.classList.add("padOn"); OT.padOn = true; }
    padDraw();
    drawTool(false, true);
    document.documentElement.style.setProperty("--pad", $("pad").offsetHeight + "px");
    const el = document.querySelector("#deals .fld.on, #deals .chip.on") || (spec.el && spec.el()); if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }
  function closePad(quiet) {
    if (!OT.padOn) return;
    /* 入れ終わった値を、決まりの幅に直す(個数 0 → 1 など) */
    if (pad) for (const f of pad.fields) if (f.fix) f.fix();
    pad = null; OT.padOn = false;
    if (!quiet) OT.redrawn();
    $("pad").classList.remove("on"); document.body.classList.remove("padOn");
    document.documentElement.style.setProperty("--pad", "0px");
    drawTool(false); OT.save();
  }
  OT.closePad = closePad; OT.padKey = padKey; OT.padState = () => pad;
  function buildPad() {
    const keys = [["7"], ["8"], ["9"], ["back", "fn", ico("del")], ["4"], ["5"], ["6"], ["clear", "fn", "C"], ["1"], ["2"], ["3"], ["next", "fn", t("next")], ["0"], ["00"], ["dot", "", "."], ["done", "go", t("done")]];
    const box = $("padKeys");
    for (const k of keys) {
      const b = h("button", { class: "key" + (k[1] ? " " + k[1] : ""), "data-k": k[0] }, k[2] != null ? k[2] : k[0]);
      if (k[0] === "dot") b.id = "kDot"; if (k[0] === "next") b.id = "kNext"; if (k[0] === "done") b.id = "kDone";
      b.addEventListener("click", () => {
        if (b.disabled || !pad) return;
        OT.tap();
        if (k[0] === "done") { closePad(); return; }
        if (k[0] === "next") { if (pad.idx < pad.fields.length - 1) { const f = pad.fields[pad.idx]; if (f.fix) f.fix(); pad.idx++; pad.buf = ""; padDraw(); drawTool(false, true); } else if (pad.onNext) { const fn = pad.onNext; for (const f of pad.fields) if (f.fix) f.fix(); fn(); } return; }
        if (k[0] === "00") { padKey("0"); padKey("0"); return; }
        padKey(k[0]);
      });
      box.appendChild(b);
    }
  }

  /* ---- くらべる ---- */
  const LET = "ABCD";
  const deals = () => S.tool.deals;
  /* 札を消した後の「元に戻す」。list = 消す前の札・sig = 消した直後の札(その後に何か変えたら、戻す物は捨てる) */
  let undo = null;
  function removing(fn) { const list = JSON.stringify(deals()); fn(); undo = { list, sig: JSON.stringify(deals()) }; }
  const undoLive = () => { if (undo && JSON.stringify(deals()) !== undo.sig) undo = null; return !!undo; };
  /** 計算に渡す形(英語の店は、税を設定の 1 つで) */
  OT.dealFor = function (d) { if (JA) return d; const x = Object.assign({}, d); x.tax = S.set.taxRate > 0 ? { mode: "ex", rate: S.set.taxRate } : { mode: "in", rate: 0 }; return x; };
  const capMods = () => (OT.owned ? C.MAX_MODS : C.FREE_MODS), capDeals = () => (OT.owned ? C.MAX_DEALS : C.FREE_DEALS);
  OT.modText = function (m, nthOff) {
    switch (m.t) {
      case "off": return t(nthOff > 0 ? "b_off2" : "b_off", C.plain(m.p));
      case "yen": return m.min > 0 ? t("b_yenMin", OT.money(m.a), OT.money(m.min)) : t("b_yen", OT.money(m.a));
      case "point": return t("b_point", C.plain(m.p));
      case "bonus": return t("b_bonus", C.plain(m.p));
      case "free": return t("b_free", m.n, m.m);
      case "bundle": return t("s_bundle", m.n) + " " + OT.money(m.a);
      case "vol": return t("b_vol", m.n, C.plain(m.p));
      case "ship": return t("b_ship", OT.money(m.a));
      default: return "";
    }
  };
  const sizeCls = text => (text.length > 10 ? " s3" : text.length > 8 ? " s2" : text.length > 6 ? " s1" : "");
  function moneyParts(v) { const s = OT.money(v); return [s.slice(0, 1), s.slice(1)]; }
  /** 欄の入力を始める */
  function editField(i, which) {
    const d = deals()[i]; if (!d) return;
    const el = () => document.querySelector('#deals .lab[data-i="' + i + '"]');
    const order = ["price", "qty", "count"], nextOf = w => { const k = order.indexOf(w); return k >= 0 && k < order.length - 1 ? () => editField(i, order[k + 1]) : null; };
    const F = {
      price: { tx: LET[i] + " " + t("price"), pre: JA ? "¥" : "$", get: () => d.price, set: v => { d.price = v; }, dec: JA ? 0 : 2, max: C.MAX_PRICE },
      qty: { tx: LET[i] + " " + t("qty"), suf: OT.unit(d.unit), get: () => d.qty, set: v => { d.qty = v; }, dec: 3, max: C.MAX_QTY, fix: () => { if (!(d.qty > 0)) d.qty = 1; } },
      count: { tx: LET[i] + " " + t("count"), suf: t("f_n"), get: () => d.count, set: v => { d.count = Math.round(v); }, dec: 0, max: C.MAX_COUNT, fix: () => { if (!(d.count >= 1)) d.count = 1; } },
    };
    openPad({ fields: [F[which]], onNext: nextOf(which), el, key: i + ":" + which });
  }
  /** 条件の入力を始める */
  function editMod(i, j, idx) {
    const d = deals()[i], m = d && d.mods[j]; if (!m) return;
    const el = () => document.querySelector('#deals .lab[data-i="' + i + '"]');
    /* 個数を上げるのは、この入力で条件の数を変えた時だけ(開いて閉じただけ・消した時は、個数に触らない) */
    const cur = JA ? "¥" : "$", needOf = () => (m.t === "free" ? m.n + m.m : m.t === "bundle" || m.t === "vol" ? m.n : 0), need0 = needOf(), bump = () => { const need = needOf(); if (need !== need0 && need > d.count) d.count = need; };
    const pct = (hi) => ({ suf: "%", get: () => m.p, set: v => { m.p = v; }, dec: 1, max: hi });
    const amt = (key, extra) => Object.assign({ pre: cur, get: () => m[key] || 0, set: v => { if (v > 0) m[key] = v; else if (key === "a") m[key] = 0; else delete m[key]; }, dec: JA ? 0 : 2, max: C.MAX_PRICE }, extra || {});
    const cnt = (key, lo, extra) => Object.assign({ get: () => m[key], set: v => { m[key] = Math.round(v); }, dec: 0, max: 99, fix: () => { if (!(m[key] >= lo)) m[key] = lo; bump(); } }, extra || {});
    let fields;
    if (m.t === "off") fields = [pct(100)];
    else if (m.t === "point") fields = [pct(100)];
    else if (m.t === "bonus") fields = [pct(900)];
    else if (m.t === "yen") fields = [amt("a"), amt("min", { tx: t("l_min") })];
    else if (m.t === "ship") fields = [amt("a"), amt("free", { tx: t("l_shipfree") })];
    else if (m.t === "free") fields = [cnt("n", 1, { tx: t("l_free_a"), suf: t("f_n"), after: t("l_free_n") }), cnt("m", 1, { suf: t("f_m"), after: t("l_free_m") })];
    else if (m.t === "bundle") fields = [cnt("n", 2, { suf: t("f_n"), after: t("l_bundle_n") }), amt("a")];
    else fields = [cnt("n", 2, { suf: t("f_n"), after: t("l_vol_n") }), pct(100)];
    openPad({ fields, idx: idx || 0, el, key: i + ":m" + j, onDel: () => { d.mods.splice(j, 1); drawTool(true); OT.save(); } });
  }
  /** 税率を、数字のキーで入れる(英語の店の設定から) */
  function editTax() { openPad({ fields: [{ tx: t("sTaxRate"), suf: "%", get: () => S.set.taxRate, set: v => { S.set.taxRate = v; }, dec: 3, max: 30, fix: () => { if (S.set.taxRate > 0 && OT.ui) OT.ui.find(3, "toast"); } }], key: "tax" }); }      /* 税率を入れた人は、図鑑の No.03(税抜の値札)に出会った事にする(英語の検定には、税抜の問題が無い) */
  OT.editField = editField; OT.editMod = editMod; OT.editTax = editTax;
  /** 条件を選ぶ面 */
  function pickMod(i) {
    const d = deals()[i]; if (!d) return;
    if (d.mods.length >= capMods()) { if (!OT.owned && OT.ui) OT.ui.full("mods"); else OT.toast(t("modsFull")); return; }
    const hasPack = d.mods.some(m => m.t === "bundle" || m.t === "free");
    const grid = h("div", { class: "grid2" });
    for (const k of C.MOD_LIST) {
      const off = hasPack && (k === "bundle" || k === "free");
      grid.appendChild(OT.btn("opt", [h("b", { text: t("m_" + k) }), h("small", { text: t("d_" + k) })], () => {
        const def = { off: { t: "off", p: 0 }, yen: { t: "yen", a: 0 }, point: { t: "point", p: 0 }, bonus: { t: "bonus", p: 0 }, free: { t: "free", n: 2, m: 1 }, bundle: { t: "bundle", n: 2, a: 0 }, vol: { t: "vol", n: 3, p: 0 }, ship: { t: "ship", a: 0 } }[k];
        d.mods.push(def);
        const need = k === "free" ? 3 : k === "bundle" ? 2 : k === "vol" ? 3 : 0; if (need > d.count) d.count = need;
        OT.closeSheet(); drawTool(true); OT.save();
        editMod(i, d.mods.length - 1, k === "bundle" ? 1 : k === "vol" ? 1 : 0);
        if (OT.ui) OT.ui.find(C.MOD_ZUKAN[k] === 2 && d.mods.filter(x => x.t === "off").length > 1 ? 9 : C.MOD_ZUKAN[k], "toast");
      }, off));
    }
    OT.sheet(t("addMod"), [grid, hasPack ? h("p", { class: "note", text: t("modOne") }) : null], { name: "mods" });
  }
  /** 単位を選ぶ面 */
  function pickUnit(i) {
    const d = deals()[i]; if (!d) return;
    const box = h("div", { class: "units" });
    for (const k of C.UNIT_LIST[LANG]) {
      const label = k === "none" ? t("u_none") : OT.unit(k), jp = /[^\x00-\x7f]/.test(label) || k === "none";
      box.appendChild(OT.btn((jp ? "j" : "") + (d.unit === k ? " on" : ""), [label], () => { d.unit = k; OT.closeSheet(); drawTool(true); OT.save(); }));
    }
    OT.sheet(t("unitTitle"), [box], { name: "units" });
  }
  OT.pickMod = pickMod; OT.pickUnit = pickUnit;
  function card(i, d, r, cmp) {
    const win = cmp && cmp.ok && !cmp.same && cmp.best === i, active = pad && pad.key ? pad.key.split(":") : null, onF = w => (active && +active[0] === i && active[1] === w ? " on" : "");
    const sum = (d.unit !== "none" || d.qty !== 1 ? C.plain(d.qty) + OT.unit(d.unit) : "") + (d.count > 1 ? " × " + d.count : "");
    const lab = h("div", { class: "lab" + (win ? " win" : ""), "data-i": String(i) });
    const x = OT.btn("x", ico("close"), () => { closePad(true); removing(() => { if (deals().length > 1) deals().splice(i, 1); else deals()[0] = C.blank({ mode: S.set.taxMode, rate: S.set.taxRate }); }); drawTool(true); OT.save(); });
    x.setAttribute("aria-label", t("remove"));
    lab.appendChild(h("div", { class: "band" }, h("span", { class: "let", text: LET[i] }), h("span", { class: "sum", text: sum }), h("span", { class: "stamp", text: t("best") }), x));
    const mp = moneyParts(d.price), ptxt = mp[1], qtxt = C.plain(d.qty), ctxt = String(d.count);
    const fP = h("button", { class: "fld" + onF("price"), "data-f": "price" }, h("span", { class: "cap", text: t("price") }), h("span", { class: "val" + (d.price > 0 ? "" : " zero") + sizeCls(ptxt) }, h("small", { text: mp[0] }), ptxt));
    const fQ = h("button", { class: "fld" + onF("qty"), "data-f": "qty" }, h("span", { class: "cap", text: t("qty") }), h("span", { class: "val" + sizeCls(qtxt + OT.unit(d.unit)) }, qtxt, d.unit !== "none" ? h("small", { text: OT.unit(d.unit) }) : null));
    const fC = h("button", { class: "fld" + onF("count"), "data-f": "count" }, h("span", { class: "cap", text: t("count") }), h("span", { class: "val" + sizeCls(ctxt) }, ctxt));
    fP.addEventListener("click", () => { OT.tap(); editField(i, "price"); });
    fQ.addEventListener("click", () => { OT.tap(); editField(i, "qty"); });
    fC.addEventListener("click", () => { OT.tap(); editField(i, "count"); });
    lab.appendChild(h("div", { class: "flds" }, fP, fQ, fC));
    /* 条件の列: 単位・税(日本語だけ)・条件・足す */
    const chips = h("div", { class: "chips" });
    chips.appendChild(OT.btn("chip ghost", [t("unitTitle") + " ", h("b", { text: d.unit === "none" ? t("u_none") : OT.unit(d.unit) })], () => pickUnit(i)));
    if (JA) {
      chips.appendChild(OT.btn("chip ghost" + (d.tax.mode === "ex" ? " on" : ""), [d.tax.mode === "ex" ? t("taxEx") + " " + t("taxRate", C.plain(d.tax.rate)) : t("taxIn")], () => {
        /* 税込 → 税抜 10% → 税抜 8% → 税込 */
        if (d.tax.mode === "in") { d.tax.mode = "ex"; d.tax.rate = 10; } else if (d.tax.rate === 10) d.tax.rate = 8; else { d.tax.mode = "in"; d.tax.rate = 10; }
        drawTool(false); OT.save(); if (d.tax.mode === "ex" && OT.ui) OT.ui.find(3, "toast");
      }));
    }
    let offs = 0;
    d.mods.forEach((m, j) => {
      const act = active && +active[0] === i && active[1] === "m" + j, dead = (m.t === "bundle" && !r.used.bundle) || (m.t === "free" && !r.used.free) || (m.t === "vol" && !r.used.vol) || (m.t === "yen" && !r.used.yen && m.a > 0);
      const b = OT.btn("chip" + (act ? " on" : "") + (dead ? " dead" : ""), [OT.modText(m, m.t === "off" ? offs : 0)], () => editMod(i, j, 0));
      b.setAttribute("data-m", String(j));
      if (m.t === "off") offs++;
      chips.appendChild(b);
    });
    const add = OT.btn("chip line", [ico("plus"), t("addMod")], () => pickMod(i));
    add.setAttribute("data-add", "1");
    chips.appendChild(add);
    lab.appendChild(chips);
    /* この札の結果 */
    const res = h("div", { class: "res" + (d.price > 0 ? "" : " none") });
    if (d.price > 0) {
      res.appendChild(h("span", null, h("em", { text: t("pay") }), OT.money(r.pay)));
      if (Math.abs(r.effOff) > 5e-4) res.appendChild(h("span", { class: r.effOff > 0 ? "realv" : "" }, h("em", { text: t("real") }), C.pct(r.effOff) + "% " + t(r.effOff > 0 ? "off" : "up")));
      if (d.unit !== "none" || d.qty !== 1 || d.count > 1) { const u = C.UNITS[d.unit], p = C.per(u.dim, u.sys || "", r.uc / u.f, LANG); res.appendChild(h("span", null, h("em", { text: perLabel(p) }), OT.unitMoney(r.uc / u.f * p.k))); }
    } else res.appendChild(h("span", { text: "—" }));
    lab.appendChild(res);
    return lab;
  }
  /** 「100g」「1 ロール」「1 つ」 */
  function perLabel(p) { return p.unit === "none" ? t("per_none") : (JA ? p.n + OT.unit(p.unit) : (p.n === 1 ? "1 " : p.n + " ") + OT.unit(p.unit)); }
  OT.perLabel = perLabel;
  let lastAns = "";
  function drawAns(rs, cmp) {
    const el = $("ans"), n = deals().length, kids = [];
    let key = "";
    el.classList.remove("bad");
    if (n === 1) {
      const d = deals()[0], r = rs[0];
      if (!(d.price > 0)) { kids.push(h("div", { class: "hint", text: t("hintOne") })); key = "h1"; }
      else {
        const num = h("div", { class: "num" });
        if (r.effOff > 5e-4) { num.appendChild(document.createTextNode(C.pct(r.effOff))); num.appendChild(h("small", { text: "%" })); num.appendChild(h("i", { text: t("off") })); }
        else if (r.effOff < -5e-4) { el.classList.add("bad"); num.appendChild(document.createTextNode("+" + C.pct(r.effOff))); num.appendChild(h("small", { text: "%" })); num.appendChild(h("i", { text: t("up") })); }
        kids.push(h("div", { class: "row" }, h("div", { class: "head" }, h("small", { text: t("pay") }), OT.money(r.pay)), num));
        const sub = [];
        if (d.unit !== "none" || d.qty !== 1 || d.count > 1) { const u = C.UNITS[d.unit], p = C.per(u.dim, u.sys || "", r.uc / u.f, LANG); sub.push(t("unitPrice", JA ? perLabel(p) : "per " + perLabel(p)) + " " + OT.unitMoney(r.uc / u.f * p.k)); }
        if (r.pts > 0) sub.push(t("points") + " " + C.comma(Math.floor(r.pts + 1e-6)));
        if (sub.length) kids.push(h("div", { class: "sub", text: sub.join("  ·  ") }));
        key = "one:" + Math.round(r.pay) + ":" + C.pct(r.effOff);
      }
    } else if (!cmp.ok) { kids.push(h("div", { class: "hint", text: t(cmp.why === "unit" ? "hintUnit" : "hintTwo") })); key = "h:" + cmp.why; }
    else if (cmp.same) { kids.push(h("div", { class: "row" }, h("div", { class: "head" }, t("same")))); kids.push(h("div", { class: "sub", text: t("sameSub") })); key = "same"; }
    else {
      const b = cmp.best, p = C.per(cmp.dim, cmp.sys, cmp.ub[b], LANG), num = h("div", { class: "num" }, C.pct(cmp.diff), h("small", { text: "%" }));
      kids.push(h("div", { class: "row" }, h("div", { class: "head" }, h("small", { text: (JA ? perLabel(p) + "あたり " : "per " + perLabel(p) + " ") + OT.unitMoney(cmp.ub[b] * p.k) }), h("span", { class: "hl", text: LET[b] }), t("wins", "").trim()), num));
      kids.push(h("div", { class: "sub", text: LET[cmp.second] + " " + OT.unitMoney(cmp.ub[cmp.second] * p.k) + "  ·  " + t("sameAmount", OT.money(cmp.save)) }));
      key = "win:" + b + ":" + C.pct(cmp.diff);
    }
    fill(el, kids);
    if (key !== lastAns && (key.slice(0, 3) === "win" || key === "same")) { const nEl = el.querySelector(".head"); if (nEl) { nEl.classList.remove("pop"); void nEl.offsetWidth; nEl.classList.add("pop"); } if (lastAns && lastAns.slice(0, 1) !== "h") OT.hap("soft", 0.7); }
    lastAns = key;
  }
  /** 「くらべる」を描く。structural = 札の数や条件の並びが変わった(連打よけに知らせる)・light = 入力の途中(札は作り直さず、数字だけ) */
  function drawTool(structural, light) {
    if (!OT.ready) return;
    if (structural) OT.redrawn();
    const ds = deals().map(OT.dealFor), rs = ds.map(C.evalDeal), cmp = C.compare(ds);
    OT.last = { rs, cmp };
    drawAns(rs, cmp);
    fill($("deals"), deals().map((d, i) => card(i, d, rs[i], cmp)));
    if (!light) {
      const btns = [];
      if (deals().length < C.MAX_DEALS) btns.push(OT.btn("pill k wide", [ico("plus"), t("addDeal")], () => {
        if (deals().length >= capDeals()) { if (OT.ui) OT.ui.full("deals"); return; }
        const first = deals()[0], nd = C.blank(first.tax); nd.unit = first.unit;
        deals().push(nd); closePad(true); drawTool(true); OT.save();
        if (deals().length === 2 && OT.ui) OT.ui.find(1, "toast");
        editField(deals().length - 1, "price");
      }));
      if (undoLive()) btns.push(OT.btn("pill w", [t("undo")], () => { if (!undoLive()) { drawTool(false); return; } const list = JSON.parse(undo.list); undo = null; S.tool.deals = list.map(C.clean); closePad(true); drawTool(true); OT.save(); }));
      else if (deals().length > 1 || deals()[0].price > 0 || deals()[0].mods.length) btns.push(OT.btn("pill g", [t("clearAll")], () => { closePad(true); removing(() => { S.tool.deals = [C.blank({ mode: S.set.taxMode, rate: S.set.taxRate })]; }); drawTool(true); OT.save(); }));
      fill($("toolBtns"), btns);
    }
  }
  OT.drawTool = drawTool;
  /** 図鑑の「この仕掛けを計算する」= 見本の数字を入れて、くらべるへ */
  OT.demo = function (list) {
    S.tool.deals = list.map(C.clean);
    OT.closeSheet(); OT.tab("tool"); OT.save();
  };

  /* ---- 評価のお願い ----
     級に 2 つ受かると、印が付く(S.stat.ripe)。1 回お願いした後は、そこから 3 つ受かると、もう一度 付く。全部で 2 回まで・前のお願いから 7 日あける。
     お願いするのは、合格の画面を出して 2.5 秒 だれも触らない時だけ(quiz.js が OT.askQuiet を呼ぶ)。
     殻は、頼んだか・やめたかを OT.asked(true / false) で返す。数えるのは、本当に頼んだ時だけ。小窓を出すかどうかは iPhone が決める。 */
  const ASK = { max: 2, gap: 7 * 864e5, first: 2, next: 3 };
  let asking = false;
  OT.ripen = function () { const st = S.stat; if (st.ripe || st.asked >= ASK.max) return; if ((st.asked === 0 && st.passes >= ASK.first) || (st.asked > 0 && st.passes - st.mark >= ASK.next)) st.ripe = true; };
  OT.askQuiet = function () {
    const st = S.stat, now = OT.now();
    if (!st.ripe || asking || st.asked >= ASK.max || OT.front === false || OT.sheetOn) return false;
    if (st.askedAt > 0 && now >= st.askedAt && now - st.askedAt < ASK.gap) return false;
    asking = true; post({ k: "review" });
    if (!shell) OT.asked(!OT.casting);
    return true;
  };
  OT.asked = function (did) {
    if (!asking) return;
    asking = false;
    if (did !== true) return;
    const st = S.stat; st.asked++; st.askedAt = OT.now(); st.ripe = false; st.mark = st.passes; OT.save();
  };

  /* ---- 始まり ---- */
  function fail(e) { const f = $("fail"); f.style.display = "flex"; f.textContent = t("fail"); OT.err = String(e && e.stack || e); }
  OT.boot = async function () {
    try {
      document.documentElement.lang = LANG; if (OT.native) document.title = t("app");      /* ブラウザ(サイトの Web 版)では、ページに書いてある題のまま */
      if (Q.get("st") != null || Q.get("sb") != null) OT.insets(parseFloat(Q.get("st") || "0"), parseFloat(Q.get("sb") || "0"), parseFloat(Q.get("sl") || "0"), parseFloat(Q.get("sr") || "0"));
      await Promise.all(['30px "OTN"', '30px "OTD"', '30px "OTS"', '30px "OTJ"', '30px "OTM"', '400 30px "OTB"', '700 30px "OTB"', '30px "OTC"'].map(f => document.fonts.load(f, "0まA得")));
      $("brandName").textContent = t("app"); $("brandSub").textContent = JA ? "DEAL SENSE" : "";
      const gear = $("bGear"); gear.innerHTML = OT.icon("gear"); gear.setAttribute("aria-label", t("settings"));
      gear.addEventListener("click", () => { OT.tap(); if (OT.ui) OT.ui.settings(); });
      const tabs = $("tabs");
      for (const x of TABS) { const b = h("button", { "data-tab": x[0] }, ico(x[1]), h("span", { text: t(x[1]) })); b.addEventListener("click", () => { if (S.tab === x[0]) return; OT.tap(); OT.tab(x[0]); }); tabs.appendChild(b); }
      $("shade").addEventListener("click", () => OT.closeSheet());
      buildPad();
      OT.ready = true;
      if (OT.ui) OT.ui.init();
      if (OT.quiz) OT.quiz.init();
      OT.tab(Q.get("tab") || S.tab, true);
      post({ k: "store" }); OT.tellLoud();
      /* 確かめと店の絵の為の場面(ふだんは読み込まない) */
      const demo = Q.get("demo") || BOOT.demo;
      if (demo) { OT.demoReport = !!BOOT.demo; await new Promise(res => { const sc = document.createElement("script"); sc.src = "scenes.js"; sc.onload = res; sc.onerror = res; document.head.appendChild(sc); }); OT.booted = true; if (OT.scene) await OT.scene(String(demo)); }
    } catch (e) { fail(e); }
    OT.booted = true;
  };
  /* 備え: それでもページが送られたら、すぐ戻す */
  root.addEventListener("scroll", () => { if (root.scrollY || root.scrollX) root.scrollTo(0, 0); }, { passive: true });
  root.addEventListener("error", e => { OT.err = String(e.message || e); });
  root.addEventListener("unhandledrejection", e => { OT.err = String(e.reason && e.reason.stack || e.reason); });
})(typeof self !== "undefined" ? self : this);
