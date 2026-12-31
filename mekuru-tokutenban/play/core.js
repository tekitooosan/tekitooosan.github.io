/* めくる得点板(app19)= 試合の決まりと数え方の芯。画面を持たない(node でも動く = tools/test_core.js)。
   試合は「出来事の列」で持つ(点が入った・1 点戻した・次のゲームへ・コートチェンジ・サーブを替えた・数字を直した)。
   画面に出す物(点・取ったゲーム・サーブ・左右・ゲームが終わったか)は、列を頭から数え直して出す = 「元に戻す」は、列の最後を 1 つ外すだけ。
   出来事: { k: "p", t }   チーム t(0 か 1)に 1 点
           { k: "u", t }   チーム t の点を 1 つ戻す(そのゲームの、いちばん新しい 1 点)
           { k: "n" }      次のゲーム(セット)へ・最後なら試合の終わり
           { k: "w" }      コートチェンジ(手で)
           { k: "v" }      サーブを替える(手で)
           { k: "g", t, d } 取ったゲームの数を手で動かす(フリーだけ)
           { k: "e", p, g } 数字を直す(点 p = [a, b]・取ったゲーム g = [a, b]) */
(function (root) {
  "use strict";
  const C = {};

  C.FREE_LOG = 3;        /* 無料で残る記録の数 */
  C.MAX_LOG = 300;
  C.MAX_EVENTS = 6000;
  C.MAX_NAME = 14;
  C.MAX_PT = 999;

  /* 競技の形。
     unit: "game" = ゲーム(セット)が終わるたびに止まって「次へ」を待つ / "set" = テニス(ゲームは自動で数えて、セットの終わりで止まる)/ "auto" = ソフトテニス(試合の終わりだけ止まる)
     pt = 1 ゲームの点(0 = 決めない)・lead = 何点差で取るか・cap = この点で打ち切り(0 = なし)・games = 何ゲーム取れば勝ちか(0 = 決めない)
     lastPt = 最終ゲームだけの点(0 = 同じ)・final: "tb" = 最終ゲームは 7 点のファイナルゲーム
     serve: "alt" = serveN 本ずつ交代(デュースからは 1 本)/ "rally" = 点を取った側 / "game" = ゲームごとに交代 / "" = 出さない
     next: 次のゲームの最初のサーブ = "alt"(交代)か "winner"(前のゲームを取った側)
     swap: "each" = ゲームごとにコートチェンジ / "odd" = 奇数ゲームの後 / "" = しない ・ mid = 最終ゲームで、どちらかがこの点になったらチェンジ
     word: 区切りの呼び名 = "game" か "set" ・ tennis = 点を 0・15・30・40 で出す ・ set = { games, sets, tb } */
  C.SPORTS = {
    tt:   { unit: "game", pt: 11, lead: 2, cap: 0, games: 3, lastPt: 0, serve: "alt", serveN: 2, next: "alt", swap: "each", mid: 5, word: "game",
            pts: [{ pt: 11, serveN: 2, mid: 5 }, { pt: 21, serveN: 5, mid: 10 }], counts: [1, 2, 3, 4] },
    bad:  { unit: "game", pt: 21, lead: 2, cap: 30, games: 2, lastPt: 0, serve: "rally", next: "winner", swap: "each", mid: 11, word: "game",
            pts: [{ pt: 21, cap: 30, mid: 11 }, { pt: 15, cap: 21, mid: 8 }, { pt: 11, cap: 15, mid: 6 }], counts: [1, 2, 3] },
    vb:   { unit: "game", pt: 25, lead: 2, cap: 0, games: 3, lastPt: 15, serve: "rally", next: "alt", swap: "each", mid: 8, word: "set",
            pts: [{ pt: 25, lastPt: 15, mid: 8 }, { pt: 21, lastPt: 15, mid: 8 }, { pt: 15, lastPt: 15, mid: 8 }], counts: [1, 2, 3] },
    st:   { unit: "auto", pt: 4, lead: 2, cap: 0, games: 4, lastPt: 0, final: "tb", tbPt: 7, serve: "game", next: "alt", swap: "odd", mid: 0, word: "game",
            pts: [{ pt: 4 }], counts: [3, 4, 5] },
    tn:   { unit: "set", pt: 4, lead: 2, cap: 0, games: 0, lastPt: 0, tbPt: 7, serve: "game", next: "alt", swap: "odd", mid: 0, word: "set", tennis: true,
            set: { games: 6, sets: 2, tb: true }, pts: [{ sg: 6 }, { sg: 4 }, { sg: 8 }], counts: [1, 2, 3] },
    free: { unit: "game", pt: 0, lead: 1, cap: 0, games: 0, lastPt: 0, serve: "", next: "alt", swap: "", mid: 0, word: "game", pts: [{ pt: 0 }], counts: [0] },
  };
  C.ORDER = ["tt", "bad", "vb", "st", "tn", "free"];

  const int = (v, lo, hi, d) => (typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : d);

  /** 競技 id と、選んだ形(o = { pi: 点の選び方の番号, n: 取るゲーム(セット)の数, noAd: テニスのノーアド, auto: コートチェンジを自動で, own: 自分で決めた数字 })から、決まりを作る */
  C.rule = function (id, o) {
    const base = C.SPORTS[id] || C.SPORTS.free;
    o = o || {};
    const r = {};
    for (const k in base) if (k !== "pts" && k !== "counts") r[k] = base[k];
    r.id = C.SPORTS[id] ? id : "free";
    if (base.set) r.set = { games: base.set.games, sets: base.set.sets, tb: base.set.tb };
    const p = base.pts[int(o.pi, 0, base.pts.length - 1, 0)];
    for (const k in p) { if (k === "sg") r.set.games = p.sg; else r[k] = p[k]; }
    if (base.counts.indexOf(o.n) >= 0) { if (r.set) r.set.sets = o.n; else r.games = o.n; }
    if (r.tennis && o.noAd) r.lead = 1;
    if (o.own && typeof o.own === "object" && !r.set && r.unit === "game") {
      /* 自分で決める(フル版): 点・点差・打ち切り・ゲーム数・最終ゲームの点・サーブの本数 */
      const w = o.own;
      r.pt = int(w.pt, 0, 99, r.pt);
      r.lead = int(w.lead, 1, 2, r.lead);
      r.cap = int(w.cap, 0, 199, 0);
      if (r.cap && r.cap < r.pt) r.cap = 0;
      r.games = r.pt ? int(w.games, 0, 9, r.games) : 0;
      r.lastPt = r.pt ? int(w.lastPt, 0, 99, 0) : 0;
      if (r.lastPt === r.pt) r.lastPt = 0;
      if (r.serve === "alt") r.serveN = int(w.serveN, 1, 9, r.serveN);
      r.mid = r.pt ? Math.min(r.mid, Math.max(0, Math.ceil((r.lastPt || r.pt) / 2))) : 0;
      if (!r.pt) { r.serve = ""; r.swap = ""; }
      r.own = true;
    }
    if (o.auto === false) { r.swap = ""; r.mid = 0; }
    if (!r.pt && !r.set) { r.unit = "game"; r.games = 0; }
    return r;
  };

  /* ---- 数え直し ---- */
  function ptsOf(s) { const p = [s.base[0], s.base[1]]; for (const t of s.seq) p[t]++; return p; }
  function isFinal(r, s) { return !r.set && r.games >= 2 && s.games[0] === r.games - 1 && s.games[1] === r.games - 1; }
  function isTb(r, s) { return r.set ? (r.set.tb && s.games[0] === r.set.games && s.games[1] === r.set.games) : (r.final === "tb" && isFinal(r, s)); }
  function target(r, s) { if (isTb(r, s)) return r.tbPt || 7; if (r.lastPt && isFinal(r, s)) return r.lastPt; return r.pt; }
  function gameWon(r, s) {
    const T = target(r, s); if (!T) return -1;
    const p = ptsOf(s), tb = isTb(r, s), lead = tb ? 2 : r.lead, cap = tb || (r.lastPt && isFinal(r, s)) ? 0 : r.cap;
    let w = -1;
    for (let t = 0; t < 2; t++) if (p[t] >= T && (p[t] - p[1 - t] >= lead || (cap && p[t] >= cap))) { if (w < 0 || p[t] > p[w]) w = t; }
    return w;
  }
  /* 点が動いた後: ゲームが決まったか。テニスとソフトテニスは、ゲームをその場で数える */
  function settle(r, s) {
    const w = gameWon(r, s);
    if (r.unit === "game") { s.over = w; return; }
    if (w < 0) return;
    const p = ptsOf(s), tb = isTb(r, s);
    s.games[w]++; s.gi++; s.seq = []; s.base = [0, 0]; s.prevW = w;
    if (r.set) {
      const G = r.set.games, a = s.games[w], b = s.games[1 - w];
      if ((a >= G && a - b >= 2) || tb) { s.over = w; s.tbScore = tb ? p : null; }
    } else if (r.games && s.games[w] >= r.games) { s.over = w; s.tbScore = tb ? p : null; }
  }
  function advance(r, s) {
    const w = s.over; s.over = -1;
    if (r.unit === "game") {
      s.log.push({ p: ptsOf(s), w });
      s.games[w]++; s.gi++; s.seq = []; s.base = [0, 0]; s.prevW = w;
      if (r.games && s.games[w] >= r.games) s.win = w;
    } else if (r.set) {
      s.log.push({ g: s.games.slice(), w, tb: s.tbScore });
      s.chg += Math.floor((s.games[0] + s.games[1] + 1) / 2);
      s.sets[w]++; s.games = [0, 0]; s.tbScore = null;
      if (s.sets[w] >= r.set.sets) s.win = w;
    } else {
      s.win = w;
    }
  }
  function apply(r, s, e) {
    if (!e || s.win >= 0) return;
    switch (e.k) {
      case "p":
        if (s.over >= 0 || (e.t !== 0 && e.t !== 1)) return;
        if (ptsOf(s)[e.t] >= C.MAX_PT) return;
        s.seq.push(e.t); settle(r, s); break;
      case "u": {
        if (e.t !== 0 && e.t !== 1) return;
        if (r.unit !== "game" && s.over >= 0) return;
        const i = s.seq.lastIndexOf(e.t);
        if (i >= 0) s.seq.splice(i, 1); else if (s.base[e.t] > 0) s.base[e.t]--; else return;
        settle(r, s); break;
      }
      case "n": if (s.over >= 0) advance(r, s); break;
      case "w": s.man ^= 1; break;
      case "v": s.flip ^= 1; break;
      case "g":
        if (r.pt || r.set || (e.t !== 0 && e.t !== 1)) return;
        s.games[e.t] = Math.max(0, Math.min(99, s.games[e.t] + (e.d < 0 ? -1 : 1))); break;
      case "e":
        if (!Array.isArray(e.p)) return;
        s.base = [int(e.p[0], 0, C.MAX_PT, 0), int(e.p[1], 0, C.MAX_PT, 0)]; s.seq = [];
        if (Array.isArray(e.g) && !r.set) s.games = [int(e.g[0], 0, 99, 0), int(e.g[1], 0, 99, 0)];
        s.over = -1; settle(r, s);
        /* 取ったゲームを直した結果、もう勝ちが決まっている数になっていたら、そこで試合の終わり */
        if (r.unit === "game" && r.games && s.over < 0) for (let t = 0; t < 2; t++) if (s.games[t] >= r.games) { s.win = t; break; }
        break;
      default: break;
    }
  }
  function serveOf(r, s) {
    if (!r.serve) return -1;
    const p = ptsOf(s), n = p[0] + p[1];
    let who;
    if (r.serve === "alt") {
      const T = target(r, s), d = 2 * (T - 1), N = Math.max(1, r.serveN || 2);
      const k = n < d ? Math.floor(n / N) : Math.floor(d / N) + (n - d);
      who = (s.gi + k) % 2;
    } else if (r.serve === "rally") {
      if (s.seq.length) who = s.seq[s.seq.length - 1];
      else who = s.gi === 0 ? 0 : (r.next === "winner" && s.prevW >= 0 ? s.prevW : s.gi % 2);
    } else {
      who = s.gi % 2;
      /* タイブレーク(テニス)= 1 本目の後に交代・その後は 2 本ずつ / ファイナルゲーム(ソフトテニス)= はじめから 2 本ずつ交代(日本ソフトテニス連盟の審判マニュアル) */
      if (isTb(r, s)) who = (who + (r.set ? Math.floor((n + 1) / 2) : Math.floor(n / 2))) % 2;
    }
    return (who + s.flip) % 2;
  }
  function swappedOf(r, s) {
    let k = s.man;
    const p = ptsOf(s), n = p[0] + p[1];
    if (r.swap === "each") k += s.gi;
    else if (r.swap === "odd") k += s.chg + Math.floor((s.games[0] + s.games[1] + 1) / 2);
    if (r.swap) {
      if (isTb(r, s)) k += r.set ? Math.floor(n / 6) : (n < 2 ? 0 : 1 + Math.floor((n - 2) / 4));
      else if (r.mid && isFinal(r, s) && Math.max(p[0], p[1]) >= r.mid) k += 1;
    }
    return k % 2 === 1;
  }
  const TN = ["0", "15", "30", "40"];
  function labelOf(r, s, t) {
    const p = ptsOf(s), a = p[t], b = p[1 - t];
    if (!r.tennis || isTb(r, s)) return String(a);
    if (a <= 3 && b <= 3 && !(a === 3 && b === 3)) return TN[a];
    if (a === b) return "40";
    return a > b ? "AD" : "40";
  }
  function fresh() { return { seq: [], base: [0, 0], games: [0, 0], sets: [0, 0], log: [], gi: 0, man: 0, flip: 0, over: -1, win: -1, prevW: -1, chg: 0, tbScore: null }; }
  function run(r, ev) { const s = fresh(); for (let i = 0; i < ev.length; i++) apply(r, s, ev[i]); return s; }
  function finishes(r, s) {
    if (s.over < 0) return false;
    if (r.unit === "game") return !!r.games && s.games[s.over] + 1 >= r.games;
    if (r.set) return s.sets[s.over] + 1 >= r.set.sets;
    return true;
  }
  function viewOf(r, s) {
    const p = ptsOf(s), tb = isTb(r, s), T = target(r, s);
    const v = {
      pts: p, labels: [labelOf(r, s, 0), labelOf(r, s, 1)], games: s.games.slice(), sets: s.sets.slice(), log: s.log.map(x => JSON.parse(JSON.stringify(x))),
      gi: s.gi, over: s.over, win: s.win, fin: finishes(r, s), serve: s.over >= 0 && r.unit !== "game" ? -1 : serveOf(r, s), swapped: swappedOf(r, s),
      tb, final: isFinal(r, s), target: T, tbScore: s.tbScore,
      /* いま何ゲーム目(セット目)か = 1 から */
      no: r.set ? s.sets[0] + s.sets[1] + 1 : s.games[0] + s.games[1] + 1,
      deuce: T > 0 && p[0] === p[1] && p[0] >= T - 1 && s.over < 0,
    };
    /* 試合が決まった後は、最後のゲームの点を札に残す(本物の得点板と同じ = 0 対 0 に戻さない)。点そのもの(pts)は、数え直した値のまま */
    if (s.win >= 0 && r.unit === "game" && s.log.length) { const last = s.log[s.log.length - 1]; if (last.p) v.labels = [String(last.p[0]), String(last.p[1])]; }
    return v;
  }
  /** 出来事の列から、画面に出す物を作る */
  C.view = function (r, ev) { return viewOf(r, run(r, ev || [])); };
  /** あと 1 点で、何が決まるか。返り = [チーム 0, チーム 1] それぞれ "" か "game"(ゲーム・セットを取る)か "match"(試合に勝つ) */
  C.next = function (r, ev) {
    const out = ["", ""], s0 = run(r, ev || []);
    if (s0.win >= 0 || s0.over >= 0) return out;
    for (let t = 0; t < 2; t++) {
      const s = run(r, (ev || []).concat([{ k: "p", t }]));
      if (s.over === t) out[t] = finishes(r, s) ? "match" : "game";
      else if (r.unit !== "game" && (s.games[t] > s0.games[t])) out[t] = "";      /* テニスの 1 ゲームは、ここでは知らせない(セットの時だけ) */
    }
    return out;
  };
  /** その出来事が、いまの列に足して意味があるか(何も変わらない物は足さない) */
  C.changes = function (r, ev, e) {
    const a = run(r, ev || []), b = run(r, (ev || []).concat([e]));
    return JSON.stringify(a) !== JSON.stringify(b);
  };

  /* ---- 結果(記録に残す形) ---- */
  /** 試合の結果を 1 つにまとめる。score = 取ったゲーム(セット)。決めていない形(フリー)は、点そのもの */
  C.result = function (r, ev) {
    const v = C.view(r, ev);
    const free = !r.pt && !r.set;
    let score, parts = [];
    if (r.set) {
      score = v.sets.slice();
      parts = v.log.map(x => ({ a: x.g[0], b: x.g[1], tb: x.tb ? Math.min(x.tb[0], x.tb[1]) : null }));
      if (v.win < 0 && (v.games[0] || v.games[1])) parts.push({ a: v.games[0], b: v.games[1], tb: null, live: true });
    } else if (r.unit === "auto") {
      score = v.games.slice();
    } else if (free) {
      score = v.pts.slice();
      if (v.games[0] || v.games[1]) parts = [{ a: v.games[0], b: v.games[1], sets: true }];
    } else {
      score = v.games.slice();
      parts = v.log.map(x => ({ a: x.p[0], b: x.p[1] }));
      if (v.win < 0 && (v.pts[0] || v.pts[1])) parts.push({ a: v.pts[0], b: v.pts[1], live: true });
    }
    let w = v.win;
    if (w < 0 && free) w = score[0] === score[1] ? -1 : (score[0] > score[1] ? 0 : 1);
    return { score, parts, w, done: v.win >= 0, free };
  };
  /** 何か数えたか(まっさらな試合は、記録に残さない) */
  C.touched = function (r, ev) { const v = C.view(r, ev); return v.pts[0] + v.pts[1] + v.games[0] + v.games[1] + v.sets[0] + v.sets[1] > 0; };

  /* ---- 読み上げの言葉 ---- */
  const JA_TN = { "0": "ラブ", "15": "フィフティーン", "30": "サーティー", "40": "フォーティー" };
  const EN_TN = { "0": "love", "15": "fifteen", "30": "thirty", "40": "forty" };
  /** いまの点を、審判の言い方で。names = [チーム 0, チーム 1]・lang = "ja" か "en"。サーブがある競技は、サーブの側の点から言う */
  C.call = function (r, ev, names, lang) {
    const v = C.view(r, ev), ja = lang === "ja";
    const nm = t => String((names && names[t]) || "").trim();
    const unitWord = ja ? (r.word === "set" ? "セット" : "ゲーム") : (r.word === "set" ? "set" : "game");
    if (v.win >= 0) {
      const sc = r.set ? v.sets : v.games;
      return ja ? "ゲームセット。" + sc[v.win] + " 対 " + sc[1 - v.win] + "。" + nm(v.win) : "Game, set and match. " + sc[v.win] + " to " + sc[1 - v.win] + ". " + nm(v.win);
    }
    if (v.over >= 0) {
      if (r.unit !== "game") {
        const g = v.games;
        return ja ? unitWord + "、" + nm(v.over) + "。" + g[v.over] + " 対 " + g[1 - v.over] : unitWord + ", " + nm(v.over) + ". " + g[v.over] + " " + g[1 - v.over];
      }
      return ja ? unitWord + "、" + nm(v.over) + "。" + v.pts[v.over] + " 対 " + v.pts[1 - v.over] : unitWord + ", " + nm(v.over) + ". " + v.pts[v.over] + " " + v.pts[1 - v.over];
    }
    const first = v.serve >= 0 ? v.serve : (v.swapped ? 1 : 0), a = first, b = 1 - first;
    let text;
    if (r.tennis && !v.tb) {
      const la = v.labels[a], lb = v.labels[b];
      if (v.pts[0] >= 3 && v.pts[1] >= 3) {
        if (v.pts[0] === v.pts[1]) text = ja ? "デュース" : "deuce";
        else { const lead = v.pts[0] > v.pts[1] ? 0 : 1; text = ja ? "アドバンテージ、" + nm(lead) : "advantage, " + nm(lead); }
      } else if (la === lb) text = ja ? JA_TN[la] + "、オール" : EN_TN[la] + " all";
      else text = ja ? JA_TN[la] + "、" + JA_TN[lb] : EN_TN[la] + " " + EN_TN[lb];
    } else if (v.pts[0] === v.pts[1]) {
      text = v.deuce && r.lead > 1 ? (ja ? v.pts[0] + " オール。デュース" : v.pts[0] + " all. Deuce") : (ja ? v.pts[0] + " オール" : v.pts[0] + " all");
    } else {
      text = ja ? v.pts[a] + " 対 " + v.pts[b] : v.pts[a] + " " + v.pts[b];
    }
    const nx = C.next(r, ev);
    const hot = nx[0] === "match" || nx[1] === "match" ? "match" : (nx[0] || nx[1] ? "game" : "");
    if (hot === "match") text += ja ? "。マッチポイント" : ". Match point";
    else if (hot === "game") text += ja ? "。" + unitWord + "ポイント" : ". " + (r.word === "set" ? "Set" : "Game") + " point";
    return text;
  };

  /* ---- こまごま ---- */
  /** 人が打った字を、安全な形に(見えない字を外す・余白をまとめる・max 字まで) */
  C.cleanText = function (v, max, d) {
    let s = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\ufeff]/g, "").replace(/\s+/g, " ").trim() : "";
    if (Array.from(s).length > max) s = Array.from(s).slice(0, max).join("");
    return s || d || "";
  };
  C.MAX_TITLE = 24;
  C.cleanName = function (v, d) { return C.cleanText(v, C.MAX_NAME, d); };
  /** 出来事の列を、読み込んだ記録から安全な形に直す */
  C.cleanEvents = function (list) {
    const out = [];
    if (!Array.isArray(list)) return out;
    for (const e of list) {
      if (out.length >= C.MAX_EVENTS) break;
      if (!e || typeof e !== "object") continue;
      const t = e.t === 1 ? 1 : 0;
      if (e.k === "p" || e.k === "u") out.push({ k: e.k, t });
      else if (e.k === "n" || e.k === "w" || e.k === "v") out.push({ k: e.k });
      else if (e.k === "g") out.push({ k: "g", t, d: e.d < 0 ? -1 : 1 });
      else if (e.k === "e" && Array.isArray(e.p)) {
        const x = { k: "e", p: [int(e.p[0], 0, C.MAX_PT, 0), int(e.p[1], 0, C.MAX_PT, 0)] };
        if (Array.isArray(e.g)) x.g = [int(e.g[0], 0, 99, 0), int(e.g[1], 0, 99, 0)];
        out.push(x);
      }
    }
    return out;
  };
  C.int = int;
  C.dayKey = function (d) { const z = n => (n < 10 ? "0" : "") + n; return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); };

  root.FS_CORE = C;
  if (typeof module !== "undefined" && module.exports) module.exports = C;
})(typeof window !== "undefined" ? window : globalThis);
