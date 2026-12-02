// キューブの計算と、解き方ガイド（簡易LBL・黄色を上に持つ7ステップ）の判断。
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
function apply(s,m){const mi=moveInfo(m);return s.map(st=>inLayer(st.p,mi)?{p:rot(st.p,mi.ax,mi.t),n:rot(st.n,mi.ax,mi.t),c:st.c}:st);}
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
function frameMoveToModel(m,fr){const [b,q]=parse(m);const suf=m.slice(1);
 const map={U:fr.u,D:neg(fr.u),F:fr.f,B:neg(fr.f),R:fr.r,L:neg(fr.r)};
 return faceByNormal(map[b])+suf;}

// ---- 見る（持ち方の座標で）
function stickerAt(s,p,n){return s.find(t=>eq(t.p,p)&&eq(t.n,n));}
function colorAt(s,p,n){const t=stickerAt(s,p,n);return t?t.c:null;}
function piece(s,p){return s.filter(t=>eq(t.p,p));}
function centerColor(s,n){return colorAt(s,n,n);}
function pieceSolved(s,p){return piece(s,p).every(t=>t.c===centerColor(s,t.n));}
const SIDES=[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]];
const BOTTOM_EDGES=SIDES.map(d=>[d[0],-1,d[2]]);
const BOTTOM_CORNERS=[[1,-1,1],[1,-1,-1],[-1,-1,-1],[-1,-1,1]];
const MID_EDGES=[[1,0,1],[1,0,-1],[-1,0,-1],[-1,0,1]];
const TOP_EDGES=SIDES.map(d=>[d[0],1,d[2]]);
const TOP_CORNERS=[[1,1,1],[1,1,-1],[-1,1,-1],[-1,1,1]];
const countSolved=(s,ps)=>ps.filter(p=>pieceSolved(s,p)).length;
function whiteEdgeStatus(s){ // 白エッジ4つ：黄色の周りに白が上向き(daisy) / 下で完成(cross)
 let daisy=0,cross=0;
 for(const t of s){if(t.c!=='W')continue;const isEdge=t.p.filter(v=>v===0).length===1;if(!isEdge)continue;
  if(t.p[1]===1&&t.n[1]===1)daisy++;
  else if(t.p[1]===-1&&t.n[1]===-1&&pieceSolved(s,t.p))cross++;}
 return {daisy,cross};}
const crossDone=s=>countSolved(s,BOTTOM_EDGES)===4;
const firstLayerDone=s=>crossDone(s)&&countSolved(s,BOTTOM_CORNERS)===4;
const f2lDone=s=>firstLayerDone(s)&&countSolved(s,MID_EDGES)===4;
const yellowEdgesUp=s=>TOP_EDGES.map(p=>colorAt(s,p,[0,1,0])==='Y');
function yellowCrossRank(s){const up=yellowEdgesUp(s);const n=up.filter(Boolean).length;
 if(n===4)return 3;if(n===2){const opp=(up[0]&&up[2])||(up[1]&&up[3]);return opp?1:2;}return 0;}
const yellowCornersUp=s=>TOP_CORNERS.filter(p=>colorAt(s,p,[0,1,0])==='Y').length;
const yellowFaceDone=s=>yellowCrossRank(s)===3&&yellowCornersUp(s)===4;
// 側面で上の段のコーナー2つが同じ色（ヘッドライト）
function headlights(s,d){const r=cross([0,1,0],d);const a=colorAt(s,[d[0]+r[0],1,d[2]+r[2]],d),b=colorAt(s,[d[0]-r[0],1,d[2]-r[2]],d);return a===b;}
const cornersPermuted=s=>SIDES.every(d=>headlights(s,d));
function sideFaceSolved(s,d){const c=centerColor(s,d);return s.filter(t=>eq(t.n,d)).every(t=>t.c===c);}

