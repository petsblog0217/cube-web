// OLL・PLL を「1回で」やる手順（OLL 57個・PLL 21個）。core.js（window.Cube）の計算を使う。画面には触らない。Node からも読める
// 手順は持ち方の言い方（黄を上）。2段まとめ（r など）と真ん中の段（M）は使うが、持ち替え（x・y）は使わない
// 全部 tests/ll1_test.js で確かめる（下2段とセンターを崩さない・57通り／21通りに漏れなく当たる・PLL の名前は別の資料と同じ形か）
(function (G) {
  'use strict';
  var C = G.Cube || (typeof require === 'function' ? require('./core.js') : null);
  // OLL 57個：[一般の番号, 形の仲間, 手順]。CubeSkills の OLL 一覧（PDF、12/3 に取得）の1つ目の手順を使い、
  // 持ち替え（x・y）が途中に入るものは、先頭の y を外すか同じ番号の別の手順、それも無ければ前の手順（52）。どれも PDF の1つ目と同じ形がそろうのを確かめて選んだ
  var OLLD = [
    [1, "点", "R U2 R2 F R F' U2 R' F R F'"],
    [2, "点", "F R U R' U' F' f R U R' U' f'"],
    [3, "点", "f R U R' U' f' U' F R U R' U' F'"],
    [4, "点", "f R U R' U' f' U F R U R' U' F'"],
    [5, "四角", "r' U2 R U R' U r"],
    [6, "四角", "r U2 R' U' R U' r'"],
    [7, "稲妻", "r U R' U R U2 r'"],
    [8, "稲妻", "r' U' R U' R' U2 r"],
    [9, "魚", "R U R' U' R' F R2 U R' U' F'"],
    [10, "魚", "R U R' U R' F R F' R U2 R'"],
    [11, "稲妻", "r' R2 U R' U R U2 R' U M'"],
    [12, "稲妻", "M' R' U' R U' R' U2 R U' M"],
    [13, "ナイト", "F U R U' R2 F' R U R U' R'"],
    [14, "ナイト", "R' F R U R' F' R F U' F'"],
    [15, "ナイト", "r' U' r R' U' R U r' U r"],
    [16, "ナイト", "r U r' R U R' U' r U' r'"],
    [17, "点", "R U R' U R' F R F' U2 R' F R F'"],
    [18, "点", "R U2 R2 F R F' U2 M' U R U' r'"],
    [19, "点", "M U R U R' U' M' R' F R F'"],
    [20, "点", "M U R U R' U' M2 U R U' r'"],
    [21, "十字", "R U2 R' U' R U R' U' R U' R'"],
    [22, "十字", "R U2 R2 U' R2 U' R2 U2 R"],
    [23, "十字", "R2 D R' U2 R D' R' U2 R'"],
    [24, "十字", "r U R' U' r' F R F'"],
    [25, "十字", "F' r U R' U' r' F R"],
    [26, "十字", "R U2 R' U' R U' R'"],
    [27, "十字", "R U R' U R U2 R'"],
    [28, "角そろい", "r U R' U' M U R U' R'"],
    [29, "アウクワード", "R U R' U' R U' R' F' U' F R U R'"],
    [30, "アウクワード", "F U R U2 R' U' R U2 R' U' F'"],
    [31, "P字", "R' U' F U R U' R' F' R"],
    [32, "P字", "R U B' U' R' U R B R'"],
    [33, "T字", "R U R' U' R' F R F'"],
    [34, "C字", "R U R2 U' R' F R U R U' F'"],
    [35, "魚", "R U2 R2 F R F' R U2 R'"],
    [36, "W字", "R U R' F' R U R' U' R' F R U' R' F R F'"],
    [37, "魚", "F R U' R' U' R U R' F'"],
    [38, "W字", "R U R' U R U' R' U' R' F R F'"],
    [39, "稲妻", "L F' L' U' L U F U' L'"],
    [40, "稲妻", "R' F R U R' U' F' U R"],
    [41, "アウクワード", "R U R' U R U2 R' F R U R' U' F'"],
    [42, "アウクワード", "R' U' R U' R' U2 R F R U R' U' F'"],
    [43, "P字", "R' U' F' U F R"],
    [44, "P字", "f R U R' U' f'"],
    [45, "T字", "F R U R' U' F'"],
    [46, "C字", "R' U' R' F R F' U R"],
    [47, "L字", "F' L' U' L U L' U' L U F"],
    [48, "L字", "F R U R' U' R U R' U' F'"],
    [49, "L字", "r U' r2 U r2 U r2 U' r"],
    [50, "L字", "r' U r2 U' r2 U' r2 U r'"],
    [51, "I字", "f R U R' U' R U R' U' f'"],
    [52, "I字", "R U R' U R U' B U' B' R'"],
    [53, "L字", "r' U' R U' R' U R U' R' U2 r"],
    [54, "L字", "r U R' U R U' R' U R U2 r'"],
    [55, "I字", "R' F R U R U' R2 F' R2 U' R' U R U R'"],
    [56, "I字", "r' U' r U' R' U R U' R' U R r' U r"],
    [57, "角そろい", "R U R' U' M' U R U' r'"]
  ];
  var OLL = OLLD.map(function (r) { return r[2]; });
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

  // 一覧（名前・手順・見分け方）。OLL は一般の番号と形の仲間（PDF と同じ）、十字の7個は2ルックと同じ名前も付ける
  var LIST = [];
  (function () {
    var oc = function (alg) { return C.applyAll(C.solved(), C.invSeq(sp(alg))); };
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
    // 並びは PDF と同じ形の仲間の順（覚える順のおすすめ）、仲間の中は番号順
    var GO = ['十字', 'T字', '四角', 'C字', 'W字', '角そろい', 'P字', 'I字', '魚', 'ナイト', 'アウクワード', 'L字', '稲妻', '点'];
    OLLD.slice().sort(function (x, y) { return GO.indexOf(x[1]) - GO.indexOf(y[1]) || x[0] - y[0]; }).forEach(function (r) {
      var s = oc(r[2]), cu = cornersUp(s);
      var tl = r[1] === '十字' ? twoLook(s) : null;
      var same = tl && (function () { var t = C.applyAll(C.applyAll(C.solved(), C.invSeq(tl.moves.map(function (m) { return X.MOVES[m].name; }))), sp(r[2])); return f2lOk(t) && topYellow(t); })();
      LIST.push({ kind: 'oll', num: r[0], group: 'OLL（1回で）：' + r[1], name: 'OLL ' + r[0] + (tl ? '（' + tl.name + '）' : ''), names: sp(r[2]), hint: same ? tl.hint : '上を向いた黄色の角が' + cu + '個' });
    });
    // PLL の見分け方を、その形（U 合わせなしで手順が効く向き）から数えて作る：側面の上の段で、角2つが同じ色（ヘッドライト）・3つとも同じ色（そろった面）
    var SIDE = [[[0, 0, 1], '手前'], [[1, 0, 0], '右'], [[0, 0, -1], '奥'], [[-1, 0, 0], '左']];
    function pllHint(s) {
      var col = function (p, n) { return s.filter(function (t) { return eq(t.p, p) && eq(t.n, n); })[0].c; };
      var full = [], head = [];
      SIDE.forEach(function (d) {
        var n = d[0], r = [n[2], 0, -n[0]]; // 外から見て右
        var a = col([n[0] + r[0], 1, n[2] + r[2]], n), b = col([n[0] - r[0], 1, n[2] - r[2]], n), m = col([n[0], 1, n[2]], n);
        if (a === b && a === m) full.push(d[1]); else if (a === b) head.push(d[1]);
      });
      var out = [];
      if (full.length) out.push('そろった面が' + full.length + 'つ' + (full.length === 1 ? '。それを' + full[0] + 'に置く' : ''));
      if (head.length) out.push('ヘッドライトが' + head.length + 'か所' + (head.length === 1 && !full.length ? '。それを' + head[0] + 'に置く' : ''));
      if (!full.length && !head.length) out.push('側面のどこにもヘッドライトが無い');
      return out.join('、');
    }
    PLL.forEach(function (p) {
      var e2 = F.LL.filter(function (x) { return x.name === p[0] + ' パーム'; })[0], hint = '';
      if (e2) { var t = C.applyAll(C.applyAll(C.solved(), C.invSeq(e2.moves.map(function (m) { return X.MOVES[m].name; }))), sp(p[1])); if (upTo(t) >= 0) hint = e2.hint; }
      if (!hint) hint = pllHint(oc(p[1]));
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
