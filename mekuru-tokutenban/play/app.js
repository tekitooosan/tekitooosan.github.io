/* めくる得点板(app19)= 画面の土台と、盤そのもの。記録・言葉・殻との口・音と振動・連打よけ・下から出る面・札をめくる動き・終わりの帯。
   画面は 2 枚: app.js(ここ)/ ui.js(メニュー・競技と形式・チームと色・数字の形・記録・結果・設定・フル版)。
   殻との口 = 読み込みの頭に window.FS_BOOT = { state, ver, lang, st, sb, sl, sr(画面の端の幅。分かっている時だけ) }
     ページ → 殻(webkit.messageHandlers.fs):
       { k: "h", n, i }(振動)・{ k: "s", n, v }(音)・{ k: "say", t, lang, v }(読み上げ)・{ k: "hush" }・{ k: "voice", on }(読み上げを使うか = 消音モードでも声が出る音の種類にする)
       { k: "loud", on }(消音モードでも音を鳴らすか)・{ k: "save", s }・{ k: "store" }・{ k: "buy" }・{ k: "restore" }・{ k: "open", u }(規約のページと、店のページ)
       { k: "share", t }・{ k: "shareImg", png, t }(結果の札を共有の面へ)・{ k: "review" }(評価のお願い)・{ k: "report", name, d }(試しの組み立てだけ)
     殻 → ページ: FS.insets(上, 下, 左, 右)・FS.active(前に出ているか)・FS.store({ owned, price, busy, note })・FS.asked(評価をお願いしたか)
   ブラウザで開いた時(殻なし)= 記録は localStorage・購入は無い。
   PC で確かめる時 = ?native=1(アプリと同じ面)・?own=1(フル版)・?lang=en・?st=59&sb=34&sl=0&sr=0(画面の端の使えない幅)・?fresh=1(記録なし)・?skew=ミリ秒(時計を進める)・?noguard=1(連打よけを切る) */