// ---- 手順（持ち方の座標での手）
const ALG={
 RS:{name:'右回りの逆セクシー',moves:["U","R","U'","R'"]},
 LS:{name:'左回りの逆セクシー',moves:["U'","L'","U","L"]},
 YC:{name:'黄色十字の手順',moves:["F","U","R","U'","R'","F'"]},
 SUNE:{name:'スーン',moves:["R","U","R'","U","R","U2","R'"]},
 LSUNE:{name:'左右対称のスーン',moves:["L'","U'","L","U'","L'","U2","L"]},
 S6:{name:'コーナー入れ替えの手順',moves:["L'","U","R","U'","R'","L","R","U","R'","R","U","R'","U","R","U2","R'"]},
};
// 動画の言い方（黄色を上・手前を見て）
function wordOf(m){const [b,q]=parse(m);
 const W={U:['上を左','上を右','上を180度'],D:['下を右','下を左','下を180度'],R:['右を上','右を下','右を180度'],L:['左を下','左を上','左を180度'],
  F:['手前を右','手前を左','手前を180度'],B:['奥を左','奥を右','奥を180度'],M:['真ん中の縦を下','真ん中の縦を上','真ん中の縦を180度'],E:['真ん中の横を右','真ん中の横を左','真ん中の横を180度'],S:['真ん中の前後を右','真ん中の前後を左','真ん中の前後を180度']};
 const w=W[b];if(!w)return m;return q===2?w[2]:q===1?w[0]:w[1];}
const short=m=>{const w=wordOf(m);return w.replace(/^(上|下|右|左|手前|奥)を/,'');};

// 持ち方を試す順番。guide() が「今見ている向き」を先頭にする
let ORDER=[0,1,2,3];
const preU=u=>[[],["U"],["U2"],["U'"]][u];
function rotY(p,k){let v=p;for(let i=0;i<k;i++)v=rot(v,1,1);return v;}
function ySt(s,k){for(let i=0;i<k;i++)s=apply(s,'y');return s;}

// 1つの段（持ち方 k, 手の並び, 名前）
const seg=(k,moves,label,say,holdSay)=>({k:k==null?null:((k%4)+4)%4,moves,label,say,holdSay});
const NJ=c=>NAMEJ[c];

