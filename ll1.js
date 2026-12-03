// OLL・PLL を「1回で」やる手順（OLL 57個・PLL 21個）。core.js（window.Cube）の計算を使う。画面には触らない。Node からも読める
// 手順は持ち方の言い方（黄を上）。2段まとめ（r など）と真ん中の段（M）は使うが、持ち替え（x・y）は使わない
// 全部 tests/ll1_test.js で確かめる（下2段とセンターを崩さない・57通り／21通りに漏れなく当たる・PLL の名前は別の資料と同じ形か）
(function (G) {
  'use strict';
  var C = G.Cube || (typeof require === 'function' ? require('./core.js') : null);
  var OLL = [
    "R U2 R2 F R F' U2 R' F R F'", "F R U R' U' F' f R U R' U' f'", "f R U R' U' f' U' F R U R' U' F'", "f R U R' U' f' U F R U R' U' F'",
    "l' U2 L U L' U l", "r U2 R' U' R U' r'", "r U R' U R U2 r'", "l' U' L U' L' U2 l",
    "R U R' U' R' F R2 U R' U' F'", "R U R' U R' F R F' R U2 R'", "r U R' U R' F R F' R U2 r'", "M' R' U' R U' R' U2 R U' R r'",
    "F U R U' R2 F' R U R U' R'", "R' F R U R' F' R F U' F'", "l' U' l L' U' L U l' U l", "r U r' R U R' U' r U' r'",
    "R U R' U R' F R F' U2 R' F R F'", "r U R' U R U2 r2 U' R U' R' U2 r", "r' R U R U R' U' M' R' F R F'", "r U R' U' M2 U R U' R' U' M'",
    "R U2 R' U' R U R' U' R U' R'", "R U2 R2 U' R2 U' R2 U2 R", "R2 D' R U2 R' D R U2 R", "r U R' U' r' F R F'",
    "F' r U R' U' r' F R", "R U2 R' U' R U' R'", "R U R' U R U2 R'", "r U R' U' M U R U' R'",
    "R U R' U' R U' R' F' U' F R U R'", "F R' F R2 U' R' U' R U R' F2", "R' U' F U R U' R' F' R", "L U F' U' L' U L F L'",
    "R U R' U' R' F R F'", "R U R2 U' R' F R U R U' F'", "R U2 R2 F R F' R U2 R'", "L' U' L U' L' U L U L F' L' F",
    "F R' F' R U R U' R'", "R U R' U R U' R' U' R' F R F'", "L F' L' U' L U F U' L'", "R' F R U R' U' F' U R",
    "R U R' U R U2 R' F R U R' U' F'", "R' U' R U' R' U2 R F R U R' U' F'", "F' U' L' U L F", "F U R U' R' F'",
    "F R U R' U' F'", "R' U' R' F R F' U R", "R' U' R' F R F' R' F R F' U R", "F R U R' U' R U R' U' F'",
    "r U' r2 U r2 U r2 U' r", "r' U r2 U' r2 U' r2 U r'", "F U R U' R' U R U' R' F'", "R U R' U R U' B U' B' R'",
    "l' U2 L U L' U' L U L' U l", "r U2 R' U' R U R' U' R U' r'", "R' F R U R U' R2 F' R2 U' R' U R U R'", "r' U' r U' R' U R U' R' U R r' U r",
    "R U R' U' M' U R U' r'"
  ];
  var PLL = [
    ['Aa', "R' F R' B2 R F' R' B2 R2"], ['Ab', "R B' R F2 R' B R F2 R2"],
    ['E', "R B' R' F R B R' F' R B R' F R B' R' F'"], ['F', "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R"],
    ['Ga', "R2 U R' U R' U' R U' R2 U' D R' U R D'"], ['Gb', "R' U' R U D' R2 U R' U R U' R U' R2 D"],
    ['Gc', "R2 U' R U' R U R' U R2 U D' R U' R' D"], ['Gd', "R U R' U' D R2 U' R U' R' U R' U R2 D'"],
    ['H', "M2 U M2 U2 M2 U M2"], ['Ja', "R' U L' U2 R U' R' U2 R L U'"], ['Jb', "R U R' F' R U R' U' R' F R2 U' R' U'"],
    ['Na', "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'"], ['Nb', "R' U R U' R' F' U' F R U R' F R' F' R U' R"],
    ['Ra', "R U' R' U' R U R D R' U' R D' R' U2 R'"], ['Rb', "R' U2 R U2 R' F R U R' U' R' F' R2 U'"],
    ['T', "R U R' U' R' F R2 U' R' U' R U R' F'"], ['Ua', "R U' R U R U R U' R' U' R2"], ['Ub', "R2 U R U R' U' R' U' R' U R'"],
    ['V', "R' U R' U' B' R' B2 U' B' U B' R B R"], ['Y', "F R U' R' U' R U R' F' R U R' U' R' F R F'"], ['Z', "M' U M2 U M2 U M' U2 M2"]
  ];
  var sp = function (a) { return a.trim().split(/\s+/); };
  var eq = function (a, b) { return a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; };
  var cen = function (s, n) { var t = s.filter(function (t) { return eq(t.p, n) && eq(t.n, n); })[0]; return t.c; };
  var NS = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
  var cKey = function (s) { return NS.map(function (n) { return cen(s, n); }).join(''); };
  // 下2段（y が 1 未満のシール）がセンターと同じ色か
  function f2lOk(s) { return s.every(function (t) { return t.p[1] === 1 || t.c === cen(s, t.n); }); }
  function topYellow(s) { return s.every(function (t) { return t.n[1] !== 1 || t.c === cen(s, [0, 1, 0]); }); }
  var AUF = ['', 'U', 'U2', "U'"];
  function upTo(s) { for (var b = 0; b < 4; b++) { var t = b ? C.apply(s, AUF[b]) : s; if (C.isSolved(t)) return b; } return -1; }

  // 一覧（名前・手順・見分け方）。OLL は上の辺の黄色の形で分け、十字の7個は2ルックと同じ名前
  var LIST = [];
  (function () {
    var oc = function (alg) { return C.applyAll(C.solved(), C.invSeq(sp(alg))); };
    var edgesUp = function (s) { return [[0, 1, 1], [1, 1, 0], [0, 1, -1], [-1, 1, 0]].map(function (p) { return s.some(function (t) { return eq(t.p, p) && t.n[1] === 1 && t.c === 'Y'; }); }); };
    var cornersUp = function (s) { return s.filter(function (t) { return t.n[1] === 1 && t.c === 'Y' && Math.abs(t.p[0]) === 1 && Math.abs(t.p[2]) === 1; }).length; };
    // 十字の7個は、2ルックの一覧（cfop.js の LL）の手順で同じ形がそろうものの名前と見分け方を使う
    var F = G.CFOP || (typeof require === 'function' ? (require('./cross.js'), require('./cfop.js'), globalThis.CFOP) : null), X = G.CrossCore;
    var twoLook = function (s) {
      var hit = null;
      F.LL.forEach(function (e) {
        if (hit || e.group.indexOf('OLL 2') !== 0) return;
        var alg = e.moves.map(function (m) { return X.MOVES[m].name; });
        for (var a = 0; a < 4; a++) { var t = C.applyAll(a ? C.apply(s, AUF[a]) : s, alg); if (f2lOk(t) && topYellow(t)) { hit = e; break; } }
      });
      return hit;
    };
    var shape = function (s) { var e = edgesUp(s), n = e.filter(Boolean).length; return n === 4 ? '十字' : n === 0 ? '点' : (e[0] && e[2]) || (e[1] && e[3]) ? '横一列' : 'L字'; };
    var GO = ['十字', 'L字', '横一列', '点'], cnt = {};
    var oll = OLL.map(function (a, i) { var s = oc(a); return { alg: a, i: i, sh: shape(s), cu: cornersUp(s) }; });
    oll.sort(function (x, y) { return GO.indexOf(x.sh) - GO.indexOf(y.sh) || x.cu - y.cu || sp(x.alg).length - sp(y.alg).length || x.i - y.i; });
    oll.forEach(function (o) {
      cnt[o.sh] = (cnt[o.sh] || 0) + 1;
      var tl = o.sh === '十字' ? twoLook(oc(o.alg)) : null;
      var same = tl && (function () { var t = C.applyAll(C.applyAll(C.solved(), C.invSeq(tl.moves.map(function (m) { return X.MOVES[m].name; }))), sp(o.alg)); return f2lOk(t) && topYellow(t); })();
      LIST.push({ kind: 'oll', group: 'OLL（1回で）：' + o.sh, name: tl ? tl.name : o.sh + ' ' + cnt[o.sh], names: sp(o.alg), hint: same ? tl.hint : '上を向いた黄色の角が' + o.cu + '個' });
    });
    PLL.forEach(function (p) {
      var e2 = F.LL.filter(function (x) { return x.name === p[0] + ' パーム'; })[0], hint = '';
      if (e2) { var t = C.applyAll(C.applyAll(C.solved(), C.invSeq(e2.moves.map(function (m) { return X.MOVES[m].name; }))), sp(p[1])); if (upTo(t) >= 0) hint = e2.hint; }
      LIST.push({ kind: 'pll', group: 'PLL（1回で）', name: p[0] + ' パーム', names: sp(p[1]), hint: hint });
    });
  })();

  // 持ち方 k で見た状態 s（黄が上）から、U 合わせ＋手順1つで、OLL なら上が黄色に、PLL なら U を回せば6面そろう形になるものを探す
  function find(s, kind) {
    if (!f2lOk(s)) return null;
    var ck = cKey(s), es = LIST.filter(function (e) { return e.kind === kind; });
    for (var a = 0; a < 4; a++) {
      var s1 = a ? C.apply(s, AUF[a]) : s;
      for (var i = 0; i < es.length; i++) {
        var t = C.applyAll(s1, es[i].names);
        if (cKey(t) !== ck || !f2lOk(t)) continue;
        if (kind === 'oll' ? topYellow(t) : upTo(t) >= 0) return { auf: AUF[a], e: es[i] };
      }
    }
    return null;
  }
  G.LL1 = { LIST: LIST, find: find, f2lOk: f2lOk, topYellow: topYellow, upTo: upTo, OLL: OLL, PLL: PLL };
})(typeof window !== 'undefined' ? window : globalThis);
