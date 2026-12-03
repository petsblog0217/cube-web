// キューブの計算と、解き方ガイド（白の十字 → F2L → OLL → PLL の4ステップ・黄色を上に持つ）の判断。
// 画面には触らない。Node からも読み込める（tests/ で全自動の確かめに使う）。
(function(G){
'use strict';
const COLORS={U:'Y',D:'W',F:'G',B:'B',R:'O',L:'R'};
const NAMEJ={Y:'黄',W:'白',G:'緑',B:'青',O:'オレンジ',R:'赤'};
function solved(){const s=[];const faces=[['U',[0,1,0]],['D',[0,-1,0]],['F',[0,0,1]],['B',[0,0,-1]],['R',[1,0,0]],['L',[-1,0,0]]];
 for(const [f,n] of faces){for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){let p;if(n[0])p=[n[0],a,b];else if(n[1])p=[a,n[1],b];else p=[a,b,n[2]];s.push({p,n:n.slice(),c:COLORS[f]});}}return s;}
// [軸, 段, 向き]
const DEF={U:[1,1,-1],D:[1,-1,1],R:[0,1,-1],L:[0,-1,1],F:[2,1,-1],B:[2,-1,1],M:[0,0,1],E:[1,0,1],S:[2,0,-1],x:[0,null,-1],y:[1,null,-1],z:[2,null,-1]};
function rot(v,ax,q){q=((q%4)+4)%4;let [x,y,z]=v;for(let i=0;i<q;i++){if(ax===0){[y,z]=[-z,y];}else if(ax===1){[x,z]=[z,-x];}else{[x,y]=[-y,x];}}return [x,y,z];}
function parse(m){let q=1;if(m.endsWith('2'))q=2;else if(m.endsWith("'"))q=-1;return [m[0],q];}
function moveInfo(m){const [b,q]=parse(m);const [ax,layer,sg]=DEF[b];return {ax,layer,t:sg*q};}
const inLayer=(p,mi)=>mi.layer===null||p[mi.ax]===mi.layer;
// 2段まとめて回す手（r など）は、外の面＋真ん中の段に分ける（r＝R M'、u＝U E'、f＝F S など）
const WIDE={r:['R','M',-1],l:['L','M',1],u:['U','E',-1],d:['D','E',1],f:['F','S',1],b:['B','S',-1]};
function splitWide(m){const w=WIDE[m[0]];if(!w)return [m];const suf=m.slice(1);const flip=suf==="'"?'':suf==='2'?'2':"'";return [w[0]+suf,w[1]+(w[2]>0?suf:flip)];}
function apply(s,m){if(WIDE[m[0]])return applyAll(s,splitWide(m));const mi=moveInfo(m);return s.map(st=>inLayer(st.p,mi)?{p:rot(st.p,mi.ax,mi.t),n:rot(st.n,mi.ax,mi.t),c:st.c}:st);}
function applyAll(s,ms){for(const m of ms)s=apply(s,m);return s;}
function inv(m){const [b,q]=parse(m);if(q===2)return m;return q===1?b+"'":b;}
function invSeq(ms){return ms.slice().reverse().map(inv);}
function isSolved(s){const by={};for(const t of s){const k=t.n.join();(by[k]=by[k]||new Set()).add(t.c);}return Object.values(by).every(x=>x.size===1);}
const NAME={};for(const b of Object.keys(DEF))for(const suf of ['',"'"]){const m=b+suf;const mi=moveInfo(m);NAME[mi.ax+'|'+mi.layer+'|'+mi.t]=m;}

// ---- ベクトル
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const neg=a=>a.map(v=>-v);
const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2];
const FACE_N={R:[1,0,0],L:[-1,0,0],U:[0,1,0],D:[0,-1,0],F:[0,0,1],B:[0,0,-1]};
function faceByNormal(v){for(const k in FACE_N)if(eq(FACE_N[k],v))return k;return null;}

