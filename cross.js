// クロス練習の計算（白クロスの最短手順・パーツごとのあと何手）。画面には触らない。Node からも読める
// 持ち方：白を下(D)・黄を上(U)・緑を手前(F)・オレンジ右(R)・青奥(B)・赤左(L)
(function (root) {
  'use strict';
  var FACES = ['U', 'D', 'F', 'B', 'R', 'L'];
  var FD = { U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1], R: [0, 1], L: [0, -1] };
  var SOLVED_COLOR = { U: 'Y', D: 'W', F: 'G', B: 'B', R: 'O', L: 'R' };
  var SIDES = ['F', 'R', 'B', 'L'];

  // 正の面を時計回りに1/4回す（x右・y上・z手前）
  function rot(v, axis) {
    var x = v[0], y = v[1], z = v[2];
    if (axis === 0) return [x, z, -y];
    if (axis === 1) return [-z, y, x];
    return [y, -x, z];
  }
  function rotN(v, axis, t) { for (var i = 0; i < t; i++) v = rot(v, axis); return v; }
  function key(c, n) { return c.join(',') + '|' + n.join(','); }

  // 54枚のシール
  var stickers = [], index = {};
  FACES.forEach(function (f) {
    var a = FD[f][0], s = FD[f][1];
    for (var u = -1; u <= 1; u++) for (var w = -1; w <= 1; w++) {
      var c = [0, 0, 0], n = [0, 0, 0], o = [0, 1, 2].filter(function (k) { return k !== a; });
      c[a] = s; c[o[0]] = u; c[o[1]] = w; n[a] = s;
      index[key(c, n)] = stickers.length;
      stickers.push({ face: f, c: c, n: n });
    }
  });

  function makePerm(axis, layer, t) {
    return stickers.map(function (st) {
      if (layer !== null && st.c[axis] !== layer) return index[key(st.c, st.n)];
      return index[key(rotN(st.c, axis, t), rotN(st.n, axis, t))];
    });
  }

  // 18手：U U2 U' D D2 D' ...
  var MOVES = [];
  FACES.forEach(function (f) {
    var a = FD[f][0], s = FD[f][1];
    [1, 2, 3].forEach(function (q) {
      var t = s > 0 ? q : (4 - q) % 4;
      MOVES.push({ name: f + (q === 1 ? '' : q === 2 ? '2' : "'"), face: f, q: q, perm: makePerm(a, s, t) });
    });
  });
  var MOVE_BY_NAME = {};
  MOVES.forEach(function (m, i) { MOVE_BY_NAME[m.name] = i; });
  var PERM_Y = makePerm(1, null, 1); // 持ち替え y（右の面が手前に来る）

  function solved() { return stickers.map(function (st) { return SOLVED_COLOR[st.face]; }); }
  function applyPerm(col, perm) { var r = new Array(54); for (var i = 0; i < 54; i++) r[perm[i]] = col[i]; return r; }
  function applyMove(col, m) { return applyPerm(col, MOVES[m].perm); }
  function applyMoves(col, ms) { ms.forEach(function (m) { col = applyMove(col, m); }); return col; }
  function inverse(m) { return Math.floor(m / 3) * 3 + (2 - (m % 3)); }

  // エッジのシール24枚
  var edgeStickers = [], eIdx = {}, partner = {};
  stickers.forEach(function (st, i) {
    if (st.c.filter(function (v) { return v !== 0; }).length === 2) { eIdx[i] = edgeStickers.length; edgeStickers.push(i); }
  });
  stickers.forEach(function (st, i) {
    if (eIdx[i] === undefined) return;
    stickers.forEach(function (o, j) { if (j !== i && o.c.join() === st.c.join()) partner[i] = j; });
  });
  var centerOf = {};
  stickers.forEach(function (st, i) { if (st.c.filter(function (v) { return v !== 0; }).length === 1) centerOf[st.face] = i; });

  var ePerm = MOVES.map(function (m) { return edgeStickers.map(function (si) { return eIdx[m.perm[si]]; }); });
  // スロットk（F,R,B,L）の白シールの正しい場所
  var GOAL = SIDES.map(function (f) {
    var c = [0, -1, 0]; c[FD[f][0]] = FD[f][1];
    return eIdx[index[key(c, [0, -1, 0])]];
  });
  var D_EDGES = edgeStickers.map(function (si, e) { return stickers[si].face === 'D' ? e : -1; }).filter(function (e) { return e >= 0; });

  function enc(p) { return ((p[0] * 24 + p[1]) * 24 + p[2]) * 24 + p[3]; }
  function dec(c) { return [Math.floor(c / 13824), Math.floor(c / 576) % 24, Math.floor(c / 24) % 24, c % 24]; }
  var GOAL_CODE = enc(GOAL);

  // 最短手数の表（クロス全体）
  var DIST = new Int8Array(331776).fill(-1);
  (function () {
    var q = new Int32Array(200000), h = 0, t = 0;
    DIST[GOAL_CODE] = 0; q[t++] = GOAL_CODE;
    while (h < t) {
      var c = q[h++], p = dec(c), d = DIST[c];
      for (var m = 0; m < 18; m++) {
        var pm = ePerm[m];
        var n = enc([pm[p[0]], pm[p[1]], pm[p[2]], pm[p[3]]]);
        if (DIST[n] < 0) { DIST[n] = d + 1; q[t++] = n; }
      }
    }
  })();

  // パーツ1つだけ：下の段に白が下向きで入るまでの手数（センターの色は気にしない）
  var ONE = new Array(24).fill(-1);
  (function () {
    var q = D_EDGES.slice();
    q.forEach(function (e) { ONE[e] = 0; });
    for (var h = 0; h < q.length; h++) {
      for (var m = 0; m < 18; m++) {
        var n = ePerm[m][q[h]];
        if (ONE[n] < 0) { ONE[n] = ONE[q[h]] + 1; q.push(n); }
      }
    }
  })();

  // 色の並びから、クロスの4パーツの場所を読む
  function crossPos(col) {
    var sideColor = SIDES.map(function (f) { return col[centerOf[f]]; });
    var p = [-1, -1, -1, -1];
    edgeStickers.forEach(function (si, e) {
      if (col[si] !== 'W') return;
      var k = sideColor.indexOf(col[partner[si]]);
      if (k >= 0) p[k] = e;
    });
    return p;
  }
  function crossDist(col) { return DIST[enc(crossPos(col))]; }
  function isCrossSolved(col) { return enc(crossPos(col)) === GOAL_CODE; }
  // 4つとも白が下を向いて並んでいて、Dを回せば合う
  function needsOnlyD(col) {
    var p = crossPos(col);
    if (enc(p) === GOAL_CODE) return false;
    for (var q = 0; q < 3; q++) {
      var pm = ePerm[MOVE_BY_NAME['D'] + q];
      if (enc(p.map(function (e) { return pm[e]; })) === GOAL_CODE) return MOVES[MOVE_BY_NAME['D'] + q].name;
    }
    return false;
  }
  // パーツごとの「あと何手」（色はF,R,B,Lのセンター順。センター色で名前を返す）
  function pieceHints(col) {
    var p = crossPos(col);
    return SIDES.map(function (f, k) { return { color: col[centerOf[f]], moves: ONE[p[k]] }; });
  }

  var OPP = { U: 'D', D: 'U', F: 'B', B: 'F', R: 'L', L: 'R' };
  var FORDER = { U: 0, D: 1, F: 2, B: 3, R: 4, L: 5 };
  // 回しにくさ（持ち方 front の言い方で数える）。手数が同じなら、これが小さい手順から出す
  // U・R はいちばん楽、L・F は少し、D はもう少し、B（奥）はいちばん回しにくい。180度は少し足す
  var HARD = { U: 1, R: 1, L: 1.3, F: 1.4, D: 1.8, B: 3 };
  function hardness(path, front) {
    var v = 0;
    path.forEach(function (m, i) {
      var mv = MOVES[renameForFront(m, front || 0)];
      v += HARD[mv.face] + (mv.q === 2 ? 0.2 : 0);
      if (i && MOVES[renameForFront(path[i - 1], front || 0)].face === mv.face) v += 0.5;
    });
    return v;
  }
  // 最短手順を全部集めて、回しやすい順に limit 個
  function solutions(col, limit, front) {
    limit = limit || 50;
    var start = crossPos(col), res = [], total = 0, path = [];
    function dfs(p, last) {
      var c = enc(p), d = DIST[c];
      if (d === 0) { total++; if (res.length < 20000) res.push(path.slice()); return; }
      for (var m = 0; m < 18; m++) {
        var f = MOVES[m].face;
        if (last >= 0) {
          var lf = MOVES[last].face;
          if (f === lf) continue;
          if (OPP[f] === lf && FORDER[f] < FORDER[lf]) continue; // 向かい合う面は順番を1つに
        }
        var pm = ePerm[m], n = [pm[p[0]], pm[p[1]], pm[p[2]], pm[p[3]]];
        if (DIST[enc(n)] === d - 1) { path.push(m); dfs(n, m); path.pop(); }
      }
    }
    dfs(start, -1);
    res = res.map(function (p, i) { return { p: p, h: hardness(p, front), i: i }; })
      .sort(function (x, y) { return x.h - y.h || x.i - y.i; }).slice(0, limit).map(function (x) { return x.p; });
    return { length: DIST[enc(start)], total: total, list: res };
  }

  // 白エッジを1本ずつ入れる（ガイドの「1本ずつ」）。入っている白エッジは崩さずに、もう1本を最短で入れる。
  // どの1本にするかは、いちばん手数が少ないもの（同じなら回しやすいもの）。返すのは {slot, edge, path}
  var ONEK = null;
  function oneEdgeTables() {
    if (ONEK) return ONEK;
    ONEK = GOAL.map(function (g) {
      var d = new Array(24).fill(-1), q = [g]; d[g] = 0;
      for (var h = 0; h < q.length; h++) for (var m = 0; m < 18; m++) { var n = ePerm[m][q[h]]; if (d[n] < 0) { d[n] = d[q[h]] + 1; q.push(n); } }
      return d;
    });
    return ONEK;
  }
  function oneEdge(col, front) {
    var T = oneEdgeTables(), p = crossPos(col);
    var done = [0, 1, 2, 3].filter(function (k) { return p[k] === GOAL[k]; });
    if (done.length === 4) return null;
    var best = null;
    [0, 1, 2, 3].forEach(function (t) {
      if (p[t] === GOAL[t]) return;
      var S = done.concat([t]), sols = [], path = [];
      var hOf = function (pos) { var v = 0; for (var i = 0; i < S.length; i++) v = Math.max(v, T[S[i]][pos[i]]); return v; };
      var start = S.map(function (k) { return p[k]; });
      function dfs(pos, g, bound, last) {
        var h = hOf(pos);
        if (h === 0) { if (sols.length < 3000) sols.push(path.slice()); return; }
        if (g + h > bound) return;
        for (var m = 0; m < 18; m++) {
          var f = MOVES[m].face;
          if (last >= 0) { var lf = MOVES[last].face; if (f === lf) continue; if (OPP[f] === lf && FORDER[f] < FORDER[lf]) continue; }
          var pm = ePerm[m];
          path.push(m); dfs(pos.map(function (e) { return pm[e]; }), g + 1, bound, m); path.pop();
          if (sols.length >= 3000) return;
        }
      }
      for (var bound = hOf(start); bound <= 12 && !sols.length; bound++) dfs(start, 0, bound, -1);
      sols.forEach(function (sp) {
        var h = hardness(sp, front);
        if (!best || sp.length < best.path.length || (sp.length === best.path.length && h < best.h)) best = { slot: t, edge: p[t], path: sp, h: h };
      });
    });
    return best;
  }

  function scramble(len, rnd) {
    rnd = rnd || Math.random; len = len || 20;
    var out = [];
    while (out.length < len) {
      var m = Math.floor(rnd() * 18), f = MOVES[m].face, n = out.length;
      if (n && MOVES[out[n - 1]].face === f) continue;
      if (n > 1 && MOVES[out[n - 2]].face === f && OPP[f] === MOVES[out[n - 1]].face) continue;
      out.push(m);
    }
    return out;
  }

  // 手前の色を変えたときの手順の読み替え（k=手前にしたスロット：0緑側F,1右R,2奥B,3左L）
  function renameForFront(m, k) {
    var mv = MOVES[m], i = SIDES.indexOf(mv.face);
    if (i < 0) return m;
    var nf = SIDES[(i - k + 4) % 4];
    return MOVE_BY_NAME[nf + mv.name.slice(1)];
  }
  function rotateY(col, times) { for (var i = 0; i < times; i++) col = applyPerm(col, PERM_Y); return col; }

  root.CrossCore = {
    stickers: stickers, MOVES: MOVES, MOVE_BY_NAME: MOVE_BY_NAME, solved: solved,
    applyMove: applyMove, applyMoves: applyMoves, inverse: inverse, rotateY: rotateY,
    crossPos: crossPos, crossDist: crossDist, isCrossSolved: isCrossSolved, needsOnlyD: needsOnlyD,
    pieceHints: pieceHints, solutions: solutions, oneEdge: oneEdge, GOAL: GOAL, hardness: hardness, scramble: scramble, renameForFront: renameForFront,
    edgeStickers: edgeStickers, partner: partner, centerOf: centerOf, DIST: DIST
  };
})(typeof window !== 'undefined' ? window : globalThis);