// 手が見つからないとき（黙って次のステップへ進まない）
const stuck=n=>({step:n,stuck:true,title:'手順が見つかりません',text:'この形はガイドで判断できませんでした。アンドゥで戻すか、シャッフルし直してください。',segs:[]});
// ---- ステップの判断。s0 は「持ち方0」で見た状態。返すのは {step,title,text,segs}
function plan(s0){
 if(isSolved(s0))return {step:8,title:'完成',text:'6面そろっています。',segs:[]};
 // ステップ1：白の十字
 if(!crossDone(s0)){
  const st=whiteEdgeStatus(s0);
  const allPlaced=st.daisy+st.cross===4&&st.daisy>=1;
  if(allPlaced){ // 上を回して、白エッジの側面とセンターの色を合わせて180度
   for(const k of ORDER)for(let u=0;u<4;u++){const s=ySt(applyAll(s0,preU(u)),k);
    const side=colorAt(s,[0,1,1],[0,0,1]);const top=colorAt(s,[0,1,1],[0,1,0]);
    if(top==='W'&&side===centerColor(s,[0,0,1])){
     const c=NJ(centerColor(s,[0,0,1]));
     const segs=[];if(u)segs.push(seg(null,preU(u),'上を回して色を合わせる',`黄色のまわりに白エッジが${st.daisy}つ集まっています。上の面を回して、白エッジの側面の色（${c}）を${c}のセンターに合わせます。`));
     segs.push(seg(k,['F2'],'色がそろった面を180度',`色がそろった${c}の面を180度回すと、白エッジが下に入ります。`,`${c}の面を手前にして持ちます。`));
     return {step:1,title:'白の十字（下へ入れる）',text:segs[0].say,segs,target:trackTarget(s0,k,preU(u),['F2'])};}}
  }
  // 黄色の周りに白エッジを集める（そろっている所を崩さない）
  const best=searchDaisy(s0);
  if(best){const segs=[];const holdSay='光っている白エッジが手前の面に来るように持ちます。';
   if(best.pre.length)segs.push(seg(best.k,best.pre,'上を回して、集まった白をよける','先に上の面を回して、すでに集まった白エッジをよけます。',holdSay));
   segs.push(seg(best.k,best.main,best.label,best.text,holdSay));
   return {step:1,title:`白の十字（黄色のまわりに白エッジを集める ${st.daisy}/4）`,text:best.text,segs,target:trackTarget(s0,best.k,best.pre,best.main)};}
  return stuck(1);
 }
 // ステップ2：白のコーナー（動画の順：上の段の白コーナーを選ぶ → その2色のセンターが見えるように持つ → 上を回して2色の間の上へ → 白の向きで右回り／左回り）
 if(!firstLayerDone(s0)){
  const vk=ORDER[0];let best=null;
  for(const p of TOP_CORNERS){const pc=piece(s0,p);if(!pc.some(t=>t.c==='W'))continue;
   const cols=pc.map(t=>t.c).filter(c=>c!=='W');
   let H=-1;for(let k=0;k<4;k++){const s=ySt(s0,k);if(cols.includes(centerColor(s,[0,0,1]))&&cols.includes(centerColor(s,[1,0,0]))&&centerColor(s,[0,0,1])!==centerColor(s,[1,0,0]))H=k;}
   if(H<0)continue;
   let U=-1;for(let u=0;u<4;u++){const s=ySt(applyAll(s0,preU(u)),H);const q=piece(s,[1,1,1]);if(q.some(t=>t.c==='W')&&q.every(t=>t.c==='W'||cols.includes(t.c))){U=u;break;}}
   const d=(H-vk+4)%4;const cost=(d?10+(d===2?1:0):0)+(U?1:0);
   if(!best||cost<best.cost)best={p,cols,H,U,cost};}
  if(best){const {H,U}=best;const s=ySt(applyAll(s0,preU(U)),H);
   const fc=centerColor(s,[0,0,1]),rc=centerColor(s,[1,0,0]);
   const wd=['F','R','U'].find(f=>colorAt(s,[1,1,1],FACE_N[f])==='W');
   const name=`白コーナー（白・${NJ(fc)}・${NJ(rc)}）`;
   const segs=[];
   const holdSay=`${name}を選びました。${NJ(fc)}と${NJ(rc)}のセンターが見えるように持ちます（${NJ(fc)}が手前、${NJ(rc)}が右）。`;
   if(U)segs.push(seg(H,preU(U),'上を回して白コーナーを2色の間の上へ',`上の面を回して、${name}を手前の右上（${NJ(fc)}と${NJ(rc)}の間の上）に持ってきます。`,holdSay));
   if(wd==='F')segs.push(seg(H,ALG.RS.moves,ALG.RS.name,'白が手前を向いていて、白コーナーは右側にあります。右回りの逆セクシーで入ります。',holdSay));
   else if(wd==='R')segs.push(seg(H+1,ALG.LS.moves,ALG.LS.name,'白コーナーが左側に来ました。左回りの逆セクシーで入ります。',`白が右の面を向いています。白が手前を向くように、右の面（${NJ(rc)}）を手前に持ち替えます。`));
   else {let mv=[];for(let i=0;i<3;i++)mv=mv.concat(ALG.RS.moves);segs.push(seg(H,mv,'右回りの逆セクシー（3回）','白が上を向いています。右回りの逆セクシーを3回続けて回します。',holdSay));}
   return {step:2,title:'白のコーナー',text:segs[0].say,segs,target:best.p};}
  // 上の段に白コーナーがない：下の段の間違った白コーナーを右手前の下にして持ち、右回りの逆セクシーで上へ出す
  for(const k of ORDER){const s=ySt(s0,k);if(!pieceSolved(s,[1,-1,1])&&piece(s,[1,-1,1]).some(t=>t.c==='W')){
   const tp=rotY(([1,-1,1]),k);
   return {step:2,title:'白のコーナー（下の段から出す）',text:'上の段に白コーナーがありません。',segs:[seg(k,ALG.RS.moves,ALG.RS.name,'右回りの逆セクシーで、白コーナーを上の段へ出します。','下の段で間違って入っている白コーナーを、右手前の下にして持ちます。')],target:tp};}}
  return stuck(2);
 }
 // ステップ3：真ん中の段（動画の順：黄色を含まないエッジを選ぶ → 上を回して側面の色をセンターに合わせる → その面を手前に → 上の色が右なら右下、左なら左下）
 if(!f2lDone(s0)){
  const vk=ORDER[0];let best=null;
  for(const p of TOP_EDGES){const side=colorAt(s0,p,[p[0],0,p[2]]),top=colorAt(s0,p,[0,1,0]);if(side==='Y'||top==='Y')continue;
   let K=-1;for(let k=0;k<4;k++)if(centerColor(ySt(s0,k),[0,0,1])===side)K=k;
   let U=-1;for(let u=0;u<4;u++){const s=ySt(applyAll(s0,preU(u)),K);if(colorAt(s,[0,1,1],[0,0,1])===side&&colorAt(s,[0,1,1],[0,1,0])===top){U=u;break;}}
   const d=(K-vk+4)%4;const cost=(d?10+(d===2?1:0):0)+(U?1:0);
   if(!best||cost<best.cost)best={p,side,top,K,U,cost};}
  if(best){const {K,U,side,top}=best;const s=ySt(applyAll(s0,preU(U)),K);
   const right=top===centerColor(s,[1,0,0]);const name=`エッジ（${NJ(side)}・${NJ(top)}）`;
   const segs=[];
   if(U)segs.push(seg(null,preU(U),'上を回して側面の色をセンターに合わせる',`黄色を含まない${name}を選びました。上の面を回して、側面の${NJ(side)}を${NJ(side)}のセンターの上にそろえます。`));
   const holdSay=`${NJ(side)}の面を手前にして持ちます。`;
   if(right){segs.push(seg(K,ALG.RS.moves,ALG.RS.name,`上の色（${NJ(top)}）が右のセンターと同じなので、右下に入れます。まず右回りの逆セクシー。`,holdSay));
    segs.push(seg(K+1,ALG.LS.moves,ALG.LS.name,'白コーナーが左側に来たので、左回りの逆セクシー。白コーナーとエッジが一緒に入ります。',`白コーナーが上に出ました。白が手前を向くように、右の面（${NJ(centerColor(s,[1,0,0]))}）を手前に持ち替えます。`));}
   else{segs.push(seg(K,ALG.LS.moves,ALG.LS.name,`上の色（${NJ(top)}）が左のセンターと同じなので、左下に入れます。まず左回りの逆セクシー。`,holdSay));
    segs.push(seg(K-1,ALG.RS.moves,ALG.RS.name,'白コーナーが右側に来たので、右回りの逆セクシー。白コーナーとエッジが一緒に入ります。',`白コーナーが上に出ました。白が手前を向くように、左の面（${NJ(centerColor(s,[-1,0,0]))}）を手前に持ち替えます。`));}
   return {step:3,title:'真ん中の段',text:segs[0].say,segs,target:best.p};}
  for(const k of ORDER){const s=ySt(s0,k);if(!pieceSolved(s,[1,0,1])){
   const fc=centerColor(s,[0,0,1]);
   return {step:3,title:'真ん中の段（間違って入ったエッジを出す）',text:'上の段に黄色を含まないエッジがありません。',target:rotY([1,0,1],k),
    segs:[seg(k,ALG.RS.moves,ALG.RS.name,'右下に入れるときと同じ手順で、間違って入ったエッジを上に出します。まず右回りの逆セクシー。','間違って入ったエッジを右手前にして持ちます。'),
     seg(k+1,ALG.LS.moves,ALG.LS.name,'左回りの逆セクシー。エッジが上の段に出ます。','白が手前を向くように、右の面を手前に持ち替えます。')]};}}
  return stuck(3);
 }
 // ステップ4：黄色の十字
 if(yellowCrossRank(s0)<3){
  const r0=yellowCrossRank(s0);
  const names=['黄色エッジが1つもない','黄色エッジが一直線','黄色エッジが直角'];
  const hold=['どの向きからでも回します。','一直線を横向きにして持ちます。','直角が右手の親指と人差し指を開いた向き（奥と左）になるように持ちます。'];
  // 動画の持ち方を先に選ぶ（一直線＝左右、直角＝奥と左）
  const fit=k=>{const up=yellowEdgesUp(ySt(s0,k));return r0===1?(up[1]&&up[3]):r0===2?(up[2]&&up[3]):true;};
  const order=ORDER.slice().sort((a,b)=>fit(b)-fit(a));
  for(const k of order){const s=applyAll(ySt(s0,k),ALG.YC.moves);if(yellowCrossRank(s)>r0)
   return {step:4,title:'黄色の十字',text:`${names[r0]}パターン。${hold[r0]}手前を右、右回りの逆セクシー、手前を左。`,segs:[seg(k,ALG.YC.moves,ALG.YC.name)]};}
  return stuck(4);
 }
 // ステップ5：黄色の面（スーン）
 if(!yellowFaceDone(s0)){
  const n=yellowCornersUp(s0);
  for(const k of ORDER){const s=ySt(s0,k);const ok=n===1?colorAt(s,[-1,1,1],[0,1,0])==='Y':colorAt(s,[-1,1,1],[0,0,1])==='Y';
   if(ok){const text=n===1?'黄色コーナーが1個。そろっている1個を左手前にして持ち、スーンを回します。':
     `黄色コーナーが${n}個。手前の面の左上に黄色が見える向きで持ち、スーンを回します。`;
    return {step:5,title:'黄色の面',text,segs:[seg(k,ALG.SUNE.moves,ALG.SUNE.name)]};}}
  return stuck(5);
 }
 // ステップ6：黄色コーナーの側面
 if(!cornersPermuted(s0)){
  let k0=ORDER[0],has=false;for(const k of ORDER){if(headlights(ySt(s0,k),[-1,0,0])){k0=k;has=true;break;}}
  const text=has?'側面でコーナーの色が2つそろっている所があります。そこを左側にして持ち、左を上、右回りの逆セクシー、左を下。続けてスーンの最初の3手、スーン。'
   :'側面でコーナーの色が2つそろっている所がありません。どの向きからでも、左を上、右回りの逆セクシー、左を下。続けてスーンの最初の3手、スーン。';
  return {step:6,title:'黄色コーナーの側面',text,segs:[seg(k0,["L'"],'左を上'),seg(k0,ALG.RS.moves,ALG.RS.name),seg(k0,["L"],'左を下（戻す）'),seg(k0,["R","U","R'"],'スーンの最初の3手'),seg(k0,ALG.SUNE.moves,ALG.SUNE.name)]};
 }
 // ステップ7：黄色エッジの側面
 {
  // 上を回してコーナーをセンターに合わせる
  let ua=0;for(let u=0;u<4;u++){const s=applyAll(s0,preU(u));if(SIDES.every(d=>{const c=centerColor(s,d);const r=cross([0,1,0],d);return colorAt(s,[d[0]+r[0],1,d[2]+r[2]],d)===c;})){ua=u;break;}}
  const s1=applyAll(s0,preU(ua));
  if(isSolved(s1))return {step:7,title:'最後の仕上げ',text:'上の面を回すと6面そろいます。',segs:[seg(ORDER[0],preU(ua),'上を回してそろえる')]};
  let kb=-1;for(const k of ORDER){if(sideFaceSolved(ySt(s1,k),[0,0,-1])){kb=k;break;}}
  const k=kb<0?ORDER[0]:kb;
  const segs=[];if(ua)segs.push(seg(null,preU(ua),'上を回してそろえる','上の面を回して、コーナーの色をセンターに合わせます。'+(kb<0?'':'3つ目の面がそろいます。')));
  const back=NJ(centerColor(ySt(s1,k),[0,0,-1])),rightC=NJ(centerColor(ySt(s1,k),[1,0,0]));
  segs.push(seg(k,ALG.SUNE.moves,ALG.SUNE.name,'スーンを回します。',kb<0?'3つ目の面がどこにもそろっていません。どの向きからでもよいので、黄を上にして持ちます。':`3つ目の面（${back}）を奥にして持ちます。`),
   seg(k+1,ALG.LSUNE.moves,'持ち替えて左右対称のスーン','左右対称のスーン（右と左を全部入れ替える）を回します。',`右の面（${rightC}）を手前に持ち替えます。`));
  const text=kb<0?'3つ目の面がどこにもそろっていません。どの向きからでも、スーンのあと右の面を手前に持ち替えて左右対称のスーン。'
   :'3つ目の面がそろっています。その面を奥にして持ち、スーンのあと右の面を手前に持ち替えて左右対称のスーン。';
  return {step:7,title:'黄色エッジの側面',text,segs};
 }
}
// 白エッジを黄色の周りへ。1〜3手を全部試して、白の上向きが増え、すでに上向き・完成の白を崩さないものを選ぶ
// strict：下で完成した白も崩さない／relaxed：黄色の周りに集まる数が増えればよい（動画は全部いったん上に集める）
function daisyOk(s,before){const st=whiteEdgeStatus(s);return st.daisy>before.daisy&&st.cross<=before.cross;} // 集める段階では、下へ入る白は増やさない
function searchDaisy(s0){
 const before=whiteEdgeStatus(s0);
 {
  let best=null;
  const consider=(pre,main,s,k)=>{if(!daisyOk(s,before))return;const len=pre.length+main.length+(k===ORDER[0]?0:2);if(!best||len<best.len)best={pre,main,k,len};};
  // 手前の面を1回（動画：真ん中の段なら上へ、下で白が下向きなら180度）
  for(const k of ORDER){const sk=ySt(s0,k);
   for(let u=0;u<4;u++){const su=applyAll(sk,preU(u));
    for(const m1 of ["F","F'","F2"])consider(preU(u),[m1],apply(su,m1),k);}}
  if(best){best.text=daisyText(best);best.label=best.main.map(wordOf).join('、');return best;}
  // 手前の面で真ん中の段へ動かしてから、横の面で上げる
  for(const k of ORDER){const sk=ySt(s0,k);
   for(let u=0;u<4;u++){const su=applyAll(sk,preU(u));
    for(const m1 of ["F","F'"]){const s1=apply(su,m1);
     for(let u2=0;u2<4;u2++){const s2=applyAll(s1,preU(u2));
      for(const m2 of ["R","R'","L","L'"])consider(preU(u),[m1].concat(preU(u2),[m2]),apply(s2,m2),k);}}}}
  if(best){best.text='白エッジが横を向いています。手前の面を回して真ん中の段へ動かし、そろった白をよけてから上へ上げます。';best.label=best.main.map(wordOf).join('、');return best;}
 }
 // 予備：5手までを全部探す
 const MV=["U","U'","U2","R","R'","R2","L","L'","L2","F","F'","F2","B","B'","B2"];
 let found=null;
 const dfs=(s,path,depth)=>{if(found)return;if(path.length&&daisyOk(s,before)){found=path.slice();return;}if(depth===0)return;
  for(const m of MV){if(path.length&&path[path.length-1][0]===m[0])continue;path.push(m);dfs(apply(s,m),path,depth-1);path.pop();if(found)return;}};
 for(let d=1;d<=5&&!found;d++)dfs(s0,[],d);
 if(found)return {pre:[],main:found,k:ORDER[0],len:found.length,text:'白エッジを黄色の周りに上げます。',label:found.map(wordOf).join('、')};
 return null;
}
function trackTarget(s0,k,pre,main){const a=ySt(s0,k),b=applyAll(a,pre.concat(main));
 const isEdge=p=>p.filter(v=>v===0).length===1;
 for(let i=0;i<a.length;i++){if(a[i].c!=='W'||!isEdge(a[i].p))continue;
  const was=a[i].p[1]===1&&a[i].n[1]===1,now=b[i].p[1]===1&&b[i].n[1]===1,down=b[i].p[1]===-1&&b[i].n[1]===-1;
  if((!was&&now)||(was&&down))return s0[i].p;}
 return null;}