// ---- 持ち方（フレーム）。黄色センターを上、front を手前にした向き
function centerNormal(s,c){const t=s.find(t=>t.c===c&&t.p.filter(v=>v===0).length===2);return t.n;}
function frames(s){
 const u=centerNormal(s,'Y');
 // 基準の手前：黄色に垂直な面のうち、緑→赤→青→オレンジの順で最初に見つかるもの（色で固定して揺れないように）
 let f0=null;for(const c of ['G','R','B','O']){const n=centerNormal(s,c);if(dot(n,u)===0){f0=n;break;}}
 const out=[];let f=f0;for(let k=0;k<4;k++){const r=cross(u,f);out.push({u,f,r});f=r;}
 return out;
}
// 持ち方 fr で見た状態（上＝黄、手前＝fr.f）
function toFrame(s,fr){const T=v=>[dot(v,fr.r),dot(v,fr.u),dot(v,fr.f)];return s.map(t=>({p:T(t.p),n:T(t.n),c:t.c}));}
// 持ち方 fr での手（R U など）を、画面のキューブの手に直す
function frameMoveToModel(m,fr){const b=m[0];const suf=m.slice(1);
 const map={U:fr.u,D:neg(fr.u),F:fr.f,B:neg(fr.f),R:fr.r,L:neg(fr.r)};
 if(map[b])return faceByNormal(map[b])+suf;
 // 真ん中の段：M は L と、E は D と、S は F と同じ向きに回る。持ち方で反対側の面になったら向きを逆に
 const like={M:'L',E:'D',S:'F'}[b];if(!like)throw new Error('手の名前 '+m);
 const w=faceByNormal(map[like]);const sl={L:['M',1],R:['M',-1],D:['E',1],U:['E',-1],F:['S',1],B:['S',-1]}[w];
 return sl[0]+(sl[1]>0?suf:suf==="'"?'':suf==='2'?'2':"'");}

// ---- 見る（持ち方の座標で）
function stickerAt(s,p,n){return s.find(t=>eq(t.p,p)&&eq(t.n,n));}
function colorAt(s,p,n){const t=stickerAt(s,p,n);return t?t.c:null;}
function piece(s,p){return s.filter(t=>eq(t.p,p));}
function centerColor(s,n){return colorAt(s,n,n);}
function pieceSolved(s,p){return piece(s,p).every(t=>t.c===centerColor(s,t.n));}
const SIDES=[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]];
const BOTTOM_EDGES=SIDES.map(d=>[d[0],-1,d[2]]);
const countSolved=(s,ps)=>ps.filter(p=>pieceSolved(s,p)).length;
const crossDone=s=>countSolved(s,BOTTOM_EDGES)===4;

// 持ち方を試す順番。guide() が「今見ている向き」を先頭にする
let ORDER=[0,1,2,3];
function ySt(s,k){for(let i=0;i<k;i++)s=apply(s,'y');return s;}

const xc=()=>G.CrossCore||(typeof require==='function'?(require('./cross.js'),globalThis.CrossCore):null);
const cfo=()=>{xc();return G.CFOP||(typeof require==='function'?(require('./cfop.js'),globalThis.CFOP):null);};
// OLL・PLL をそれぞれ2回に分ける（2）か1回でやる（1）か。画面の切り替えで変える（setLook('oll',1) など）
const LOOK={oll:2,pll:2};const setLook=(kind,n)=>{LOOK[kind]=n===1?1:2;};
const ll1=()=>{return G.LL1||(typeof require==='function'?(require('./ll1.js'),globalThis.LL1):null);};
const toCol=s=>xc().stickers.map(st=>s.find(t=>t.p.join()===st.c.join()&&t.n.join()===st.n.join()).c);
// 1つの段（持ち方 k, 手の並び, 名前）
const seg=(k,moves,label,say,holdSay)=>({k:k==null?null:((k%4)+4)%4,moves,label,say,holdSay});
const NJ=c=>NAMEJ[c];

