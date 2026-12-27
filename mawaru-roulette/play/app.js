/* まわるルーレット(app16)= 画面の土台。記録・言葉・殻との口・音と振動・回す流れ・指で回す・当たった項目・出た順・毎コマ。
   画面は 2 枚に分けてある: app.js(ここ = いつも見えている 1 画面)/ ui.js(メニューと、そこから開く面)。
   殻との口 = 読み込みの頭に window.MR_BOOT = { state, ver, lang }
     ページ → 殻(webkit.messageHandlers.mr):
       { k: "h", n, i }(振動)・{ k: "s", n, v }(音。v = 設定の音量 × その音)・{ k: "say", t, lang, v }(読み上げ)・{ k: "hush" }・{ k: "loud", on }(マナーモードでも鳴らすか)
       { k: "save", s }・{ k: "store" }・{ k: "buy" }・{ k: "restore" }・{ k: "open", u }・{ k: "share", t }(字かリンクを、共有の面へ)・{ k: "review", why }(評価のお願い)
     殻 → ページ: MR.insets(上, 下, 左, 右)・MR.active(前に出ているか)・MR.store({ owned, price, busy, note })・MR.asked(評価をお願いしたか)・MR.incoming(届いたルーレットの字)
   ブラウザで開いた時(殻なし = Web 版)= 記録は localStorage・購入は無い(フル版の面は、アプリへの案内になる)・?w=字 で、届いたルーレットを開く。
   PC で確かめる時 = ?native=1 でアプリと同じ面(購入・復元)・?own=1 でフル版・?lang=en・?st=59&sb=34&sl=0&sr=0(画面の端の使えない幅)・?fresh=1(記録なし)・?skew=ミリ秒(時計を進める = 評価のお願いの確かめ用) */
