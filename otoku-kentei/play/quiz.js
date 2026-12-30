/* お得検定(app18)= 検定。級の一覧・きょうの 5 問・問題の画面(橙の台)・結果(黒の台)・検定証の絵。
   1 問の流れ = 問題を出す(0.3 秒は押せない)→ 時間を計る → 選ぶ(か、時間切れ)→ 答えと訳を見せる →「つぎへ」。勝手には進めない(読んでいる途中で、画面を変えない)。
   アプリを離れている間・「やめますか」の面が出ている間は、時計を止める。 */
(function (root) {
  "use strict";
  const OT = root.OT, C = OT.C, W = OT.W, t = OT.t, h = OT.h, $ = OT.$, S = OT.S;
  const LANG = OT.lang(), JA = LANG === "ja", LET = "AB";
  const Qz = OT.quiz = {};
  let run = null, raf = 0;
  const zOf = n => W.Z[n - 1], zName = n => zOf(n)[LANG].name;
  const levelIndex = id => C.LEVELS.findIndex(L => L.id === id);
  /** いま受けられる、いちばん上の級(まだ受かっていない最初の級)の番号。全部受かっていたら −1 */
  Qz.nextIndex = function () { for (let i = 0; i < C.LEVELS.length; i++) if (!S.quiz.pass[C.LEVELS[i].id]) return i; return -1; };
  const lockedByShop = li => li >= C.FREE_LEVELS && !OT.owned;

  /* ---- 級の一覧 ---- */
  Qz.draw = function () {
    if (!OT.ready || S.tab !== "quiz") return;
    const box = $("quizScroll"), kids = [], today = OT.today(), dd = S.quiz.daily, doneToday = dd.day === today && dd.marks.length === C.DAILY;
    kids.push(h("div", { class: "hero" }, h("h1", { text: t("quizLead") }), h("p", { text: t("quizSub") })));
    /* きょうの 5 問 */
    const dtx = [h("b", { text: t("daily") })];
    if (doneToday) { const mk = h("div", { class: "marks" }); for (const c of dd.marks) mk.appendChild(h("i", { class: c === "1" ? "" : "x" })); dtx.push(mk); }
    else dtx.push(h("small", { text: t("dailySub") }));
    const daily = OT.btn("daily", [h("span", { class: "d5", text: "5" }), h("div", { class: "dt" }, dtx), h("span", { class: "dd", text: doneToday ? (dd.streak > 1 ? t("dailyStreak", dd.streak) : t("dailyDone", dd.score)) : t("play") })], () => { if (doneToday) Qz.showDaily(); else Qz.start("daily"); });
    daily.id = "dailyBtn";
    kids.push(daily);
    /* 級 */
    const nx = Qz.nextIndex();
    C.LEVELS.forEach((L, li) => {
      const pass = S.quiz.pass[L.id], isNext = li === nx, far = !pass && !isNext, lock = lockedByShop(li);
      const names = L.types.filter(n => C.typesFor(LANG).indexOf(n) >= 0).map(zName);
      /* 題 = 仕掛けの名前を並べた物。折るのは、名前の切れ目だけ(名前の途中で折らない) */
      const title = h("b");
      if (L.tie) title.textContent = t("lv1");
      else names.forEach((nm, k) => { if (k) title.appendChild(document.createTextNode(JA ? "・" : ", ")); title.appendChild(h("span", { class: "nw", text: nm })); });
      const st = h("span", { class: lock ? "lock" : pass ? "ok" : isNext ? "go" : "re" });
      if (lock) { st.appendChild(OT.ico("lock")); st.appendChild(document.createTextNode(t("locked"))); } else st.textContent = pass ? t("passed") : isNext ? t("play") : "";
      const row = OT.btn("lv" + (pass ? " pass" : "") + (far ? " far" : ""), [
        h("div", { class: "ln" }, h("b", { text: String(L.id) }), h("small", { text: JA ? "級" : "LV" })),
        h("div", { class: "lt" }, title, h("small", { text: pass ? t("resScore", C.RUN, pass.n) + (pass.sec ? " · " + t("resTime", pass.sec.toFixed(1)) : "") : t("lvSub", L.sec) })),
        h("div", { class: "ls" }, st),
      ], () => { if (far) { OT.toast(t("lvFar", C.LEVELS[nx].id)); return; } if (lock) { if (OT.ui) OT.ui.full("level"); return; } Qz.start("level", li); });
      row.setAttribute("data-lv", String(L.id));
      kids.push(row);
    });
    /* 名人戦(1 級に受かった後) */
    if (S.quiz.pass[1]) {
      const row = OT.btn("lv pass", [h("div", { class: "ln" }, h("b", { text: "∞" }), h("small", { text: "" })), h("div", { class: "lt" }, h("b", { text: t("master") }), h("small", { text: S.quiz.master > 0 ? t("masterBest", S.quiz.master) : t("masterSub") })), h("div", { class: "ls" }, h("span", { class: "go", text: t("play") }))], () => { if (!OT.owned) { if (OT.ui) OT.ui.full("level"); return; } Qz.start("master"); });
      row.setAttribute("data-lv", "master");
      kids.push(row);
    }
    OT.fill(box, kids);
  };

  /* ---- 問題の札 ---- */
  function bars(n) { const b = h("div", { class: "bars" }); for (let i = 0; i < n; i++) b.appendChild(h("i")); return b; }
  function qlabel(d, letter, both) {
    const bundle = d.mods.find(m => m.t === "bundle"), spoken = { month: 1, year: 1, day: 1, days30: 1, once: 1, pass: 1 }[d.say];
    const qt = (!spoken && d.unit !== "none" ? C.plain(d.qty) + OT.unit(d.unit) : "");
    const pre = d.say === "bundle" && bundle ? t("s_bundle", bundle.n) : d.say === "pass" ? t("s_pass", C.plain(d.qty)) : spoken ? t("s_" + d.say) : "";
    const price = OT.money(d.say === "bundle" && bundle ? bundle.a : d.price);
    const pr = h("div", { class: "pr" + ((pre + price).length > (JA ? 9 : 12) ? " long" : "") }, pre ? h("small", { text: pre }) : null, price);
    const bd = h("div", { class: "bd" });
    let offs = 0;
    for (const m of d.mods) { if (m.t === "bundle") continue; bd.appendChild(h("span", { text: OT.modText(m, m.t === "off" ? offs : 0) })); if (m.t === "off") offs++; }
    if (d.say === "freeship") bd.appendChild(h("span", { class: "l", text: t("b_freeship") }));
    if (d.say === "big") bd.appendChild(h("span", { class: "l", text: t("b_big") }));
    if (both.tax) bd.appendChild(h("span", { class: "l", text: d.tax.mode === "ex" ? t("b_taxEx") + " +" + C.plain(d.tax.rate) + "%" : t("b_taxIn") }));
    if (d.count > 1) bd.appendChild(h("span", { class: "n", text: t("buyN", d.count) }));
    if (!bd.childNodes.length) bd.classList.add("empty");
    const el = h("button", { class: "qlab", "data-pick": letter.toLowerCase() },
      h("div", { class: "qb", "data-win": t("best") }, h("span", { class: "let", text: letter }), h("span", { class: "nm", text: t("p_" + d.label) }), h("span", { class: "qt", text: qt })),
      h("div", { class: "qm" }, pr, bars(13)), bd, h("div", { class: "uc" }));
    return el;
  }
  /** 答えの後に見せる 1 行(単価か、実質の額) */
  function ucLine(q, d, ub) {
    const e = C.evalDeal(d);
    if (q.dim === "each") return [h("em", { text: t("real") }), OT.money(e.eff / (d.count || 1)) + (d.count > 1 ? (JA ? " / 1 個" : " each") : "")];
    const p = C.per(q.dim, q.sys, Math.min(q.ua, q.ub), LANG);
    return [h("em", { text: JA ? OT.perLabel(p) + "あたり" : "per " + OT.perLabel(p) }), OT.unitMoney(ub * p.k)];
  }
  /** 訳の 1 行 */
  function whyText(q) {
    const w = q.why || [], m = OT.money, u = OT.unitMoney, p = C.pct;
    switch (q.type) {
      case 2: return t("w2", C.plain(w[0]), m(w[1]));
      case 3: return t("w3", m(w[0]), m(w[1]));
      case 4: return t("w4", w[0], m(w[1]), u(w[2]));
      case 5: return t("w5", C.plain(w[0]), u(w[1]));
      case 6: return t("w6", w[0], w[1], p(w[2]));
      case 7: return t("w7", C.plain(w[0]), p(w[1]));
      case 8: return t("w8", C.plain(w[0]), p(w[1]));
      case 9: return t("w9", C.plain(w[0]), C.plain(w[1]), p(w[2]), C.plain(w[3]));
      case 10: return t("w10", m(w[0]), m(w[1]), m(w[2]));
      case 11: return t("w11", m(w[0]), p(w[1]));
      case 12: return t("w12", m(w[0]), u(w[1]));
      case 13: return t("w13", w[0], m(w[1]), u(w[2]));
      case 14: return t("w14");
      case 15: return t("w15", u(w[0]), w[1], m(w[2]));
      default: return t("w1");
    }
  }
  Qz.whyText = whyText;

  /* ---- 始める ---- */
  Qz.start = function (kind, li) {
    OT.closePad(true); if (OT.sheetOn) OT.closeSheet();
    const seedQ = OT.Q.get("seed");
    if (kind === "level") {
      const L = C.LEVELS[li]; if (!L || lockedByShop(li)) return;
      const tries = S.quiz.tries[L.id] || 0; S.quiz.tries[L.id] = tries + 1;
      const r = C.makeRun(li, seedQ != null ? seedQ : tries, LANG);
      run = { kind, li, level: L.id, qs: r.qs, sec: r.sec, tie: r.tie, name: t("kyu", L.id) };
    } else if (kind === "daily") {
      const day = OT.today(), r = C.daily(day, LANG);
      run = { kind, day, qs: r.qs, sec: r.sec, tie: false, name: t("daily"), zukan: r.zukan };
    } else {
      if (!OT.owned) return;
      run = { kind: "master", seed: seedQ != null ? seedQ : String(OT.now()), qs: [], sec: 7, tie: true, name: t("master") };
      run.qs.push(C.masterQuestion(run.seed, 0, LANG));
    }
    run.i = 0; run.marks = []; run.times = []; run.missed = []; run.news = [];
    OT.save();
    OT.redrawn();
    const el = $("run"); el.className = "on"; OT.post({ k: "bar", light: false });
    showQ();
    if (!raf) raf = requestAnimationFrame(tick);
  };
  function top() {
    const total = run.kind === "master" ? 0 : run.qs.length;
    const x = OT.btn("", OT.ico("close"), () => Qz.askQuit());
    x.id = "runX"; x.setAttribute("aria-label", t("quit"));
    OT.fill($("runTop"), [h("div", { class: "qn" }, t("q", run.i + 1), total ? h("small", { text: t("of", total) }) : null), h("div", { class: "name", text: run.name }), x]);
    const dots = $("dots"); dots.textContent = "";
    if (total) for (let i = 0; i < total; i++) dots.appendChild(h("i", { class: i < run.marks.length ? (run.marks[i] ? "ok" : "ng") : i === run.i ? "cur" : "" }));
    dots.style.visibility = total ? "" : "hidden";
  }
  function showQ() {
    const q = run.qs[run.i], both = { tax: q.a.tax.mode !== q.b.tax.mode };
    top();
    const stage = $("stage"), kids = [h("div", { id: "ask", text: t("quizLead") })];
    const a = qlabel(q.a, "A", both), b = qlabel(q.b, "B", both);
    a.addEventListener("click", () => answer("a")); b.addEventListener("click", () => answer("b"));
    kids.push(a);
    if (run.tie) { const s = h("button", { id: "sameBtn", "data-pick": "same", text: t("pickSame") }); s.addEventListener("click", () => answer("same")); kids.push(s); }
    kids.push(b);
    kids.push(h("div", { id: "fb" }));
    if (a.querySelector(".bd.empty") && b.querySelector(".bd.empty")) stage.classList.add("bare"); else stage.classList.remove("bare");
    stage.classList.remove("fbOn");
    OT.fill(stage, kids);
    run.phase = "ask"; run.left = run.sec * 1000; run.last = performance.now(); run.lock = performance.now() + 300; run.shownAt = performance.now();
    $("timerBar").style.transform = "scaleX(1)";
  }
  function tick(now) {
    raf = 0;
    if (!run) return;
    if (run.phase === "ask") {
      const dt = Math.max(0, Math.min(250, now - run.last)); run.last = now;
      if (!run.paused && OT.front !== false && !OT.sheetOn) run.left -= dt;
      $("timerBar").style.transform = "scaleX(" + Math.max(0, run.left / (run.sec * 1000)).toFixed(4) + ")";
      if (run.left <= 0) answer(null);
    }
    raf = requestAnimationFrame(tick);
  }
  Qz.away = function () { if (run) run.paused = true; };
  Qz.back = function () { if (run) { run.paused = false; run.last = performance.now(); } };
  function answer(pick) {
    if (!run || run.phase !== "ask") return;
    if (pick && performance.now() < run.lock) return;
    const q = run.qs[run.i], ok = pick === q.ans, used = pick ? (run.sec * 1000 - Math.max(0, run.left)) / 1000 : run.sec;
    run.phase = "shown"; run.marks.push(ok ? 1 : 0); run.times.push(used);
    /* 時間切れは、指の動きと関係なく画面が変わる = 出て来た「つぎへ」は、0.7 秒 受けない(押そうとしていた札の所に出る) */
    run.nextLock = pick ? 0 : performance.now() + 700;
    if (!ok && run.missed.indexOf(q.type) < 0) run.missed.push(q.type);
    OT.redrawn();
    const stage = $("stage"), la = stage.querySelector('[data-pick="a"]'), lb = stage.querySelector('[data-pick="b"]'), ls = stage.querySelector('[data-pick="same"]');
    for (const [el, key, d, ub] of [[la, "a", q.a, q.ua], [lb, "b", q.b, q.ub]]) {
      el.disabled = true; el.classList.add("shown");
      if (q.ans === key) el.classList.add("best"); else if (q.ans !== "same") el.classList.add("lose");
      if (pick === key) el.classList.add("picked");
      OT.fill(el.querySelector(".uc"), ucLine(q, d, ub));
    }
    if (ls) { ls.disabled = true; ls.classList.add(q.ans === "same" ? "best" : "lose"); }
    top();
    /* 判子 */
    const st = h("div", { class: "stampBig" + (ok ? "" : " ng"), text: ok ? t("correct") : pick ? t("wrong") : t("timeout") });
    stage.appendChild(st); void st.offsetWidth; st.classList.add("go");
    OT.sfx(ok ? "ok" : "ng", 0.9); OT.hap(ok ? "success" : "error");
    /* 図鑑に入る */
    const isNew = OT.ui ? OT.ui.find(q.type) : false;
    if (isNew) run.news.push(q.type);
    const last = run.kind === "master" ? !ok : run.i >= run.qs.length - 1;
    const fb = $("fb"), kids = [h("div", { class: "fh" }, h("b", { class: ok ? "ok" : "", text: ok ? t("correct") : pick ? t("wrong") : t("timeout") }), h("span", { text: q.ans === "same" ? t("same") : t("winsBy", C.pct(q.diff)) })), h("p", { text: (q.ans === "same" ? "" : "") + whyText(q) })];
    if (isNew) kids.push(h("div", { class: "zn" }, h("i", { text: t("foundNo", ("0" + q.type).slice(-2)) }), zName(q.type) + " — " + t("found")));
    const nb = OT.btn("pill o", [last ? t("seeResult") : t("nextQ")], () => next());
    nb.id = "nextBtn"; kids.push(nb);
    OT.fill(fb, kids);
    stage.style.setProperty("--fbh", fb.offsetHeight + "px"); stage.classList.add("fbOn");
    requestAnimationFrame(() => fb.classList.add("on"));
    if (isNew) setTimeout(() => OT.sfx("found", 0.7), 420);
    OT.save();
  }
  Qz.answer = answer;
  function next() {
    if (!run || run.phase !== "shown" || performance.now() < (run.nextLock || 0)) return;
    OT.redrawn();
    const lastOk = run.marks[run.marks.length - 1] === 1;
    if (run.kind === "master") { if (!lastOk) return finish(); run.i++; run.qs.push(C.masterQuestion(run.seed, run.i, LANG)); return showQ(); }
    if (run.i >= run.qs.length - 1) return finish();
    run.i++; showQ();
  }
  Qz.next = next;
  Qz.askQuit = function () {
    if (!run) return;
    if (run.phase === "done") { Qz.close(); return; }
    const body = [h("p", { class: "lead", text: t("quitAsk") }), h("div", { class: "toolBtns" }, OT.btn("pill w wide", [t("quitNo")], () => OT.closeSheet()), OT.btn("pill k wide", [t("quitYes")], () => { OT.closeSheet(); if (run && run.kind === "master" && run.marks.indexOf(1) >= 0) finish(); else Qz.close(); }))];
    OT.sheet(t("quit"), body, { name: "quit" });
  };
  Qz.close = function () {
    OT.redrawn();
    run = null; $("run").className = ""; $("stage").textContent = ""; $("result").textContent = ""; OT.post({ k: "bar", light: false });
    if (S.tab === "quiz") Qz.draw();
  };
  Qz.state = () => run;

  /* ---- 結果 ---- */
  const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  function missList(list) {
    if (!list.length) return null;
    const box = h("div", { class: "miss" }, h("h3", { text: t("resMiss") }));
    for (const n of list) box.appendChild(OT.btn("", [h("i", { text: t("foundNo", ("0" + n).slice(-2)) }), zName(n), OT.ico("go")], () => { if (OT.ui) OT.ui.zukanDetail(n); }));
    return box;
  }
  function finish() {
    const n = run.marks.reduce((x, y) => x + y, 0), total = run.marks.length, sec = avg(run.times), res = $("result"), kids = [], btns = h("div", { class: "btns" });
    run.phase = "done";
    $("run").className = "on dark fin"; OT.post({ k: "bar", light: true });
    OT.fill($("runTop"), [h("div", { class: "qn", text: "" }), h("div", { class: "name", text: "" }), (() => { const x = OT.btn("", OT.ico("close"), () => Qz.close()); x.id = "runX"; x.setAttribute("aria-label", t("close")); return x; })()]);
    if (run.kind === "level") {
      const pass = n >= C.PASS, L = C.LEVELS[run.li], first = pass && !S.quiz.pass[L.id], old = S.quiz.pass[L.id];
      if (pass && (!old || n > old.n || (n === old.n && sec < (old.sec || 99)))) S.quiz.pass[L.id] = { n, sec: Math.round(sec * 10) / 10, day: OT.today() };
      if (first) { S.stat.passes++; OT.ripen(); }
      kids.push(h("div", { class: "rk", text: (JA ? "" : "") + t("kyu", L.id).toUpperCase() }));
      kids.push(h("div", { class: "rh" + (pass ? " ok" : ""), id: "resHead", text: pass ? t("resPass") : t("resFail") }));
      kids.push(h("div", { class: "rl" }, h("span", null, String(n), h("small", { text: "/ " + total })), h("span", null, sec.toFixed(1), h("small", { text: JA ? "秒" : "sec" }))));
      if (!pass) kids.push(h("p", { class: "rn", text: t("resNeed", C.PASS - n) }));
      if (pass) {
        const cv = document.createElement("canvas"); cv.width = 1200; cv.height = 1500; cv.id = "certCanvas";
        Qz.cert(cv, L.id, n, total, sec, OT.today());
        kids.push(h("div", { class: "cert" }, cv));
        btns.appendChild(OT.btn("pill o", [t("resCert")], () => Qz.shareCert(cv, L.id)));
        if (run.li < C.LEVELS.length - 1) { const li2 = run.li + 1; btns.appendChild(OT.btn("pill w", [t("resNext")], () => { if (lockedByShop(li2)) { if (OT.ui) OT.ui.full("level"); return; } Qz.start("level", li2); })); }
      } else {
        const ml = missList(run.missed); if (ml) kids.push(ml);
        const li = run.li; btns.appendChild(OT.btn("pill o", [t("again")], () => Qz.start("level", li)));
      }
      btns.appendChild(OT.btn("pill g", [t("resBack")], () => Qz.close()));
      OT.sfx(pass ? "pass" : "miss", 0.9); OT.hap(pass ? "success" : "medium");
      if (pass) { const my = run; setTimeout(() => { if (run === my && performance.now() - (OT.touched || 0) > 2400) OT.askQuiet(); }, 2600); }
    } else if (run.kind === "daily") {
      const dd = S.quiz.daily, day = run.day, yest = C.dayNumber(day) - C.dayNumber(dd.day) === 1;
      dd.streak = dd.day === day ? Math.max(1, dd.streak) : yest ? dd.streak + 1 : 1;
      dd.day = day; dd.score = n; dd.marks = run.marks.join("");
      const fresh = OT.ui ? OT.ui.find(run.zukan) : false;
      dailyBody(kids, btns, dd, fresh ? run.zukan : 0);
      OT.sfx(n >= 4 ? "pass" : "stamp", 0.8); OT.hap("success");
    } else {
      /* 続けて当てた数(途中でやめた時も、そこまでを数える) */
      const cnt = n, best = cnt > S.quiz.master;
      if (best) S.quiz.master = cnt;
      kids.push(h("div", { class: "rk", text: t("master").toUpperCase() }));
      kids.push(h("div", { class: "rh ok", id: "resHead", text: String(cnt) }));
      kids.push(h("p", { class: "rn", text: t("resMaster", cnt) + (best && cnt > 0 ? " — " + t("resMasterBest") : "") }));
      const ml = missList(run.missed); if (ml) kids.push(ml);
      btns.appendChild(OT.btn("pill o", [t("again")], () => Qz.start("master")));
      btns.appendChild(OT.btn("pill w", [t("resDailyShare")], () => { if (OT.once("share")) OT.post({ k: "share", t: t("shareMaster", cnt) + " " + OT.STORE }); }));
      btns.appendChild(OT.btn("pill g", [t("resBack")], () => Qz.close()));
      OT.sfx("stamp", 0.8); OT.hap("medium");
    }
    kids.push(btns);
    OT.fill(res, kids); res.scrollTop = 0;
    fitCert(res);
    OT.save();
  }
  /** 検定証を、縦横の比のまま、結果の面に入る大きさにする。
      1.0.0 (611) は、縦 932 より小さい iPhone の全部で、検定証の高さだけが縮んで、絵がつぶれて出ていた(結果の面は縦に並べる箱 = 入り切らない分を、縮められる子が引き受ける)。
      幅 176 より小さくはしない(読めない)= その時は、面を送ってもらう */
  function fitCert(res) {
    const c = res.querySelector(".cert"); if (!c) return;
    c.style.width = "";
    /* 入り切らない分 = 最後の子(ボタンの段)の下の端 + 面の下の余白 − 面の下の端。scrollHeight は使わない(WebKit は、はみ出しが下の余白の中に収まっている間、送れる長さに数えない = 余白が食われたままになる) */
    const box = res.getBoundingClientRect(), last = res.lastElementChild.getBoundingClientRect(), h0 = c.getBoundingClientRect().height;
    if (!(box.height > 0) || !(h0 > 0)) return;          /* 面が、まだ並べられていない(大きさ 0)= 触らない */
    const over = Math.ceil(last.bottom + (parseFloat(getComputedStyle(res).paddingBottom) || 0) - box.bottom);
    if (over > 0) c.style.width = Math.max(176, Math.floor((h0 - over) * 0.8)) + "px";
  }
  function dailyBody(kids, btns, dd, newZ) {
    kids.push(h("div", { class: "rk", text: t("resDaily").toUpperCase() + "  " + dd.day.replace(/-/g, ".") }));
    kids.push(h("div", { class: "rh ok", id: "resHead" }, String(dd.score), h("small", { style: "font-family: var(--fd); font-size: 0.42em; margin-left: 8px; color: #fff", text: "/ " + C.DAILY })));
    const mk = h("div", { class: "marksBig" }); for (const c of dd.marks) mk.appendChild(h("i", { class: c === "1" ? "" : "x" })); kids.push(mk);
    if (dd.streak > 1) kids.push(h("p", { class: "rn", text: t("dailyStreak", dd.streak) }));
    if (newZ) { const box = h("div", { class: "miss" }, h("h3", { text: t("found") })); box.appendChild(OT.btn("", [h("i", { text: t("foundNo", ("0" + newZ).slice(-2)) }), zName(newZ), OT.ico("go")], () => { if (OT.ui) OT.ui.zukanDetail(newZ); })); kids.push(box); }
    btns.appendChild(OT.btn("pill o", [t("resDailyShare")], () => {
      if (!OT.once("share")) return;
      let sq = ""; for (const c of dd.marks) sq += c === "1" ? "\u{1F7E7}" : "\u2B1C";
      OT.post({ k: "share", t: t("shareDaily", dd.score, sq) + " " + OT.STORE });
    }));
    btns.appendChild(OT.btn("pill g", [t("resBack")], () => Qz.close()));
  }
  /** きょうの 5 問の結果を、もう一度見る */
  Qz.showDaily = function () {
    const dd = S.quiz.daily; if (dd.marks.length !== C.DAILY) return;
    OT.redrawn();
    run = { kind: "daily", phase: "done", name: t("daily"), marks: [], times: [], missed: [], news: [] };
    $("run").className = "on dark fin"; OT.post({ k: "bar", light: true });
    OT.fill($("runTop"), [h("div", { class: "qn", text: "" }), h("div", { class: "name", text: "" }), (() => { const x = OT.btn("", OT.ico("close"), () => Qz.close()); x.id = "runX"; x.setAttribute("aria-label", t("close")); return x; })()]);
    const kids = [], btns = h("div", { class: "btns" });
    dailyBody(kids, btns, dd, 0); kids.push(btns);
    OT.fill($("result"), kids);
  };

  /* ---- 検定証(1200 × 1500 の絵)---- */
  Qz.cert = function (cv, level, n, total, sec, day) {
    const g = cv.getContext("2d"), Wd = cv.width, Hd = cv.height, ink = "#111111", box = "#f4580b", paper = "#f7f3ea";
    g.fillStyle = paper; g.fillRect(0, 0, Wd, Hd);
    /* 枠: 橙の太い帯 + 内側に細い黒い線 */
    g.fillStyle = box; g.fillRect(0, 0, Wd, 46); g.fillRect(0, Hd - 46, Wd, 46); g.fillRect(0, 0, 46, Hd); g.fillRect(Wd - 46, 0, 46, Hd);
    g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(78, 78, Wd - 156, Hd - 156);
    g.textBaseline = "alphabetic"; g.fillStyle = ink;
    /* 1 行をまん中に置く = 字の「見えている所」(インク)の左右の端で合わせる(字の箱の幅で合わせると、最後の「。」や、広げた字の間の分だけ左へ寄って見える)。
       sp = 字の間。max = 入れる幅(越える行は、字と字の間を一緒に縮める) */
    const spaced = "letterSpacing" in g;          /* 古い WebKit は、字の間を広げられない */
    /* インクの左右の端(書き始めの点から)。別の画布に 1 回描いて、点で測る(measureText の actualBoundingBox は、WebKit では字の箱の幅を返す = 使えない) */
    let probe = null;
    const inkOf = (text, font, sp) => {
      try {
        if (!probe) { const c = document.createElement("canvas"); c.width = Wd; c.height = 220; probe = c.getContext("2d", { willReadFrequently: true }); }
        const p = probe, X0 = 60;
        p.clearRect(0, 0, Wd, 220); p.font = font; p.textBaseline = "alphabetic"; p.fillStyle = "#000";
        if (sp && spaced) p.letterSpacing = sp;
        p.fillText(text, X0, 160);
        if (spaced) p.letterSpacing = "0px";
        const d = p.getImageData(0, 0, Wd, 220).data; let lo = -1, hi = -1;
        for (let x = 0; x < Wd; x++) { for (let y = 0; y < 220; y++) { if (d[(y * Wd + x) * 4 + 3] > 96) { if (lo < 0) lo = x; hi = x; break; } } }
        return lo < 0 || hi >= Wd - 1 ? null : [lo - X0, hi + 1 - X0];
      } catch (e) { return null; }
    };
    const center = (text, y, font, color, sp, max) => {
      const set = (f, s) => { g.font = f; if (s && spaced) g.letterSpacing = s; };
      set(font, sp); g.fillStyle = color || ink;
      let m = g.measureText(text);
      if (max && m.width > max) {
        const k = max / m.width;
        font = font.replace(/([\d.]+)px/, (s0, v) => (Math.floor(v * k * 10) / 10) + "px");
        if (sp) sp = (Math.floor(parseFloat(sp) * k * 10) / 10) + "px";
        set(font, sp); m = g.measureText(text);
      }
      const k = inkOf(text, font, sp);
      g.fillText(text, k ? Wd / 2 - (k[0] + k[1]) / 2 : (Wd - m.width) / 2 + (sp && spaced ? parseFloat(sp) / 2 : 0), y);
      if (spaced) g.letterSpacing = "0px";
      return m.width;
    };
    center(JA ? "CERTIFICATE" : "DEAL SENSE", 190, '44px "OTD"', ink, "14px");
    center(t("certTitle"), 330, (JA ? '120px "OTC"' : '104px "OTC", "OTD"'), ink, JA ? "30px" : "4px");
    g.fillStyle = ink; g.fillRect(Wd / 2 - 150, 372, 300, 6);
    if (JA) center(t("app"), 480, '64px "OTJ", "OTD"', ink, "4px");
    /* 級の数字(主役) */
    g.font = '520px "OTN"'; const num = String(level), nw = g.measureText(num).width;
    g.font = (JA ? '150px "OTJ"' : '120px "OTD"'); const kyu = JA ? "級" : "LEVEL", kw = g.measureText(kyu).width;
    if (JA) { const x0 = (Wd - nw - kw - 24) / 2; g.font = '520px "OTN"'; g.fillStyle = ink; g.fillText(num, x0, 930); g.font = '150px "OTJ"'; g.fillText(kyu, x0 + nw + 24, 925); }
    else { center(kyu, 540, '96px "OTD"', ink, "16px"); g.font = '480px "OTN"'; g.fillStyle = ink; const nw2 = g.measureText(num).width; g.fillText(num, (Wd - nw2) / 2 - (num.length > 1 ? 14 : 0), 960); }          /* 2 桁(Level 10)は、右の判子に触れないように、少し左へ */
    /* 合格の判子 */
    g.save(); g.translate(Wd - (JA ? 290 : 272), JA ? 640 : 720); g.rotate(-0.21);
    g.strokeStyle = box; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 138, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 112, 0, Math.PI * 2); g.stroke();
    g.fillStyle = box; g.font = JA ? '104px "OTC"' : '58px "OTD"'; const pt = t("resPass").toUpperCase(), pw = g.measureText(pt).width; g.fillText(pt, -pw / 2, JA ? 38 : 20);
    g.restore();
    /* 下の段 = 一言・成績・日付・バーコードの飾り・アプリの名前。どの行も、細い枠の線から 40 以上あける・まん中に置く(tools/check.py cert が、日英 × 10 級〜1 級で数える) */
    center(t("certBody"), 1052, (JA ? '46px "OTC"' : '44px "OTC", "OTB"'), ink, JA ? "3px" : "0px", 900);
    center(t("certLine", total, n, sec.toFixed(1)), 1137, '700 40px "OTD", "OTB"', ink, "2px", 900);
    center(String(day).replace(/-/g, "."), 1214, '48px "OTD"', ink, "8px");
    /* バーコードの飾り: 棒(偶数番目)と間を先に並べて、端から端までの幅を出してから、まん中に置く
       (1.0.0 (611) は、幅を 380 と決めて左の端を出していた = 本当の幅は 243 = 69 左へずれていた。本人が実機の絵で見つけた) */
    const ws = [6, 3, 9, 3, 3, 6, 12, 3, 6, 3, 9, 6, 3, 3, 12, 6, 3, 9, 3, 6, 3, 12, 3, 6, 9, 3], bars = [];
    let bx = 0; ws.forEach((w, i) => { if (i % 2 === 0) bars.push([bx, w]); bx += w + 4; });
    const last = bars[bars.length - 1], b0 = Math.round((Wd - (last[0] + last[1])) / 2);
    g.fillStyle = ink; bars.forEach(([dx, w]) => g.fillRect(b0 + dx, 1252, w, 62));
    center(JA ? "OTOKU KENTEI" : "DEAL SENSE", 1356, '30px "OTD"', ink, "10px");
  };
  Qz.shareCert = function (cv, level) {
    if (!OT.once("share")) return;
    let png = "";
    try { png = cv.toDataURL("image/png").split(",")[1] || ""; } catch (e) { png = ""; }
    OT.post({ k: "shareImg", png, t: t("shareText", level) + " " + OT.STORE });
  };

  Qz.init = function () { /* 級の一覧は、検定の画面を開いた時に描く */ };
})(typeof self !== "undefined" ? self : this);
