/* お得検定(app18)= 計算の芯。画面を持たない(node でも動く = tools/test_core.js)。
   1 つの売り方(deal)= 値段・税・内容量・個数 + 条件(mods)。条件の当て方は、下の順(画面の「計算のしくみ」にも同じ順で書く):
     1 まとめ値(n 個で a 円)か、おまけ(n 個買うと m 個おまけ)。どちらか先に書いた方だけ
     2 %オフ・まとめ買い割(n 個以上で p%オフ)・円引き(min 円以上で a 円引き)を、書いた順に
     3 税(税抜の値段なら、ここで足す)
     4 送料(free 円以上なら 0)
     5 ポイント(p% 付く)= 値引きに直すと p / (100 + p)。ポイントで買う分にはポイントが付かない、と数える
     6 増量(p% 多い)= もらえる量が増える
   比べる時は「1 つの単位あたり、実質いくら」(uc)で比べる。実質の値引き(effOff)= 何も条件が無い時の単価と比べた割合。
   問題を作る係(makeQuestion・makeRun・daily)は、種(seed)が同じなら同じ問題を出す。答えは、上の計算で出した物を、そのまま使う。 */
(function (root) {
  "use strict";
  const C = {};
  C.VERSION = 1;
  C.FREE_MODS = 2; C.MAX_MODS = 6; C.FREE_DEALS = 2; C.MAX_DEALS = 4;
  C.RUN = 10; C.PASS = 8; C.DAILY = 5; C.FREE_LEVELS = 4;
  C.MAX_PRICE = 9999999; C.MAX_QTY = 999999; C.MAX_COUNT = 999;

  /* ---- 単位 ---- dim が同じ物どうしだけ比べられる。f = 基準(g・ml・1 つ)の何倍か。sys = 表し方(si = 100g あたり / us = 1oz あたり) */
  C.UNITS = {
    none: { dim: "each", f: 1 },
    g: { dim: "mass", f: 1, sys: "si" }, kg: { dim: "mass", f: 1000, sys: "si" },
    ml: { dim: "vol", f: 1, sys: "si" }, l: { dim: "vol", f: 1000, sys: "si" },
    oz: { dim: "mass", f: 28.349523125, sys: "us" }, lb: { dim: "mass", f: 453.59237, sys: "us" },
    floz: { dim: "vol", f: 29.5735295625, sys: "us" }, gal: { dim: "vol", f: 3785.411784, sys: "us" },
    ko: { dim: "ko", f: 1 }, mai: { dim: "mai", f: 1 }, hon: { dim: "hon", f: 1 }, fukuro: { dim: "fukuro", f: 1 }, roll: { dim: "roll", f: 1 },
    soku: { dim: "soku", f: 1 }, tsubu: { dim: "tsubu", f: 1 }, m: { dim: "len", f: 1 }, kai: { dim: "kai", f: 1 },
    nichi: { dim: "day", f: 1 }, tsuki: { dim: "month", f: 1 }, nen: { dim: "month", f: 12 },
  };
  C.UNIT_LIST = { ja: ["none", "g", "kg", "ml", "l", "ko", "mai", "hon", "fukuro", "roll", "m", "kai", "nichi", "tsuki"], en: ["none", "oz", "lb", "floz", "gal", "g", "kg", "ml", "l", "ko", "mai", "roll", "kai", "nichi", "tsuki"] };
  C.MOD_LIST = ["off", "yen", "point", "bonus", "free", "bundle", "vol", "ship"];
  /* 条件ごとの、図鑑の番号 */
  C.MOD_ZUKAN = { off: 2, yen: 11, point: 8, bonus: 7, free: 6, bundle: 4, vol: 5, ship: 10 };

  const num = (v, lo, hi, def) => { v = Number(v); if (!isFinite(v)) return def; return Math.min(hi, Math.max(lo, v)); };
  const int = (v, lo, hi, def) => Math.round(num(v, lo, hi, def));

  /** 条件 1 つを、決めた形に直す(おかしい物は null) */
  C.cleanMod = function (m) {
    if (!m || typeof m !== "object") return null;
    switch (m.t) {
      case "off": return { t: "off", p: num(m.p, 0, 100, 0) };
      case "yen": { const o = { t: "yen", a: num(m.a, 0, C.MAX_PRICE, 0) }; const min = num(m.min, 0, C.MAX_PRICE, 0); if (min > 0) o.min = min; return o; }
      case "point": return { t: "point", p: num(m.p, 0, 100, 0) };
      case "bonus": return { t: "bonus", p: num(m.p, 0, 900, 0) };
      case "free": return { t: "free", n: int(m.n, 1, 99, 2), m: int(m.m, 1, 99, 1) };
      case "bundle": return { t: "bundle", n: int(m.n, 2, 99, 2), a: num(m.a, 0, C.MAX_PRICE, 0) };
      case "vol": return { t: "vol", n: int(m.n, 2, 99, 3), p: num(m.p, 0, 100, 0) };
      case "ship": { const o = { t: "ship", a: num(m.a, 0, C.MAX_PRICE, 0) }; const fr = num(m.free, 0, C.MAX_PRICE, 0); if (fr > 0) o.free = fr; return o; }
      default: return null;
    }
  };
  /** 売り方 1 つを、決めた形に直す */
  C.clean = function (d) {
    d = d && typeof d === "object" ? d : {};
    const tax = d.tax && typeof d.tax === "object" ? d.tax : {};
    const out = {
      price: num(d.price, 0, C.MAX_PRICE, 0), qty: num(d.qty, 0, C.MAX_QTY, 1) || 1, unit: C.UNITS[d.unit] ? d.unit : "none",
      count: int(d.count, 1, C.MAX_COUNT, 1), tax: { mode: tax.mode === "ex" ? "ex" : "in", rate: num(tax.rate, 0, 100, 0) }, mods: [],
    };
    for (const raw of Array.isArray(d.mods) ? d.mods : []) { if (out.mods.length >= C.MAX_MODS) break; const m = C.cleanMod(raw); if (m) out.mods.push(m); }
    if (typeof d.label === "string") out.label = d.label.slice(0, 24);
    if (typeof d.say === "string") out.say = d.say.slice(0, 12);
    return out;
  };
  C.blank = function (tax) { return { price: 0, qty: 1, unit: "none", count: 1, tax: { mode: tax && tax.mode === "ex" ? "ex" : "in", rate: tax ? num(tax.rate, 0, 100, 10) : 10 }, mods: [] }; };

  /** 売り方 1 つを計算する */
  C.evalDeal = function (raw) {
    const d = C.clean(raw), P = d.price, N = d.count, used = {};
    let sub = N * P, paid = N;
    const first = d.mods.find(m => m.t === "bundle" || m.t === "free");
    if (first && first.t === "bundle") { const k = Math.floor(N / first.n); sub = k * first.a + (N - k * first.n) * P; used.bundle = k > 0; }
    else if (first && first.t === "free") { const k = Math.floor(N / (first.n + first.m)); paid = N - k * first.m; sub = paid * P; used.free = k > 0; }
    for (const m of d.mods) {
      if (m.t === "off") { sub *= 1 - m.p / 100; used.off = (used.off || 0) + 1; }
      else if (m.t === "vol") { if (N >= m.n) { sub *= 1 - m.p / 100; used.vol = true; } }
      else if (m.t === "yen") { if (!(m.min > 0) || sub >= m.min - 1e-9) { sub = Math.max(0, sub - m.a); used.yen = true; } }
    }
    const tr = d.tax.mode === "ex" ? d.tax.rate / 100 : 0;
    const goods = sub * (1 + tr), listPay = N * P * (1 + tr);
    let ship = 0, pp = 0, bp = 0;
    for (const m of d.mods) {
      if (m.t === "ship") { if (!(m.free > 0) || goods < m.free - 1e-9) { ship += m.a; used.ship = true; } }
      else if (m.t === "point") pp += m.p;
      else if (m.t === "bonus") bp += m.p;
    }
    const pts = goods * pp / 100, eff = goods * 100 / (100 + pp) + ship;
    const baseGot = N * d.qty, got = baseGot * (1 + bp / 100);
    const uc = got > 0 ? eff / got : Infinity, refUc = baseGot > 0 ? listPay / baseGot : Infinity;
    const effOff = listPay > 0 && isFinite(uc) ? 1 - uc / refUc : 0;
    return { d, pay: goods + ship, goods, ship, pts, eff, got, uc, refUc, effOff, listPay, paid, used, pp, bp, tr };
  };

  /** いくつかの売り方を比べる。単位の仲間が違う時は ok = false */
  C.compare = function (deals) {
    const rs = deals.map(C.evalDeal), n = rs.length;
    const out = { ok: false, rs, best: -1, order: [], same: false, diff: 0, why: "" };
    if (n < 2) { out.why = "one"; return out; }
    const dim = C.UNITS[rs[0].d.unit].dim;
    if (!rs.every(r => C.UNITS[r.d.unit].dim === dim)) { out.why = "unit"; return out; }
    if (!rs.every(r => r.d.price > 0 && r.d.qty > 0)) { out.why = "empty"; return out; }
    out.ub = rs.map(r => r.uc / C.UNITS[r.d.unit].f);
    out.order = rs.map((_, i) => i).sort((a, b) => out.ub[a] - out.ub[b]);
    const b = out.order[0], s = out.order[1];
    out.ok = true; out.best = b; out.second = s;
    out.diff = out.ub[s] > 0 ? (out.ub[s] - out.ub[b]) / out.ub[s] : 0;
    out.same = out.diff < 1e-7;
    out.dim = dim; out.sys = C.UNITS[rs[0].d.unit].sys || "";
    /* 同じ量(いちばん得な方でもらえる量)を買った時の、2 番目との差額 */
    out.save = (out.ub[s] - out.ub[b]) * rs[b].got * C.UNITS[rs[b].d.unit].f;
    return out;
  };

  /* ---- 字にする ---- */
  const comma = s => { const p = String(s).split("."); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ","); return p.join("."); };
  C.comma = comma;
  /** 払う額(日本 = 円未満を切り捨て・英語 = セントまで) */
  C.money = function (v, lang) {
    if (!isFinite(v)) return "—";
    if (lang === "ja") return "¥" + comma(Math.floor(v + 1e-6));
    return "$" + comma((Math.round(v * 100 + 1e-6) / 100).toFixed(2));
  };
  /** 単価(細かい額) */
  C.unitMoney = function (v, lang) {
    if (!isFinite(v)) return "—";
    if (lang === "ja") { if (v >= 100) return "¥" + comma(Math.round(v)); if (v >= 10) return "¥" + (Math.round(v * 10) / 10).toFixed(1); return "¥" + (Math.round(v * 100) / 100).toFixed(2); }
    if (v >= 1) return "$" + comma((Math.round(v * 100) / 100).toFixed(2));
    return "$" + (Math.round(v * 1000) / 1000).toFixed(3);
  };
  /** 割合(0.0909 → "9.1"・0.44 → "44")。小数は 1 桁まで・.0 は書かない */
  C.pct = function (x) { const v = Math.round(Math.abs(x) * 1000 + 1e-6) / 10; return (v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)); };
  /** 数(入れた値をそのまま見せる時)。小数は 3 桁まで・後ろの 0 は書かない */
  C.plain = function (v) { if (!isFinite(v)) return ""; const s = (Math.round(v * 1000) / 1000).toString(); return comma(s); };
  /** 単価を「どの量あたり」で見せるか。ub = 基準の単位 1 つあたりの額(g・ml・1 つ)。返す = { k: 何倍して見せるか, unit: 単位の名前 } */
  C.per = function (dim, sys, ub, lang) {
    const lo = lang === "ja" ? 10 : 0.1;
    if (dim === "mass") { if (sys === "us") return ub * 28.349523125 >= lo / 10 ? { k: 28.349523125, n: 1, unit: "oz" } : { k: 453.59237, n: 1, unit: "lb" }; return ub * 100 >= lo / 10 ? { k: 100, n: 100, unit: "g" } : { k: 1000, n: 1, unit: "kg" }; }
    if (dim === "vol") { if (sys === "us") return { k: 29.5735295625, n: 1, unit: "floz" }; return ub * 100 >= lo / 10 ? { k: 100, n: 100, unit: "ml" } : { k: 1000, n: 1, unit: "l" }; }
    let k = 1; while (k < 1000 && ub * k < lo) k *= 10;
    const unit = { each: "none", ko: "ko", mai: "mai", hon: "hon", fukuro: "fukuro", roll: "roll", soku: "soku", tsubu: "tsubu", len: "m", kai: "kai", day: "nichi", month: "tsuki" }[dim] || "none";
    return { k, n: k, unit };
  };

  /* ---- 乱数(種が同じなら同じ並び) ---- */
  C.rng = function (seed) {
    let a = (seed >>> 0) || 0x9e3779b9;
    const f = function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    f.range = (lo, hi) => lo + f() * (hi - lo);
    f.shuffle = arr => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); const t = b[i]; b[i] = b[j]; b[j] = t; } return b; };
    return f;
  };
  C.hash = function (text) { let h = 2166136261 >>> 0; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  /* ---- 検定 ---- */
  /* 級(上から 10 級 → 1 級)。types = その級から足される仕掛け(図鑑の番号)・band = 2 つの差(割合)の幅・sec = 1 問の秒・tie = 「同じ」が答えの問題も出る */
  C.LEVELS = [
    { id: 10, types: [1], band: [0.15, 0.35], sec: 12 },
    { id: 9, types: [2, 3], band: [0.12, 0.3], sec: 12 },
    { id: 8, types: [4, 5], band: [0.1, 0.25], sec: 10 },
    { id: 7, types: [7], band: [0.09, 0.22], sec: 10 },
    { id: 6, types: [6], band: [0.07, 0.2], sec: 10 },
    { id: 5, types: [8], band: [0.06, 0.18], sec: 9 },
    { id: 4, types: [9], band: [0.05, 0.15], sec: 9 },
    { id: 3, types: [10, 11], band: [0.05, 0.15], sec: 8 },
    { id: 2, types: [12, 13, 14, 15], band: [0.04, 0.12], sec: 8 },
    { id: 1, types: [], band: [0.025, 0.09], sec: 7, tie: true },
  ];
  C.NUMERIC = 15; C.ZUKAN = 24;
  /* 英語の店では、税抜の値札(3)を出さない(売り場の値段が、もともと税抜だけ) */
  C.typesFor = lang => (lang === "ja" ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] : [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  /** その級までに出て来る仕掛け */
  C.poolOf = function (li, lang) { const ok = C.typesFor(lang), out = []; for (let i = 0; i <= li && i < C.LEVELS.length; i++) for (const t of C.LEVELS[i].types) if (ok.indexOf(t) >= 0) out.push(t); return out; };

  /* 品物(作り物の名前だけ。実在の商品・店の名前は使わない)。u = 単位・sz = 入り数・up = 基準の単位 1 つあたりの額の幅・tax = 税率 */
  const CAT = {
    ja: [
      { k: "shoyu", u: "ml", sz: [500, 750, 1000, 1800], up: [0.26, 0.44], tax: 8 },
      { k: "kome", u: "kg", sz: [2, 5, 10], up: [0.68, 0.9], tax: 8 },
      { k: "senzai", u: "g", sz: [400, 720, 900, 1600], up: [0.45, 0.8], tax: 10 },
      { k: "shampoo", u: "ml", sz: [300, 480, 1000], up: [1.2, 2.3], tax: 10 },
      { k: "toilet", u: "roll", sz: [8, 12, 18], up: [32, 58], tax: 10 },
      { k: "mizu", u: "hon", sz: [6, 9, 24], up: [72, 112], tax: 8 },
      { k: "coffee", u: "g", sz: [200, 400, 1000], up: [2.2, 4.4], tax: 8 },
      { k: "protein", u: "g", sz: [700, 1000, 3000], up: [3.2, 5.2], tax: 8 },
      { k: "kutsushita", u: "soku", sz: [3, 5, 10], up: [190, 330], tax: 10 },
      { k: "denchi", u: "hon", sz: [4, 8, 20], up: [48, 110], tax: 10 },
      { k: "wrap", u: "m", sz: [20, 50], up: [7, 15], tax: 10 },
      { k: "supple", u: "tsubu", sz: [60, 120, 240], up: [9, 21], tax: 8 },
    ],
    en: [
      { k: "oil", u: "floz", sz: [16, 25, 34, 68], up: [0.0108, 0.021], tax: 0 },
      { k: "rice", u: "lb", sz: [2, 5, 10, 20], up: [0.0022, 0.004], tax: 0 },
      { k: "detergent", u: "floz", sz: [46, 92, 138], up: [0.0037, 0.0068], tax: 0 },
      { k: "shampoo", u: "floz", sz: [12, 20, 32], up: [0.0135, 0.0287], tax: 0 },
      { k: "towel", u: "roll", sz: [6, 8, 12], up: [1.4, 2.6], tax: 0 },
      { k: "water", u: "hon", sz: [8, 12, 24], up: [0.45, 0.95], tax: 0 },
      { k: "coffee", u: "oz", sz: [10, 12, 32], up: [0.022, 0.042], tax: 0 },
      { k: "protein", u: "lb", sz: [1, 2, 5], up: [0.026, 0.044], tax: 0 },
      { k: "socks", u: "soku", sz: [3, 6, 10], up: [2.2, 4.2], tax: 0 },
      { k: "battery", u: "hon", sz: [4, 8, 24], up: [0.6, 1.35], tax: 0 },
      { k: "vitamin", u: "tsubu", sz: [60, 120, 250], up: [0.07, 0.19], tax: 0 },
    ],
  };
  /* 1 つで売る物(値段の幅) */
  const ONE = {
    ja: [{ k: "shoes", p: [6800, 14800] }, { k: "tshirt", p: [1480, 3980] }, { k: "ruck", p: [4980, 9800] }, { k: "earphone", p: [3980, 12800] }, { k: "frypan", p: [1980, 4980] }, { k: "jacket", p: [7800, 19800] }, { k: "bottle", p: [1280, 3480] }],
    en: [{ k: "shoes", p: [60, 150] }, { k: "tshirt", p: [12, 35] }, { k: "ruck", p: [40, 95] }, { k: "earphone", p: [30, 130] }, { k: "frypan", p: [18, 50] }, { k: "jacket", p: [70, 190] }, { k: "bottle", p: [12, 34] }],
  };
  /* 月ごとの物・回ごとの物 */
  const SUB = { ja: [{ k: "gym", p: [5800, 9800] }, { k: "douga", p: [780, 1980] }, { k: "music", p: [680, 1280] }, { k: "cloud", p: [250, 1300] }], en: [{ k: "gym", p: [25, 70] }, { k: "douga", p: [8, 20] }, { k: "music", p: [6, 13] }, { k: "cloud", p: [2, 12] }] };
  const VISIT = { ja: [{ k: "sento", p: [450, 900] }, { k: "kissa", p: [380, 650] }, { k: "pool", p: [500, 1200] }], en: [{ k: "carwash", p: [8, 18] }, { k: "kissa", p: [3, 6] }, { k: "pool", p: [6, 14] }] };
  C.CAT = CAT; C.ONE = ONE; C.SUB = SUB; C.VISIT = VISIT;

  /* 売り場らしい値段にそろえる(日本 = 98・1,980 / 英語 = .99・.49) */
  C.nice = function (x, lang) {
    if (lang === "ja") {
      if (x < 100) return Math.max(18, Math.round(x / 10) * 10 - 2);
      if (x < 1000) return Math.round(x / 10) * 10 - 2;
      if (x < 10000) return Math.round(x / 100) * 100 - 20;
      return Math.round(x / 1000) * 1000 - 200;
    }
    if (x < 5) return Math.max(0.49, Math.round(x * 2) / 2 - 0.01);
    if (x < 100) return Math.round(x) - 0.01;
    return Math.round(x / 5) * 5 - 0.01;
  };
  const round10 = (x, lang) => (lang === "ja" ? Math.max(10, Math.round(x / 10) * 10) : Math.max(0.5, Math.round(x * 2) / 2));
  const round100 = (x, lang) => (lang === "ja" ? Math.max(100, Math.round(x / 100) * 100) : Math.max(1, Math.round(x)));
  const taxOf = (lang, rate) => ({ mode: "in", rate: lang === "ja" ? rate : 0 });
  /* 売り場で見る割合(%オフ)だけを使う。ねらった割合に、いちばん近い物 */
  C.OFFS = [3, 5, 8, 10, 12, 15, 20, 25, 30, 33, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80];
  const snapOff = x => { let best = C.OFFS[0]; for (const o of C.OFFS) if (Math.abs(o - x) < Math.abs(best - x)) best = o; return best; };
  /* 量で売る物(増量の話ができる物 = g・ml など) */
  const BULK = { g: 1, kg: 1, ml: 1, l: 1, oz: 1, lb: 1, floz: 1, gal: 1, m: 1 };
  const bulkOf = lang => CAT[lang].filter(x => BULK[x.u]);

  /* 仕掛けごとの問題の作り方。返す = { a, b, why: [数…] }(a・b = 売り方。どちらが得かは、後で計算して決める)。
     lean = +1 なら a を得に・−1 なら b を得に寄せたい(必ずそうなるとは限らない。band の外なら作り直す)・mg = ねらう差 */
  const GEN = {
    /* 1 単価(内容量がちがう) */
    1(r, lang, mg, lean) {
      const p = r.pick(CAT[lang].filter(x => x.sz.length >= 2)), sz = r.shuffle(p.sz).slice(0, 2).sort((x, y) => x - y), f = C.UNITS[p.u].f, u = r.range(p.up[0], p.up[1]);
      const pa = C.nice(sz[0] * f * u, lang), ua = pa / (sz[0] * f), pb = C.nice(sz[1] * f * ua * (lean > 0 ? 1 + mg : 1 - mg), lang);
      const t = taxOf(lang, p.tax);
      return { a: { label: p.k, price: pa, qty: sz[0], unit: p.u, tax: t }, b: { label: p.k, price: pb, qty: sz[1], unit: p.u, tax: t } };
    },
    /* 2 %オフ と 円引き */
    2(r, lang, mg, lean) {
      const o = r.pick(ONE[lang]), P = C.nice(r.range(o.p[0], o.p[1]), lang), p = r.pick([10, 15, 20, 25, 30, 40]);
      const a = round100(P * p / 100 * (lean > 0 ? 1 - mg * (100 - p) / p : 1 + mg * (100 - p) / p), lang);
      const t = taxOf(lang, 10);
      return { a: { label: o.k, price: P, tax: t, mods: [{ t: "off", p }] }, b: { label: o.k, price: P, tax: t, mods: [{ t: "yen", a }] }, why: [p, P * p / 100] };
    },
    /* 3 税抜の値札 */
    3(r, lang, mg, lean) {
      const p = r.pick(CAT.ja), q = r.pick(p.sz), f = C.UNITS[p.u].f, X = C.nice(q * f * r.range(p.up[0], p.up[1]), "ja"), rate = p.tax;
      const Y = C.nice(X / (1 + rate / 100) * (lean > 0 ? 1 + mg : 1 - mg), "ja");
      return { a: { label: p.k, price: X, qty: q, unit: p.u, tax: { mode: "in", rate } }, b: { label: p.k, price: Y, qty: q, unit: p.u, tax: { mode: "ex", rate } }, why: [Y, Y * (1 + rate / 100), rate] };
    },
    /* 4 まとめ値(n 個で a 円) */
    4(r, lang, mg, lean) {
      const p = r.pick(CAT[lang]), q = r.pick(p.sz), f = C.UNITS[p.u].f, P = C.nice(q * f * r.range(p.up[0], p.up[1]), lang), n = r.pick([2, 2, 3]);
      const X = round10(n * P * (lean > 0 ? 1 + mg : 1 - mg), lang), t = taxOf(lang, p.tax);
      return { a: { label: p.k, price: P, qty: q, unit: p.u, count: n, tax: t }, b: { label: p.k, price: Math.max(P, C.nice(X / n * 1.12, lang)), qty: q, unit: p.u, count: n, tax: t, say: "bundle", mods: [{ t: "bundle", n, a: X }] }, why: [n, X, X / n] };
    },
    /* 5 まとめ買い割(n 個以上で p%オフ) */
    5(r, lang, mg, lean) {
      const p = r.pick(CAT[lang]), q = r.pick(p.sz), f = C.UNITS[p.u].f, PA = C.nice(q * f * r.range(p.up[0], p.up[1]), lang), n = r.pick([2, 3, 3, 5]), off = r.pick([5, 10, 15, 20]);
      const PB = C.nice(PA * (1 - off / 100) * (lean > 0 ? 1 + mg : 1 - mg), lang), t = taxOf(lang, p.tax);
      return { a: { label: p.k, price: PA, qty: q, unit: p.u, count: n, tax: t, mods: [{ t: "vol", n, p: off }] }, b: { label: p.k, price: PB, qty: q, unit: p.u, count: n, tax: t }, why: [off, PA * (1 - off / 100)] };
    },
    /* 6 おまけ(n 個買うと m 個おまけ)と %オフ */
    6(r, lang, mg, lean) {
      const p = r.pick(CAT[lang]), q = r.pick(p.sz), P = C.nice(q * C.UNITS[p.u].f * r.range(p.up[0], p.up[1]), lang), k = r.pick([[2, 1], [2, 1], [3, 1], [1, 1], [4, 1]]);
      const n = k[0], m = k[1], eq = m / (n + m), want = eq - lean * mg * (1 - eq), off = snapOff(want * 100);
      const t = taxOf(lang, p.tax);
      return { a: { label: p.k, price: P, qty: q, unit: p.u, count: n + m, tax: t, mods: [{ t: "free", n, m }] }, b: { label: p.k, price: P, qty: q, unit: p.u, count: n + m, tax: t, mods: [{ t: "off", p: off }] }, why: [n, m, eq] };
    },
    /* 7 増量 と 値引き */
    7(r, lang, mg, lean) {
      const p = r.pick(bulkOf(lang)), q = r.pick(p.sz), f = C.UNITS[p.u].f, P = C.nice(q * f * r.range(p.up[0], p.up[1]), lang), b = r.pick([10, 20, 25, 30, 50]);
      const eq = b / (100 + b), want = eq - lean * mg * (1 - eq), off = snapOff(want * 100), t = taxOf(lang, p.tax);
      return { a: { label: p.k, price: P, qty: q, unit: p.u, tax: t, mods: [{ t: "bonus", p: b }] }, b: { label: p.k, price: P, qty: q, unit: p.u, tax: t, mods: [{ t: "off", p: off }] }, why: [b, eq] };
    },
    /* 8 ポイント還元 と 値引き */
    8(r, lang, mg, lean) {
      const o = r.pick(ONE[lang]), P = C.nice(r.range(o.p[0], o.p[1]), lang), pt = r.pick([5, 10, 10, 15, 20, 30]);
      const eq = pt / (100 + pt), want = eq - lean * mg * (1 - eq), off = snapOff(want * 100), t = taxOf(lang, 10);
      return { a: { label: o.k, price: P, tax: t, mods: [{ t: "point", p: pt }] }, b: { label: o.k, price: P, tax: t, mods: [{ t: "off", p: off }] }, why: [pt, eq] };
    },
    /* 9 重ね掛け(さらに◯%オフ) */
    9(r, lang, mg, lean) {
      const o = r.pick(ONE[lang]), P = C.nice(r.range(o.p[0], o.p[1]), lang), p1 = r.pick([20, 30, 40, 50]), p2 = r.pick([10, 20, 30]);
      const eq = 1 - (1 - p1 / 100) * (1 - p2 / 100), want = eq - lean * mg * (1 - eq), off = snapOff(want * 100), t = taxOf(lang, 10);
      return { a: { label: o.k, price: P, tax: t, mods: [{ t: "off", p: p1 }, { t: "off", p: p2 }] }, b: { label: o.k, price: P, tax: t, mods: [{ t: "off", p: off }] }, why: [p1, p2, eq, p1 + p2] };
    },
    /* 10 送料 */
    10(r, lang, mg, lean) {
      const o = r.pick(ONE[lang]), PA = C.nice(r.range(o.p[0], o.p[1]), lang), s = lang === "ja" ? r.pick([390, 550, 660, 880]) : r.pick([3.99, 4.99, 5.99, 7.99]);
      const PB = C.nice(Math.max(PA * 0.3, PA * (lean > 0 ? 1 + mg : 1 - mg) - s), lang), t = taxOf(lang, 10);
      return { a: { label: o.k, price: PA, tax: t, say: "freeship" }, b: { label: o.k, price: PB, tax: t, mods: [{ t: "ship", a: s }] }, why: [PB, s, PB + s] };
    },
    /* 11 クーポン(◯円以上で◯円引き)と %オフ */
    11(r, lang, mg, lean) {
      const o = r.pick(ONE[lang]), P = C.nice(r.range(o.p[0], o.p[1]), lang), cand = lang === "ja" ? [300, 500, 1000, 1500, 2000] : [3, 5, 10, 15, 20];
      const a = r.pick(cand.filter(x => x < P * 0.45 && x > P * 0.04)) || cand[0], min = lang === "ja" ? Math.floor(P / 1000) * 1000 : Math.floor(P / 10) * 10;
      const eq = a / P, want = eq - lean * mg * (1 - eq), off = snapOff(want * 100), t = taxOf(lang, 10);
      const ma = { t: "yen", a }; if (min > 0 && min <= P) ma.min = min;
      return { a: { label: o.k, price: P, tax: t, mods: [ma] }, b: { label: o.k, price: P, tax: t, mods: [{ t: "off", p: off }] }, why: [a, eq] };
    },
    /* 12 月額 と 年額 */
    12(r, lang, mg, lean) {
      const s = r.pick(SUB[lang]), M = C.nice(r.range(s.p[0], s.p[1]), lang), Y = lang === "ja" ? round100(12 * M * (lean > 0 ? 1 + mg : 1 - mg), lang) : C.nice(12 * M * (lean > 0 ? 1 + mg : 1 - mg), lang);
      const t = taxOf(lang, 10);
      return { a: { label: s.k, price: M, qty: 1, unit: "tsuki", tax: t, say: "month" }, b: { label: s.k, price: Y, qty: 1, unit: "nen", tax: t, say: "year" }, why: [Y, Y / 12, M * 12] };
    },
    /* 13 回数券 */
    13(r, lang, mg, lean) {
      const v = r.pick(VISIT[lang]), F = round10(r.range(v.p[0], v.p[1]), lang), n = r.pick([6, 10, 11, 12]);
      const X = lang === "ja" ? round100(n * F * (lean > 0 ? 1 + mg : 1 - mg), lang) : round10(n * F * (lean > 0 ? 1 + mg : 1 - mg), lang), t = taxOf(lang, 10);
      return { a: { label: v.k, price: F, qty: 1, unit: "kai", tax: t, say: "once" }, b: { label: v.k, price: X, qty: n, unit: "kai", tax: t, say: "pass" }, why: [n, X, X / n] };
    },
    /* 14 大容量の逆転(大きい方が、割高) */
    14(r, lang, mg) {
      const p = r.pick(CAT[lang].filter(x => x.sz.length >= 2)), sz = r.shuffle(p.sz).slice(0, 2).sort((x, y) => x - y), f = C.UNITS[p.u].f, u = r.range(p.up[0], p.up[1]);
      const pa = C.nice(sz[0] * f * u, lang), ua = pa / (sz[0] * f), pb = C.nice(sz[1] * f * ua * (1 + mg), lang), t = taxOf(lang, p.tax);
      return { a: { label: p.k, price: pa, qty: sz[0], unit: p.u, tax: t }, b: { label: p.k, price: pb, qty: sz[1], unit: p.u, tax: t, say: "big" } };
    },
    /* 15 1 日あたり◯円 */
    15(r, lang, mg, lean) {
      const s = r.pick(SUB[lang]), X = C.nice(r.range(s.p[0], s.p[1]), lang), days = 30;
      const d = lang === "ja" ? Math.max(5, Math.round(X / days * (lean > 0 ? 1 - mg : 1 + mg))) : Math.max(0.05, Math.round(X / days * (lean > 0 ? 1 - mg : 1 + mg) * 100) / 100), t = taxOf(lang, 10);
      return { a: { label: s.k, price: d, qty: 1, unit: "nichi", tax: t, say: "day" }, b: { label: s.k, price: X, qty: days, unit: "nichi", tax: t, say: "days30" }, why: [d, days, d * days] };
    },
  };
  /* 「同じ」が答えの問題(1 級)。数は、ちょうど割り切れる組だけ */
  const TIES = [
    (r, lang) => { const p = r.pick(bulkOf(lang)), q = r.pick(p.sz), P = C.nice(q * C.UNITS[p.u].f * r.range(p.up[0], p.up[1]), lang), k = r.pick([[25, 20], [100, 50]]), t = taxOf(lang, p.tax); return { type: 7, a: { label: p.k, price: P, qty: q, unit: p.u, tax: t, mods: [{ t: "bonus", p: k[0] }] }, b: { label: p.k, price: P, qty: q, unit: p.u, tax: t, mods: [{ t: "off", p: k[1] }] }, why: [k[0], k[1] / 100] }; },
    (r, lang) => { const o = r.pick(ONE[lang]), P = C.nice(r.range(o.p[0], o.p[1]), lang), t = taxOf(lang, 10); return { type: 8, a: { label: o.k, price: P, tax: t, mods: [{ t: "point", p: 25 }] }, b: { label: o.k, price: P, tax: t, mods: [{ t: "off", p: 20 }] }, why: [25, 0.2] }; },
    (r, lang) => { const p = r.pick(CAT[lang]), q = r.pick(p.sz), P = C.nice(q * C.UNITS[p.u].f * r.range(p.up[0], p.up[1]), lang), k = r.pick([[1, 1, 50], [3, 1, 25], [4, 1, 20]]), t = taxOf(lang, p.tax); return { type: 6, a: { label: p.k, price: P, qty: q, unit: p.u, count: k[0] + k[1], tax: t, mods: [{ t: "free", n: k[0], m: k[1] }] }, b: { label: p.k, price: P, qty: q, unit: p.u, count: k[0] + k[1], tax: t, mods: [{ t: "off", p: k[2] }] }, why: [k[0], k[1], k[2] / 100] }; },
    (r, lang) => { const o = r.pick(ONE[lang]), P = C.nice(r.range(o.p[0], o.p[1]), lang), k = r.pick([[50, 50, 75], [40, 25, 55], [50, 20, 60], [50, 30, 65], [50, 40, 70], [60, 50, 80], [20, 50, 60], [50, 10, 55]]), t = taxOf(lang, 10); return { type: 9, a: { label: o.k, price: P, tax: t, mods: [{ t: "off", p: k[0] }, { t: "off", p: k[1] }] }, b: { label: o.k, price: P, tax: t, mods: [{ t: "off", p: k[2] }] }, why: [k[0], k[1], k[2] / 100, k[0] + k[1]] }; },
    (r, lang) => { const s = r.pick(SUB[lang]), M = lang === "ja" ? round100(r.range(s.p[0], s.p[1]), lang) : Math.round(r.range(s.p[0], s.p[1])), t = taxOf(lang, 10); return { type: 12, a: { label: s.k, price: M, qty: 1, unit: "tsuki", tax: t, say: "month" }, b: { label: s.k, price: M * 12, qty: 1, unit: "nen", tax: t, say: "year" }, why: [M * 12, M, M * 12] }; },
    (r, lang) => { const v = r.pick(VISIT[lang]), F = lang === "ja" ? round100(r.range(v.p[0], v.p[1]), lang) : Math.round(r.range(v.p[0], v.p[1])), n = r.pick([6, 10, 12]), t = taxOf(lang, 10); return { type: 13, a: { label: v.k, price: F, qty: 1, unit: "kai", tax: t, say: "once" }, b: { label: v.k, price: F * n, qty: n, unit: "kai", tax: t, say: "pass" }, why: [n, F * n, F] }; },
  ];

  /** 問題を 1 つ作る。type = 仕掛けの番号・band = 差の幅・tie = 「同じ」を答えにするか。返す = { type, a, b, ans: "a" か "b" か "same", diff, why, ua, ub } */
  C.makeQuestion = function (type, band, r, lang, tie) {
    lang = lang === "ja" ? "ja" : "en";
    if (tie) {
      for (let i = 0; i < 40; i++) {
        const q = r.pick(TIES)(r, lang), cmp = C.compare([q.a, q.b]);
        if (cmp.ok && cmp.same && C.typesFor(lang).indexOf(q.type) >= 0) return pack(q.type, q, cmp, r, true);
      }
    }
    if (C.typesFor(lang).indexOf(type) < 0) type = 1;
    let bestQ = null, bestGap = Infinity;
    for (let i = 0; i < 80; i++) {
      const mg = r.range(band[0], band[1]), lean = r() < 0.5 ? 1 : -1;
      const q = GEN[type](r, lang, mg, lean), cmp = C.compare([q.a, q.b]);
      if (!cmp.ok || cmp.same) continue;
      if (!sane(q, cmp, lang)) continue;
      if (cmp.diff >= band[0] && cmp.diff <= band[1]) return pack(type, q, cmp, r, false);
      const gap = cmp.diff < band[0] ? band[0] - cmp.diff : cmp.diff - band[1];
      if (gap < bestGap && cmp.diff > 0.012) { bestGap = gap; bestQ = [q, cmp]; }
    }
    if (bestQ) return pack(type, bestQ[0], bestQ[1], r, false);
    /* ここへは来ない見込み(80 回とも外れた時の備え)= 単価の問題を、決めた数で */
    const fb = lang === "ja" ? { a: { label: "shoyu", price: 298, qty: 500, unit: "ml", tax: { mode: "in", rate: 8 } }, b: { label: "shoyu", price: 498, qty: 1000, unit: "ml", tax: { mode: "in", rate: 8 } } } : { a: { label: "oil", price: 6.99, qty: 16, unit: "floz", tax: { mode: "in", rate: 0 } }, b: { label: "oil", price: 11.99, qty: 34, unit: "floz", tax: { mode: "in", rate: 0 } } };
    return pack(1, fb, C.compare([fb.a, fb.b]), r, false);
  };
  /* 値段がおかしい問題を出さない(0 に近い・元より高い値引き後 など) */
  function sane(q, cmp, lang) {
    const lo = lang === "ja" ? 10 : 0.3;
    for (const x of cmp.rs) { if (!(x.d.price >= lo) || !(x.pay >= lo) || !isFinite(x.uc) || x.uc <= 0) return false; }
    return true;
  }
  function pack(type, q, cmp, r, tie) {
    let a = C.clean(q.a), b = C.clean(q.b), ans = tie ? "same" : cmp.best === 0 ? "a" : "b", ua = cmp.ub[0], ub = cmp.ub[1], flip = false;
    /* 左右(上下)を、半分の割合で入れ替える(「仕掛けのある方がいつも上」にしない) */
    if (r() < 0.5) { const t = a; a = b; b = t; const u = ua; ua = ub; ub = u; flip = true; if (ans !== "same") ans = ans === "a" ? "b" : "a"; }
    return { type, a, b, ans, diff: tie ? 0 : cmp.diff, why: q.why || [], ua, ub, flip, dim: cmp.dim, sys: cmp.sys };
  }

  /** 級の検定 1 回ぶん(10 問)。li = 級の番号(0 = 10 級 … 9 = 1 級)・seed = 種 */
  C.makeRun = function (li, seed, lang) {
    lang = lang === "ja" ? "ja" : "en";
    li = Math.max(0, Math.min(C.LEVELS.length - 1, li | 0));
    const L = C.LEVELS[li], r = C.rng(C.hash("run:" + L.id + ":" + seed + ":" + lang)), ok = C.typesFor(lang);
    const fresh = L.types.filter(t => ok.indexOf(t) >= 0), pool = C.poolOf(li, lang), old = pool.filter(t => fresh.indexOf(t) < 0);
    const plan = [];
    /* 新しい仕掛けを 5 問(1 級は、全部の仕掛けから)・残りは、前の級までの仕掛けから。1 級は「同じ」が 2 問 */
    const nFresh = fresh.length ? (old.length ? 5 : C.RUN) : 0;
    for (let i = 0; i < nFresh; i++) plan.push({ t: fresh[i % fresh.length] });
    const rest = r.shuffle(old.length ? old : pool);
    for (let i = 0; plan.length < C.RUN - (L.tie ? 2 : 0); i++) plan.push({ t: rest[i % rest.length] });
    if (L.tie) { plan.push({ tie: true }); plan.push({ tie: true }); }
    const order = r.shuffle(plan), out = [];
    /* 最初の 1 問は、その級の新しい仕掛けに(何の級かが、すぐ分かる) */
    if (fresh.length) { const i = order.findIndex(x => !x.tie && fresh.indexOf(x.t) >= 0); if (i > 0) { const t = order[0]; order[0] = order[i]; order[i] = t; } }
    for (const p of order) out.push(C.makeQuestion(p.t || 1, L.band, r, lang, !!p.tie));
    return { level: L.id, li, sec: L.sec, tie: !!L.tie, qs: out };
  };
  /** 名人戦(1 級に受かった後。間違えるまで続く)の n 問目 */
  C.masterQuestion = function (seed, n, lang) {
    lang = lang === "ja" ? "ja" : "en";
    const r = C.rng(C.hash("master:" + seed + ":" + n + ":" + lang)), pool = C.typesFor(lang), tie = r() < 0.15;
    const tight = Math.min(1, n / 30), band = [0.05 - 0.03 * tight, 0.14 - 0.07 * tight];
    return C.makeQuestion(r.pick(pool), band, r, lang, tie);
  };
  /** きょうの 5 問(日付が同じなら、だれの iPhone でも同じ問題)。day = "2026-12-30" の形 */
  C.daily = function (day, lang) {
    lang = lang === "ja" ? "ja" : "en";
    const r = C.rng(C.hash("daily:" + day + ":" + lang)), types = r.shuffle(C.typesFor(lang)).slice(0, C.DAILY), qs = [];
    for (const t of types) qs.push(C.makeQuestion(t, [0.06, 0.2], r, lang, false));
    return { day, sec: 10, qs, zukan: 16 + (C.dayNumber(day) % (C.ZUKAN - C.NUMERIC)) };
  };
  /** 日付(その土地の暦)を "2026-12-30" の形に */
  C.dayKey = function (date) { const p = n => (n < 10 ? "0" : "") + n; return date.getFullYear() + "-" + p(date.getMonth() + 1) + "-" + p(date.getDate()); };
  /** 日付の通し番号(1970-01-01 から何日目か。時差は数えない) */
  C.dayNumber = function (day) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day)); if (!m) return 0; return Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5); };

  root.OT_CORE = C;
  if (typeof module !== "undefined" && module.exports) module.exports = C;
})(typeof self !== "undefined" ? self : globalThis);