(function (root) {
  "use strict";
  const C = root.MR_CORE, V = root.MR_VIEW, WORDS = root.MR_WORDS;
  const BOOT = root.MR_BOOT || {}, Q = new URLSearchParams(location.search);
  const MR = root.MR = { C, V, Q, sent: [], phase: "idle" };
  const $ = MR.$ = id => document.getElementById(id);
  const shell = root.webkit && root.webkit.messageHandlers && root.webkit.messageHandlers.mr;
  const TAU = Math.PI * 2, AUTOS = [0, 3, 5, 10];
  MR.native = !!shell || Q.get("native") === "1";      // アプリの中か(PC で確かめる時は ?native=1 = アプリと同じ面を出す)
  MR.SITE = "https://tekitooosan.github.io/mawaru-roulette/";
  MR.STORE = "https://apps.apple.com/app/id6846949896";

  /* ---- 言葉 ---- */
  MR.lang = function () { const l = Q.get("lang") || BOOT.lang || (navigator.language || "en"); return String(l).slice(0, 2) === "ja" ? "ja" : "en"; };
  const t = MR.t = function (key) { let s = WORDS[MR.lang()][key]; if (s == null) s = WORDS.ja[key] || key; for (let i = 1; i < arguments.length; i++) s = s.split("{" + (i - 1) + "}").join(arguments[i]); return s; };

  /* ---- 記録 ---- */
  const FRESH = () => ({ v: 1, set: { vol: 0.8, voice: false, voiceVol: 1, loud: false, speed: "normal", big: true, auto: 0, hap: true }, wheels: [], cur: "", stat: { spins: 0, asked: 0, askedAt: 0, ripe: false, ripeAt: 0, mark: 0 } });
  const unit = (v, d) => (typeof v === "number" && v >= 0 && v <= 1 ? v : d);
  MR.starter = () => C.newWheel({ name: t("defName"), items: t("defItems").split("|").map(x => ({ t: x })) });
  function load() {
    let s = null;
    try { const raw = shell ? BOOT.state : (Q.get("fresh") ? "" : localStorage.getItem("mr.state")); if (raw) s = JSON.parse(raw); } catch (e) { s = null; }
    const f = FRESH();
    if (s && typeof s === "object" && s.v === 1) {
      const a = s.set && typeof s.set === "object" ? s.set : {};
      f.set.vol = unit(a.vol, 0.8); f.set.voiceVol = unit(a.voiceVol, 1);
      f.set.voice = a.voice === true; f.set.loud = a.loud === true; f.set.hap = a.hap !== false; f.set.big = a.big !== false;
      f.set.speed = C.MODES[a.speed] ? a.speed : "normal"; f.set.auto = AUTOS.indexOf(a.auto) >= 0 ? a.auto : 0;
      const seen = {};
      for (const raw of Array.isArray(s.wheels) ? s.wheels : []) { if (f.wheels.length >= C.MAX_WHEELS) break; const w = C.restoreWheel(raw); if (w && !seen[w.id]) { seen[w.id] = 1; f.wheels.push(w); } }
      if (typeof s.cur === "string" && seen[s.cur]) f.cur = s.cur;
      const st = s.stat && typeof s.stat === "object" ? s.stat : {};
      for (const k of ["spins", "asked", "askedAt", "ripeAt", "mark"]) if (typeof st[k] === "number" && isFinite(st[k]) && st[k] >= 0) f.stat[k] = Math.floor(st[k]);
      f.stat.ripe = st.ripe === true;
    }
    if (!f.wheels.length) f.wheels.push(MR.starter());
    if (!f.cur) f.cur = f.wheels[0].id;
    return f;
  }
  const S = MR.S = load();
  MR.save = function () {
    let text = "";
    try { text = JSON.stringify(S); } catch (e) { return; }
    if (shell) post({ k: "save", s: text }); else { try { localStorage.setItem("mr.state", text); } catch (e) { /* 入らない時は、あきらめる */ } }
  };
  MR.owned = Q.get("own") === "1";
  MR.shop = { owned: MR.owned, price: "", busy: false, note: "" };
  /** いま出ているルーレット */
  MR.wheel = function () { for (const w of S.wheels) if (w.id === S.cur) return w; S.cur = S.wheels[0].id; return S.wheels[0]; };
  /** 項目とルーレットの数の上限(無料 / フル版) */
  MR.capItems = () => (MR.owned ? C.MAX_ITEMS : C.FREE_ITEMS);
  MR.capWheels = () => (MR.owned ? C.MAX_WHEELS : C.FREE_WHEELS);

  /* ---- DOM ---- */
  /** h("div", { class: "x", onclick: fn, html: "…" }, 子…) */
  const h = MR.h = function (tag, attrs) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) { const v = attrs[k]; if (v == null || v === false) continue; if (k === "class") e.className = v; else if (k === "html") e.innerHTML = v; else if (k === "text") e.textContent = v; else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v); else if (k === "style") e.style.cssText = v; else if (k === "value") e.value = v; else e.setAttribute(k, v === true ? "" : v); }
    for (let i = 2; i < arguments.length; i++) { const c = arguments[i]; if (c == null || c === false) continue; if (Array.isArray(c)) c.forEach(x => x != null && x !== false && e.appendChild(typeof x === "string" ? document.createTextNode(x) : x)); else e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c); }
    return e;
  };
  /* ---- double-tap guard (same idea as slots/app14; notes in English so that a font check never counts them as on-screen text) ----
     Right after the screen changes under the finger (MR.set, MR.closeSheet, the full-screen result going up or away, the big button turning into STOP AUTO),
     drop a tap that lands on the same spot as the tap before it (within 28 pt) less than 0.3 s after the change; while taps keep coming, for 0.9 s at most.
     The 0.3 s runs from the end of the handler that changed the screen (or from the second frame after it, when that frame is slow), and a tap is timed by
     when the finger went down, not by when a busy page got round to it. Repeated taps with no screen change in between pass as before. Trusted taps only.
     A new screen change must call MR.redrawn() (or go through MR.set). */
  let redraws = 0, chT = -1e9, tapT0 = -1e9, tapX = 0, tapY = 0, tapSeen = 0, downT = -1e9;
  MR.redrawn = function () {
    const g = ++redraws; chT = performance.now();
    requestAnimationFrame(() => requestAnimationFrame(() => { if (g === redraws) chT = Math.max(chT, performance.now()); }));
  };
  document.addEventListener("pointerdown", e => { if (e.isTrusted) downT = e.timeStamp; }, { capture: true, passive: true });
  document.addEventListener("click", e => {
    if (!e.isTrusted) return;
    /* A sheet that is sliding away stays under the finger for 0.26 s. Its controls belong to a screen that is gone (their handlers read a draft that no longer exists): drop the tap. */
    if (!MR.sheetOn && e.target && e.target.closest && e.target.closest("#sheet")) { e.stopPropagation(); e.preventDefault(); return; }
    const now = performance.now(), tt = now - downT >= 0 && now - downT < 2000 ? downT : now;
    if (redraws !== tapSeen && tt - chT < 300 && tt - tapT0 < 900 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 28) { chT = Math.max(chT, tt); e.stopPropagation(); e.preventDefault(); return; }
    tapT0 = tt; tapX = e.clientX; tapY = e.clientY; tapSeen = redraws;
  }, true);
  document.addEventListener("click", e => { if (e.isTrusted && redraws !== tapSeen) chT = tapT0 = performance.now(); });
  MR.set = function (el, kids) { MR.redrawn(); el.textContent = ""; (Array.isArray(kids) ? kids : [kids]).forEach(c => c != null && c !== false && el.appendChild(typeof c === "string" ? document.createTextNode(c) : c)); };
  const ICONS = {
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.6"/><path d="M12 3.4v17.2M4.6 7.7l14.8 8.6M19.4 7.7L4.6 16.3"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1-4.6L16.2 4.2a1.9 1.9 0 0 1 2.7 0l.9.9a1.9 1.9 0 0 1 0 2.7L8.6 19z"/><path d="M14.2 6.2l3.6 3.6"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="5" width="18" height="2.6" rx="1.3"/><rect x="3" y="10.7" width="18" height="2.6" rx="1.3"/><rect x="3" y="16.4" width="18" height="2.6" rx="1.3"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5l-7 7 7 7"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="8.5" y="8.5" width="11" height="11" rx="2.4"/><path d="M15.5 8.5V6.6a2.1 2.1 0 0 0-2.1-2.1H6.6a2.1 2.1 0 0 0-2.1 2.1v6.8a2.1 2.1 0 0 0 2.1 2.1h1.9"/></svg>',
  };
  MR.icon = n => ICONS[n] || "";
  /** 押した時に 1 回だけ効くボタン(押した音と振動つき) */
  MR.btn = function (cls, kids, fn, off) {
    const b = h("button", { class: "btn " + cls, disabled: !!off }, kids);
    b.addEventListener("click", () => { if (b.disabled) return; MR.tap(); fn(b); });
    return b;
  };

  /* ---- 殻・音・振動 ---- */
  function post(m) { if (shell) { try { shell.postMessage(m); } catch (e) { /* 殻が居ない */ } } else { MR.sent.push(m); if (MR.sent.length > 600) MR.sent.splice(0, 300); if (m.k === "s") webSound(m.n, m.v); } }
  /* Web 版の音(殻が無い時)= 同じ .wav を、ブラウザの音の仕組みで鳴らす。最初に画面を触った時に用意する(ブラウザは、触る前には音を出させない) */
  let actx = null; const bufs = {};
  function webSound(name, v) {
    const b = actx && bufs[name]; if (!b) return;
    try { const src = actx.createBufferSource(), g = actx.createGain(); src.buffer = b; g.gain.value = Math.max(0, Math.min(1, v == null ? 1 : v)); src.connect(g); g.connect(actx.destination); src.start(); } catch (e) { /* 鳴らせない時は、黙る */ }
  }
  function webAudio() {
    if (actx || MR.native) return;
    const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
    try { actx = new AC(); } catch (e) { actx = null; return; }
    for (const n of ["tap", "start", "hit", "win", "pon", "clk_l1", "clk_l2", "clk_m1", "clk_m2", "clk_h1", "clk_h2"]) {
      fetch(n + ".wav").then(r => r.arrayBuffer()).then(a => actx.decodeAudioData(a, b => { bufs[n] = b; }, () => {})).catch(() => {});
    }
  }
  document.addEventListener("pointerdown", () => { webAudio(); if (actx && actx.state === "suspended") actx.resume().catch(() => {}); }, { capture: true, passive: true });
  MR.post = post;
  const lastBy = {}; let lastH = 0;
  /** 音。gap = 同じ名前を続けて鳴らさない間(ミリ秒) */
  MR.sfx = function (name, v, gap) {
    if (!(S.set.vol > 0)) return;
    const now = performance.now();
    if (gap && lastBy[name] && now - lastBy[name] < gap) return;
    lastBy[name] = now;
    post({ k: "s", n: name, v: Math.max(0.02, Math.min(1, (v == null ? 1 : v) * S.set.vol)) });
  };
  MR.hap = function (name, i) { if (!S.set.hap) return; const now = performance.now(); if (now - lastH < 28 && name !== "error" && name !== "success") return; lastH = now; post({ k: "h", n: name, i: i == null ? 1 : Math.max(0.1, Math.min(1, i)) }); };
  MR.tap = function () { MR.sfx("tap", 0.5, 40); MR.hap("light", 0.6); };
  /** 読み上げ(フル版で、入にしている時だけ) */
  MR.say = function (text, force) { if (!force && !(S.set.voice && MR.owned)) return; if (!(S.set.voiceVol > 0)) return; post({ k: "say", t: String(text), lang: MR.lang(), v: S.set.voiceVol }); };
  MR.tellLoud = function () { post({ k: "loud", on: !!S.set.loud }); };
  MR.insets = function (top, bottom, left, right) {
    const st = document.documentElement.style;
    st.setProperty("--st", (top || 0) + "px"); st.setProperty("--sb", (bottom || 0) + "px"); st.setProperty("--sl", (left || 0) + "px"); st.setProperty("--sr", (right || 0) + "px");
    MR.fit();
  };
  MR.active = function (on) {
    MR.front = !!on;
    if (!on) { if (!leftWall) leftWall = wall(); MR.save(); if (autoOn) { autoOn = false; goLabel(); } dropGrab(); return; }
    const away = leftWall ? wall() - leftWall : 0; leftWall = 0;
    if (away >= ASK.away) back = true;
    stirWall = wall(); stirT = performance.now();
    last = performance.now();
  };
  MR.store = function (info) {
    if (!info) return;
    MR.shop = { owned: !!info.owned, price: info.price || "", busy: !!info.busy, note: info.note || "" };
    const was = MR.owned; MR.owned = MR.shop.owned || Q.get("own") === "1";
    if (MR.onStore) MR.onStore(was !== MR.owned);
  };

  /* ---- 盤 ---- */
  let L = null, pos = 0, run = null, grab = null, acc = 0, clock = 0, waiters = [], autoOn = false, gen = 0;
  const until = cond => new Promise(res => waiters.push({ cond, res }));
  const sleep = sec => { const at = clock + sec; return until(() => clock >= at); };
  /** 盤を、いまのルーレットに合わせて作り直す */
  MR.setup = function () {
    gen++; waiters = []; run = null; dropGrab(); winOff(true);
    const w = MR.wheel();
    L = MR.L = C.layout(w); pos = w.x;
    V.setWheel(L, w.items); V.pose(pos, 0, 0);
    acc = 0; MR.phase = "idle"; autoOn = false;
    header(); board(); hero(lastItem(w), false); goLabel(); MR.fit();
  };
  const lastItem = w => (w.hist.length ? C.itemOf(w, w.hist[w.hist.length - 1]) : null);
  MR.pos = () => pos;

  /* ---- まわす ---- */
  function goLabel() {
    const b = $("go"), ph = MR.phase;
    b.textContent = autoOn ? t("autoStop") : ph === "idle" || ph === "grab" ? t("go") : t("wait");
    b.classList.toggle("stop", autoOn); b.classList.toggle("wait", !autoOn && ph !== "idle" && ph !== "grab");
    b.style.fontSize = autoOn ? "clamp(17px, 4.6vmin, 30px)" : "";
  }
  /** 大きなボタン = 回す(自動の間は、自動を止める) */
  MR.go = async function () {
    if (MR.sheetOn) return;
    if (autoOn) { autoOn = false; MR.redrawn(); goLabel(); return; }
    if (MR.phase !== "idle") return;
    const autoSec = MR.owned ? S.set.auto : 0;
    if (autoSec > 0 && C.active(MR.wheel()).length) { autoOn = true; MR.redrawn(); }
    const my = gen;
    for (;;) {
      const did = await MR.spin(0, -1);
      if (my !== gen || !autoOn) break;
      if (!did || !C.active(MR.wheel()).length) { autoOn = false; goLabel(); break; }
      await sleep(autoSec);
      if (my !== gen || !autoOn) break;
    }
  };
  /** 1 回まわす。speed = 指ではじいた強さ(周/秒。0 なら、決まった強さ)・dir = 向き(+1 = 反時計回り・−1 = 時計回り)。回したら true */
  MR.spin = async function (speed, dir) {
    if (MR.phase !== "idle") return false;
    const w = MR.wheel(), my = gen;
    if (!w.items.length) { autoOn = false; goLabel(); if (MR.ui) MR.ui.edit(w); return false; }
    if (!C.active(w).length) { autoOn = false; goLabel(); if (MR.ui) MR.ui.done(); return false; }
    winOff(true); heroAway(); stir();
    w.x = pos;
    const pl = C.plan(w, S.set.speed, speed, dir);
    if (!pl) return false;
    const x0 = pos, it = C.commit(w, pl), nth = w.n;
    S.stat.spins++; ripen(); MR.save();      // どれに止まるかは、回す前に決めて保存する(途中で閉じても、その結果は残る)
    MR.phase = "spin"; goLabel();
    run = { W: pl.W, L: pl.L, s: C.start(x0, pl.v), cnt: C.pegCount(pl.L, x0), kn: 0, forced: !!pl.forced, x1: pl.x1 };
    acc = 0; MR.sfx("start", 0.8); MR.hap("medium", 0.9);
    await until(() => my !== gen || !run || run.s.done);
    if (my !== gen) return false;
    pos = run.s.x; run = null;
    V.pose(pos, 0, 0); V.flash(pl.a);
    MR.phase = "show";
    reveal(w, it, nth);
    if (S.set.big) { winOn(w, it, nth); await until(() => my !== gen || !$("win").classList.contains("on")); } else await sleep(0.5);
    if (my !== gen) return false;
    if (w.drop) { L = MR.L = C.layout(w); pos = w.x; V.setWheel(L, w.items); V.pose(pos, 0, 0); } else pos = w.x;
    MR.phase = "idle"; header(); goLabel();
    return true;
  };
  function reveal(w, it, nth) {
    hero(it, true); board(); stir();
    MR.sfx(S.set.big ? "win" : "hit", 1); MR.hap("success");
    const my = gen; setTimeout(() => { if (my === gen) MR.say(it.t); }, S.set.big ? 900 : 350);      // 読み上げは、合図の音の頭が鳴り終わってから
  }

  /* ---- 指で盤を回す ---- */
  function dropGrab() { if (!grab) return; grab = null; if (MR.phase === "grab") MR.phase = "idle"; V.pose(pos, 0, 0); goLabel(); }
  function grabStart(e) {
    if (MR.phase !== "idle" || MR.sheetOn || autoOn || grab || !L || !L.n) return;
    const d = V.disc(), dx = e.clientX - d.x, dy = e.clientY - d.y, rr = Math.hypot(dx, dy);
    if (rr > d.r * 1.08 || rr < d.r * 0.1) return;
    grab = { id: e.pointerId, a: Math.atan2(dy, dx), cx: d.x, cy: d.y, W: C.phys(L, S.set.speed), s: C.start(pos, 0), trail: [[e.timeStamp, pos]], moved: 0 };
    try { $("stage").setPointerCapture(e.pointerId); } catch (err) { /* つかめなくても、動きは追える */ }
    MR.phase = "grab"; winOff(true); stir();
  }
  function grabMove(e) {
    if (!grab || e.pointerId !== grab.id) return;
    const a = Math.atan2(e.clientY - grab.cy, e.clientX - grab.cx);
    let da = a - grab.a; if (da > Math.PI) da -= TAU; else if (da < -Math.PI) da += TAU;
    grab.a = a; grab.moved += Math.abs(da);
    const before = grab.s.ticks;
    C.follow(grab.s, grab.W, grab.s.x - da / TAU);      // 画面の角度は時計回りが正・盤の位置は反時計回りが正
    pos = grab.s.x;
    if (grab.s.ticks !== before) { MR.sfx("clk_h" + (1 + (grab.s.ticks & 1)), 0.6, 26); MR.hap("light", 0.5); }
    grab.trail.push([e.timeStamp, pos]); while (grab.trail.length > 2 && e.timeStamp - grab.trail[0][0] > 110) grab.trail.shift();
    V.pose(pos, grab.s.d, 0);
  }
  function grabEnd(e) {
    if (!grab || e.pointerId !== grab.id) return;
    const g = grab, tr = g.trail, a = tr[0], b = tr[tr.length - 1], dt = (b[0] - a[0]) / 1000;
    const v = dt > 0.012 ? (b[1] - a[1]) / dt : 0;
    grab = null; MR.phase = "idle";
    if (e.type !== "pointercancel" && Math.abs(v) >= 0.7) { MR.spin(Math.abs(v), v > 0 ? 1 : -1); return; }
    /* はじかなかった時 = 釘の間へ落ち着かせる(結果は出さない) */
    const my = gen;
    MR.phase = "settle";
    run = { W: g.W, L: L, s: C.start(pos, Math.max(-0.6, Math.min(0.6, v))), cnt: C.pegCount(L, pos), kn: 0, settle: true };
    run.s.side = g.s.side; run.s.peg = g.s.peg;
    until(() => my !== gen || !run || run.s.done).then(() => {
      if (my !== gen) return;
      pos = C.frac(run.s.x); run = null;
      const w = MR.wheel(); w.x = pos; V.pose(pos, 0, 0); MR.phase = "idle"; goLabel(); MR.save();
    });
  }

  /* ---- 当たった項目(大きく) ---- */
  function hero(it, pop) {
    const w = MR.wheel(), chip = $("chip"), main = $("heroMain"), sub = $("heroSub");
    $("hero").classList.remove("away");
    if (!it) {
      chip.className = "none"; chip.style.removeProperty("--wc");
      main.className = "hint"; main.textContent = t(w.items.length ? "hint" : "hintNone"); sub.innerHTML = "";
      return;
    }
    chip.className = ""; chip.style.setProperty("--wc", C.COLORS[it.c]);
    main.className = C.textUnits(it.t) > 18 ? "long" : ""; main.textContent = it.t;      /* 全角で 9 字ぶんより長い名前は、小さい字で 2 行まで */
    sub.innerHTML = t("nth", w.n) + (w.drop ? " ・ " + t("left", C.active(w).length) : "");
    if (pop && chip.animate) {
      chip.animate([{ transform: "scale(0.3)", opacity: 0.4 }, { transform: "scale(1.12)", opacity: 1, offset: 0.7 }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" });
      $("heroSide").animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "ease-out" });
    }
  }
  /** 次を回し始めた時 = 前の結果を薄くする(止まった時に戻す) */
  function heroAway() { $("hero").classList.add("away"); }
  MR.hero = hero;

  /* ---- 題・出た順 ---- */
  function header() {
    const w = MR.wheel(), n = w.items.length, act = C.active(w).length;
    $("kind").textContent = w.drop && act !== n ? t("kLeft", act, n) : t("kItems", n);
    $("titleText").textContent = w.name || t("app");
  }
  MR.header = header;
  function board() {
    const w = MR.wheel(), el = $("board");
    el.textContent = "";
    if (!w.hist.length) { el.appendChild(h("div", { class: "empty", text: t("empty") })); return; }
    const base = w.n - w.hist.length, show = w.hist.slice(-10);
    for (let i = show.length - 1; i >= 0; i--) {
      const it = C.itemOf(w, show[i]); if (!it) continue;
      el.appendChild(h("div", { class: "chip" + (i === show.length - 1 ? " last" : "") }, h("b", { text: String(base + w.hist.length - show.length + i + 1) }), h("i", { style: "--bc:" + C.COLORS[it.c] }), h("span", { text: it.t })));
    }
  }
  MR.board = board;

  /* ---- 当たった項目を、画面いっぱいに ---- */
  let winT = 0, confRaf = 0;
  function winOn(w, it, nth) {
    const el = $("win");
    MR.redrawn();
    el.style.setProperty("--wc", C.COLORS[it.c]); el.style.setProperty("--wt", C.LIGHT[it.c] ? "#111111" : "#ffffff");
    $("winTag").textContent = w.drop ? t("winNth", nth) : t("winTag");
    $("winSub").textContent = w.drop ? t("left", C.active(w).length).replace(/<\/?b>/g, "") : "";
    bigText = it.t; fitBig();
    el.classList.add("on"); confetti(it.c);
    clearTimeout(winT); winT = setTimeout(() => winOff(), 2600);
  }
  /* ---- 大きな表示の字: 大きさと折り方 ----
     大きさは、その iPhone の字体で実際に測った幅から決める(字の数からは決めない = 字体で幅が違う。PC の字体は iPhone より細い)。
       まず 1 行(上限 30vmin)。長い名前は、2〜3 行に折った方が 1.4 倍より大きく書ける時だけ折る(1 行は全角 4.5 字ぶん以上)。
     折って良い所は、空白と文節の切れ目だけ(「全 / 員」と折らない)= 語に分ける iOS の部品(Intl.Segmenter)で分け、助詞などのひらがなは前の語に付ける。
     英語の長い 1 語は、入るまで小さくする。行の長さは、そろえる(最後の行に 1 字だけ残さない)。 */
  let bigText = "";
  /* 行の頭に来て良い語 = 字・数字・絵文字・開く括弧で始まる語。ひらがな・長音・小さいカナで始まる語(助詞・送りがな)は、前の語に付ける */
  let START = /^[A-Za-z0-9\u00c0-\u024f\u0370-\u052f\u30a0-\u30ff\u3400-\u9fff\uac00-\ud7af\uff10-\uff19\uff21-\uff5a\uff66-\uff9f(\uff08\[{\u300c\u300e\u3010"'#@$\u00a5+]/;
  try { START = new RegExp("^[\\p{L}\\p{N}\\p{Extended_Pictographic}(\\uff08\\[{\\u300c\\u300e\\u3010\\u3008\\u300a\\u201c\\u2018\"'#@$\\u00a5+]", "u"); } catch (e) { /* keep the plain one */ }
  const TAIL = /^[\u3041-\u309f\u30fc\u30a1\u30a3\u30a5\u30a7\u30a9\u30c3\u30e3\u30e5\u30e7]/;
  function phrases(big, text) {
    big.textContent = "";
    let toks = null;
    try { if (root.Intl && Intl.Segmenter) toks = Array.from(new Intl.Segmenter("ja", { granularity: "word" }).segment(text), x => x.segment); } catch (e) { toks = null; }
    if (!toks || !toks.length) { big.textContent = text; return; }
    /* 文節ごとに、折れない箱に入れる(箱の間でだけ折れる)。字そのものは変えない = 読み上げ・写しは、元の名前のまま */
    let cur = "";
    const flush = () => { if (!cur) return; const sp = document.createElement("span"); sp.style.whiteSpace = "nowrap"; sp.textContent = cur; big.appendChild(sp); big.appendChild(document.createElement("wbr")); cur = ""; };
    toks.forEach((tk, i) => {
      cur += tk;
      const next = toks[i + 1];
      const honor = next && (/^[\u304a\u3054\u5fa1][\u3400-\u9fff]/.test(next) || (/^[\u304a\u3054\u5fa1]$/.test(next) && toks[i + 2] && /^[\u3400-\u9fff]/.test(toks[i + 2])));      /* 「お菓子」「ご飯」の前では切って良い */
      if (!next || (!honor && (!START.test(next) || TAIL.test(next)))) return;
      if (/[(\uff08\[{\u300c\u300e\u3010\u3008\u300a\u201c\u2018"'#@$\u00a5]$/.test(cur)) return;                              /* 開く括弧の後ろでは切らない */
      if (/^[\u304a\u3054\u5fa1]$/.test(tk)) return;                                                              /* 「お」「ご」の後ろでは切らない(お米・ご飯) */
      if (/[0-9\uff10-\uff19]\s*$/.test(cur) && /^[\u3040-\u30ff\u3400-\u9fff]/.test(next)) return;      /* 数の後ろの助数詞の前では切らない(20 回・3 つ・1 番) */
      flush();
    });
    flush();
  }
  function fitBig() {
    const el = $("win"), big = $("winBig"), cs = getComputedStyle(el), LH = 1.12, vmin = Math.min(innerWidth, innerHeight) / 100;
    const W = Math.max(60, el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)), H = Math.max(60, (el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) * 0.6);
    phrases(big, bigText);
    big.style.maxWidth = ""; big.style.overflowWrap = "normal"; big.style.whiteSpace = "nowrap"; big.style.fontSize = "100px";
    const w100 = Math.max(1, big.scrollWidth), cap = Math.min(30 * vmin, H / LH);
    big.style.whiteSpace = "";
    let size = Math.min(cap, W / w100 * 98), lines = 1;
    const most = Math.max(1, Math.min(3, Math.floor(w100 / 450)));      /* 1 行は、全角 4.5 字ぶん以上 */
    for (let k = 2; k <= most; k++) { const sk = Math.min(cap, W * k / w100 * 86, H / (k * LH)); if (sk > size * (k === 2 ? 1.4 : 1.25)) { size = sk; lines = k; } else break; }      /* 折るのは、字がはっきり大きくなる時だけ */
    const over = () => big.scrollWidth > big.clientWidth + 1 || big.offsetHeight > lines * size * LH + 2;
    big.style.fontSize = size.toFixed(1) + "px";
    for (let i = 0; i < 24 && size > 4.5 * vmin && over(); i++) { size *= 0.95; big.style.fontSize = size.toFixed(1) + "px"; }
    if (big.scrollWidth > big.clientWidth + 1) { big.textContent = bigText; big.style.overflowWrap = ""; return; }      /* 下限まで小さくしても入らない時だけ、語の途中で折る(はみ出させない) */
    const full = big.offsetWidth, tall = big.offsetHeight;
    if (tall > size * LH * 1.5 && full > 40) {      /* 2 行以上 = 行の長さをそろえる(高さが変わらない、一番せまい幅) */
      let lo = full * 0.4, hi = full;
      for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; big.style.maxWidth = mid + "px"; if (big.offsetHeight > tall + 1 || big.scrollWidth > big.clientWidth + 1) lo = mid; else hi = mid; }
      big.style.maxWidth = Math.ceil(hi) + "px";
    }
  }
  function winOff(quiet) { clearTimeout(winT); const el = $("win"); if (el.classList.contains("on")) { if (!quiet) MR.redrawn(); el.classList.remove("on"); } }
  MR.winOff = winOff;
  function confetti(skip) {
    const cv = $("confetti"), Wd = innerWidth, Hd = innerHeight, k = Math.min(2, root.devicePixelRatio || 1);
    const cols = ["#ffffff", "#f4580b", "#ffc21a", "#111111", "#d6202a"].filter(c => c !== C.COLORS[skip]);
    cv.width = Wd * k; cv.height = Hd * k; cv.classList.remove("hide");
    const g = cv.getContext("2d"), ps = [];
    for (let i = 0; i < 120; i++) ps.push({ x: Math.random() * Wd, y: -20 - Math.random() * Hd * 0.5, vx: (Math.random() - 0.5) * 160, vy: 200 + Math.random() * 320, w: 7 + Math.random() * 9, h: 4 + Math.random() * 7, a: Math.random() * 6.28, va: (Math.random() - 0.5) * 12, c: cols[i % cols.length] });
    let t0 = performance.now(), prev = t0; cancelAnimationFrame(confRaf);
    const f = now => {
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, Wd, Hd);
      for (const p of ps) { p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
      if (now - t0 < 2500 && $("win").classList.contains("on")) confRaf = requestAnimationFrame(f); else { g.clearRect(0, 0, Wd, Hd); cv.classList.add("hide"); }
    };
    confRaf = requestAnimationFrame(f);
  }

  /* ---- 評価のお願い(まわるビンゴ 1.0.3 と同じ考え方) ----
     8 回まわすと、印が付く(S.stat.ripe と、付いた時刻 ripeAt)。1 回お願いした後は、そこから 30 回まわすと、もう一度 付く。
     印が付いてから 3 時間の内は、静かな時に 1 回お願いする。
       静かな時 = アプリを 5 分以上 離れてから戻って、2 秒 だれも触らない時 / 前に出たまま、10 分 だれも触らず回してもいない時
       回っている間・自動の間・面や、画面いっぱいの結果が出ている間は、頼まない。3 時間より後は、静かでも頼まない。
     控え = 印が付いてから 12 時間より後に、ルーレットを切り替えた時・作った時(次の日の支度の時)。
     全部で 2 回まで・前のお願いから 7 日あける。画面をよそへ映している間(テレビ・AirPlay・画面収録)は、殻が頼まない = 人前の画面に出さない。
     殻は、頼んだか・やめたかを MR.asked(true / false) で返す。数えるのは、本当に頼んだ時だけ。小窓を出すかどうかは iPhone が決める(365 日に 3 回まで)。
     PC(殻なし)では、MR.casting が「映している」の代わり・MR.skew(ミリ秒。開く時は ?skew=)で時計を進められる。Web 版(ブラウザ)では、頼まない。 */
  const ASK = { max: 2, gap: 7 * 864e5, away: 5 * 6e4, idle: 10 * 6e4, fresh: 3 * 36e5, old: 12 * 36e5, settle: 2000, retry: 5000, first: 8, next: 30 };
  MR.skew = Number(Q.get("skew")) || 0;
  const wall = () => Date.now() + (MR.skew || 0);
  let stirWall = wall(), stirT = performance.now(), leftWall = 0, back = false, askT = -1e9, asking = false, askDead = false, askPoll = 0;
  /** だれかが触った・回した = 静かな時を数え直す */
  function stir() { stirWall = wall(); stirT = performance.now(); back = false; }
  document.addEventListener("pointerdown", e => { if (e.isTrusted) stir(); }, { capture: true, passive: true });
  document.addEventListener("keydown", e => { if (e.isTrusted) stir(); }, { capture: true, passive: true });
  function ripen() { const st = S.stat; if (st.ripe || st.asked >= ASK.max) return; if ((st.asked === 0 && st.spins >= ASK.first) || (st.asked > 0 && st.spins - st.mark >= ASK.next)) { st.ripe = true; st.ripeAt = wall(); } }
  function mayAsk() { const st = S.stat, now = wall(); return !!st.ripe && !askDead && st.asked < ASK.max && !(st.askedAt > 0 && now >= st.askedAt && now - st.askedAt < ASK.gap); }
  function ask(why) {
    if (asking) { if (performance.now() - askT >= ASK.retry) askDead = true; return; }      // no answer to the last request for 5 s = the shell is not answering: stop asking
    asking = true; askT = performance.now();
    post({ k: "review", why });
    if (!shell) MR.asked(!MR.casting);
  }
  MR.asked = function (did) {
    if (!asking) return;
    asking = false;
    if (did !== true) return;
    const st = S.stat; st.asked++; st.askedAt = wall(); st.ripe = false; st.mark = st.spins; MR.save();
  };
  /** 静かな時なら、お願いする(1 秒に 1 回 見る) */
  function quietAsk() {
    if (!mayAsk() || MR.front === false || MR.phase !== "idle" || autoOn || MR.sheetOn || $("win").classList.contains("on")) return;
    if (wall() - S.stat.ripeAt >= ASK.fresh) return;
    const now = performance.now();
    if (now - stirT < ASK.settle || now - askT < ASK.retry) return;
    if (!back && wall() - stirWall < ASK.idle) return;
    ask("quiet");
  }
  /** 控えの時(次の日に、ルーレットを切り替えた・作った) */
  function laterAsk() { if (mayAsk() && wall() - S.stat.ripeAt >= ASK.old) ask("again"); }

  /* ---- ルーレットを替える・足す・消す・戻す ---- */
  MR.useWheel = function (id) { if (MR.phase !== "idle") return; laterAsk(); S.cur = id; MR.save(); MR.setup(); };
  /** 作った・変えたルーレットを入れる(同じ番号があれば入れ替える) */
  MR.putWheel = function (w) {
    const i = S.wheels.findIndex(x => x.id === w.id);
    if (i >= 0) S.wheels[i] = w; else { laterAsk(); S.wheels.push(w); }
    S.cur = w.id; MR.save(); MR.setup();
  };
  MR.delWheel = function (id) {
    if (S.wheels.length <= 1) return false;
    const i = S.wheels.findIndex(x => x.id === id); if (i < 0) return false;
    S.wheels.splice(i, 1);
    if (S.cur === id) { S.cur = S.wheels[Math.max(0, i - 1)].id; MR.save(); MR.setup(); } else MR.save();
    return true;
  };
  /** 最後の 1 回を取り消す(盤も作り直す)。取り消した項目を返す */
  MR.undo = function () {
    if (MR.phase !== "idle") return null;
    const it = C.undo(MR.wheel()); if (!it) return null;
    MR.save(); MR.setup(); return it;
  };
  MR.reset = function () { C.reset(MR.wheel()); MR.save(); MR.setup(); };
  MR.refill = function () { C.refill(MR.wheel()); MR.save(); MR.setup(); };
  /** 届いたルーレット(リンク・QR コードの字)。画面が落ち着いている時に、足すかどうかを聞く */
  let inbox = "";
  MR.incoming = function (code) {
    inbox = String(code || "");
    if (!MR.ready || MR.phase !== "idle" || MR.sheetOn || !MR.ui) return;
    const text = inbox; inbox = "";
    MR.ui.incoming(C.decode(text));
  };

  /* ---- 割り付け ---- */
  MR.fit = function () {
    if (!MR.ready) return;
    const r = $("stage").getBoundingClientRect();
    V.setRect(Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height));
  };
  function resized() { if (!MR.ready) return; V.resize(innerWidth, innerHeight, root.devicePixelRatio); MR.fit(); if ($("win").classList.contains("on")) fitBig(); }
  root.addEventListener("resize", resized);
  root.addEventListener("orientationchange", () => setTimeout(resized, 60));
  if (root.visualViewport) {
    /* キーボードが出ている間は、面をキーボードの上へ上げる(--kb = キーボードに隠れる高さ・--vvh = 見えている高さ) */
    const vv = MR.viewport = () => {
      const v = root.visualViewport, st = document.documentElement.style, kb = Math.max(0, Math.round(innerHeight - v.height - v.offsetTop));
      st.setProperty("--vvh", Math.round(v.height) + "px"); st.setProperty("--kb", (kb > 60 ? kb : 0) + "px");
      if (v.height >= innerHeight - 1 && (document.scrollingElement || document.body).scrollTop) root.scrollTo(0, 0);
    };
    root.visualViewport.addEventListener("resize", vv); root.visualViewport.addEventListener("scroll", vv); vv();
  }
  document.addEventListener("focusout", () => setTimeout(() => { if (!document.activeElement || document.activeElement === document.body) root.scrollTo(0, 0); }, 60));

  /* ---- 毎コマ ---- */
  let last = performance.now();
  /* iPhone の WebKit は、毎コマの時刻を 1 ミリ秒きざみで渡す = 本当は毎コマ同じ長さなのに、コマの間が 16・17 ms と揺れて見える。
     近ごろのコマと同じ調子のコマは、近ごろの平均の長さで進める(飛んだコマ・止まっていた後は、そのままの長さ。画面の速さが変わった時は、6 コマで合わせ直す) */
  let per = 1 / 60, odd = 0;
  function evenDt(dt) {
    if (Math.abs(dt - per) <= 0.0025) { odd = 0; per += (dt - per) * 0.1; return per; }
    if (++odd >= 6) { odd = 0; per = dt; }
    return dt;
  }
  MR.frame = now => tick(now);      // 見張り用(tools/check.py smooth が、決めた時刻で 1 コマずつ進める)
  MR.running = () => run;
  function tick(now) {
    const dt = evenDt(Math.min(0.05, Math.max(0.001, (now - last) / 1000))); last = now;
    clock += dt;
    if (run) {
      /* 物理は 1/240 秒きざみ。余った時間の分は、速さで先へ延ばして描く(コマと刻みがずれても、カクつかない) */
      const s = run.s; acc += dt; let n = 0;
      while (acc >= C.DT && n < 14 && !s.done) { C.step(s, run.W); acc -= C.DT; n++; }
      if (n >= 14 || s.done) acc = 0;
      if (s.done && run.forced) s.x = run.x1;
      const x = s.done ? s.x : s.x + s.v * acc;
      pos = x; V.pose(x, s.d, s.v);
      /* 釘が針を通るたびに「カチ」。速い時は軽く小さく・遅い時ははっきり + 手に伝わる振動 */
      const cnt = C.pegCount(run.L, s.x);
      if (cnt !== run.cnt) {
        run.cnt = cnt;
        const av = Math.abs(s.v), lv = av > 1.4 ? "l" : av > 0.5 ? "m" : "h";
        MR.sfx("clk_" + lv + (1 + (cnt & 1)), lv === "l" ? 0.34 : lv === "m" ? 0.55 : 0.85, lv === "l" ? 34 : 26);
        if (av < 1.2) MR.hap(av < 0.3 ? "rigid" : "light", av < 0.3 ? 0.8 : 0.45);
      }
      if (s.knocks !== run.kn) { run.kn = s.knocks; MR.sfx("pon", 0.5, 60); MR.hap("soft", 0.9); }
    }
    if (waiters.length) { const list = waiters; waiters = []; for (const w of list) { let ok = false; try { ok = w.cond(); } catch (e) { ok = true; } if (ok) w.res(); else waiters.push(w); } }
    if (Math.abs(now - askPoll) >= 1000) { askPoll = now; quietAsk(); if (inbox) MR.incoming(inbox); }
    V.frame(dt);
    requestAnimationFrame(tick);
  }

  /* ---- 始まり ---- */
  function fail(e) { const f = $("fail"); f.style.display = "flex"; f.textContent = t("fail"); MR.err = String(e && e.stack || e); }
  MR.boot = async function () {
    try {
      document.documentElement.lang = MR.lang(); document.title = t("app");
      if (Q.get("st") != null || Q.get("sb") != null) MR.insets(parseFloat(Q.get("st") || "0"), parseFloat(Q.get("sb") || "0"), parseFloat(Q.get("sl") || "0"), parseFloat(Q.get("sr") || "0"));
      await Promise.all(['400 30px Anton', '600 30px "Barlow Condensed"', '900 30px "Zen Kaku Gothic New"', '700 30px "Zen Kaku Gothic New"', '500 30px "Zen Kaku Gothic New"'].map(f => document.fonts.load(f, "0まA")));
      V.init($("gl"), C.COLORS, C.LIGHT, { keep: Q.get("keep") === "1" });
      V.resize(innerWidth, innerHeight, root.devicePixelRatio);
      $("bList").innerHTML = MR.icon("list"); $("bEdit").innerHTML = MR.icon("edit"); $("bMenu").innerHTML = MR.icon("menu");
      $("bList").setAttribute("aria-label", t("listTitle")); $("bEdit").setAttribute("aria-label", t("editTitle")); $("bMenu").setAttribute("aria-label", t("menu"));
      $("go").addEventListener("click", () => MR.go());
      $("win").addEventListener("click", () => winOff());
      const st = $("stage");
      st.addEventListener("pointerdown", grabStart); st.addEventListener("pointermove", grabMove); st.addEventListener("pointerup", grabEnd); st.addEventListener("pointercancel", grabEnd);
      MR.ready = true;
      MR.setup();
      if (MR.ui) MR.ui.init();
      post({ k: "store" }); MR.tellLoud();
      if (Q.get("w")) MR.incoming(Q.get("w"));
      requestAnimationFrame(tick);
    } catch (e) { fail(e); }
    MR.booted = true;
  };
  root.addEventListener("error", e => { MR.err = String(e.message || e); });
  root.addEventListener("unhandledrejection", e => { MR.err = String(e.reason && e.reason.stack || e.reason); });
})(typeof self !== "undefined" ? self : this);