function daisyText(best){
 const m=best.main[0];
 if(m==='F2')return '白エッジが下の面にあります。白の面に親指を当てて、手前の面を180度回すと、黄色の隣に上がります。';
 return '白エッジが真ん中の段にあります。その面を回して上に上げると、黄色の隣にそろいます。';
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
  if(sg.k!==null&&sg.k!==held){steps.push({hold:true,k:sg.k,label:'持ち替え',say:sg.holdSay||'',word:'持ち替え'});held=sg.k;}
  const fr=frs[sg.k===null?p0:sg.k];
  for(const fm of sg.moves){
   // 180度は2回に分けて案内する（スワイプは1回で90度のため）
   let parts=[fm];
   if(fm.endsWith('2')){const prev=sg.moves.slice(0,sg.moves.indexOf(fm)).reverse().find(m=>m[0]===fm[0]&&!m.endsWith('2'));const one=prev&&prev.endsWith("'")?fm[0]+"'":fm[0];parts=[one,one];}
   parts.forEach((pm,j)=>steps.push({k:sg.k,label:sg.label,say:sg.say||p.text,frameMove:pm,word:wordOf(pm)+(parts.length>1?`（2回のうち${j+1}回目）`:''),model:frameMoveToModel(pm,fr)}));}}
 // 選んだ部品の位置（画面のキューブの座標）
 let target=null;if(p.target){const f=frs[0];const v=p.target;target=[0,1,2].map(i=>v[0]*f.r[i]+v[1]*f.u[i]+v[2]*f.f[i]);}
 return {...p,steps,frames:frs,target};
}
// ガイドどおりに全部回す（練習問題づくり・確かめ用）
function autoSolve(state,untilStep,limit){limit=limit||600;const out=[];let s=state;
 for(let i=0;i<200;i++){const g=guide(s);if(g.step>=untilStep||g.step===8)return {state:s,moves:out,ok:true};
  if(!g.steps.length)return {state:s,moves:out,ok:false,why:'手がない step'+g.step};
  for(const st of g.steps){if(st.hold)continue;s=apply(s,st.model);out.push(st.model);}if(out.length>limit)return {state:s,moves:out,ok:false,why:'手数超過 step'+g.step};}
 return {state:s,moves:out,ok:false,why:'回数超過'};}
function scrambleSeq(rand,n){rand=rand||Math.random;n=n||22;const faces=['U','D','R','L','F','B'];const axis={U:1,D:1,R:0,L:0,F:2,B:2};let prev=null,seq=[];
 while(seq.length<n){const f=faces[Math.floor(rand()*6)];if(prev&&axis[f]===axis[prev])continue;seq.push(f+['',"'",'2'][Math.floor(rand()*3)]);prev=f;}return seq;}

const API={_t:{crossDone,firstLayerDone,f2lDone,pieceSolved,countSolved,centerColor},COLORS,NAMEJ,solved,DEF,rot,parse,moveInfo,inLayer,apply,applyAll,inv,invSeq,isSolved,NAME,ALG,wordOf,short,guide,plan,frames,toFrame,frameMoveToModel,autoSolve,scrambleSeq,FACE_N};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else G.Cube=API;
})(typeof window!=='undefined'?window:globalThis);