// 手が見つからないとき（黙って次のステップへ進まない）
const stuck=n=>({step:n,stuck:true,title:'手順が見つかりません',text:'この形はガイドで判断できませんでした。アンドゥで戻すか、シャッフルし直してください。',segs:[]});
// ---- ステップの判断。s0 は「持ち方0」で見た状態。返すのは {step,title,text,segs}
function plan(s0){
 if(isSolved(s0))return {step:5,title:'完成',text:'6面そろっています。',segs:[]};
 // ステップ1：白の十字（白を下にしたまま、クロス練習と同じ最短。同じ手数なら回しやすい手順。計算は cross.js）
 if(!crossDone(s0)){
  const X=xc();const k=ORDER[0];const path=X.solutions(toCol(s0),1,k).list[0];if(!path)return stuck(1);
  return {step:1,goal:'クロス完成',title:'白の十字',text:`白の十字を最短の${path.length}手で作ります。同じ手数なら回しやすい手順です。`,
   segs:[seg(k,path.map(m=>X.MOVES[X.renameForFront(m,k)].name),'白の十字')]};
 }
 // ステップ2〜4：F2L → OLL → PLL（定番の手順。計算は cfop.js）
 const F=cfo();const r=F.nextStep(toCol(s0),ORDER[0]);
 if(!r)return stuck(4);
 const k=r.hold;
 if(r.kind==='f2l'){
  const A=NJ(r.colA),B=NJ(r.colB),side=r.mir?'左手前':'右手前';
  const nm=r.caseName?r.caseName+(r.mir?'（左右反対）':''):(r.ext?'取り出してから入れる':'組を入れる');
  let text=`白・${A}・${B}の組（光っている角と、${A}・${B}の辺）を、${side}のスロットに入れます。`;
  if(r.caseName)text+=`F2L 一覧の「${r.caseName}」${r.mir?'を左右反対にした形':'の形'}です。`;
  else if(r.ext)text+='組がほかのスロットに入り込んでいるので、先に上の段へ取り出してから入れます。';
  return {step:2,goal:'この組が入る',title:`F2L ${r.n}つ目（${A}・${B}）`,text,segs:r.segs.map(x=>seg(k,x.names,nm)),target:r.corner};
 }
 const lk=r.kind.startsWith('oll')?'oll':r.kind.startsWith('pll')?'pll':null;
 if(lk&&LOOK[lk]===1){const L=ll1();const kind=lk;const k1=ORDER[0];const q=L.find(ySt(s0,k1),kind);if(!q)return stuck(kind==='oll'?3:4);
  const segs=[];if(q.auf)segs.push(seg(k1,[q.auf],'U で向きを合わせる'));segs.push(seg(k1,q.e.names,q.e.name));
  const hint=q.e.hint?`見分け方：${q.e.hint}。`:'';
  return kind==='oll'?{step:3,goal:'黄色の面',title:q.e.name.replace(/^OLL /,'OLL（1回で）：'),text:`「${q.e.name}」の形。${hint}`+(q.auf?'先に U で向きを合わせてから回します。':''),segs}
   :{step:4,goal:'6面そろう',title:`PLL（1回で）：${q.e.name}`,text:`「${q.e.name}」の形。${hint}`+(q.auf?'先に U で向きを合わせてから回します。':''),segs};}
 if(r.kind==='auf')return {step:4,goal:'6面そろう',title:'最後の仕上げ',text:'U を回すと6面そろいます。',segs:r.segs.map(x=>seg(k,x.names,'U でそろえる'))};
 const KIND={oll1:[3,'OLL 1（黄色の十字）','黄色の十字'],oll2:[3,'OLL 2（黄色の面）','黄色の面'],pll1:[4,'PLL 1（角）','角がそろう'],pll2:[4,'PLL 2（辺）','6面そろう']}[r.kind];
 const hint=n=>{const e=F.LL.find(x=>x.name===n&&x.group===KIND[1]);return e&&e.hint?`見分け方：${e.hint}。`:'';};
 const text=r.algs.map(n=>`「${n}」の形。${hint(n)}`).join(' ')+(r.segs.some(x=>x.auf)?'先に U で向きを合わせてから回します。':'');
 return {step:KIND[0],goal:KIND[2],title:`${KIND[1]}：${r.algs.join('＋')}`,text,segs:r.segs.map(x=>seg(k,x.names,x.auf?'U で向きを合わせる':x.name))};
}
// 画面のキューブの状態 → ガイド（画面のキューブの手に直したもの付き）
function guide(state,prefK){
 const p0=(prefK>=0&&prefK<4)?prefK:0;ORDER=[p0,(p0+1)%4,(p0+2)%4,(p0+3)%4];
 const frs=frames(state);
 const s0=toFrame(state,frs[0]);
 const p=plan(s0);
 const steps=[];let held=(prefK>=0&&prefK<4)?prefK:-1;
 for(const sg of p.segs){
  // 持ち方が変わるところに「持ち替え」の一歩を入れる（k=null の段は黄が上ならどれでもよい）
  if(sg.k!==null&&sg.k!==held){const y=held<0?'':['','y','y2',"y'"][(sg.k-held+4)%4];steps.push({hold:true,k:sg.k,y,fromView:!steps.some(t=>t.hold||t.k!=null),label:'持ち替え',say:sg.holdSay||''});held=sg.k;}
  const fr=frs[sg.k===null?p0:sg.k];
  for(const fm of sg.moves){
   // 180度は2回に分けて案内する（スワイプは1回で90度のため）
   const prev=sg.moves.slice(0,sg.moves.indexOf(fm)).reverse().find(m=>m[0]===fm[0]&&!m.endsWith('2'));
   let parts;
   if(fm.endsWith('2')){const one=fm[0]+(prev&&prev.endsWith("'")?"'":'');const c=splitWide(one);parts=c.length>1?[c[0],c[0],c[1],c[1]]:[one,one];}
   else parts=splitWide(fm);
   parts.forEach((pm,j)=>steps.push({k:sg.k,label:sg.label,say:sg.say||p.text,frameMove:pm,full:fm,part:j,parts:parts.length,model:frameMoveToModel(pm,fr)}));}}
 // 選んだ部品の位置（画面のキューブの座標）
 let target=null;if(p.target){const f=frs[0];const v=p.target;target=[0,1,2].map(i=>v[0]*f.r[i]+v[1]*f.u[i]+v[2]*f.f[i]);}
 return {...p,steps,frames:frs,target};
}
// ガイドどおりに全部回す（練習問題づくり・確かめ用）
function autoSolve(state,untilStep,limit){limit=limit||600;const out=[];let s=state;
 for(let i=0;i<200;i++){const g=guide(s);if(g.step>=untilStep||g.step===5)return {state:s,moves:out,ok:true};
  if(!g.steps.length)return {state:s,moves:out,ok:false,why:'手がない step'+g.step};
  for(const st of g.steps){if(st.hold)continue;s=apply(s,st.model);out.push(st.model);}if(out.length>limit)return {state:s,moves:out,ok:false,why:'手数超過 step'+g.step};}
 return {state:s,moves:out,ok:false,why:'回数超過'};}
function scrambleSeq(rand,n){rand=rand||Math.random;n=n||22;const faces=['U','D','R','L','F','B'];const axis={U:1,D:1,R:0,L:0,F:2,B:2};let prev=null,seq=[];
 while(seq.length<n){const f=faces[Math.floor(rand()*6)];if(prev&&axis[f]===axis[prev])continue;seq.push(f+['',"'",'2'][Math.floor(rand()*3)]);prev=f;}return seq;}

const API={setLook,toCol,splitWide,ySt,_t:{crossDone,pieceSolved,countSolved,centerColor},COLORS,NAMEJ,solved,DEF,rot,parse,moveInfo,inLayer,apply,applyAll,inv,invSeq,isSolved,NAME,guide,plan,frames,toFrame,frameMoveToModel,autoSolve,scrambleSeq,FACE_N};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else G.Cube=API;
})(typeof window!=='undefined'?window:globalThis);
