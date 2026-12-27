/* まわるルーレット(app16)= 3D の絵。白い台の上に、黒い柱で立てた盤(橙の輪・黒い帯に白い釘)と、上の白いペラ。
   絵は全部コードで描く(盤の面 = キャンバスに項目の色と名前を描いて貼る)= 画像のファイルは読み込まない。影の地図は使わない(ぼかした丸)。青は使わない。
   盤の向きは、物理(Web/core.js)の位置 x(1 = 1 周)をそのまま写す(V.pose)。動く物が無い時は描かない(V.frame が、描いたかを返す)。
   割り付け: 画面のどこに盤を置くかは、ページが四角で渡す(V.setRect)。当たった項目の大きな字は、ページの側(DOM)= 字がくっきり出る。 */
(function (root) {
  "use strict";
  const T = root.THREE, V = {}, TAU = Math.PI * 2;
  const ORANGE = 0xf4580b, INK = 0x141414, PAPER = 0xf4f2ed, WHITE = 0xfbfaf6;
  const JP = '-apple-system, "Hiragino Sans", "Yu Gothic UI", "Yu Gothic", sans-serif';      /* 項目の名前は、人が入れた字 = iPhone の字体 */
  let renderer, scene, cam, W = 1, H = 1, dpr = 1, dirty = true, colors = {}, light = {};
  let wheelG, faceM, pegsM = null, pegGeo, pegMat, flapG, glow = null, tweens = [];
  let rect = { x: 0, y: 0, w: 1, h: 1 };
  let bend = 0, bendV = 0, bendTo = 0, clock = 0, lay = null;
  const tmpV = new T.Vector3(), tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpS = new T.Vector3(1, 1, 1), tmpP = new T.Vector3();
  /* 盤の大きさ(絵の中の単位): 盤の半径 2・釘の輪の半径 1.9・台まで入れて 横 −2.4〜2.4・縦 −3.25〜2.8 */
  const R = 2.0, RP = 1.9, FACE_Z = 0.062;
  const SPAN = { x0: -2.4, x1: 2.4, y0: -3.25, y1: 2.8 };
  const PIVOT = { y: 2.47, z: 0.3, len: 0.7 };

  function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function tex(c) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; }
  function std(color, rough, extra) { return new T.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: 0, envMapIntensity: 0.5 }, extra || {})); }

  /* ---- 盤の面の絵(2048 × 2048)。項目は、上から時計回り。名前は、項目が上(針の下)に来た時に読める向き ---- */
  const CJK = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/, TURN = /[ー―−‐\-〜~…()()「」『』【】<>＜＞=＝:;:;]/;
  function fontOf(text, size, wide) { return (/^[0-9 .,:+\-%#]+$/.test(text) ? "400 " + size + "px Anton, " : "900 " + size + "px ") + JP + (wide ? "" : ""); }
  function faceTexture(L, items) {
    const S = 2048, c = canvas(S, S), g = c.getContext("2d"), C0 = S / 2, RR = S / 2 - 2;
    const A = u => -Math.PI / 2 + TAU * u;
    g.fillStyle = "#fbfaf6"; g.fillRect(0, 0, S, S);
    if (!L || !L.n) {
      g.beginPath(); g.arc(C0, C0, RR * 0.9, 0, TAU); g.fillStyle = "#ece8df"; g.fill();
    } else {
      for (let a = 0; a < L.n; a++) {
        const it = items[L.act[a]];
        g.beginPath(); g.moveTo(C0, C0); g.arc(C0, C0, RR * 0.905, A(L.u[a]), A(L.u[a] + L.f[a]) + 0.002); g.closePath();
        g.fillStyle = colors[it.c] || "#fbfaf6"; g.fill();
      }
      if (L.n > 1) {
        g.strokeStyle = "rgba(17,17,17,0.3)"; g.lineWidth = L.n > 60 ? 2 : L.n > 24 ? 3 : 5;
        for (let a = 0; a < L.n; a++) { const t = A(L.u[a]); g.beginPath(); g.moveTo(C0 + Math.cos(t) * RR * 0.19, C0 + Math.sin(t) * RR * 0.19); g.lineTo(C0 + Math.cos(t) * RR * 0.9, C0 + Math.sin(t) * RR * 0.9); g.stroke(); }
      }
      labels(g, L, items, C0, RR);
    }
    /* 外の黒い帯(釘が立つ所)と、内側の細い線 */
    g.beginPath(); g.arc(C0, C0, RR * 0.95, 0, TAU); g.lineWidth = RR * 0.1; g.strokeStyle = "#161616"; g.stroke();
    g.beginPath(); g.arc(C0, C0, RR * 0.897, 0, TAU); g.lineWidth = 6; g.strokeStyle = "#f4580b"; g.stroke();
    return tex(c);
  }
  /** 名前の置き方: 項目が少なくて短い名前なら、横書き(盤の輪に沿う向き・大きい字)。入らなければ、縦書き(輪から中心へ) */
  function labels(g, L, items, C0, RR) {
    const A = u => -Math.PI / 2 + TAU * u, n = L.n;
    g.textAlign = "center"; g.textBaseline = "middle";
    const chord = (r, f) => (f >= 0.5 ? 2 * r : 2 * r * Math.sin(Math.PI * f));
    /* 横書き(輪に沿う向き。項目が上に来た時に、ふつうに読める)。長い名前は 2〜3 行に分ける = 行は外側から順に。入るいちばん大きい字を探す */
    const rt = n <= 2 ? RR * 0.52 : RR * 0.58;
    const cuttable = (a, b) => a === " " || b === " " || CJK.test(a) || CJK.test(b) || a.length > 1 || b.length > 1;
    const split = (text, k) => {
      if (k === 1) return [text];
      const words = text.split(" ");
      if (words.length >= k) {      // 空白で分けられる時は、空白の所で(長さが近くなるように)
        const out = [], per = text.length / k; let cur = "";
        for (const w of words) { if (cur && out.length < k - 1 && (cur + " " + w).length > per * 1.12) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; }
        out.push(cur); if (out.length === k) return out;
      }
      /* 空白が無い時は、字の数で分ける。ただし、分けて良いのは和文の字の間だけ = 英語の 1 語(や数字)の途中では分けない(「Burg / ers」にしない)。
         切れ目が語の途中に当たったら、前後 2 字まで ずらして探し、無ければ「分けられない」(null)= 1 行のまま小さくする */
      const cs = Array.from(text), size = Math.ceil(cs.length / k), out = []; let from = 0;
      for (let j = 1; j < k && j * size < cs.length; j++) {
        const ideal = j * size; let cut = -1;
        for (let d = 0; d <= 2 && cut < 0; d++) for (const q of d ? [ideal + d, ideal - d] : [ideal]) if (cut < 0 && q > from && q < cs.length && cuttable(cs[q - 1], cs[q])) cut = q;
        if (cut < 0) return null;
        out.push(cs.slice(from, cut).join("").trim()); from = cut;
      }
      out.push(cs.slice(from).join("").trim());
      return out.filter(Boolean);
    };
    const flat = [];
    for (let a = 0; a < n; a++) {
      const t = items[L.act[a]].t, f = L.f[a], len = Array.from(t).length;
      let best = { s: 0, lines: [t] };
      for (let k = 1; k <= 3; k++) {
        if (k > 1 && len < k * 3) break;
        const lines = split(t, k); if (!lines || lines.length < k) continue;
        g.font = fontOf(t, 100);
        const ws = lines.map(x => Math.max(1, g.measureText(x).width));
        let lo = 0, hi = RR * 0.24;
        for (let q = 0; q < 14; q++) {
          const sz = (lo + hi) / 2, pitch = sz * 1.18; let fits = true;
          for (let j = 0; fits && j < lines.length; j++) {
            const r = rt + ((lines.length - 1) / 2 - j) * pitch;
            if (r + sz * 0.62 > RR * 0.875 || r - sz * 0.62 < RR * 0.235 || ws[j] * sz / 100 > Math.min(chord(r - sz * 0.5, f) * 0.82, RR * 1.12)) fits = false;
          }
          if (fits) lo = sz; else hi = sz;
        }
        if (lo > best.s * 1.15) best = { s: lo, lines };
      }
      flat.push(best);
    }
    const flatMin = Math.min.apply(null, flat.map(x => x.s));
    if (flatMin >= RR * (n <= 8 ? 0.064 : 0.07) && n <= 14) {
      const cap = flatMin * 1.45;
      for (let a = 0; a < n; a++) {
        const it = items[L.act[a]], tm = A(L.u[a] + L.f[a] / 2), sz = Math.min(flat[a].s, cap), lines = flat[a].lines, pitch = sz * 1.18;
        g.font = fontOf(it.t, sz); g.fillStyle = light[it.c] ? "#111111" : "#ffffff";
        for (let j = 0; j < lines.length; j++) {
          const r = rt + ((lines.length - 1) / 2 - j) * pitch;
          g.save(); g.translate(C0 + Math.cos(tm) * r, C0 + Math.sin(tm) * r); g.rotate(tm + Math.PI / 2); g.fillText(lines[j], 0, sz * 0.03); g.restore();
        }
      }
      return;
    }
    /* 輪から中心へ書く向き。長い名前は、2 本(英語 = 2 行・和文 = 2 列)に分けた方が大きく書ける時だけ、分ける */
    const r1 = RR * 0.862, r0 = RR * (n > 40 ? 0.34 : 0.26), smin = RR * 0.024, room = r1 - r0, top = RR * 0.115;
    for (let a = 0; a < n; a++) {
      const it = items[L.act[a]], tm = A(L.u[a] + L.f[a] / 2), f = L.f[a];
      const two = Array.from(it.t).length >= 6 ? split(it.t, 2) : null;
      g.fillStyle = light[it.c] ? "#111111" : "#ffffff";
      if (!CJK.test(it.t)) {
        /* 和文の字が無い名前(英数字・アクセントの付いた字 など)= 横の字を、輪から中心へ向けて寝かせる(1 字ずつ縦に積まない) */
        g.font = fontOf(it.t, 100);
        const size = lines => {
          const w100 = Math.max.apply(null, lines.map(x => Math.max(1, g.measureText(x).width)));
          let sz = Math.min(top, room / w100 * 98);      /* 2% の余り = 測った幅の端数で、最後の 1 字が落ちないように */
          for (let k = 0; k < 8; k++) sz = Math.min(sz, chord(r1 - Math.min(room, w100 * sz / 100), f) * 0.9 / (lines.length > 1 ? 2.2 : 1));      /* 字の内側の端で、項目の幅に収まる大きさ */
          return sz;
        };
        let lines = [it.t], s = size(lines);
        if (two && two.length === 2) { const s2 = size(two); if (s2 > s * 1.12) { s = s2; lines = two; } }
        s = Math.max(smin, s); g.font = fontOf(it.t, s);
        g.save(); g.translate(C0, C0); g.rotate(tm + Math.PI); g.textAlign = "left";
        lines.forEach((line, j) => {
          const cs = Array.from(line);      /* 入らない分は、字の単位で落とす(絵文字を半分にしない) */
          while (cs.length > 1 && g.measureText(cs.join("")).width > room * 1.01) cs.pop();
          g.fillText(cs.join(""), -r1, s * 0.03 + (j - (lines.length - 1) / 2) * s * 1.1);
        });
        g.textAlign = "center"; g.restore();
        continue;
      }
      const size = cols => {
        const len = Math.max.apply(null, cols.map(c => c.length));
        let sz = Math.min(top, room / len);
        for (let k = 0; k < 8; k++) sz = Math.min(sz, chord(r1 - (len - 0.5) * sz, f) * 0.86 / (cols.length > 1 ? 2.2 : 1));
        return sz;
      };
      let cols = [Array.from(it.t)], s = size(cols);
      if (two && two.length === 2) { const c2 = two.map(x => Array.from(x)), s2 = size(c2); if (s2 >= smin && s2 > s * 1.12) { s = s2; cols = c2; } }
      if (s < smin) {
        let chars = cols[0];
        s = Math.max(smin * 0.82, Math.min(smin, chord(r1 - 2 * smin, f) * 0.9));
        const fit = Math.max(1, Math.floor(room / s));
        if (chars.length > fit) chars = chars.slice(0, Math.max(1, fit - 1)).concat("…");
        cols = [chars];
      }
      g.font = "900 " + s + "px " + JP;
      g.save(); g.translate(C0, C0); g.rotate(tm);
      cols.forEach((chars, j) => {
        const y = cols.length > 1 ? (0.5 - j) * s * 1.1 : 0;      /* 1 列目が右(縦書きは、右の列から読む) */
        for (let i = 0; i < chars.length; i++) {
          const ch = chars[i], r = r1 - (i + 0.5) * s;
          g.save(); g.translate(r, y); g.rotate(Math.PI / 2 + (TURN.test(ch) ? Math.PI / 2 : 0)); g.fillText(ch, 0, s * 0.03); g.restore();
        }
      });
      g.restore();
    }
  }
  function floorTexture() {
    const c = canvas(512, 512), g = c.getContext("2d"), r = g.createRadialGradient(256, 256, 20, 256, 256, 256);
    r.addColorStop(0, "#fbfaf7"); r.addColorStop(0.45, "#f7f5f0"); r.addColorStop(1, "#f4f2ed");
    g.fillStyle = r; g.fillRect(0, 0, 512, 512); return tex(c);
  }
  function shadowTexture() {
    const c = canvas(256, 256), g = c.getContext("2d"), r = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    r.addColorStop(0, "rgba(24,18,10,0.4)"); r.addColorStop(0.5, "rgba(24,18,10,0.22)"); r.addColorStop(0.8, "rgba(24,18,10,0.06)"); r.addColorStop(1, "rgba(24,18,10,0)");
    g.fillStyle = r; g.fillRect(0, 0, 256, 256); return tex(c);
  }

  /* ---- 始まり ---- */
  V.init = function (cv, palette, lightKeys, opt) {
    colors = palette; light = lightKeys || {}; opt = opt || {};
    renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: !!opt.keep });
    renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.0; renderer.outputColorSpace = T.SRGBColorSpace;
    scene = new T.Scene(); scene.background = new T.Color(PAPER);
    const env = new T.Scene(); env.background = new T.Color(0x8a8780);
    const panel = (w, h, col, pos, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(pos[0], pos[1], pos[2]); m.lookAt(0, 0, 0); env.add(m); };
    panel(14, 14, 0xffffff, [0, 12, 2], 3.6); panel(6, 12, 0xffffff, [-12, 5, 4], 2.4); panel(2, 6, 0xff5a0a, [12, 2, -6], 1.4); panel(14, 3, 0xffffff, [0, 2.5, 13], 1.2); panel(14, 8, 0xfff3e2, [0, -9, 0], 1.0);
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.03).texture; scene.environmentIntensity = 0.4; pm.dispose();
    scene.add(new T.HemisphereLight(0xffffff, 0xe6dfd2, 1.0));
    const key = new T.DirectionalLight(0xfffaf2, 1.7); key.position.set(-4, 9, 10); scene.add(key);
    const fill = new T.DirectionalLight(0xfff4e6, 0.55); fill.position.set(9, 3, 6); scene.add(fill);
    cam = new T.PerspectiveCamera(26, 1, 0.5, 200);

    const base = SPAN.y0 + 0.07, ink = std(INK, 0.55), orange = std(ORANGE, 0.5, { envMapIntensity: 0.7 }), white = std(WHITE, 0.6);
    const floor = new T.Mesh(new T.PlaneGeometry(90, 90), new T.MeshBasicMaterial({ map: floorTexture(), toneMapped: false }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = base - 0.07; scene.add(floor);
    const shadow = new T.Mesh(new T.PlaneGeometry(6.6, 4.2), new T.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, toneMapped: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, base - 0.06, 0.1); scene.add(shadow);
    /* 台(黒)= 後ろの柱・足もとの板・軸・上の受け */
    const box = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m || ink); b.position.set(x, y, z); scene.add(b); return b; };
    box(0.24, 2.72 - base, 0.24, 0, (2.72 + base) / 2, -0.36);
    box(3.3, 0.14, 1.7, 0, base, 0);
    const axle = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.36, 20), ink); axle.rotation.x = Math.PI / 2; axle.position.set(0, 0, -0.2); scene.add(axle);
    box(0.5, 0.2, 0.74, 0, 2.66, -0.02);
    const cap = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.12, 20), orange); cap.rotation.x = Math.PI / 2; cap.position.set(0, PIVOT.y, PIVOT.z + 0.06); scene.add(cap);

    /* 盤(回る)*/
    wheelG = new T.Group(); scene.add(wheelG);
    const disc = new T.Mesh(new T.CylinderGeometry(R, R, 0.12, 96), white); disc.rotation.x = Math.PI / 2; wheelG.add(disc);
    faceM = new T.Mesh(new T.CircleGeometry(R, 96), new T.MeshStandardMaterial({ roughness: 0.78, metalness: 0, envMapIntensity: 0.3 }));
    faceM.position.z = FACE_Z; wheelG.add(faceM);
    const rim = new T.Mesh(new T.TorusGeometry(R + 0.03, 0.09, 14, 96), orange); wheelG.add(rim);
    const hub = new T.Mesh(new T.CylinderGeometry(0.4, 0.45, 0.18, 44), orange); hub.rotation.x = Math.PI / 2; hub.position.z = 0.15; wheelG.add(hub);
    const bolt = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.08, 24), ink); bolt.rotation.x = Math.PI / 2; bolt.position.z = 0.26; wheelG.add(bolt);
    /* 回っているのが分かる印(軸の上の白い点)*/
    const dot = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.03, 14), white); dot.rotation.x = Math.PI / 2; dot.position.set(0, 0.29, 0.245); wheelG.add(dot);
    pegGeo = new T.CylinderGeometry(0.04, 0.04, 0.17, 12); pegMat = std(WHITE, 0.3, { envMapIntensity: 0.9 });

    /* ペラ(上の白い板。軸のまわりにしなる)*/
    flapG = new T.Group(); flapG.position.set(0, PIVOT.y, PIVOT.z); scene.add(flapG);
    const sh = new T.Shape(); sh.moveTo(-0.115, 0.07); sh.lineTo(0.115, 0.07); sh.lineTo(0.05, -PIVOT.len + 0.05); sh.quadraticCurveTo(0, -PIVOT.len - 0.02, -0.05, -PIVOT.len + 0.05); sh.closePath();
    const blade = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 8 }), std(WHITE, 0.45, { envMapIntensity: 0.6 }));
    blade.position.z = -0.025; flapG.add(blade);
    const tip = new T.Mesh(new T.CircleGeometry(0.03, 16), new T.MeshBasicMaterial({ color: ORANGE })); tip.position.set(0, -PIVOT.len + 0.09, 0.027); flapG.add(tip);

    V.renderer = renderer; V.scene = scene; V.cam = cam;
    V.setWheel(null, []);
    place(); dirty = true;
  };

  /** 盤の面と釘を作り直す。L = core.layout の返した物 / items = ルーレットの項目 */
  V.setWheel = function (L, items) {
    lay = L;
    if (faceM.material.map) faceM.material.map.dispose();
    faceM.material.map = faceTexture(L, items); faceM.material.needsUpdate = true;
    if (pegsM) { wheelG.remove(pegsM); pegsM.dispose(); pegsM = null; }
    const P = L && L.n ? L.pegs : [];
    if (P.length) {
      pegsM = new T.InstancedMesh(pegGeo, pegMat, P.length);
      tmpQ.setFromAxisAngle(tmpV.set(1, 0, 0), Math.PI / 2);
      for (let j = 0; j < P.length; j++) { const a = Math.PI / 2 - TAU * P[j]; tmpP.set(Math.cos(a) * RP, Math.sin(a) * RP, FACE_Z + 0.08); tmpM.compose(tmpP, tmpQ, tmpS); pegsM.setMatrixAt(j, tmpM); }
      pegsM.instanceMatrix.needsUpdate = true; wheelG.add(pegsM);
    }
    V.unflash(); dirty = true;
  };
  /** 物理の姿を写す。x = 盤の位置(周)・d = ペラのしなり(−1〜1)・v = 速さ(周/秒) */
  V.pose = function (x, d, v) {
    wheelG.rotation.z = TAU * (x - Math.floor(x));
    const av = Math.abs(v || 0), k = Math.max(0, Math.min(1, (av - 0.45) / 0.5));
    /* 速い時は、釘に押されたまま細かく震える。遅い時は、物理のしなりをそのまま */
    const fast = (v > 0 ? 1 : -1) * (0.62 + 0.2 * Math.sin(clock * 83) * Math.sin(clock * 31));
    bendTo = -((1 - k) * (d || 0) + k * fast) * 0.6;
    dirty = true;
  };
  V.setAngle = function (x) { wheelG.rotation.z = TAU * (x - Math.floor(x)); dirty = true; };

  /* ---- 当たった項目を光らせる ---- */
  function tween(dur, fn, done) { tweens.push({ t: 0, dur, fn, done }); dirty = true; }
  V.busy = () => tweens.length > 0;
  /** a = 当たった項目(act の中の位置) */
  V.flash = function (a) {
    V.unflash();
    if (!lay || !lay.n || a < 0 || a >= lay.n) return;
    const f = lay.f[a], u0 = lay.u[a], geo = new T.RingGeometry(R * 0.19, R * 0.9, Math.max(6, Math.ceil(96 * f)), 1, Math.PI / 2 - TAU * (u0 + f), TAU * f);
    const mat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    glow = new T.Mesh(geo, mat); glow.position.z = FACE_Z + 0.003; wheelG.add(glow);
    const mine = glow;
    tween(1.5, k => { if (glow === mine) mat.opacity = 0.62 * Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k * 0.5); }, () => { if (glow === mine) V.unflash(); });
  };
  V.unflash = function () { if (!glow) return; wheelG.remove(glow); glow.geometry.dispose(); glow.material.dispose(); glow = null; dirty = true; };
  /** 画面の上の点(針の先)= 当たった項目を大きく見せる動きの出どころ */
  V.tipPoint = function () { return V.project(0, RP, FACE_Z + 0.1); };
  V.project = function (x, y, z) { tmpV.set(x, y, z).project(cam); return [(tmpV.x * 0.5 + 0.5) * W, (-tmpV.y * 0.5 + 0.5) * H]; };
  /** 画面の上の、盤の中心と半径(指で回す時の計算に使う) */
  V.disc = function () { const c = V.project(0, 0, FACE_Z), e = V.project(R, 0, FACE_Z); return { x: c[0], y: c[1], r: Math.abs(e[0] - c[0]) }; };

  /* ---- カメラ = 渡された四角に、盤と台が収まる所へ ---- */
  function place() {
    if (!cam) return;
    const sw = SPAN.x1 - SPAN.x0, sh = SPAN.y1 - SPAN.y0, cy = (SPAN.y0 + SPAN.y1) / 2, tan = Math.tan(cam.fov * Math.PI / 360);
    const rw = Math.max(40, rect.w), rh = Math.max(40, rect.h);
    const dist = Math.max(sh * H / (rh * 2 * tan), sw * H / (rw * 2 * tan)) * 1.03 + 0.4;
    const pitch = 0.07;
    cam.aspect = W / H;
    cam.position.set(0, cy + Math.sin(pitch) * dist, Math.cos(pitch) * dist); cam.lookAt(0, cy, 0);
    cam.setViewOffset(W, H, W / 2 - (rect.x + rect.w / 2), H / 2 - (rect.y + rect.h / 2), W, H);
    cam.updateProjectionMatrix(); dirty = true;
  }
  V.resize = function (w, h, ratio) {
    W = Math.max(1, w); H = Math.max(1, h); dpr = Math.min(ratio || root.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); place();
  };
  /** 盤を置く四角(画面の点) */
  V.setRect = function (x, y, w, h) { if (rect.x === x && rect.y === y && rect.w === w && rect.h === h) return; rect = { x, y, w, h }; place(); };

  /** 1 コマ。描いたら true */
  V.frame = function (dt) {
    clock += dt;
    if (tweens.length) {
      const list = tweens; tweens = [];
      for (const tw of list) { tw.t += dt; const k = Math.min(1, tw.t / tw.dur); tw.fn(k); if (k < 1) tweens.push(tw); else if (tw.done) tw.done(); }
      dirty = true;
    }
    /* ペラは、ばねで目当ての向きを追う(釘を越えた後に、ぷるんと戻る)。細かい刻みで進める = コマの長さが変わっても同じ動き */
    if (Math.abs(bend - bendTo) > 0.0004 || Math.abs(bendV) > 0.004) {
      let left = Math.min(0.05, dt);
      while (left > 0) { const h = Math.min(left, 0.004); bendV += (-1900 * (bend - bendTo) - 34 * bendV) * h; bend += bendV * h; left -= h; }
      flapG.rotation.z = bend; dirty = true;
    } else if (bend !== bendTo) { bend = bendTo; bendV = 0; flapG.rotation.z = bend; dirty = true; }
    if (!dirty) return false;
    dirty = false; renderer.render(scene, cam); return true;
  };
  V.dirty = function () { dirty = true; };
  /* 見張り用: 描いている盤の角度・ペラの向き・絵の部品の数 */
  V.angle = () => wheelG.rotation.z;
  V.bend = () => bend;
  V.pegs = () => (pegsM ? pegsM.count : 0);
  V.mem = () => ({ tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries });
  root.MR_VIEW = V;
})(typeof self !== "undefined" ? self : this);
