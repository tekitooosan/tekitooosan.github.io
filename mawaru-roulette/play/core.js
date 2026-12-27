/* まわるルーレット(app16)= 抽選の決まりと、盤の物理。画面を使わない = node でも動く(tools/test_core.js・tools/wheellab.js)。
   ルーレット(wheel)= { v: 1, id, name, items: [{ k: 番号, t: 名前, w: 比率 1〜999, c: 色の名前, off: 当たって外したか }], drop: 当たったら外すか,
                         x: 盤の向き(回した量。1 = 1 周), hist: [当たった項目の番号(出た順)], n: 回した回数, cnt: { 番号: 当たった回数 } }
   どれに止まるかは、回す前に決める(choose): 残っている項目の中から、比率のとおりの確率で 1 つ。
     乱数は crypto.getRandomValues(暗号用)。「2 の 32 乗 ÷ 比率の合計」の余りの分は捨てて引き直す = 端数の偏りが無い。
   盤の動きは、決まった項目に止まるように、回す強さを少しだけ(±13% の中で)合わせる(plan)。回す強さ・向きは、結果を変えない。
   盤の物理(1 本の軸): 位置 x(周)・速さ v(周/秒)。釘(peg)は、項目の境目と、広い項目の中に並ぶ。上のペラ(flapper)が、通る釘に押されてしなり、盤を止める向きに押し返す。
     釘がペラを越えると「カチ」(tick)。越えられない時は、押し返されて戻る = 止まる所は、必ず釘と釘の間(どの項目か、はっきり分かる)。
     計算は足し算・掛け算・割り算だけ(三角関数なし)・決まった刻み(1/240 秒)= 同じ始まりからは、どの iPhone でも同じ動きになる(先に計算した通りに止まる)。 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MR_CORE = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  /* 名前と項目の長さ = 全角で 20 字ぶん。半角の字(英数字・記号・アクセントの付いた字・半角カナ)は 2 つで 1 字ぶんと数える
     = 英語は 40 字まで(同じ事を書くのに、英語は日本語の約 2 倍の字が要る。盤の上で取る幅は、どちらも同じくらい) */
  const MAX_TEXT = 20, MAX_NAME = 20, FREE_ITEMS = 20, MAX_ITEMS = 100, FREE_WHEELS = 3, MAX_WHEELS = 50, MAX_W = 999, HIST = 300;
  /* 項目の色(名前 → 色)。青・水色・紫は使わない。白い字を乗せる色(橙・赤・緑・桃)は、白との明るさの比が 3 以上(大きな字の目安) */
  const COLORS = { orange: "#f4580b", white: "#fbfaf6", black: "#161616", yellow: "#ffc21a", red: "#d6202a", green: "#1f9d57", pink: "#ed5c93", gold: "#c9a227" };
  const COLOR_KEYS = Object.keys(COLORS);
  /* 明るい色(上に乗せる字は黒) */
  const LIGHT = { white: 1, yellow: 1, gold: 1 };

  function rand32() {
    const c = (typeof crypto !== "undefined" && crypto.getRandomValues) ? crypto : require("crypto").webcrypto;
    const a = new Uint32Array(1); c.getRandomValues(a); return a[0];
  }
  /** 0 以上 n 未満の整数を、同じ確率で 1 つ。src = 32 ビットの乱数を返す物(試しの時に差し替える) */
  function pick(n, src) {
    n = Math.floor(n);
    if (!(n > 0)) return -1;
    const f = src || rand32, lim = Math.floor(4294967296 / n) * n;
    for (let i = 0; i < 64; i++) { const x = f() >>> 0; if (x < lim) return x % n; }
    return (f() >>> 0) % n;
  }
  function newId(src) { let s = ""; for (let i = 0; i < 2; i++) s += ("0000000" + ((src || rand32)() >>> 0).toString(16)).slice(-8); return s.slice(0, 12); }
  const clampInt = (v, a, b, d) => { if (v == null || v === "" || typeof v === "boolean") return d; v = Math.floor(Number(v)); return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  /* 切った後にも、端の空白を落とす。落とさないと、ちょうど切れ目が空白の時に末尾の空白が残り、保存して読み直すと 1 字 縮む
     (= もう一度通すと形が変わる。「Dinner Tonight」を 2 回コピーした名前で起きた。嵐の「開き直したら、中身が変わった」) */
  function cleanText(t, max) {
    /* 相手のいない代用の符号(絵文字の半分)は捨てる = 盤に描けず、リンクにすると別の字に化ける */
    const whole = Array.from(String(t == null ? "" : t)).filter(ch => !(ch.length === 1 && ch >= "\ud800" && ch <= "\udfff")).join("");
    return fitText(whole.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim(), max).trim();
  }
  /* 半角として数える字: U+10FF まで(ラテン・ギリシャ・キリル・タイ など)・約物(U+2000〜206F)・字形選択子・半角カナと半角ハングル。
     どれも UTF-16 で 1 つ = 「幅で数えた長さ」は、いつも String の length 以上(入力欄の maxlength = 40 が、入る字を止めない) */
  const narrow = ch => { const c = ch.codePointAt(0); return c < 0x1100 || (c >= 0x2000 && c <= 0x206f) || (c >= 0xfe00 && c <= 0xfe0f) || (c >= 0xff61 && c <= 0xffdc) || (c >= 0xffe8 && c <= 0xffee); };
  /** 幅で数えた長さ(半角 = 1・全角 = 2) */
  function textUnits(t) { let u = 0; for (const ch of String(t == null ? "" : t)) u += narrow(ch) ? 1 : 2; return u; }
  /** 幅で切る(max = 全角の字数。字は整えない = 打っている途中の欄にも使える) */
  function fitText(t, max) {
    const cs = Array.from(String(t == null ? "" : t)), lim = (max || MAX_TEXT) * 2; let used = 0, n = 0;
    for (; n < cs.length; n++) { const u = narrow(cs[n]) ? 1 : 2; if (used + u > lim) break; used += u; }
    return n < cs.length ? cs.slice(0, n).join("") : cs.join("");
  }

  /** 次の行の色(前の行と、最後の行なら最初の行とも、ちがう色) */
  function nextColor(items, i) {
    const n = items.length, prev = i > 0 ? items[i - 1].c : "", first = i === n - 1 && n > 2 ? items[0].c : "";
    for (let k = 0; k < COLOR_KEYS.length; k++) { const c = COLOR_KEYS[(i + k) % COLOR_KEYS.length]; if (c !== prev && c !== first) return c; }
    return COLOR_KEYS[i % COLOR_KEYS.length];
  }
  /** 項目を、使える形に直す(名前の無い行は捨てる)。cap 個まで */
  function cleanItems(list, cap) {
    const out = [], seen = {};
    for (const e of Array.isArray(list) ? list : []) {
      if (out.length >= (cap || MAX_ITEMS)) break;
      if (!e || typeof e !== "object") continue;
      const t = cleanText(e.t, MAX_TEXT); if (!t) continue;
      let k = clampInt(e.k, 1, 1e9, 0); if (!k || seen[k]) k = 0;
      if (k) seen[k] = 1;
      out.push({ k, t, w: clampInt(e.w, 1, MAX_W, 1), c: COLORS[e.c] ? e.c : "", off: e.off === true });
    }
    let max = 0; for (const it of out) if (it.k > max) max = it.k;
    for (const it of out) if (!it.k) it.k = ++max;
    out.forEach((it, i) => { if (!it.c) it.c = nextColor(out, i); });
    return out;
  }
  /** 新しいルーレット。spec = { name, items: [{ t, w, c }], drop } */
  function newWheel(spec, src) {
    spec = spec || {};
    const w = { v: 1, id: typeof spec.id === "string" && /^[0-9a-f]{6,16}$/.test(spec.id) ? spec.id : newId(src), name: cleanText(spec.name, MAX_NAME), items: cleanItems(spec.items, MAX_ITEMS), drop: spec.drop === true, x: 0, hist: [], n: 0, cnt: {} };
    if (!w.drop) for (const it of w.items) it.off = false;
    const L = layout(w);
    w.x = restX(w, L.n ? L.f[0] / 2 : 0, L);      /* はじめは、針が 1 つ目の項目のまん中あたりを指す */
    return w;
  }
  /** 保存してあった物が、使える形か(だめなら null。直せる所は直して返す) */
  function restoreWheel(raw) {
    try {
      if (!raw || typeof raw !== "object" || raw.v !== 1) return null;
      const w = newWheel(raw);
      const has = {}; for (const it of w.items) has[it.k] = 1;
      if (Array.isArray(raw.hist)) for (const k of raw.hist.slice(-HIST)) if (typeof k === "number" && has[k]) w.hist.push(k);
      const cnt = raw.cnt && typeof raw.cnt === "object" ? raw.cnt : {};
      let sum = 0;
      for (const it of w.items) { const c = clampInt(cnt[it.k], 0, 1e7, 0); if (c > 0) { w.cnt[it.k] = c; sum += c; } }
      w.n = Math.max(sum, clampInt(raw.n, 0, 1e8, 0));
      if (w.drop) { const it = w.items; for (let i = 0; i < it.length; i++) it[i].off = raw.items && raw.items[i] ? it[i].off : false; }
      const x = typeof raw.x === "number" && isFinite(raw.x) ? raw.x - Math.floor(raw.x) : 0;
      w.x = okRest(w, x) ? x : restX(w, x);
      return w;
    } catch (e) { return null; }
  }
  /** 盤に出ている項目(当たって外した物を除く)の、items の中の位置 */
  function active(w) { const out = []; for (let i = 0; i < w.items.length; i++) if (!(w.drop && w.items[i].off)) out.push(i); return out; }
  const itemOf = (w, k) => { for (const it of w.items) if (it.k === k) return it; return null; };

  /* ---- 盤の割り付け ---- */
  const TARGET = 48, MINF = 1 / 180, CMAX = 0.0042;
  /** 盤の割り付け。act = 出ている項目(items の位置)/ f = 見た目の幅(1 周 = 1)/ u = 始まり(時計回りに、上から)/ p = 本当の確率
      pegs = 釘の位置(小さい順)/ slot[j] = 釘 j と次の釘の間にある項目(act の中の位置)/ c = ペラが釘に触る幅の半分 */
  function layout(w) {
    const act = active(w), n = act.length;
    if (!n) return { act, n: 0, f: [], u: [], p: [], pegs: [], slot: [], c: CMAX, gap: 1 };
    let tot = 0; for (const i of act) tot += w.items[i].w;
    const p = act.map(i => w.items[i].w / tot);
    let f = p.slice();
    if (n > 1) {
      /* とても細い項目は、見える幅(2 度)まで広げる。確率は変えない(p のまま) */
      for (let pass = 0; pass < 6; pass++) {
        let small = 0, big = 0; for (const v of f) { if (v <= MINF) small++; else big += v; }
        if (!small || big <= 0) break;
        const room = 1 - small * MINF; let changed = false;
        f = f.map(v => { if (v <= MINF) { if (v !== MINF) changed = true; return MINF; } return v * room / big; });
        if (!changed) break;
      }
    }
    const u = [], pegs = [], slot = []; let at = 0, gap = 1;
    for (let i = 0; i < n; i++) {
      u.push(at);
      const k = Math.max(1, Math.round(f[i] * TARGET)), step = f[i] / k;
      for (let j = 0; j < k; j++) { pegs.push(at + step * j); slot.push(i); }
      if (step < gap) gap = step;
      at += f[i];
    }
    return { act, n, f, u, p, pegs, slot, c: Math.min(CMAX, 0.3 * gap), gap };
  }
  const frac = x => x - Math.floor(x);
  /** 位置 up(0〜1)が入っている、釘と釘の間の番号 */
  function slotAt(L, up) {
    const P = L.pegs; let lo = 0, hi = P.length - 1;
    if (up < P[0]) return hi;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (P[mid] <= up) lo = mid; else hi = mid - 1; }
    return lo;
  }
  /** いちばん近い釘の番号 */
  function nearPeg(L, up) {
    const P = L.pegs, n = P.length, j = slotAt(L, up), k = (j + 1) % n;
    let a = up - P[j]; if (a < 0) a += 1;
    let b = P[k] - up; if (b < 0) b += 1;
    return a <= b ? j : k;
  }
  /** 位置 x までに通る釘の数(通し番号)。前の位置との差 = その間に針を通った釘の数(「カチ」の音に使う。速い時は、物理の刻みより細かく釘が通る) */
  function pegCount(L, x) { const b = Math.floor(x); return b * L.pegs.length + slotAt(L, x - b); }
  /** 針が指している項目(items の中の位置)。無ければ −1 */
  function itemAt(w, L, x) { L = L || layout(w); if (!L.n) return -1; return L.act[L.slot[slotAt(L, frac(x))]]; }
  /** 位置 x は、釘から離れているか(そのまま止まっていられる所か) */
  function okRest(w, x, L) { L = L || layout(w); if (!L.n) return true; const up = frac(x), j = nearPeg(L, up); let r = up - L.pegs[j]; if (r > 0.5) r -= 1; else if (r < -0.5) r += 1; return r >= L.c * 0.9 || r <= -L.c * 0.9; }      /* 止まる時は、ペラが釘に ほんの少し触れている事がある(触れ幅の 1 割まで) */
  /** near にいちばん近い、釘と釘のまん中 */
  function restX(w, near, L) {
    L = L || layout(w);
    if (!L.n) return 0;
    const P = L.pegs, n = P.length, base = Math.floor(near), up = near - base, j = slotAt(L, up);
    let a = P[j], b = j + 1 < n ? P[j + 1] : P[0] + 1;
    if (up < a) { a -= 1; b -= 1; }
    return base + (a + b) / 2;
  }

  /* ---- 盤の物理 ---- */
  const DT = 1 / 240;
  /* 回し方(v0 = 始めの速さ・b = 空気と軸の重さ)。e = 釘 1 周ぶんの重さ・back = ペラが押し返す時に残る力の割合・fs と vc = 軸のひっかかり */
  const MODES = { fast: { v0: 3.4, b: 1.5 }, normal: { v0: 2.6, b: 0.46 }, slow: { v0: 2.4, b: 0.2 } };
  const PHY = { e: 0.08, back: 0.9, fs: 0.03, vc: 0.004, bl: 8, vl: 0.08 };
  function phys(L, mode) {
    const m = MODES[mode] || MODES.normal, n = Math.max(1, L.pegs.length), c = L.c;
    return { L, c, k: PHY.e / n / (2 * c * c), back: PHY.back, b: m.b, fs: PHY.fs, vc: PHY.vc, bl: PHY.bl, vl: PHY.vl, v0: m.v0 };
  }
  /** 始まりの姿。x = 位置(周)・v = 速さ(周/秒) */
  function start(x, v) { return { x, v, side: 0, peg: -1, d: 0, t: 0, calm: 0, ticks: 0, knocks: 0, done: false }; }
  /** 1 刻み進める。s.ticks = 釘を越えた回数・s.knocks = 釘を越えられずに戻った回数(音と振動に使う)・s.d = ペラのしなり(−1〜1) */
  function step(s, W) {
    const L = W.L, c = W.c, up = s.x - Math.floor(s.x);
    let acc = 0, d = 0;
    if (s.side === 0) {
      const j = nearPeg(L, up);
      let r = up - L.pegs[j]; if (r > 0.5) r -= 1; else if (r < -0.5) r += 1;
      if (r > -c && r < c) { s.side = r < 0 ? 1 : -1; s.peg = j; }
    }
    if (s.side !== 0) {
      let r = up - L.pegs[s.peg]; if (r > 0.5) r -= 1; else if (r < -0.5) r += 1;
      d = s.side * r + c;
      if (d >= 2 * c) { s.side = 0; s.peg = -1; s.ticks++; d = 0; }
      else if (d <= 0) { s.side = 0; s.peg = -1; d = 0; }
      else acc += -s.side * W.k * d * (s.v * s.side > 0 ? 1 : W.back);      /* 押し込む時は全部の力・押し返す時は一部だけ(ペラは、しなった分の力を返し切らない) */
    }
    const q = s.v / W.vc, av = s.v < 0 ? -s.v : s.v;
    acc += -(W.b + (av < W.vl ? W.bl * (1 - av / W.vl) : 0)) * s.v - W.fs * (q > 1 ? 1 : q < -1 ? -1 : q);      /* 止まる間際(とても遅い時)は、軸が重くなる = すっと止まる */
    const v0 = s.v;
    s.v += acc * DT; s.x += s.v * DT; s.t += DT;
    if (s.side !== 0 && v0 * s.side > 0 && s.v * s.side <= 0) s.knocks++;
    s.d = s.side * d / (2 * c);
    if (s.v < 0.0012 && s.v > -0.0012 && d < 0.05 * c) { s.calm += DT; if (s.calm >= 0.12) { s.done = true; s.v = 0; } } else s.calm = 0;
    return s;
  }
  /** 指で盤を回している間(力は計算しない): 位置を x に動かして、ペラのしなりと、針を通った釘の数を出す */
  function follow(s, W, x) {
    const L = W.L, c = W.c;
    if (!L.n) { s.x = x; return s; }
    s.ticks += Math.abs(pegCount(L, x) - pegCount(L, s.x));
    s.x = x;
    const up = x - Math.floor(x);
    let d = 0;
    if (s.side !== 0) {
      let r = up - L.pegs[s.peg]; if (r > 0.5) r -= 1; else if (r < -0.5) r += 1;
      d = s.side * r + c;
      if (d >= 2 * c || d <= 0) { s.side = 0; s.peg = -1; d = 0; }
    }
    if (s.side === 0) {
      const j = nearPeg(L, up);
      let r = up - L.pegs[j]; if (r > 0.5) r -= 1; else if (r < -0.5) r += 1;
      if (r > -c && r < c) { s.side = r < 0 ? 1 : -1; s.peg = j; d = s.side * r + c; }
    }
    s.d = s.side * d / (2 * c);
    return s;
  }
  /** 止まるまで進める(長くても maxT 秒) */
  function run(W, x, v, maxT) { const s = start(x, v); const lim = maxT || 60; while (!s.done && s.t < lim) step(s, W); return s; }

  /** 比率のとおりの確率で、項目を 1 つ決める(act の中の位置)。無ければ −1 */
  function choose(w, L, src) {
    L = L || layout(w);
    if (!L.n) return -1;
    let tot = 0; for (const i of L.act) tot += w.items[i].w;
    let r = pick(tot, src);
    for (let a = 0; a < L.n; a++) { r -= w.items[L.act[a]].w; if (r < 0) return a; }
    return L.n - 1;
  }
  /** 回す段取り。mode = 回し方 / speed = 指ではじいた強さ(周/秒。無ければ、回し方の決まった強さ)/ dir = 向き(+1 か −1)
      返す物 = { a: 当たる項目(act の中の位置), i: items の中の位置, k: 項目の番号, v: 始めの速さ(向きつき), x1: 止まる位置, t: 止まるまでの秒 }。項目が無ければ null */
  function plan(w, mode, speed, dir, src) {
    const L = layout(w);
    if (!L.n) return null;
    const W = phys(L, mode), a = choose(w, L, src), sgn = dir < 0 ? -1 : 1;
    const base = Math.max(W.v0 * 0.8, Math.min(W.v0 * 1.25, speed > 0 ? speed : W.v0));
    const f = src || rand32;
    /* 強さを少し変えると、止まる位置がどれだけ動くか(周 ÷ 速さ)を先に測って、1 周と少しぶんの幅だけ探す */
    const xa = run(W, w.x, base * 0.97, 45).x, xb = run(W, w.x, base * 1.03, 45).x;
    const slope = Math.max(0.2, (xb - xa) / (base * 0.06));
    for (let wide = 0; wide < 3; wide++) {
      const half = (0.66 + 0.4 * wide) / slope, lo = Math.max(base * 0.45, base - half), hi = base + half;
      const N = Math.max(120, Math.min(1400, Math.ceil(4 * (hi - lo) * slope / L.gap)));
      const hits = [];
      for (let q = 0; q < N; q++) {
        const v = lo + (hi - lo) * q / (N - 1), s = run(W, w.x, sgn * v, 45);
        if (s.done && L.slot[slotAt(L, frac(s.x))] === a) hits.push({ v: sgn * v, x1: s.x, t: s.t });
      }
      if (hits.length) { const h = hits[pick(hits.length, f)]; return { a, i: L.act[a], k: w.items[L.act[a]].k, v: h.v, x1: h.x1, t: h.t, L, W }; }
    }
    /* 見つからない事は、まず無い(3 回 広げても無い時)= 止まる位置を、当たる項目のまん中に決めて返す(画面は、その位置へ寄せる) */
    let j = 0; for (let q = 0; q < L.slot.length; q++) if (L.slot[q] === a) { j = q; break; }
    const P = L.pegs, mid = (P[j] + (j + 1 < P.length ? P[j + 1] : P[0] + 1)) / 2;
    return { a, i: L.act[a], k: w.items[L.act[a]].k, v: sgn * base, x1: Math.floor(w.x) + sgn * 4 + mid, t: 0, L, W, forced: true };
  }
  /** 回した結果を、記録に入れる(回す前に呼ぶ = 途中で閉じても、決まった結果は残る)。pl = plan の返した物 */
  function commit(w, pl) {
    const it = w.items[pl.i];
    w.hist.push(it.k); if (w.hist.length > HIST) w.hist.splice(0, w.hist.length - HIST);
    w.n++; w.cnt[it.k] = (w.cnt[it.k] || 0) + 1;
    if (w.drop) { it.off = true; w.x = restX(w, pl.x1 - Math.floor(pl.x1)); } else w.x = pl.x1 - Math.floor(pl.x1);
    return it;
  }
  /** 最後の 1 回を取り消す。取り消した項目(無ければ null) */
  function undo(w) {
    if (!w.hist.length) return null;
    const k = w.hist.pop(), it = itemOf(w, k);
    w.n = Math.max(0, w.n - 1);
    if (it) { if (w.cnt[k] > 1) w.cnt[k]--; else delete w.cnt[k]; if (w.drop) it.off = false; }
    w.x = restX(w, w.x);
    return it;
  }
  /** 記録を消して、外した項目を全部戻す */
  function reset(w) { w.hist = []; w.n = 0; w.cnt = {}; for (const it of w.items) it.off = false; w.x = restX(w, w.x); }
  /** 外した項目だけ戻す(記録は残す) */
  function refill(w) { for (const it of w.items) it.off = false; w.x = restX(w, w.x); }
  /** 項目ごとの 当たった回数・割合・本当の確率 */
  function stats(w) {
    let tot = 0; for (const it of w.items) tot += it.w;
    return w.items.map(it => ({ it, n: w.cnt[it.k] || 0, share: w.n ? (w.cnt[it.k] || 0) / w.n : 0, p: tot ? it.w / tot : 0 }));
  }

  /* ---- 配る(QR・リンク)= ルーレットを短い字にする ---- */
  function b64u(bytes) {
    let s = ""; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    const b = typeof btoa === "function" ? btoa(s) : Buffer.from(bytes).toString("base64");
    return b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function unb64u(text) {
    const b = String(text).replace(/-/g, "+").replace(/_/g, "/");
    if (typeof atob === "function") { const s = atob(b), out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }
    return new Uint8Array(Buffer.from(b, "base64"));
  }
  /** ルーレット → 短い字(名前・項目・色・比率・外すか。記録は入れない) */
  function encode(w) {
    const data = [1, w.name, w.drop ? 1 : 0, w.items.map(it => (it.w === 1 ? [it.t, COLOR_KEYS.indexOf(it.c)] : [it.t, COLOR_KEYS.indexOf(it.c), it.w]))];
    return b64u(new TextEncoder().encode(JSON.stringify(data)));
  }
  /** 短い字 → ルーレット(読めなければ null) */
  function decode(text) {
    try {
      if (!text || String(text).length > 12000) return null;
      const d = JSON.parse(new TextDecoder().decode(unb64u(text)));
      if (!Array.isArray(d) || d[0] !== 1 || !Array.isArray(d[3])) return null;
      const items = d[3].map(e => (Array.isArray(e) ? { t: e[0], c: COLOR_KEYS[e[1]] || "", w: e[2] } : null)).filter(Boolean);
      const w = newWheel({ name: d[1], drop: d[2] === 1, items });
      return w.items.length ? w : null;
    } catch (e) { return null; }
  }

  return { MAX_TEXT, MAX_NAME, FREE_ITEMS, MAX_ITEMS, FREE_WHEELS, MAX_WHEELS, MAX_W, HIST, COLORS, COLOR_KEYS, LIGHT, MODES, PHY, DT, TARGET,
    rand32, pick, newId, cleanText, textUnits, fitText, cleanItems, nextColor, newWheel, restoreWheel, active, itemOf, layout, slotAt, nearPeg, pegCount, itemAt, restX, okRest, frac,
    phys, start, step, follow, run, choose, plan, commit, undo, reset, refill, stats, encode, decode };
});