(function (root) {
  "use strict";
  const C = root.FS_CORE, W = root.FS_WORDS, FONTS = root.FS_FONTS || [];
  const BOOT = root.FS_BOOT || {}, Q = new URLSearchParams(location.search);
  const FS = root.FS = { C, W, Q, sent: [] };
  const $ = FS.$ = id => document.getElementById(id);
  const shell = root.webkit && root.webkit.messageHandlers && root.webkit.messageHandlers.fs;
  FS.native = !!shell || Q.get("native") === "1";
  FS.SITE = "https://tekitooosan.github.io/mekuru-tokutenban/";
  FS.STORE = "https://apps.apple.com/app/id6846950343";

  /* ---- 言葉 ---- */
  FS.lang = function () { const l = Q.get("lang") || BOOT.lang || (navigator.language || "en"); return String(l).slice(0, 2) === "ja" ? "ja" : "en"; };
  const LANG = FS.LANG = FS.lang(), JA = LANG === "ja";
  document.documentElement.lang = LANG;
  const t = FS.t = function (key) { let s = W[LANG][key]; if (s == null) s = W.ja[key] != null ? W.ja[key] : key; for (let i = 1; i < arguments.length; i++) s = s.split("{" + (i - 1) + "}").join(arguments[i]); return s; };

  /* ---- 札の色・数字の形 ---- */
  /* c = 札の色・k = 字の色・c2 c3 = 重なった札の端の色・e = 札のふちの線 */
  const COLS = FS.COLS = {
    orange: { c: "#f4580b", k: "#111111", c2: "#c24507", c3: "#8f3305", e: "rgba(0,0,0,0.16)" },
    white:  { c: "#f6f3ec", k: "#111111", c2: "#cfcabf", c3: "#a39e93", e: "rgba(0,0,0,0.14)" },
    black:  { c: "#262523", k: "#f6f3ec", c2: "#1b1a19", c3: "#121211", e: "rgba(255,255,255,0.2)" },
    red:    { c: "#d42a2f", k: "#ffffff", c2: "#a51f23", c3: "#78161a", e: "rgba(0,0,0,0.18)" },
    yellow: { c: "#f5c518", k: "#111111", c2: "#c59c0d", c3: "#93740a", e: "rgba(0,0,0,0.16)" },
    green:  { c: "#1e8a4a", k: "#ffffff", c2: "#176b39", c3: "#104d29", e: "rgba(0,0,0,0.18)" },
    pink:   { c: "#f07aa8", k: "#111111", c2: "#c35f86", c3: "#914663", e: "rgba(0,0,0,0.16)" },
    kraft:  { c: "#c9a877", k: "#111111", c2: "#a1865d", c3: "#786345", e: "rgba(0,0,0,0.16)" },
  };
  FS.COL_ORDER = ["orange", "white", "black", "red", "yellow", "green", "pink", "kraft"];
  FS.FREE_COLS = ["orange", "white", "black"];
  FS.FREE_FACES = ["std", "college"];
  FS.FACE_NAMES = { ja: { std: "ふつう", college: "カレッジ", poster: "ポスター", jersey: "ジャージ", dot: "電光", block: "ブロック" }, en: { std: "Standard", college: "College", poster: "Poster", jersey: "Jersey", dot: "Dot", block: "Block" } };

  /* ---- 記録 ---- */
  const FRESH_M = () => ({ id: 1, sport: "tt", opt: { pi: 0, n: 3, noAd: false, auto: true, own: null }, names: ["", ""], cols: ["orange", "white"], title: "", ev: [], redo: [], t0: 0 });
  const FRESH = () => ({ v: 1, set: { vol: 0.6, hap: true, voice: false, loud: false, zero: true, mark: true, face: "std" }, m: FRESH_M(), log: [], stat: { done: 0, asked: 0, askedAt: 0, ripe: 0, hint: false, seq: 1 } });
  const unit01 = (v, d) => (typeof v === "number" && v >= 0 && v <= 1 ? v : d);
  const posInt = (v, hi) => (typeof v === "number" && isFinite(v) && v >= 0 ? Math.min(hi, Math.floor(v)) : 0);
  const colOf = (v, d) => (COLS[v] ? v : d);
  function cleanOpt(sport, o) {
    const base = C.SPORTS[sport], x = { pi: 0, n: base.set ? base.set.sets : base.games, noAd: false, auto: true, own: null };
    if (o && typeof o === "object") {
      x.pi = C.int(o.pi, 0, base.pts.length - 1, 0);
      if (base.counts.indexOf(o.n) >= 0) x.n = o.n;
      x.noAd = o.noAd === true; x.auto = o.auto !== false;
      if (o.own && typeof o.own === "object" && !base.set && base.unit === "game") { const r = C.rule(sport, { own: o.own }); x.own = { pt: r.pt, lead: r.lead, cap: r.cap, games: r.games, lastPt: r.lastPt, serveN: r.serveN || 2 }; }
    }
    return x;
  }
  FS.cleanOpt = cleanOpt;
  function cleanLog(list) {
    const out = [];
    if (!Array.isArray(list)) return out;
    for (const g of list) {
      if (out.length >= C.MAX_LOG) break;
      if (!g || typeof g !== "object" || !Array.isArray(g.score)) continue;
      const sport = C.SPORTS[g.sport] ? g.sport : "free";
      const parts = [];
      if (Array.isArray(g.parts)) for (const p of g.parts) { if (parts.length >= 40) break; if (p && typeof p === "object") parts.push({ a: posInt(p.a, 999), b: posInt(p.b, 999), tb: typeof p.tb === "number" ? posInt(p.tb, 999) : null, live: p.live === true, sets: p.sets === true }); }
      out.push({ id: posInt(g.id, 1e15), t: posInt(g.t, 1e15), sport, word: g.word === "set" ? "set" : "game", form: typeof g.form === "string" ? g.form.slice(0, 60) : "",
        names: [C.cleanName(g.names && g.names[0], "A"), C.cleanName(g.names && g.names[1], "B")], cols: [colOf(g.cols && g.cols[0], "orange"), colOf(g.cols && g.cols[1], "white")],
        score: [posInt(g.score[0], 999), posInt(g.score[1], 999)], parts, w: g.w === 0 || g.w === 1 ? g.w : -1, done: g.done === true, free: g.free === true, min: posInt(g.min, 9999), title: C.cleanText(g.title, C.MAX_TITLE, "") });
    }
    return out;
  }
  function load() {
    let s = null;
    try { const raw = shell ? BOOT.state : (Q.get("fresh") ? "" : localStorage.getItem("fs.state")); if (raw) s = JSON.parse(raw); } catch (e) { s = null; }
    const f = FRESH();
    if (s && typeof s === "object" && s.v === 1) {
      const a = s.set && typeof s.set === "object" ? s.set : {};
      f.set.vol = unit01(a.vol, 0.6); f.set.hap = a.hap !== false; f.set.voice = a.voice === true; f.set.loud = a.loud === true; f.set.zero = a.zero !== false; f.set.mark = a.mark !== false;
      f.set.face = FONTS.some(x => x.id === a.face) ? a.face : "std";
      const m = s.m && typeof s.m === "object" ? s.m : {};
      f.m.id = Math.max(1, posInt(m.id, 1e15));
      f.m.sport = C.SPORTS[m.sport] ? m.sport : "tt";
      f.m.opt = cleanOpt(f.m.sport, m.opt);
      f.m.names = [C.cleanName(m.names && m.names[0], ""), C.cleanName(m.names && m.names[1], "")];
      f.m.cols = [colOf(m.cols && m.cols[0], "orange"), colOf(m.cols && m.cols[1], "white")];
      f.m.title = C.cleanText(m.title, C.MAX_TITLE, "");
      f.m.ev = C.cleanEvents(m.ev); f.m.redo = C.cleanEvents(m.redo).slice(-200);
      f.m.t0 = posInt(m.t0, 1e15);
      f.log = cleanLog(s.log);
      const st = s.stat && typeof s.stat === "object" ? s.stat : {};
      for (const k of ["done", "asked", "askedAt", "ripe", "seq"]) f.stat[k] = posInt(st[k], 1e15);
      f.stat.seq = Math.max(1, f.stat.seq, f.m.id);
      f.stat.hint = st.hint === true;
    }
    return f;
  }
  const S = FS.S = load();
  let saveT = 0;
  function saveNow() {
    clearTimeout(saveT); saveT = 0;
    let text = "";
    try { text = JSON.stringify(S); } catch (e) { return; }
    if (shell) post({ k: "save", s: text }); else { try { localStorage.setItem("fs.state", text); } catch (e) { /* 入らない時は、あきらめる */ } }
  }
  /** 記録を保存する(続けて押す間は、最後の 1 回にまとめる。now = すぐに) */
  FS.save = function (now) { if (now) { saveNow(); return; } if (!saveT) saveT = setTimeout(saveNow, 220); };
  FS.owned = Q.get("own") === "1";
  FS.shop = { owned: FS.owned, price: "", busy: false, note: "" };
  FS.skew = Number(Q.get("skew")) || 0;
  FS.now = () => Date.now() + (FS.skew || 0);

  /* ---- DOM ---- */
  /** h("div", { class: "x", onclick: fn, html: "…" }, 子…) */
  const h = FS.h = function (tag, attrs) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) { const v = attrs[k]; if (v == null || v === false) continue; if (k === "class") e.className = v; else if (k === "html") e.innerHTML = v; else if (k === "text") e.textContent = v; else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v); else if (k === "style") e.style.cssText = v; else e.setAttribute(k, v === true ? "" : v); }
    for (let i = 2; i < arguments.length; i++) { const c = arguments[i]; if (c == null || c === false) continue; if (Array.isArray(c)) c.forEach(x => x != null && x !== false && e.appendChild(typeof x === "string" || typeof x === "number" ? document.createTextNode(String(x)) : x)); else e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c); }
    return e;
  };
  /* ---- double-tap guard (same idea as slots/app14, app16 and app18; notes in English so that a font check never counts them as on-screen text) ----
     Right after the screen changes under the finger (a sheet or the banner opening or closing, a new match, the sides switching),
     drop a tap that lands on the same spot as the tap before it (within 28 pt) less than 0.3 s after the change; while taps keep coming, for 0.9 s at most.
     The 0.3 s runs from the end of the handler that changed the screen (or from the second frame after it, when that frame is slow), and a tap is timed by
     when the finger went down, not by when a busy page got round to it. Repeated taps with no screen change in between pass as before (points on a card, steppers). Trusted taps only.
     A new screen change must call FS.redrawn(). Adding a point does not (the card stays where it is). The cards take pointer events, so they ask FS.echo() themselves. */
  let redraws = 0, chT = -1e9, tapT0 = -1e9, tapX = 0, tapY = 0, tapSeen = 0, downT = -1e9;
  FS.redrawn = function () {
    const g = ++redraws; chT = performance.now();
    requestAnimationFrame(() => requestAnimationFrame(() => { if (g === redraws) chT = Math.max(chT, performance.now()); }));
  };
  document.addEventListener("pointerdown", e => { if (e.isTrusted) { downT = e.timeStamp; FS.touched = performance.now(); } }, { capture: true, passive: true });
  const NOGUARD = Q.get("noguard") === "1";      /* PC check only (tools/rough.py --noguard): shows which double taps the guard is stopping. The app shell never passes it. */
  /** true = this tap is the echo of the one before it and must be dropped */
  FS.echo = function (e) {
    if (!e.isTrusted || NOGUARD) return false;
    const now = performance.now(), tt = now - downT >= 0 && now - downT < 2000 ? downT : now;
    if (redraws !== tapSeen && tt - chT < 300 && tt - tapT0 < 900 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 28) { chT = Math.max(chT, tt); return true; }
    tapT0 = tt; tapX = e.clientX; tapY = e.clientY; tapSeen = redraws;
    return false;
  };
  document.addEventListener("click", e => {
    if (!e.isTrusted || NOGUARD) return;
    /* A sheet that is sliding away stays under the finger for 0.26 s. Its controls belong to a screen that is gone: drop the tap. Same for the banner. */
    if (!FS.sheetOn && e.target && e.target.closest && e.target.closest("#sheet")) { e.stopPropagation(); e.preventDefault(); return; }
    if (!FS.bannerOn && e.target && e.target.closest && e.target.closest("#banner")) { e.stopPropagation(); e.preventDefault(); return; }
    if (FS.echo(e)) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  document.addEventListener("click", e => { if (e.isTrusted && redraws !== tapSeen) chT = tapT0 = performance.now(); });
  const fill = (el, kids) => { el.textContent = ""; (Array.isArray(kids) ? kids : [kids]).forEach(c => c != null && c !== false && el.appendChild(typeof c === "string" ? document.createTextNode(c) : c)); };
  FS.fill = fill;
  const ICONS = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5l-7 7 7 7"/></svg>',
    go: '<svg class="go" viewBox="0 0 9 15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 1.5l6 6-6 6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 12h14"/></svg>',
    lock: '<svg viewBox="0 0 12 13" fill="currentColor"><path d="M2.6 5.4V3.9a3.4 3.4 0 0 1 6.8 0v1.5h.5c.6 0 1.1.5 1.1 1.1v5.4c0 .6-.5 1.1-1.1 1.1H2.1c-.6 0-1.1-.5-1.1-1.1V6.5c0-.6.5-1.1 1.1-1.1zm1.7 0h3.4V3.9a1.7 1.7 0 0 0-3.4 0z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3.5M7.5 7.5L12 3l4.5 4.5M5 12v7.5h14V12"/></svg>',
    mNew: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="3.2" y="5" width="7.6" height="14" rx="1.6"/><rect x="13.2" y="5" width="7.6" height="14" rx="1.6" fill="currentColor"/></svg>',
    mSport: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.5" cy="9.5" r="6"/><path d="M13.8 13.8l6 6"/><circle cx="18.3" cy="5.7" r="1.9" fill="currentColor" stroke="none"/></svg>',
    mTeam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20.5V4M5 4.8h12.5l-3 4.1 3 4.1H5"/></svg>',
    mLook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6.5l3.4-1.8V19.5M6.4 19.5h6M14.5 8.2a2.9 2.9 0 1 1 5.3 1.7c-1 1.5-5.3 4.3-5.3 9.6h5.8"/></svg>',
    mLog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 3.5h13v17h-13zM9 8h6M9 12h6M9 16h3.5"/></svg>',
    mSet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.1"/><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2L5.5 5.5"/></svg>',
    mEdit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.2-4.6L16.6 4a2.2 2.2 0 0 1 3.2 3.1L8.4 18.6zM14.6 6l3.3 3.3"/></svg>',
    tap: '<svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="4" width="16" height="26" rx="3"/><path d="M17 12v10M12 17h10"/></svg>',
    flip: '<svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="4" width="16" height="26" rx="3"/><path d="M17 11v11M12.5 17.5L17 22l4.5-4.5"/></svg>',
  };
  FS.icon = n => ICONS[n] || "";
  const ico = FS.ico = n => { const s = h("span", { html: ICONS[n] || "" }); return s.firstChild; };

  /* ---- 殻・音・振動 ---- */
  function post(m) { if (shell) { try { shell.postMessage(m); } catch (e) { /* 殻が居ない */ } } else { FS.sent.push(m); if (FS.sent.length > 800) FS.sent.splice(0, 400); if (m.k === "s") webSound(m.n, m.v); else if (!FS.native) webDo(m); } }
  FS.post = post;
  /* ブラウザで開いた時(サイトの Web 版)= 殻の代わりに、ブラウザの物でする: 外のページを開く・結果の絵を送る(送る面が無いブラウザでは、絵を保存する) */
  function webDo(m) {
    try {
      if (m.k === "open") {
        const en = FS.LANG === "ja" ? "" : "#en";
        const to = { privacy: FS.SITE + "privacy.html" + en, support: FS.SITE + "support.html" + en, review: FS.STORE, bingo: "https://apps.apple.com/app/id6846949270", wheel: "https://apps.apple.com/app/id6846949896" }[m.u];
        if (to) root.open(to, "_blank", "noopener");
      } else if (m.k === "shareImg" && m.png) {
        const bin = atob(m.png), arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        const file = new File([arr], "score.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], text: m.t || "" }).catch(() => {}); return; }
        const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = "score.png"; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      } else if (m.k === "share" && m.t && navigator.share) {
        navigator.share({ text: m.t }).catch(() => {});
      }
    } catch (e) { /* できないブラウザでは、何もしない */ }
  }
  /* ブラウザで開いた時の音 = 同じ .wav を、ブラウザの音の仕組みで鳴らす(最初に画面を触った時に用意する) */
  let actx = null; const bufs = {};
  const SOUNDS = ["flip1", "flip2", "back", "end", "fin"];
  function webSound(name, v) {
    const b = actx && bufs[name]; if (!b) return;
    try { const src = actx.createBufferSource(), g = actx.createGain(); src.buffer = b; g.gain.value = Math.max(0, Math.min(1, v == null ? 1 : v)); src.connect(g); g.connect(actx.destination); src.start(); } catch (e) { /* 鳴らせない時は、黙る */ }
  }
  function webAudio() {
    if (actx || FS.native) return;
    const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
    try { actx = new AC(); } catch (e) { actx = null; return; }
    for (const n of SOUNDS) fetch(n + ".wav").then(r => r.arrayBuffer()).then(a => actx.decodeAudioData(a, b => { bufs[n] = b; }, () => {})).catch(() => {});
  }
  document.addEventListener("pointerdown", () => { webAudio(); if (actx && actx.state === "suspended") actx.resume().catch(() => {}); }, { capture: true, passive: true });
  const lastBy = {}; let lastH = 0;
  /** 音。gap = 同じ名前を続けて鳴らさない間(ミリ秒) */
  FS.sfx = function (name, v, gap) {
    if (!(S.set.vol > 0)) return;
    const now = performance.now();
    if (gap && lastBy[name] && now - lastBy[name] < gap) return;
    lastBy[name] = now;
    post({ k: "s", n: name, v: Math.max(0.02, Math.min(1, (v == null ? 1 : v) * S.set.vol)) });
  };
  FS.hap = function (name, i) { if (!S.set.hap) return; const now = performance.now(); if (now - lastH < 24 && name !== "error" && name !== "success") return; lastH = now; post({ k: "h", n: name, i: i == null ? 1 : Math.max(0.1, Math.min(1, i)) }); };
  FS.tap = function () { FS.hap("light", 0.7); };
  FS.tellLoud = function () { post({ k: "loud", on: !!S.set.loud }); };
  FS.voiceOn = () => !!S.set.voice && FS.owned;
  FS.tellVoice = function () { post({ k: "voice", on: FS.voiceOn() }); };
  let sayT = 0;
  /** いまの点を読み上げる(続けて押した時は、最後の 1 回だけ) */
  FS.say = function () {
    clearTimeout(sayT);
    if (!FS.voiceOn()) return;
    sayT = setTimeout(() => { if (!FS.voiceOn() || !FS.front) return; post({ k: "say", t: C.call(FS.rule(), S.m.ev, [FS.name(0), FS.name(1)], LANG), lang: LANG, v: Math.max(0.3, S.set.vol || 0.6) }); }, 320);
  };
  const INS = { t: 0, b: 0, l: 0, r: 0 };
  FS.insets = function (top, bottom, left, right) {
    INS.t = top || 0; INS.b = bottom || 0; INS.l = left || 0; INS.r = right || 0;
    const st = document.documentElement.style;
    st.setProperty("--st", INS.t + "px"); st.setProperty("--sb", INS.b + "px"); st.setProperty("--sl", INS.l + "px"); st.setProperty("--sr", INS.r + "px");
    if (FS.booted) layout();
  };
  if (typeof BOOT.st === "number") FS.insets(BOOT.st, BOOT.sb, BOOT.sl, BOOT.sr);
  else if (Q.get("st") != null) FS.insets(Number(Q.get("st")) || 0, Number(Q.get("sb")) || 0, Number(Q.get("sl")) || 0, Number(Q.get("sr")) || 0);
  FS.front = true;
  FS.active = function (on) {
    FS.front = !!on;
    if (!on) { clearTimeout(sayT); FS.save(true); cancelDrag(); return; }
    askLater();
  };
  FS.store = function (info) {
    if (!info) return;
    FS.shop = { owned: !!info.owned, price: info.price || "", busy: !!info.busy, note: info.note || "" };
    const was = FS.owned; FS.owned = FS.shop.owned || Q.get("own") === "1";
    if (was !== FS.owned) { FS.tellVoice(); layout(); }
    if (FS.onStore) FS.onStore(was !== FS.owned);
  };
  /** 続けて 2 回 頼まない物(共有の面・購入)= 同じ名前は、ms の間に 1 回だけ */
  const lastDo = {};
  FS.once = function (key, ms) { const now = performance.now(); if (lastDo[key] && now - lastDo[key] < (ms || 1000)) return false; lastDo[key] = now; return true; };
  /** 押した時に 1 回だけ効くボタン(振動つき) */
  FS.btn = function (cls, kids, fn, off) {
    const b = h("button", { class: cls, disabled: !!off }, kids);
    b.addEventListener("click", () => { if (b.disabled) return; FS.tap(); fn(b); });
    return b;
  };

  /* ---- 一言の知らせ ---- */
  let toastT = 0;
  FS.toast = function (text) { const el = $("toast"); el.textContent = text; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 2200); };

  /* ---- 下から出る面 ---- */
  FS.sheetOn = false; let sheetClose = null;
  /** title = 題・body = 中身(要素か、要素の並び)・opt.back = 戻る先(関数)・opt.onClose・opt.name */
  FS.sheet = function (title, body, opt) {
    opt = opt || {};
    cancelDrag();
    FS.redrawn();
    const head = $("sheetHead");
    fill(head, [opt.back ? FS.btn("", ico("back"), opt.back) : h("div", { class: "sp" }), h("h2", { text: title }), FS.btn("", ico("close"), () => FS.closeSheet())]);
    head.firstChild.setAttribute("aria-label", t("back")); head.lastChild.setAttribute("aria-label", t("close"));
    fill($("sheetBody"), body);
    $("sheetBody").scrollTop = 0;
    $("sheet").classList.add("on"); $("shade").classList.add("on");
    const fn = sheetClose; sheetClose = null; if (fn && FS.sheetOn) fn(true);
    FS.sheetOn = true; sheetClose = opt.onClose || null; FS.sheetName = opt.name || "";
  };
  FS.closeSheet = function () {
    if (!FS.sheetOn) return;
    FS.redrawn(); FS.sheetOn = false; FS.sheetName = "";
    const a = document.activeElement; if (a && a.blur && $("sheet").contains(a)) a.blur();
    $("sheet").classList.remove("on"); $("shade").classList.remove("on");
    const fn = sheetClose; sheetClose = null; if (fn) fn(false);
  };
  $("shade").addEventListener("click", () => FS.closeSheet());

  /* ---- 試合 ---- */
  FS.rule = () => C.rule(S.m.sport, S.m.opt);
  FS.view = () => C.view(FS.rule(), S.m.ev);
  /** チームの名前(入れていない時は、札の色の名前) */
  FS.name = i => S.m.names[i] || t("c_" + S.m.cols[i]);
  FS.faceId = () => (FS.owned || FS.FREE_FACES.indexOf(S.set.face) >= 0 ? S.set.face : "std");
  FS.colId = i => { const c = S.m.cols[i]; return FS.owned || FS.FREE_COLS.indexOf(c) >= 0 ? c : (i === 0 ? "orange" : "white"); };
  /** 形式を短い言葉で(例「11 点・5 ゲームマッチ」) */
  FS.formText = function (sport, opt) {
    const r = C.rule(sport, opt), w = t("w_" + r.word);
    if (!r.pt && !r.set) return t("f_free");
    const len = n => (n === 1 ? t("f_one", w) : (JA ? t("f_match", n * 2 - 1, w) : t("f_match", n * 2 - 1)));
    if (r.set) return t("f_tn", r.set.games) + "・" + len(r.set.sets) + (r.lead === 1 ? "・" + t("f_noad") : "");
    if (r.unit === "auto") return len(r.games);
    return t("f_pt", r.pt) + (r.games ? "・" + len(r.games) : "");
  };
  /** いま何ゲーム目かの言葉 */
  FS.noText = function (r, v) {
    if (!r.pt && !r.set) return "";
    if (v.tb) return t(r.set ? "no_tb" : "no_fg");
    if (v.final) return t(r.word === "set" ? "no_final_set" : "no_final");
    return t(r.word === "set" ? "no_set" : "no_game", Math.max(1, v.no - (v.win >= 0 ? 1 : 0)));
  };

  /* ---- 盤: 札の形 ---- */
  const dgEl = [$("dgL"), $("dgR")], plEl = [$("plL"), $("plR")], stEl = [$("stL"), $("stR")];
  let L = { cw: 120, ch: 190, mw: 34, mh: 52, nd: 2 };
  const faceOf = () => FONTS.find(x => x.id === FS.faceId()) || FONTS[0] || { fam: "FSN0", top: 0.7, bot: 0, adv: 0.5, ltop: 0.7 };
  /** 札の面(SVG)。ch = 字("" = 何も書いていない札) */
  function faceSVG(ch, W, H) {
    const F = faceOf(), top = Math.max(F.top, F.ltop || 0);
    const n = Math.max(1, Array.from(String(ch)).length);
    const fs = Math.min(H * 0.72 / (top - F.bot), W * 0.86 / (F.adv * n)), base = H * 0.555 + (F.top + F.bot) / 2 * fs;
    const r = W * 0.047, hy = H * 0.07;
    return '<svg viewBox="0 0 ' + W.toFixed(2) + " " + H.toFixed(2) + '" aria-hidden="true"><circle class="hole" cx="' + (W * 0.27).toFixed(2) + '" cy="' + hy.toFixed(2) + '" r="' + r.toFixed(2) + '"/><circle class="hole" cx="' + (W * 0.73).toFixed(2) + '" cy="' + hy.toFixed(2) + '" r="' + r.toFixed(2) + '"/>' +
      (ch ? '<text x="' + (W / 2).toFixed(2) + '" y="' + base.toFixed(2) + '" text-anchor="middle" font-family="' + F.fam + '" font-size="' + fs.toFixed(2) + '">' + ch + "</text>" : "") + "</svg>";
  }
  function setCol(el, id) { const c = COLS[id] || COLS.orange; el.style.setProperty("--c", c.c); el.style.setProperty("--k", c.k); el.style.setProperty("--c2", c.c2); el.style.setProperty("--c3", c.c3); el.style.setProperty("--edge", c.e); }
  /** 札 1 か所(重なりの土台・いちばん上の面・影・輪)を作る。返り = { el, face, shade, ch, w, h } */
  function makeSlot(el, w, h2) {
    el.textContent = "";
    const face = h("div", { class: "face" }), shade = h("div", { class: "shade" });
    el.appendChild(h("div", { class: "stack" })); el.appendChild(face); el.appendChild(shade);
    el.appendChild(h("div", { class: "ring a" })); el.appendChild(h("div", { class: "ring b" }));
    return { el, face, shade, ch: null, w, h: h2, flaps: [] };
  }
  function setFace(slot, ch) { slot.ch = ch; slot.face.innerHTML = faceSVG(ch, slot.w, slot.h); }

  /* ---- 盤: めくる動き ----
     札 1 枚(flap)を、上の端を軸に回す。0 度 = 掛かっている・92 度 = めくれて見えなくなった所。
     前へ(点が入る)= 下の札を先に新しい数字にして、古い数字の札を 0 → 92 度。 戻す = 古い数字の上へ、新しい数字の札を 92 → 0 度で下ろす。
     毎コマ書くのは transform と opacity だけ(画面の組み直しは走らない)。 */
  const UP = 92, FWD_MS = 210, BACK_MS = 230;
  const easeIn = x => x * x * (1.6 - 0.6 * x), easeOut = x => 1 - Math.pow(1 - x, 2.4);
  function Flap(slot, ch, angle) {
    const el = h("div", { class: "face flap", html: faceSVG(ch, slot.w, slot.h) }), lit = h("div", { class: "lit" });
    el.appendChild(lit); slot.el.insertBefore(el, slot.el.querySelector(".ring"));
    const f = { slot, el, lit, a: angle, raf: 0, done: null }, P = Math.round(slot.h * 3.1);
    f.set = function (a) {
      f.a = a;
      /* 奥行きは、札そのものの transform に書く(親の perspective は、確かめ用の WebKit で効かなかった) */
      el.style.transform = "perspective(" + P + "px) rotateX(" + a.toFixed(2) + "deg)";
      lit.style.opacity = (Math.min(1, a / UP) * 0.42).toFixed(3);
      const k = Math.max(0, 1 - a / UP);
      slot.shade.style.opacity = (0.62 * Math.sqrt(k)).toFixed(3);
      slot.shade.style.transform = "scaleY(" + Math.max(0.04, Math.cos(a * Math.PI / 180)).toFixed(3) + ")";
    };
    f.to = function (target, ms, ease, done) {
      cancelAnimationFrame(f.raf);
      const a0 = f.a, t0 = performance.now(); f.done = done || null;
      const span = Math.max(40, ms * Math.abs(target - a0) / UP);
      const step = now => {
        const x = Math.max(0, Math.min(1, (now - t0) / span));      /* 毎コマの時刻は、整数のミリ秒で来る事がある = 始まりより前の値にならないように */
        f.set(a0 + (target - a0) * ease(x));
        if (x < 1) f.raf = requestAnimationFrame(step); else f.end();
      };
      f.raf = requestAnimationFrame(step);
    };
    f.end = function () {
      cancelAnimationFrame(f.raf); f.raf = 0;
      const i = slot.flaps.indexOf(f); if (i >= 0) slot.flaps.splice(i, 1);
      if (el.parentNode) el.parentNode.removeChild(el);
      if (!slot.flaps.length) { slot.shade.style.opacity = "0"; slot.shade.style.transform = ""; }
      const fn = f.done; f.done = null; if (fn) fn();
    };
    slot.flaps.push(f); f.set(angle);
    return f;
  }
  /** その札の、動いている途中の物を、すぐ終わらせる(quiet の間は触らない = 指でめくった直後の描き直し) */
  let quiet = false;
  function settleSlot(slot) { if (quiet) return; for (const f of slot.flaps.slice()) f.end(); }
  /** 札を新しい字にする。dir = "fwd"(めくって進む)・"back"(下ろして戻る)・"none"(すぐ替える) */
  function turn(slot, ch, dir, delay) {
    settleSlot(slot);
    if (slot.ch === ch) return;
    if (dir === "none" || slot.ch == null || FS.still) { setFace(slot, ch); return; }
    const old = slot.ch;
    if (dir === "fwd") {
      setFace(slot, ch);
      const f = Flap(slot, old, 0);
      if (delay) setTimeout(() => { if (slot.flaps.indexOf(f) >= 0) f.to(UP, FWD_MS, easeIn); }, delay); else f.to(UP, FWD_MS, easeIn);
    } else {
      slot.ch = ch;
      const f = Flap(slot, ch, UP);
      const land = () => { slot.face.innerHTML = faceSVG(ch, slot.w, slot.h); };
      if (delay) setTimeout(() => { if (slot.flaps.indexOf(f) >= 0) f.to(0, BACK_MS, easeOut, land); }, delay); else f.to(0, BACK_MS, easeOut, land);
      f.done = land;
    }
  }

  /* ---- 盤: 割り付け ---- */
  let slots = [[], []], minis = [null, null], shown = null;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function digitsNeeded(v) { const a = String(v.labels[0]).length, b = String(v.labels[1]).length; return Math.max(2, a, b); }
  function layout() {
    const Wd = root.innerWidth, Hd = root.innerHeight, land = Wd > Hd * 1.12;
    document.body.classList.toggle("land", land); document.body.classList.toggle("port", !land);
    const r = FS.rule(), v = FS.view(), nd = digitsNeeded(v);
    const hasTitle = !!S.m.title && FS.owned;
    $("ttl").classList.toggle("hide", !hasTitle); if (hasTitle) $("ttl").textContent = S.m.title;
    const barH = Hd <= 360 ? 48 : 52, ttlH = hasTitle ? 24 : 0, padX = land ? 10 : 12;
    const aw = Wd - INS.l - INS.r - padX * 2, ah = Hd - INS.t - INS.b - barH - ttlH - (land ? 6 : 2);
    const st = document.documentElement.style;
    /* 札 1 か所が要る高さ = 札 + 上の輪の分(0.05)+ 下の重なりと影(0.07)+ 6 */
    const NEED = 1.12, PAD = 6;
    let cw, ch, mh;
    if (land) {
      const ctrW = clamp(aw * 0.15, 120, 210), sideW = (aw - ctrW - 12) / 2, plateH = 46;
      const dg = clamp(sideW * 0.03, 5, 16);
      const cwMax = (sideW - dg * (nd - 1) - 8) / nd, chMax = (ah - plateH - PAD) / NEED;
      cw = cwMax; ch = chMax;
      if (cw / ch < 0.5) ch = cw / 0.5; else if (cw / ch > 0.74) cw = ch * 0.74;
      mh = clamp(Math.min(ctrW * 0.62, ch * 0.34), 40, 150);
      const midW = Math.min(aw * 0.44, 340);
      st.setProperty("--dg", dg.toFixed(1) + "px"); st.setProperty("--ctrw", ctrW.toFixed(1) + "px");
      st.setProperty("--midw", midW.toFixed(1) + "px"); st.setProperty("--platew", Math.max(90, (aw - midW) / 2 - 6).toFixed(1) + "px");
    } else {
      const plateH = 44, midH = 44;
      mh = clamp(ah * 0.07, 34, 96);
      const ctrH = mh * 1.07 + 32;
      const dg = clamp(aw * 0.03, 6, 18);
      const sideH = (ah - midH - ctrH - plateH * 2) / 2;
      const cwMax = (aw - dg * (nd - 1) - 4) / nd, chMax = (sideH - PAD) / NEED;
      cw = cwMax; ch = chMax;
      if (cw / ch < 0.5) ch = cw / 0.5; else if (cw / ch > 0.74) cw = ch * 0.74;
      st.setProperty("--dg", dg.toFixed(1) + "px");
    }
    cw = Math.max(20, Math.floor(cw)); ch = Math.max(30, Math.floor(ch)); mh = Math.floor(mh);
    const mw = Math.floor(mh * 0.66);
    L = { cw, ch, mw, mh, nd, land };
    st.setProperty("--cw", cw + "px"); st.setProperty("--ch", ch + "px"); st.setProperty("--mw", mw + "px"); st.setProperty("--mh", mh + "px");
    st.setProperty("--nm", clamp(Math.min(Wd, Hd) * 0.05, 17, 34).toFixed(1) + "px");
    build();
  }
  /** 札を作り直す(大きさ・けた数・色・数字の形が変わった時) */
  function build() {
    cancelDrag();
    for (let side = 0; side < 2; side++) {
      for (const s of slots[side]) settleSlot(s);
      const box = dgEl[side]; box.textContent = "";
      const rack = h("div", { class: "rack" }, h("div", { class: "beam" }));
      box.appendChild(rack);
      slots[side] = [];
      for (let i = 0; i < L.nd; i++) { const el = h("div", { class: "slot" }); rack.appendChild(el); slots[side].push(makeSlot(el, L.cw, L.ch)); }
      if (minis[side]) settleSlot(minis[side]);
      minis[side] = makeSlot(stEl[side], L.mw, L.mh);
    }
    shown = null;
    draw("none");
  }
  /** 点の字を、札の並びにする(けた数 nd に、左を空の札か 0 でそろえる) */
  function chars(label, r) {
    let s = String(label);
    const numeric = /^\d+$/.test(s);
    if (numeric && S.set.zero && !r.tennis && s.length < 2) s = "0" + s;
    while (s.length < L.nd) s = " " + s;
    return Array.from(s).map(c => (c === " " ? "" : c));
  }

  /* ---- 盤: 描く ---- */
  FS.bannerOn = false;
  function draw(dir) {
    const r = FS.rule(), v = FS.view();
    if (digitsNeeded(v) !== L.nd) { layout(); return; }
    const left = v.swapped ? 1 : 0, teams = [left, 1 - left];
    const swappedNow = shown && shown.left !== left;
    if (swappedNow) { for (let s = 0; s < 2; s++) { for (const x of slots[s]) settleSlot(x); settleSlot(minis[s]); } }
    const free = !r.pt && !r.set;
    for (let side = 0; side < 2; side++) {
      const tm = teams[side], col = FS.colId(tm);
      setCol(dgEl[side], col); setCol(plEl[side], col); setCol(stEl[side], col);
      const cs = chars(v.labels[tm], r);
      /* 左右が入れ替わった時は、めくらずに替える(下で、横へ滑る動きを付ける) */
      const d = swappedNow ? "none" : dir;
      for (let i = 0; i < L.nd; i++) turn(slots[side][i], cs[i], d, d === "none" ? 0 : (L.nd - 1 - i) * 45);
      turn(minis[side], String(Math.min(99, v.games[tm])), d, 90);
      const pl = plEl[side];
      pl.querySelector("b").textContent = FS.name(tm);
      pl.classList.toggle("serving", v.serve === tm && v.win < 0);
      pl.querySelector(".srv em").textContent = t("serve");
      dgEl[side].classList.toggle("locked", v.over >= 0 || v.win >= 0);
      dgEl[side].setAttribute("aria-label", FS.name(tm) + " " + v.labels[tm]);
    }
    if (swappedNow && !FS.still) slide();
    /* まん中 */
    $("midA").textContent = t("sp_" + r.id) + (free ? "" : " ・ " + FS.formText(S.m.sport, S.m.opt));
    $("midB").textContent = free ? t("f_free") : FS.noText(r, v);
    $("setsCap").textContent = t("w_" + (r.set ? "game" : r.word)).toUpperCase();
    $("setsBox").classList.toggle("hide", false);
    const sl = $("setLine");
    if (r.set) {
      sl.classList.remove("hide");
      const done = v.log.map(x => x.g[left] + "-" + x.g[1 - left] + (x.tb ? "(" + Math.min(x.tb[0], x.tb[1]) + ")" : "")).join("  ");
      fill(sl, [h("em", { text: t("w_set").toUpperCase() }), v.sets[left] + " - " + v.sets[1 - left] + (done ? "   " + done : "")]);
    } else sl.classList.add("hide");
    /* ひとこと(デュース・ゲームポイント・マッチポイント) */
    const nx = v.over < 0 && v.win < 0 ? C.next(r, S.m.ev) : ["", ""];
    let hot = "", cls = "";
    if (nx[0] === "match" || nx[1] === "match") { hot = t("mp"); cls = "mp"; }
    else if (nx[0] || nx[1]) hot = t(r.word === "set" ? "gp_set" : "gp_game");
    else if (v.deuce && r.lead > 1) hot = t("deuce");
    const hotEl = $("hot"), key = hot + "|" + cls;
    if (hotEl.getAttribute("data-k") !== key) { hotEl.setAttribute("data-k", key); fill(hotEl, hot ? h("span", { class: cls, text: hot }) : []); }
    /* 下の帯 */
    $("bUndo").disabled = !S.m.ev.length;
    $("bSwap").disabled = v.win >= 0;
    $("mark").textContent = S.set.mark ? t("app") : "";
    /* 終わりの帯 */
    const want = v.over >= 0 || v.win >= 0;
    if (want) {
      const w = v.win >= 0 ? v.win : v.over, sc = v.win >= 0 ? (r.set ? v.sets : v.games) : (r.unit === "game" ? v.pts : v.games);
      /* 幅の狭い帯(縦の iPhone)は、字を短くする: 1 行目 = 取った側の名前・2 行目 =「9 - 11  第 2 ゲーム」・ボタンは「次へ」。広い帯は、文で言う */
      const narrow = root.innerWidth - INS.l - INS.r - 16 < 520, done = v.win >= 0 || v.fin, score = sc[left] + " - " + sc[1 - left];
      const head = done ? t("end_match", FS.name(w)) : t(r.word === "set" ? "end_set" : "end_game", FS.name(w), v.no);
      $("bnText").querySelector("b").textContent = narrow && !done ? FS.name(w) : head;
      $("bnText").querySelector("i").textContent = narrow && !done ? score + "  " + t(r.word === "set" ? "no_set" : "no_game", v.no) : score;      /* 点を先に(幅が足りなくて切れる時に、点が残る) */
      const go = $("bnGo"), label = done ? t("to_result") : t(r.word === "set" ? "next_set" : "next_game");
      go.textContent = narrow ? t(done ? "to_result_s" : "next_s") : label;
      go.setAttribute("aria-label", label); $("bnText").setAttribute("aria-label", head + " " + score);
      go.appendChild(ico("go"));
    }
    if (want !== FS.bannerOn) { FS.bannerOn = want; FS.redrawn(); $("banner").classList.toggle("on", want); }
    shown = { left, over: v.over, win: v.win };
    FS.lastView = v;
  }
  FS.draw = draw; FS.layout = layout; FS.build = build;
  /** コートチェンジ: 左右の札が、横(縦の画面では上下)から滑って入れ替わる */
  function slide() {
    const a = dgEl[0].getBoundingClientRect(), b = dgEl[1].getBoundingClientRect();
    const dx = b.left - a.left, dy = b.top - a.top;
    const opt = { duration: 340, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" };
    for (const [els, sx, sy] of [[[dgEl[0], plEl[0], stEl[0]], dx, dy], [[dgEl[1], plEl[1], stEl[1]], -dx, -dy]]) {
      for (const el of els) { if (el.animate) el.animate([{ transform: "translate(" + (el === els[2] ? sx * 0.12 : sx) + "px," + (el === els[2] ? 0 : sy) + "px)" }, { transform: "none" }], opt); }
    }
  }

  /* ---- 盤: 出来事を足す ---- */
  function startClock() { if (!S.m.t0) S.m.t0 = FS.now(); }
  /** 出来事を 1 つ足す。何も変わらない物は足さない。返り = 足したか */
  function act(e, dir) {
    const r = FS.rule();
    if (!C.changes(r, S.m.ev, e)) return false;
    if (S.m.ev.length >= C.MAX_EVENTS) return false;
    const before = FS.lastView || C.view(r, S.m.ev);
    startClock();
    S.m.ev.push(e); S.m.redo = [];
    draw(dir || "fwd");
    const v = FS.lastView;
    /* ゲームが決まった・試合が決まった時の音と振動 */
    if (v.win >= 0 && before.win < 0) { FS.sfx("fin", 0.9); FS.hap("success"); }
    else if (v.over >= 0 && before.over < 0) { FS.sfx(v.fin ? "fin" : "end", 0.85); FS.hap("success"); }
    FS.save(); FS.say();
    return true;
  }
  FS.act = act;
  let flipTurn = 0;
  /** チーム tm に 1 点(side = 押した側。振動と音もここで) */
  FS.point = function (tm) {
    const v = FS.lastView || FS.view();
    if (v.win >= 0 || v.over >= 0) { locked(tm); return false; }
    FS.hap("rigid", 0.9); FS.sfx(flipTurn++ % 2 ? "flip2" : "flip1", 0.9);
    return act({ k: "p", t: tm }, "fwd");
  };
  /** チーム tm の点を 1 つ戻す */
  FS.minus = function (tm) {
    const ok = act({ k: "u", t: tm }, "back");
    if (ok) { FS.hap("soft", 0.9); FS.sfx("back", 0.8); }
    return ok;
  };
  function locked(tm) {
    const left = (FS.lastView || FS.view()).swapped ? 1 : 0, box = dgEl[tm === left ? 0 : 1];
    box.classList.remove("nudge"); void box.offsetWidth; box.classList.add("nudge");
    FS.hap("error");
    if (FS.once("lockToast", 2600)) FS.toast(t("toast_locked"));
  }
  FS.undo = function () {
    if (!S.m.ev.length) { FS.toast(t("toast_none")); return false; }
    const e = S.m.ev.pop(); S.m.redo.push(e); if (S.m.redo.length > 200) S.m.redo.shift();
    FS.hap("soft", 0.9); FS.sfx("back", 0.8);
    draw("back"); FS.save(); FS.say();
    return true;
  };
  FS.redo = function () {
    if (!S.m.redo.length) return false;
    S.m.ev.push(S.m.redo.pop());
    FS.hap("light"); draw("fwd"); FS.save(); FS.say();
    return true;
  };
  FS.swap = function () { if ((FS.lastView || FS.view()).win >= 0) return false; FS.hap("medium"); const ok = act({ k: "w" }, "none"); return ok; };
  /** 次のゲーム(セット)へ。試合が決まっていたら、結果へ */
  FS.next = function () {
    const v = FS.lastView || FS.view();
    if (v.win >= 0) { if (FS.ui) FS.ui.result(); return; }
    if (v.over < 0) return;
    const fin = v.fin;
    FS.hap("medium");
    act({ k: "n" }, "fwd");
    if (fin) { S.stat.done++; S.stat.ripe = FS.now(); FS.save(); if (FS.ui) FS.ui.result(); }
  };
  /** いまの試合を記録に残して、0 対 0 から始める(数えていない試合は、残さない) */
  FS.archive = function () {
    const r = FS.rule();
    if (!C.touched(r, S.m.ev)) return false;
    const res = C.result(r, S.m.ev);
    S.log.unshift({ id: S.m.id, t: FS.now(), sport: r.id, word: r.word, form: FS.formText(S.m.sport, S.m.opt), names: [FS.name(0), FS.name(1)], cols: [FS.colId(0), FS.colId(1)],
      score: res.score, parts: res.parts, w: res.w, done: res.done, free: res.free, min: S.m.t0 ? Math.max(1, Math.round((FS.now() - S.m.t0) / 60000)) : 0, title: FS.owned ? S.m.title : "" });
    if (S.log.length > C.MAX_LOG) S.log.length = C.MAX_LOG;
    return true;
  };
  FS.newMatch = function (sport, opt) {
    const kept = FS.archive();
    S.stat.seq = Math.max(S.stat.seq, S.m.id) + 1;
    S.m.id = S.stat.seq; S.m.ev = []; S.m.redo = []; S.m.t0 = 0;
    if (sport && C.SPORTS[sport]) { S.m.sport = sport; S.m.opt = cleanOpt(sport, opt); }
    FS.redrawn(); layout(); FS.save(true);
    return kept;
  };

  /* ---- 盤: 指 ----
     札の所を押す = 1 点。札を上へめくる = 1 点。下へめくる = 1 点戻す。めくる時は、札が指に付いて動く。 */
  let drag = null;
  function cancelDrag() {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.flaps) for (const x of d.flaps) { if (d.mode === "up") { const s = x.slot, old = x.old; x.f.to(0, 120, easeOut, () => { setFace(s, old); }); } else x.f.to(UP, 120, easeIn); }
  }
  FS.cancelDrag = cancelDrag;
  function sideTeam(side) { const left = (FS.lastView || FS.view()).swapped ? 1 : 0; return side === 0 ? left : 1 - left; }
  function beginDrag(d, mode) {
    const r = FS.rule(), tm = sideTeam(d.side), v = FS.lastView || FS.view();
    d.mode = mode; d.flaps = [];
    if (v.win >= 0 || (mode === "up" && v.over >= 0)) { d.dead = true; return; }
    const e = mode === "up" ? { k: "p", t: tm } : { k: "u", t: tm };
    if (!C.changes(r, S.m.ev, e)) { d.dead = true; return; }
    const nv = C.view(r, S.m.ev.concat([e]));
    /* 左右が入れ替わる・けた数が変わる・ゲームが動く時は、指に付けずに、離した時にふつうの動きで */
    if (nv.swapped !== v.swapped || digitsNeeded(nv) !== L.nd || nv.games[0] !== v.games[0] || nv.games[1] !== v.games[1]) { d.plain = true; return; }
    const cs = chars(nv.labels[tm], r);
    for (let i = 0; i < L.nd; i++) {
      const s = slots[d.side][i];
      settleSlot(s);
      if (s.ch === cs[i]) continue;
      if (mode === "up") { const old = s.ch; setFace(s, cs[i]); d.flaps.push({ slot: s, f: Flap(s, old, 0), old, ch: cs[i] }); }
      else d.flaps.push({ slot: s, f: Flap(s, cs[i], UP), old: s.ch, ch: cs[i] });
    }
  }
  function moveDrag(d, dy) {
    if (d.dead || d.plain || !d.flaps) return;
    const a = d.mode === "up" ? clamp(-dy / (L.ch * 0.8) * UP, 0, UP - 0.5) : clamp(UP - dy / (L.ch * 0.8) * UP, 0.5, UP);
    d.a = a;
    for (const x of d.flaps) x.f.set(a);
  }
  function endDrag(d, dy, fast) {
    const tm = sideTeam(d.side);
    if (d.dead) { if (d.mode === "up") locked(tm); return; }
    const far = Math.abs(dy) > L.ch * 0.22 || (fast && Math.abs(dy) > 24);
    if (d.plain) { if (far) { if (d.mode === "up") FS.point(tm); else FS.minus(tm); } return; }
    if (!far) {
      /* 戻す: 札を元の所へ */
      for (const x of d.flaps) { if (d.mode === "up") { const s = x.slot, old = x.old; x.f.to(0, 150, easeOut, () => setFace(s, old)); } else x.f.to(UP, 150, easeIn); }
      return;
    }
    /* 決める: 列に足して、札は今の角度から最後まで */
    const e = d.mode === "up" ? { k: "p", t: tm } : { k: "u", t: tm };
    startClock();
    const before = FS.lastView;
    S.m.ev.push(e); S.m.redo = [];
    for (const x of d.flaps) {
      if (d.mode === "up") x.f.to(UP, FWD_MS, easeIn);
      else { const s = x.slot, ch = x.ch; s.ch = ch; x.f.to(0, BACK_MS, easeOut, () => { s.face.innerHTML = faceSVG(ch, s.w, s.h); }); }
    }
    if (d.mode === "up") { FS.hap("rigid", 0.9); FS.sfx(flipTurn++ % 2 ? "flip2" : "flip1", 0.9); } else { FS.hap("soft", 0.9); FS.sfx("back", 0.8); }
    drawRest();
    const v = FS.lastView;
    if (v.over >= 0 && before && before.over < 0) { FS.sfx(v.fin ? "fin" : "end", 0.85); FS.hap("success"); }
    FS.save(); FS.say();
  }
  /** 指でめくった後: 札はもう動いているので、ほかの物(サーブ・ひとこと・帯)だけ描き直す。札の字が、数え直した字と違っていたら、ふつうに描く */
  function drawRest() {
    const r = FS.rule(), v = FS.view(), left = v.swapped ? 1 : 0;
    for (let side = 0; side < 2; side++) { const cs = chars(v.labels[side === 0 ? left : 1 - left], r); for (let i = 0; i < L.nd; i++) if (slots[side][i].ch !== cs[i]) { draw("fwd"); return; } }
    quiet = true;
    try { draw("none"); } finally { quiet = false; }
  }

  for (let side = 0; side < 2; side++) {
    const box = dgEl[side];
    box.addEventListener("pointerdown", e => {
      if (!e.isPrimary || drag || FS.sheetOn) return;
      drag = { side, id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), mode: "", trusted: e.isTrusted, ev: e };
      try { box.setPointerCapture(e.pointerId); } catch (err) { /* つかめない時は、そのまま */ }
    });
    box.addEventListener("pointermove", e => {
      const d = drag; if (!d || e.pointerId !== d.id) return;
      const dy = e.clientY - d.y0, dx = e.clientX - d.x0;
      if (!d.mode) {
        if (Math.abs(dy) < 12 || Math.abs(dy) < Math.abs(dx) * 1.2) return;
        beginDrag(d, dy < 0 ? "up" : "down");
      }
      moveDrag(d, dy);
    });
    const up = e => {
      const d = drag; if (!d || e.pointerId !== d.id) return;
      drag = null;
      try { box.releasePointerCapture(e.pointerId); } catch (err) { /* もう離れている */ }
      const dy = e.clientY - d.y0, dt = performance.now() - d.t0;
      if (e.type === "pointercancel") { drag = d; cancelDrag(); return; }
      if (d.mode) { endDrag(d, dy, dt < 320); return; }
      if (Math.hypot(e.clientX - d.x0, dy) > 14 || dt > 900) return;
      if (FS.echo(e)) return;
      FS.point(sideTeam(side));
    };
    box.addEventListener("pointerup", up);
    box.addEventListener("pointercancel", up);
    /* 取ったゲームの小さい札: フリーの時だけ、押すと 1 つ増える */
    stEl[side].addEventListener("click", () => { const r = FS.rule(); if (r.pt || r.set) return; FS.hap("rigid", 0.8); FS.sfx("flip1", 0.7); act({ k: "g", t: sideTeam(side), d: 1 }, "fwd"); });
    plEl[side].querySelector(".nb").addEventListener("click", () => { FS.tap(); if (FS.ui) FS.ui.team(sideTeam(side)); });
    plEl[side].querySelector(".srv").addEventListener("click", () => { FS.hap("medium"); act({ k: "v" }, "none"); });
  }
  $("mid").addEventListener("click", () => { FS.tap(); if (FS.ui) FS.ui.sport(); });
  $("bUndo").addEventListener("click", () => { FS.undo(); });
  $("bSwap").addEventListener("click", () => { if (FS.swap()) FS.toast(t("toast_swap")); });
  $("bMenu").addEventListener("click", () => { FS.tap(); if (FS.ui) FS.ui.menu(); });
  $("bnUndo").addEventListener("click", () => { FS.undo(); });
  $("bnGo").addEventListener("click", () => { FS.next(); });
  $("bnMenu").addEventListener("click", () => { FS.tap(); if (FS.ui) FS.ui.menu(); });
  $("bnMenu").setAttribute("aria-label", t("menu"));
  $("bUndo").querySelector("span").textContent = t("undo"); $("bSwap").querySelector("span").textContent = t("swap"); $("bMenu").querySelector("span").textContent = t("menu");
  $("bUndo").setAttribute("aria-label", t("undo")); $("bSwap").setAttribute("aria-label", t("swap")); $("bMenu").setAttribute("aria-label", t("menu")); $("bnUndo").setAttribute("aria-label", t("undo"));

  /* ---- 評価のお願い ----
     試合を 2 回終えた人にだけ・静かな時にだけ(アプリへ戻って来た時か、結果の面を閉じて 4 秒 触っていない時)・同じ人に 2 回まで・間は 120 日。
     出すかどうかは iPhone が決める(TestFlight の版では出ない)。殻は、画面をよそへ映している間は頼まない。 */
  let askT = 0;
  function askOk() { const now = FS.now(); return S.stat.done >= 2 && S.stat.asked < 2 && S.stat.ripe > 0 && now - S.stat.ripe < 3 * 3600 * 1000 && (!S.stat.askedAt || now - S.stat.askedAt > 120 * 86400 * 1000) && !FS.sheetOn && !FS.bannerOn && FS.front; }
  function askLater() {
    clearTimeout(askT);
    if (!askOk()) return;
    const mark = FS.touched || 0;
    askT = setTimeout(() => { if (askOk() && (FS.touched || 0) === mark) { FS.asking = true; post({ k: "review" }); } }, 4000);
  }
  FS.askLater = askLater;
  FS.asked = function (did) { FS.asking = false; if (!did) return; S.stat.asked++; S.stat.askedAt = FS.now(); S.stat.ripe = 0; FS.save(true); };

  /* ---- 最初の案内 ---- */
  function hint(force) {
    if (S.stat.hint && !force) return;
    const box = $("hint").querySelector(".box");
    const ln = (ic, tx) => h("div", { class: "ln" }, ico(ic), tx);
    fill(box, [ln("tap", t("hint_tap")), ln("flip", t("hint_flip")), ln("mSport", t("hint_sport")), FS.btn("pill o", t("hint_ok"), () => { S.stat.hint = true; FS.redrawn(); $("hint").classList.remove("on"); FS.save(true); })]);
    $("hint").classList.add("on");
  }
  FS.showHint = () => hint(true);

  /* ---- 札の紙の目(小さな絵を 1 枚作って、札の地に敷く) ---- */
  function grain() {
    try {
      const n = 96, c = document.createElement("canvas"); c.width = c.height = n;
      const g = c.getContext("2d"), img = g.createImageData(n, n);
      let seed = 20261231;
      const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
      for (let i = 0; i < n * n; i++) { const dark = rnd() < 0.5, a = Math.floor(rnd() * rnd() * 26); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = dark ? 0 : 255; img.data[i * 4 + 3] = a; }
      g.putImageData(img, 0, 0);
      document.documentElement.style.setProperty("--grain", "url(" + c.toDataURL("image/png") + ")");
    } catch (e) { /* 描けない時は、目なしで */ }
  }

  /* ---- 始める ---- */
  FS.still = Q.get("still") === "1";      /* PC の確かめ: めくる動きなしで、すぐ替える */
  let rsT = 0;
  root.addEventListener("resize", () => { clearTimeout(rsT); rsT = setTimeout(layout, 60); });
  root.addEventListener("orientationchange", () => { clearTimeout(rsT); rsT = setTimeout(layout, 120); });
  root.addEventListener("error", e => { FS.err = (FS.err ? FS.err + " | " : "") + (e.message || "error"); });
  root.addEventListener("pagehide", () => FS.save(true));
  document.addEventListener("visibilitychange", () => { if (document.hidden) FS.save(true); });
  /* ページそのものは送れない。何かの拍子に送られていたら戻す */
  root.addEventListener("scroll", () => { if (root.scrollY || root.scrollX) root.scrollTo(0, 0); }, { passive: true });
  FS.start = function () {
    grain();
    FS.booted = true;
    layout();
    FS.tellLoud(); FS.tellVoice();
    post({ k: "store" });
    const fonts = document.fonts;
    if (fonts && fonts.ready) fonts.ready.then(() => { build(); FS.fontsReady = true; });
    else FS.fontsReady = true;
    if (!Q.get("demo") && !BOOT.demo) hint();
    const demo = Q.get("demo") || BOOT.demo;
    /* 場面(確かめ・店の絵・シミュレータ)は、字体が読めた後に作る(先に作ると、字体が読めた時の作り直しで、めくりかけの札が消える) */
    if (demo) { const sc = document.createElement("script"); sc.src = "scenes.js"; sc.onload = () => { const go = () => { if (!FS.scene) return; if (FS.fontsReady) FS.scene(demo); else setTimeout(go, 60); }; go(); }; document.body.appendChild(sc); }
  };
})(window);
