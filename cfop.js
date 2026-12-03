// CFOP（クロス → F2L → 2ルック OLL → 2ルック PLL）のお手本を計算する。画面には触らない。Node からも読める
// cross.js（window.CrossCore）を使う。持ち方は白を下・黄を上。最初は緑が手前（持ち方 0）。
// 持ち方 k：手前が SIDES[k]（0緑 1オレンジ 2青 3赤）。y で k が 1 増える（右の面が手前に来る）
(function (root) {
  'use strict';
  var X = root.CrossCore;
  var M = X.MOVES, ST = X.stickers;
  var SIDES = ['F', 'R', 'B', 'L'];
  var N = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0] };
  var COLOR = { U: 'Y', D: 'W', F: 'G', B: 'B', R: 'O', L: 'R' };
  var add = function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; };
  var keyOf = function (c, n) { return c.join() + '|' + n.join(); };
  var IDX = {}; ST.forEach(function (s, i) { IDX[keyOf(s.c, s.n)] = i; });
  var nz = function (c) { return c.filter(function (v) { return v !== 0; }).length; };

  // エッジ・コーナーのシール（24枚ずつ）と、手ごとの動き
  var EDGE = [], CORN = [], eI = {}, cI = {};
  ST.forEach(function (s, i) { if (nz(s.c) === 2) { eI[i] = EDGE.length; EDGE.push(i); } else if (nz(s.c) === 3) { cI[i] = CORN.length; CORN.push(i); } });
  var eP = M.map(function (m) { return EDGE.map(function (si) { return eI[m.perm[si]]; }); });
  var cP = M.map(function (m) { return CORN.map(function (si) { return cI[m.perm[si]]; }); });
  var sameCubie = function (i) { return ST.map(function (s, j) { return j; }).filter(function (j) { return j !== i && ST[j].c.join() === ST[i].c.join(); }); };

  // F2L で使う手（D 以外の 15 手）
  var MS = []; M.forEach(function (m, i) { if (m.face !== 'D') MS.push(i); });
  var OPP = { U: 'D', D: 'U', F: 'B', B: 'F', R: 'L', L: 'R' }, ORD = { U: 0, D: 1, F: 2, B: 3, R: 4, L: 5 };

  // スロット i：SIDES[i] と SIDES[i+1] の間の下2段
  var SLOT = [0, 1, 2, 3].map(function (i) {
    var a = SIDES[i], b = SIDES[(i + 1) % 4], ec = add(N[a], N[b]), cc = add(ec, N.D);
    return { a: a, b: b, colA: COLOR[a], colB: COLOR[b], cGoal: cI[IDX[keyOf(cc, N.D)]], eGoal: eI[IDX[keyOf(ec, N[a])]] };
  });
  var CROSS_GOAL = X.crossPos(X.solved()); // [F,R,B,L] の白シールの場所（エッジ番号は cross.js と同じ並び）
  // cross.js のエッジ番号と、ここのエッジ番号は同じ（どちらも stickers の順にエッジを拾う）

  // 色から、追うシールの場所を読む
  function track(col) {
    var t = { cross: X.crossPos(col), c: [], e: [] };
    SLOT.forEach(function (s, i) {
      CORN.forEach(function (si, k) {
        if (col[si] !== 'W') return;
        var o = sameCubie(si).map(function (j) { return col[j]; });
        if (o.indexOf(s.colA) >= 0 && o.indexOf(s.colB) >= 0) t.c[i] = k;
      });
      EDGE.forEach(function (si, k) {
        if (col[si] !== s.colA) return;
        if (col[sameCubie(si)[0]] === s.colB) t.e[i] = k;
      });
    });
    return t;
  }

  // 手がかりの表：スロット i の組（角・辺）と、その両側のクロスのエッジ2つ
  var TAB = [];
  function enc4(a, b, c, d) { return ((a * 24 + b) * 24 + c) * 24 + d; }
  function buildTab(i) {
    if (TAB[i]) return TAB[i];
    var T = new Int8Array(331776).fill(-1), q = new Int32Array(331776), h = 0, n = 0;
    var ka = i, kb = (i + 1) % 4;
    var g = enc4(SLOT[i].cGoal, SLOT[i].eGoal, CROSS_GOAL[ka], CROSS_GOAL[kb]);
    T[g] = 0; q[n++] = g;
    while (h < n) {
      var s = q[h++], d = T[s];
      var a = Math.floor(s / 13824), b = Math.floor(s / 576) % 24, c = Math.floor(s / 24) % 24, e = s % 24;
      for (var j = 0; j < MS.length; j++) {
        var m = MS[j], ns = enc4(cP[m][a], eP[m][b], eP[m][c], eP[m][e]);
        if (T[ns] < 0) { T[ns] = d + 1; q[n++] = ns; }
      }
    }
    return (TAB[i] = T);
  }
  function crossEnc(p) { return ((p[0] * 24 + p[1]) * 24 + p[2]) * 24 + p[3]; }
  function slotH(i, st) { return buildTab(i)[enc4(st.c[i], st.e[i], st.cross[i], st.cross[(i + 1) % 4])]; }
  function applyT(st, m) {
    var ep = eP[m], cp = cP[m];
    return { cross: st.cross.map(function (v) { return ep[v]; }), c: st.c.map(function (v) { return cp[v]; }), e: st.e.map(function (v) { return ep[v]; }) };
  }
  function slotDone(i, st) { return st.c[i] === SLOT[i].cGoal && st.e[i] === SLOT[i].eGoal; }

  // F2L の1組：まだの組から、いちばん短く入るものを探す（同じ長さなら持ち替えの少ないほう）
  function nextPair(st, hold) {
    var done = [0, 1, 2, 3].filter(function (i) { return slotDone(i, st); });
    var todo = [0, 1, 2, 3].filter(function (i) { return done.indexOf(i) < 0; })
      .sort(function (a, b) { return rotCost(hold, a) - rotCost(hold, b); });
    var path = [];
    function h(s, i) {
      var v = Math.max(X.DIST[crossEnc(s.cross)], slotH(i, s));
      for (var k = 0; k < done.length; k++) v = Math.max(v, slotH(done[k], s));
      return v;
    }
    function dfs(s, i, depth, last) {
      var hv = h(s, i);
      if (hv === 0) return true;
      if (hv > depth) return false;
      for (var j = 0; j < MS.length; j++) {
        var m = MS[j], f = M[m].face;
        if (last >= 0) { var lf = M[last].face; if (f === lf) continue; if (OPP[f] === lf && ORD[f] < ORD[lf]) continue; }
        path.push(m);
        if (dfs(applyT(s, m), i, depth - 1, m)) return true;
        path.pop();
      }
      return false;
    }
    // 持ち替え1回を1手ぶんとして数え、合計がいちばん少ない組を選ぶ（持ち替えの多いお手本にしない）
    for (var B = 0; B <= 16; B++) {
      for (var t = 0; t < todo.length; t++) {
        var d = B - rotCost(hold, todo[t]);
        if (d < 0) continue;
        path = [];
        if (dfs(st, todo[t], d, -1)) return { slot: todo[t], moves: path.slice() };
      }
    }
    throw new Error('F2L が見つからない');
  }
  function rot1(a, b) { var d = (b - a + 4) % 4; return d === 0 ? 0 : d === 2 ? 2 : 1; }
  // スロット i は、持ち方 i なら右手前、持ち方 i+1 なら左手前。近いほうに持ち替える（同じなら右手前）
  function holdFor(hold, i) { var r = i, l = (i + 1) % 4; return rot1(hold, l) < rot1(hold, r) ? l : r; }
  function rotCost(hold, i) { return rot1(hold, holdFor(hold, i)); }
  var ROT_NAME = ['', 'y', 'y2', "y'"];

  // 持ち方 k での手の名前 ⇔ 画面のキューブ（緑が手前）の手
  function toHold(m, k) { return X.renameForFront(m, k); }
  function fromHold(m, k) { return X.renameForFront(m, (4 - k) % 4); }
  function parse(s) { return s.trim().split(/\s+/).map(function (n) { if (!(n in X.MOVE_BY_NAME)) throw new Error('手の名前 ' + n); return X.MOVE_BY_NAME[n]; }); }

  // ---- F2L の定番手順（右手前のスロットに入れる形。持ち方の言い方）。左手前は左右反転して使う
  // 上の段にある組を、U 合わせ＋この中のどれか1つで入れる。組が他の場所に入り込んでいたら、先に取り出す
  var F2L_ALGS = [
    // 基本の4つ（組ができている／すぐ入る）
    "R U R'", "U R U' R'", "F' U' F", "U' F' U F",
    // 角と辺が上の段で離れている
    "U' R U R' U2 R U' R'", "U F' U' F U2 F' U F", "U' R U2 R' U2 R U' R'", "U F' U2 F U2 F' U F",
    "U' R U' R' U F' U' F", "U F' U F U' R U R'", "U' R U R' U R U R'", "U F' U' F U' F' U' F",
    "U' R U2 R' U F' U' F", "U F' U2 F U' R U R'", "R U' R' U2 F' U' F", "F' U F U2 R U R'",
    "R U2 R' U' R U R'", "F' U2 F U F' U' F", "U R U2 R' U R U' R'", "U' F' U2 F U' F' U F",
    "U2 R U R' U R U' R'", "U2 F' U' F U' F' U F", "R U R' U2 R U R' U' R U R'", "F' U' F U2 F' U' F U F' U' F",
    "U R U' R' U' R U' R' U R U' R'", "U' F' U F U F' U F U' F' U F",
    "U R U R' U2 R U R'", "U' F' U' F U2 F' U' F", "U' R U' R' U2 R U' R'", "U F' U F U2 F' U F",
    "R U' R' U R U' R'", "F' U F U' F' U F", "R U R' U' R U R' U' R U R'", "F' U' F U F' U' F U F' U' F",
    "U R U' R' U F R' F' R", "U' F' U F U' R' F R F'",
    // 辺が真ん中の段（スロットの中）にあり、角が上
    "U R U' R' U' F' U F", "U' R U R' U F' U' F", "R U' R' U' R U R' U2 R U' R'",
    // 角がスロットの中にあり、辺が上
    "U' R U' R' U R U R'", "U F' U F U' F' U' F", "R U R' U' R U R'", "F' U' F U F' U' F",
    "R U' R' U R U' R' U R U' R'", "R' F R F' R U' R' U R U' R' U2 R U' R'",
    // 両方スロットの中
    "R U' R' U' R U R' U' R U2 R'", "R U' R' U R U2 R' U R U' R'", "R U R' U2 R U' R' U R U R'",
    "R2 U2 F R2 F' U2 R' U R'", "R U' R' F R' F' R U' R U R'", "R U R' U' R U' R' U2 F' U' F",
    // 足りなかった形（12/2 に tests/f2l_test.js で見つけて足した）
    "F' U' F U' R U R'", "R U' R' U F' U F", "F' U F U2 F' U' F R U R'", "F' U F U R U' R'"
  ].map(parse);
  // 左右反転（R と L を入れ替え、回す向きを全部逆に）
  var MIR = { U: 'U', D: 'D', F: 'F', B: 'B', R: 'L', L: 'R' };
  function mirror(seq) { return seq.map(function (m) { var mv = M[m]; return X.MOVE_BY_NAME[MIR[mv.face] + (mv.q === 1 ? "'" : mv.q === 2 ? '2' : '')]; }); }
  // 取り出し（持ち方の言い方）：右手前・左手前・右奥・左奥のスロットから、組を上の段に出す
  var EXTRACT = ["R U R'", "R U' R'", "L' U' L", "L' U L", "R' U' R", "R' U R", "L U L'", "L U' L'"].map(parse);
  var AUF_ = [[], ['U'], ['U2'], ["U'"]].map(function (a) { return a.map(function (n) { return X.MOVE_BY_NAME[n]; }); });
  // 続けて同じ面を回す手を1つにまとめる（U U' は消える、U2 U' は U）
  function simplify(seq) {
    var out = [];
    seq.forEach(function (m) {
      var last = out.length ? M[out[out.length - 1]] : null, mv = M[m];
      if (last && last.face === mv.face) {
        out.pop(); var q = (last.q + mv.q) % 4;
        if (q) out.push(X.MOVE_BY_NAME[mv.face + (q === 1 ? '' : q === 2 ? '2' : "'")]);
      } else out.push(m);
    });
    return out;
  }
  // スロット i を、持ち方 h（右手前 or 左手前）で入れる手順。取り出しは最大2回
  function pairBy(st, i, h, done) {
    var algs = h === i ? F2L_ALGS : F2L_ALGS.map(mirror);
    var best = null;
    function ok(s) {
      if (!slotDone(i, s) || X.DIST[crossEnc(s.cross)] !== 0) return false;
      for (var k = 0; k < done.length; k++) if (!slotDone(done[k], s)) return false;
      return true;
    }
    function runH(s, seq) { seq.forEach(function (m) { s = applyT(s, fromHold(m, h)); }); return s; }
    function finish(s, pre) {
      for (var a = 0; a < 4; a++) for (var k = 0; k < algs.length; k++) {
        var mv = simplify(pre.concat(AUF_[a], algs[k]));
        if (best && mv.length >= best.moves.length) continue;
        if (ok(runH(s, AUF_[a].concat(algs[k])))) best = { moves: mv, ext: pre.length > 0, ai: k };
      }
    }
    finish(st, []);
    if (best) return best;
    EXTRACT.forEach(function (e1) {
      var s1 = runH(st, e1); finish(s1, e1);
    });
    if (best) return best;
    EXTRACT.forEach(function (e1) { EXTRACT.forEach(function (e2) {
      for (var a = 0; a < 4; a++) { var p = e1.concat(AUF_[a], e2); finish(runH(st, p), p); }
    }); });
    return best;
  }
  // まだの組から、持ち替え（1回＝1手ぶん）込みでいちばん短く入るものを選ぶ
  function nextPairStd(st, hold) {
    var done = [0, 1, 2, 3].filter(function (i) { return slotDone(i, st); });
    var cand = null;
    [0, 1, 2, 3].forEach(function (i) {
      if (done.indexOf(i) >= 0) return;
      [i, (i + 1) % 4].forEach(function (h) {
        var r = pairBy(st, i, h, done); if (!r) return;
        var cost = r.moves.length + rot1(hold, h) * 1.5;
        if (!cand || cost < cand.cost) cand = { slot: i, hold: h, moves: r.moves, ext: r.ext, ai: r.ai, mir: h !== i, cost: cost };
      });
    });
    return cand;
  }
  // ---- F2L 一覧（右手前のスロットの41通り）。手順集の各手順は「その手順がそのまま効く形」を1つ持つので、
  // U で回して同じになる形をまとめ、いちばん短い手順（同じなら手順集で先に書いたもの）を代表にする
  var F2L_LIST = [];
  (function () {
    var Um = X.MOVE_BY_NAME['U'];
    var keyOfState = function (col) { var t = track(col); return t.c[0] + ',' + t.e[0]; };
    var orbit = function (col) { var ks = []; for (var k = 0; k < 4; k++) { ks.push(keyOfState(col)); col = X.applyMove(col, Um); } return ks.sort()[0]; };
    var seen = {};
    F2L_ALGS.forEach(function (a, ai) {
      var col = X.applyMoves(X.solved(), invSeq(a)), ob = orbit(col);
      if (!seen[ob] || a.length < seen[ob].moves.length) seen[ob] = { moves: a, col: col, ai: ai };
    });
    var cOf = function (i) { return ST[CORN[i]]; }, eOf = function (i) { return ST[EDGE[i]]; };
    Object.keys(seen).forEach(function (k) {
      var it = seen[k], t = track(it.col), cs = cOf(t.c[0]), es = eOf(t.e[0]);
      var cUp = cs.c[1] === 1, eUp = es.c[1] === 1, g;
      if (it.moves.length <= 4) g = 0;
      else if (cUp && eUp) g = cs.face === 'U' ? 2 : 1;
      else if (cUp && !eUp) g = 3;
      else if (!cUp && eUp) g = 4;
      else g = 5;
      F2L_LIST.push({ g: g, moves: it.moves, ai: it.ai });
    });
    var GN = ['すぐ入る基本', '角と辺が上の段（角の白が横）', '角と辺が上の段（角の白が上）', '辺がスロットの中', '角がスロットの中', '角も辺もスロットの中'];
    F2L_LIST.sort(function (x, y) { return x.g - y.g || x.moves.length - y.moves.length || x.ai - y.ai; });
    F2L_LIST.forEach(function (e, i) { e.group = GN[e.g]; e.name = 'F2L ' + (i + 1); e.hint = GN[e.g]; });
  })();

  // ---- 手順を、まとまりに区切る（持ち方の言い方の手の名前の並び → [{n:手数, name:名前 or ''}]）。名前はセクシーなど本当に呼ばれているものだけ
  // 言い方はガイド（core.js）と同じ：U R U' R' が「右回りの逆セクシー」
  var CHUNK4 = {
    "R U R' U'": '右回りのセクシー', "U R U' R'": '右回りの逆セクシー',
    "L' U' L U": '左回りのセクシー', "U' L' U L": '左回りの逆セクシー',
    "R' F R F'": 'スレッジハンマー', "F R' F' R": 'ヘッジスラマー',
    "L F' L' F": '左のスレッジハンマー', "F' L F L'": '左のヘッジスラマー'
  };
  // R U R' のような3手は名前が無いので、かっこでまとめるだけ（名前は出さない。たーやん 12/2「記号見ればわかる」）
  var CHUNK3 = { R: 1, "R'": 1, L: 1, "L'": 1, F: 1, "F'": 1 };
  var invName = function (n) { return n.endsWith("'") ? n.slice(0, -1) : n.endsWith('2') ? n : n + "'"; };
  function chunks(names) {
    var out = [], i = 0;
    while (i < names.length) {
      var four = names.slice(i, i + 4).join(' ');
      if (names.length - i >= 4 && CHUNK4[four]) { out.push({ n: 4, name: CHUNK4[four] }); i += 4; continue; }
      var a = names[i];
      if (names.length - i >= 3 && CHUNK3[a] && names[i + 1][0] === 'U' && names[i + 2] === invName(a)) { out.push({ n: 3, name: '' }); i += 3; continue; }
      out.push({ n: 1, name: '' }); i++;
    }
    return out;
  }

  // ---- 最後の段（2ルック）。手順は持ち方の言い方（R U ...）。y や r を使わないものだけ
  var ALG = {
    oll1: [['十字（横一列から）', "F R U R' U' F'"], ['十字（L字から）', "F U R U' R' F'"]],
    oll2: [['スーン', "R U R' U R U2 R'"], ['逆スーン', "R U2 R' U' R U' R'"], ['H', "R U R' U R U' R' U R U2 R'"],
      ['パイ', "R U2 R2 U' R2 U' R2 U2 R"], ['ヘッドライト', "R2 D R' U2 R D' R' U2 R'"],
      ['T', "L F R' F' L' F R F'"], ['蝶ネクタイ', "F R' F' L F R F' L'"]],
    pll1: [['T パーム', "R U R' U' R' F R2 U' R' U' R U R' F'"], ['Y パーム', "F R U' R' U' R U R' F' R U R' U' R' F R F'"]],
    pll2: [['Ua パーム', "R U' R U R U R U' R' U' R2"], ['Ub パーム', "R2 U R U R' U' R' U' R' U R'"], ['H パーム', "R2 U2 R U2 R2 U2 R2 U2 R U2 R2"],
      ['Z パーム', "R U R' U R' U' R' U R U' R' U' R2 U R"]]
  };
  Object.keys(ALG).forEach(function (k) { ALG[k] = ALG[k].map(function (a) { return { name: a[0], moves: parse(a[1]) }; }); });

  // ---- 2ルックの一覧（覚える16個）。moves は緑を手前にした持ち方の言い方。図と練習の形は、そろった形に手順の逆をかけて作る
  function invSeq(seq) { return seq.slice().reverse().map(X.inverse); }
  function upEdgeCount(col) { return [[0, 1, 1], [1, 1, 0], [0, 1, -1], [-1, 1, 0]].filter(function (c) { return col[IDX[keyOf(c, N.U)]] === 'Y'; }).length; }
  var LL = [];
  (function () {
    var A = function (set, name) { return ALG[set].filter(function (a) { return a.name === name; })[0].moves; };
    var line = A('oll1', '十字（横一列から）'), ell = A('oll1', '十字（L字から）'), dot = null;
    for (var k = 0; k < 4 && !dot; k++) {
      var sq = simplify(line.concat(AUF_[k], ell));
      if (upEdgeCount(X.applyMoves(X.solved(), invSeq(sq))) === 0) dot = sq;
    }
    var H = {
      '点': '上の黄色が真ん中だけ。横一列の手順 → L字の手順の2つで十字になる',
      '十字（L字から）': '黄色が L字（真ん中と辺2つ）。L字を奥と左に置く',
      '十字（横一列から）': '黄色が横一列。一列を左右の向きに置く',
      'スーン': '上を向いた黄色の角が1つ。その角を手前左に置く',
      '逆スーン': '上を向いた黄色の角が1つ。その角を右奥に置く',
      'H': '上を向いた角が0。黄色が左右の面に2つずつ',
      'パイ': '上を向いた角が0。両端が黄色の面を左に置く',
      'ヘッドライト': '上を向いた角が2つ（隣どうし）。両端が黄色の面を手前に置く',
      'T': '上を向いた角が2つ（隣どうし）。その2つを右に置く。残りの黄色は手前と奥を向く',
      '蝶ネクタイ': '上を向いた角が2つ（ななめ）。その2つを右手前と左奥に置く',
      'T パーム': '側面に、角の色が2つそろう所（ヘッドライト）が1か所。それを左に置く',
      'Y パーム': '側面のどこにもヘッドライトが無い',
      'Ua パーム': '1つの面だけ全部そろっている。そろった面を奥に置く。残り3つの辺の回る向きで Ub と見分ける',
      'Ub パーム': '1つの面だけ全部そろっている。そろった面を奥に置く。残り3つの辺の回る向きで Ua と見分ける',
      'H パーム': '辺が向かいどうし入れ替わっている',
      'Z パーム': '辺が隣どうし入れ替わっている。手前と右、奥と左が入れ替わる向きに置く'
    };
    var add = function (group, name, moves) { LL.push({ group: group, name: name, moves: moves, hint: H[name] || '' }); };
    add('OLL 1（黄色の十字）', '点', dot);
    ALG.oll1.forEach(function (a) { add('OLL 1（黄色の十字）', a.name, a.moves); });
    ALG.oll2.forEach(function (a) { add('OLL 2（黄色の面）', a.name, a.moves); });
    ALG.pll1.forEach(function (a) { add('PLL 1（角）', a.name, a.moves); });
    ALG.pll2.forEach(function (a) { add('PLL 2（辺）', a.name, a.moves); });
  })();

  // 判定（色で見る。画面のキューブの座標＝緑が手前）
  var at = function (col, c, n) { return col[IDX[keyOf(c, n)]]; };
  function f2lDone(col) {
    for (var i = 0; i < 54; i++) { var s = ST[i]; if (s.c[1] <= 0 && col[i] !== COLOR[s.face]) return false; }
    return true;
  }
  function upEdgesYellow(col) { return [[0, 1, 1], [1, 1, 0], [0, 1, -1], [-1, 1, 0]].every(function (c) { return at(col, c, N.U) === 'Y'; }); }
  function upAllYellow(col) { for (var i = 0; i < 54; i++) if (ST[i].face === 'U' && col[i] !== 'Y') return false; return true; }
  var U_ = X.MOVE_BY_NAME;
  function auf(col, t) { for (var i = 0; i < t; i++) col = X.applyMove(col, U_['U']); return col; }
  function cornersPermuted(col) {
    // 上の角が、U を何回か回せば全部正しい場所にあるか（向きは OLL で揃っている前提）
    for (var t = 0; t < 4; t++) {
      var c2 = auf(col, t), ok = true;
      for (var i = 0; i < 54 && ok; i++) { var s = ST[i]; if (s.c[1] === 1 && nz(s.c) === 3 && s.face !== 'U' && c2[i] !== COLOR[s.face]) ok = false; }
      if (ok) return true;
    }
    return false;
  }
  function solvedUpToAuf(col) { for (var t = 0; t < 4; t++) { if (X.solved().join('') === auf(col, t).join('')) return t; } return -1; }

  // U を合わせてから手順、を最大3回まで組み合わせて、ゴールに届く最短（手順の数→手数）を探す
  function lastLayer(col, hold, set, goal) {
    if (goal(col)) return null;
    var best = null;
    var AU = [[], [U_['U']], [U_['U2']], [U_["U'"]]];
    function go(c, seq, n, algs, parts) {
      if (n > 0 && goal(c)) {
        if (!best || algs.length < best.algs.length || (algs.length === best.algs.length && seq.length < best.seq.length)) best = { seq: seq.slice(), algs: algs.slice(), parts: parts.slice() };
        return;
      }
      if (n === 3 || (best && algs.length >= best.algs.length)) return;
      for (var a = 0; a < 4; a++) for (var k = 0; k < set.length; k++) {
        var mv = AU[a].concat(set[k].moves), c2 = c;
        mv.forEach(function (m) { c2 = X.applyMove(c2, fromHold(m, hold)); });
        go(c2, seq.concat(mv), n + 1, algs.concat(set[k].name), parts.concat([{ auf: AU[a], alg: set[k].moves, name: set[k].name }]));
      }
    }
    go(col, [], 0, [], []);
    if (!best) throw new Error('最後の段が見つからない');
    return best;
  }

  // ---- 全体
  function solve(col) {
    var steps = [], hold = 0;
    function push(label, rot, holdMoves, note) {
      holdMoves = simplify(holdMoves);
      steps.push({ label: label, rot: rot, hold: hold, note: note || '',
        moves: holdMoves.map(function (m) { return fromHold(m, hold); }),
        names: holdMoves.map(function (m) { return M[m].name; }) });
      holdMoves.forEach(function (m) { col = X.applyMove(col, fromHold(m, hold)); });
    }
    // クロス（緑が手前）
    var cs = X.solutions(col, 1).list[0] || [];
    push('クロス', '', cs);
    // F2L
    for (var n = 1; n <= 4; n++) {
      var st = track(col);
      if ([0, 1, 2, 3].every(function (i) { return slotDone(i, st); })) break; // 前の組を入れたとき、ついでに入ることがある
      var r = nextPairStd(st, hold);
      if (r) {
        var rot = ROT_NAME[(r.hold - hold + 4) % 4]; hold = r.hold;
        push('F2L ' + n + 'つ目', rot, r.moves, r.ext ? '取り出してから' : '');
      } else { // 定番で入らない形（手順集の漏れ）。テストで 0 回を確かめる
        r = nextPair(st, hold);
        var nh = holdFor(hold, r.slot), rot2 = ROT_NAME[(nh - hold + 4) % 4];
        hold = nh;
        push('F2L ' + n + 'つ目', rot2, r.moves.map(function (m) { return toHold(m, hold); }), '定番なし');
      }
    }
    // OLL・PLL（持ち方はそのまま）
    var o1 = lastLayer(col, hold, ALG.oll1, function (c) { return f2lDone(c) && upEdgesYellow(c); });
    if (o1) push('OLL 1（黄色の十字）', '', o1.seq, o1.algs.join('＋'));
    var o2 = lastLayer(col, hold, ALG.oll2, function (c) { return f2lDone(c) && upAllYellow(c); });
    if (o2) push('OLL 2（黄色の面）', '', o2.seq, o2.algs.join('＋'));
    var p1 = lastLayer(col, hold, ALG.pll1, function (c) { return f2lDone(c) && upAllYellow(c) && cornersPermuted(c); });
    if (p1) push('PLL 1（角）', '', p1.seq, p1.algs.join('＋'));
    var p2 = lastLayer(col, hold, ALG.pll2, function (c) { return solvedUpToAuf(c) >= 0; });
    if (p2) push('PLL 2（辺）', '', p2.seq, p2.algs.join('＋'));
    var t = solvedUpToAuf(col);
    if (t > 0) push('最後', '', [[0, U_['U'], U_['U2'], U_["U'"]][t]]);
    return { steps: steps, solved: X.solved().join('') === col.join('') };
  }

  // ---- ガイド用：クロスができた状態から、次の1ステップだけ（持ち方 hold から始める）
  // 返すもの：{kind:'f2l'|'oll1'|'oll2'|'pll1'|'pll2'|'auf', hold, segs:[{names, name}], ...}
  function nextStep(col, hold) {
    var nm = function (seq) { return seq.map(function (m) { return M[m].name; }); };
    var st = track(col);
    var done = [0, 1, 2, 3].filter(function (i) { return slotDone(i, st); });
    if (done.length < 4) {
      var r = nextPairStd(st, hold), out;
      if (r) {
        var e = r.ext ? null : F2L_LIST.filter(function (x) { return x.ai === r.ai; })[0];
        out = { kind: 'f2l', n: done.length + 1, slot: r.slot, hold: r.hold, ext: r.ext, mir: r.mir, caseName: e ? e.name : '', segs: [{ names: nm(r.moves), name: '' }] };
      } else {
        r = nextPair(st, hold); var nh = holdFor(hold, r.slot);
        out = { kind: 'f2l', n: done.length + 1, slot: r.slot, hold: nh, ext: false, mir: nh !== r.slot, caseName: '', std: false,
          segs: [{ names: nm(simplify(r.moves.map(function (m) { return toHold(m, nh); }))), name: '' }] };
      }
      out.corner = ST[CORN[st.c[out.slot]]].c.slice();
      out.colA = SLOT[out.slot].colA; out.colB = SLOT[out.slot].colB;
      return out;
    }
    var LLS = [
      ['oll1', ALG.oll1, function (c) { return upEdgesYellow(c); }],
      ['oll2', ALG.oll2, function (c) { return upAllYellow(c); }],
      ['pll1', ALG.pll1, function (c) { return upAllYellow(c) && cornersPermuted(c); }],
      ['pll2', ALG.pll2, function (c) { return solvedUpToAuf(c) >= 0; }]
    ];
    for (var j = 0; j < LLS.length; j++) {
      var g = LLS[j][2];
      if (g(col)) continue;
      var b = lastLayer(col, hold, LLS[j][1], function (c) { return f2lDone(c) && g(c); });
      var segs = [];
      b.parts.forEach(function (p) { if (p.auf.length) segs.push({ names: nm(p.auf), name: '', auf: true }); segs.push({ names: nm(p.alg), name: p.name }); });
      return { kind: LLS[j][0], hold: hold, algs: b.algs, segs: segs };
    }
    var t = solvedUpToAuf(col);
    if (t > 0) return { kind: 'auf', hold: hold, segs: [{ names: [['', 'U', 'U2', "U'"][t]], name: '', auf: true }] };
    return null;
  }

  root.CFOP = { solve: solve, nextStep: nextStep, chunks: chunks, LL: LL, F2L_LIST: F2L_LIST, simplify: simplify, invSeq: invSeq, upEdgeCount: upEdgeCount, ALG: ALG, F2L_ALGS: F2L_ALGS, mirror: mirror, slotDone: slotDone, f2lDone: f2lDone, SLOT: SLOT, track: track, buildTab: buildTab };
})(typeof window !== 'undefined' ? window : globalThis);
