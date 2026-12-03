// 画面と操作。計算とガイドの判断は core.js（window.Cube）
(function(){
'use strict';
const C=window.Cube;
const {apply,inv,isSolved,NAME,moveInfo,inLayer,wordOf,ALG}=C;
const HEX={Y:0xFFD500,W:0xF4F4F4,G:0x009B48,B:0x0046AD,O:0xFF5800,R:0xC41E3A};
const $=id=>document.getElementById(id);

// ---------- 3D
const stage=$('stage');
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));stage.appendChild(renderer.domElement);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(32,1,0.1,100);camera.position.set(0,0,10.5);
scene.add(new THREE.AmbientLight(0xffffff,0.78));const dl=new THREE.DirectionalLight(0xffffff,0.38);dl.position.set(2,4,6);scene.add(dl);
const root=new THREE.Group();scene.add(root);
// 見る向き＝傾き(yaw/pitch)×持ち方(baseQ)。ガイドは持ち方を変えて「黄色が上・この面が手前」にする
const DEF_VIEW={yaw:-0.5,pitch:0.5};let view={...DEF_VIEW};let baseQ=new THREE.Quaternion();
function tiltQ(v){return new THREE.Quaternion().setFromEuler(new THREE.Euler(v.pitch,v.yaw,0,'XYZ'));}
function applyView(){root.quaternion.copy(tiltQ(view)).multiply(baseQ);}
applyView();
let viewAnim=null;
function frameQ(fr){const m=new THREE.Matrix4().makeBasis(new THREE.Vector3(...fr.r),new THREE.Vector3(...fr.u),new THREE.Vector3(...fr.f));return new THREE.Quaternion().setFromRotationMatrix(m).invert();}
function animateView(toBase,toView,ms){const fq=baseQ.clone(),fv={...view},t0=performance.now();ms=reduce?1:(ms||450);
 viewAnim={tick(now){const k=Math.min(1,(now-t0)/ms);const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
  baseQ.copy(fq).slerp(toBase,e);view={yaw:fv.yaw+(toView.yaw-fv.yaw)*e,pitch:fv.pitch+(toView.pitch-fv.pitch)*e};applyView();if(k>=1)viewAnim=null;}};}

const bodyMat=new THREE.MeshLambertMaterial({color:0x15171c});const bodyGeo=new THREE.BoxGeometry(0.97,0.97,0.97);
const bodies=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){const b=new THREE.Mesh(bodyGeo,bodyMat);b.userData.p=[x,y,z];root.add(b);bodies.push(b);}
function rrect(w,r){const s=new THREE.Shape();const h=w/2;s.moveTo(-h+r,-h);s.lineTo(h-r,-h);s.quadraticCurveTo(h,-h,h,-h+r);s.lineTo(h,h-r);s.quadraticCurveTo(h,h,h-r,h);s.lineTo(-h+r,h);s.quadraticCurveTo(-h,h,-h,h-r);s.lineTo(-h,-h+r);s.quadraticCurveTo(-h,-h,-h+r,-h);return new THREE.ShapeGeometry(s,4);}
const stGeo=rrect(0.86,0.12);
let state=C.solved();
const stickers=state.map((st,i)=>{const m=new THREE.Mesh(stGeo,new THREE.MeshLambertMaterial({color:HEX[st.c]}));m.userData.i=i;root.add(m);return m;});
const Z=new THREE.Vector3(0,0,1);
// 選んだ部品のマスを囲む枠（ステッカーの子にして、回すと一緒に動く）
const ringGeo=(()=>{const o=new THREE.Shape();const h=0.5,r=0.14;o.moveTo(-h+r,-h);o.lineTo(h-r,-h);o.quadraticCurveTo(h,-h,h,-h+r);o.lineTo(h,h-r);o.quadraticCurveTo(h,h,h-r,h);o.lineTo(-h+r,h);o.quadraticCurveTo(-h,h,-h,h-r);o.lineTo(-h,-h+r);o.quadraticCurveTo(-h,-h,-h+r,-h);
 const i=new THREE.Path();const g=0.39,q=0.1;i.moveTo(-g+q,-g);i.lineTo(g-q,-g);i.quadraticCurveTo(g,-g,g,-g+q);i.lineTo(g,g-q);i.quadraticCurveTo(g,g,g-q,g);i.lineTo(-g+q,g);i.quadraticCurveTo(-g,g,-g,g-q);i.lineTo(-g,-g+q);i.quadraticCurveTo(-g,-g,-g+q,-g);o.holes.push(i);return new THREE.ShapeGeometry(o,4);})();
const ringMat=new THREE.MeshBasicMaterial({color:0xE0337A});
stickers.forEach(m=>{const r=new THREE.Mesh(ringGeo,ringMat);r.position.z=0.006;r.visible=false;m.add(r);m.userData.ring=r;});
function markTarget(idx){stickers.forEach((m,i)=>m.userData.ring.visible=!!(idx&&idx.includes(i)));}
function layout(){state.forEach((st,i)=>{const m=stickers[i];m.position.set(st.p[0]+st.n[0]*0.503,st.p[1]+st.n[1]*0.503,st.p[2]+st.n[2]*0.503);m.quaternion.setFromUnitVectors(Z,new THREE.Vector3(...st.n));m.material.color.setHex(HEX[st.c]);});
 bodies.forEach(b=>{b.position.set(...b.userData.p);b.quaternion.identity();});}
layout();
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;
 const fitH=5.6/(2*Math.tan(camera.fov*Math.PI/360));camera.position.z=Math.max(fitH,fitH/camera.aspect);camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(stage);resize();
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 次の1手の矢印（キューブの上に出す）
const arrowGrp=new THREE.Group();root.add(arrowGrp);arrowGrp.visible=false;
(function(){const s=new THREE.Shape();const L=1.7,W=0.14,H=0.36,HL=0.5;
 s.moveTo(-L/2,-W);s.lineTo(L/2-HL,-W);s.lineTo(L/2-HL,-H);s.lineTo(L/2,0);s.lineTo(L/2-HL,H);s.lineTo(L/2-HL,W);s.lineTo(-L/2,W);s.closePath();
 const g=new THREE.ShapeGeometry(s);
 const out=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffffff}));out.scale.set(1.12,1.35,1);out.position.z=-0.001;
 const fill=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xE0337A}));
 arrowGrp.add(out,fill);})();
function showArrow(m){if(!m){arrowGrp.visible=false;return;}
 const mi=moveInfo(m);const axv=[0,0,0];axv[mi.ax]=1;const L=mi.layer===null?0:mi.layer;
 // 回る段に接していて、いちばんこちらを向いている面に出す
 const camDir=new THREE.Vector3(0,0,1).applyQuaternion(root.quaternion.clone().invert());
 let best=null;for(const n of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){if(n[mi.ax]!==0)continue;const d=n[0]*camDir.x+n[1]*camDir.y+n[2]*camDir.z;if(!best||d>best.d)best={n,d};}
 const n=best.n;const c=[n[0]*1.56+axv[0]*L,n[1]*1.56+axv[1]*L,n[2]*1.56+axv[2]*L];
 // 回る向き：軸×位置
 const a=axv.map(v=>v*mi.t);const v=[a[1]*n[2]-a[2]*n[1],a[2]*n[0]-a[0]*n[2],a[0]*n[1]-a[1]*n[0]];
 const X=new THREE.Vector3(...v).normalize(),N=new THREE.Vector3(...n),Y=new THREE.Vector3().crossVectors(N,X);
 arrowGrp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,N));arrowGrp.position.set(...c);arrowGrp.visible=true;}

// ---------- 回す（アニメーションの順番待ち）
let anim=null;const queue=[];
function enqueue(m,dur,after){queue.push({m,dur,after});if(!anim)next();}
function next(){const job=queue.shift();if(!job){onIdle();return;}const mi=moveInfo(job.m);const pivot=new THREE.Group();root.add(pivot);
 arrowGrp.visible=false;
 state.forEach((st,i)=>{if(inLayer(st.p,mi))pivot.attach(stickers[i]);});bodies.forEach(b=>{if(inLayer(b.userData.p,mi))pivot.attach(b);});
 const ax=['x','y','z'][mi.ax];const target=mi.t*Math.PI/2;const dur=reduce?Math.min(job.dur,90):job.dur;const t0=performance.now();
 anim={tick(now){const k=Math.min(1,(now-t0)/dur);const e=1-Math.pow(1-k,3);pivot.rotation[ax]=target*e;
  if(k>=1){[...pivot.children].forEach(c=>root.attach(c));root.remove(pivot);state=apply(state,job.m);layout();anim=null;job.after&&job.after();next();}}};}
const busy=()=>!!(anim||queue.length||demo||auto);
let cfTick=0;
function loop(now){if(viewAnim)viewAnim.tick(now);if(anim)anim.tick(now);if(cf&&!(++cfTick%8))cfWatchView();if(!(cfTick%8)||!cf){const o=$('gOpen'),hid=guideOn||!!cross||!!cf;if(o.hidden!==hid)o.hidden=hid;}
 if(arrowGrp.visible){const s=1+0.06*Math.sin(now/180);arrowGrp.scale.set(s,s,1);}
 renderer.render(scene,camera);tickTimer();requestAnimationFrame(loop);}
requestAnimationFrame(loop);

// ---------- ゲームの状態
let log=[],redo=[],t0=null,tEnd=null,scrambled=false,mode='full';
function fmt(ms){const s=ms/1000;return Math.floor(s/60)+':'+(s%60).toFixed(1).padStart(4,'0');}
function tickTimer(){if(cf){$('time').textContent='';return;}if(cross){const now=performance.now();
  const s=cross.phase==='read'?(now-cross.t0)/1000:cross.phase==='solve'?(now-cross.t1)/1000:cross.res?(cross.res.time||cross.read):0;
  $('time').textContent=(cross.phase==='read'?'読み ':'')+s.toFixed(1);$('time').style.color=cross.phase==='read'&&s>15?'#E0337A':'';return;}
 $('time').style.color='';const ms=t0?((tEnd||performance.now())-t0):0;$('time').textContent=fmt(ms);}
const MODE_NAME=m=>m==='full'?'':m==='cross'?'クロス':m==='cfop'?'CFOP':m==='ll'?'OLL・PLL':m==='f2l'?'F2L':'練習 '+m.slice(1)+'から';
function doMove(m,{dur=110}={}){
 if(scrambled&&!t0&&!'xyz'.includes(m[0])){t0=performance.now();tEnd=null;}
 log.push(m);redo=[];guideOnMove(m);
 enqueue(m,dur,()=>{checkSolved();crossAfterMove();save();});renderLog();hideHint();}
function undo(){if(busy()||crossBusy()||!log.length)return;const m=log.pop();redo.push(m);guideDirty=true;enqueue(inv(m),180,()=>{crossAfterMove();save();});renderLog();}
function redoMove(){if(busy()||crossBusy()||!redo.length)return;const m=redo.pop();log.push(m);guideDirty=true;enqueue(m,180,()=>{checkSolved();crossAfterMove();save();});renderLog();}
function checkSolved(){if(queue.length||!scrambled)return;if(isSolved(state)){tEnd=performance.now();scrambled=false;
 const turns=log.filter(m=>!'xyz'.includes(m[0])).length;const ms=t0?tEnd-t0:0;
 const rec=addRecord(mode,ms,turns);toast(`完成！ ${turns}手${ms?'　'+fmt(ms):''}${rec?'　自己ベスト':''}`);}}
function toast(t){const el=$('toast');el.textContent=t;el.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>el.hidden=true,4000);}
function startFresh(m){log=[];redo=[];t0=null;tEnd=null;$('toast').hidden=true;mode=m;$('mode').textContent=MODE_NAME(m);}
function scramble(){if(busy())return;if(cross)crossQuit();if(cf)cfQuit();const seq=C.scrambleSeq(Math.random,22);startFresh('full');
 seq.forEach((m,k)=>enqueue(m,reduce?40:70,k===seq.length-1?()=>{scrambled=true;guideDirty=true;save();}:null));renderLog();}
function practice(step){if(busy())return;if(cross)crossQuit();if(cf)cfQuit();const s=C.applyAll(C.solved(),C.scrambleSeq(Math.random,22));
 const r=step<=1?{state:s}:C.autoSolve(s,step);state=r.state;layout();startFresh(step<=1?'full':'p'+step);scrambled=!isSolved(state);
 guideDirty=true;renderLog();save();onIdle();}
function resetCube(){if(busy())return;if(cross)crossQuit();if(cf)cfQuit();state=C.solved();layout();startFresh('full');scrambled=false;guideDirty=true;renderLog();save();onIdle();}
function renderLog(){const el=$('log');const turns=log.filter(m=>!'xyz'.includes(m[0])).length;$('moves').textContent=turns;
 el.innerHTML=log.length?log.map((m,k)=>`<li${k===log.length-1?' class="last"':''}><span class="n">${k+1}</span><b>${m}</b></li>`).join(''):'<li class="empty">回すとここに1手ずつ記録される</li>';
 el.scrollLeft=el.scrollWidth;$('undo').disabled=!log.length;$('redo').disabled=!redo.length;}
function save(){if(cross||cf)return;try{localStorage.setItem('cube-game',JSON.stringify({state,log,redo,scrambled,mode,guideOn,elapsed:t0?((tEnd||performance.now())-t0):null,done:!!tEnd}));}catch(e){}}
function load(){try{const d=JSON.parse(localStorage.getItem('cube-game')||'null');if(!d||!Array.isArray(d.state)||d.state.length!==54)return;
 state=d.state;log=d.log||[];redo=d.redo||[];scrambled=!!d.scrambled;mode=d.mode||'full';guideOn=!!d.guideOn;$('mode').textContent=MODE_NAME(mode);
 if(d.elapsed!=null){t0=performance.now()-d.elapsed;if(d.done)tEnd=performance.now();}layout();}catch(e){}}
function hideHint(){$('hint').hidden=true;}

// ---------- タイムの記録
function records(){try{return JSON.parse(localStorage.getItem('cube-records')||'[]');}catch(e){return [];}}
function addRecord(m,ms,turns){if(!ms)return false;const all=records();const prev=all.filter(r=>r.mode===m);const best=prev.length?Math.min(...prev.map(r=>r.ms)):Infinity;
 all.push({mode:m,ms,turns,at:Date.now()});try{localStorage.setItem('cube-records',JSON.stringify(all.slice(-500)));}catch(e){}return ms<best&&prev.length>0;}

// ---------- 解き方ガイド
let guideOn=false,G=null,gi=0,guideDirty=true;
// 今の見え方で、黄色が上を向いていて、どの面がいちばん手前か（持ち方の番号）。黄色が上でなければ -1
function viewK(state0){const frs=C.frames(state0||state);const q=root.quaternion;
 const w=v=>new THREE.Vector3(...v).applyQuaternion(q);if(w(frs[0].u).y<0.5)return -1;
 let best=-1,bd=-9;frs.forEach((fr,k)=>{const d=w(fr.f).z;if(d>bd){bd=d;best=k;}});return best;}
function colorOfNormal(n){const t=state.find(t=>t.p.join()===n.join()&&t.n.join()===n.join());return t?t.c:null;}
const SW={Y:'#FFD500',W:'#F4F4F4',G:'#009B48',B:'#0046AD',O:'#FF5800',R:'#C41E3A'};
const dotc=c=>`<span class="sw" style="background:${SW[c]}"></span>${C.NAMEJ[c]}`;
function alignTo(k){if(!G||k==null)return;animateView(frameQ(G.frames[k]),{...DEF_VIEW},900);setTimeout(viewChanged,reduce?0:920);}
// 持ち替えの一歩は、向きが合ったら自動で次へ
function advanceHolds(){if(!G)return;const vk=viewK();while(G.steps[gi]&&G.steps[gi].hold&&vk===G.steps[gi].k)gi++;}
function guideOnMove(m){if(!guideOn||!G)return;const exp=G.steps[gi];
 if(exp&&exp.hold&&G.steps[gi+1]&&G.steps[gi+1].model===m){gi+=2;}       // 向きを合わせずに次の手を回した：そのまま進める
 else if(exp&&!exp.hold&&exp.model===m){gi++;}
 else guideDirty=true;
 if(gi>=G.steps.length)guideDirty=true;renderGuide();}
function onIdle(){ // 回し終わって止まったとき
 if(!guideOn){arrowGrp.visible=false;markTarget(null);crossArrow();cfArrow();return;}
 if(guideDirty){G=C.guide(state,viewK());gi=0;guideDirty=false;
  markTarget(G.target?state.map((t,i)=>t.p.join()===G.target.join()?i:-1).filter(i=>i>=0):null);}
 advanceHolds();
 const exp=G.steps[gi];showArrow(exp&&!exp.hold?exp.model:null);
 renderGuide();}
function viewChanged(){if(!guideOn||!G||busy())return;advanceHolds();const exp=G.steps[gi];showArrow(exp&&!exp.hold?exp.model:null);renderGuide();}
function holdHtml(k,ok){const fr=G.frames[k==null?0:k];
 const what=k==null?`${dotc(colorOfNormal(fr.u))}が上（手前はどの面でも）`:`${dotc(colorOfNormal(fr.u))}が上・${dotc(colorOfNormal(fr.f))}が手前`;
 return `<span>持ち方：${what}</span>`+(ok?'<span class="okmark">今の向きでOK</span>':`<button type="button" class="link" id="gAlign">この向きにする</button>`);}
function renderGuide(){const box=$('guide');box.hidden=!guideOn;if(!guideOn)return;
 if(!G)return; // 計算し直すのは onIdle（回し終わって止まったとき）だけ
 if(isSolved(state)&&!scrambled&&!log.length){$('gStep').textContent='ガイド';$('gTitle').textContent='シャッフルして始めます';
  $('gText').textContent='シャッフル（または練習）で崩すと、動画の7ステップに沿って、次に回す手を矢印で出します。黄色を上にして持つ解き方です。';
  $('gSeg').textContent='';$('gChips').innerHTML='';$('gHold').innerHTML='';$('gButtons').hidden=true;faceLabels(null);return;}
 $('gStep').textContent=G.step>=8?'完成':`ステップ${G.step}/7`;
 const gm=$('gMode');gm.hidden=G.step!==1||!!auto;if(!gm.hidden){const cm=crossMode();gm.innerHTML='作り方：'+[['one','1本ずつ'],['all','まとめて最短']].map(([v,n])=>`<button type="button" data-cm="${v}" class="${v===cm?'on':''}">${n}</button>`).join('');}$('gTitle').textContent=G.title;
 const cur=G.steps[gi];
 $('gButtons').hidden=!cur||!!auto;
 if(!cur){$('gText').textContent=G.text;$('gSeg').textContent='';$('gChips').innerHTML='';$('gHold').innerHTML='';faceLabels(null);return;}
 // 持ち替え：CFOP と同じく「y：◯を手前に」。今の持ち方から数えたときは、前の段からの言い方（右の面を手前に…）を外す
 $('gText').textContent=cur.hold?`持ち替え${cur.y?' '+cur.y:''}：${C.NAMEJ[colorOfNormal(G.frames[cur.k].f)]}を手前に（黄は上のまま）。`+(cur.fromView&&/持ち替え/.test(cur.say)?'':cur.say):(cur.say||G.text);
 const vk=viewK();const ok=cur.k==null?vk>=0:vk===cur.k;
 $('gHold').innerHTML=holdHtml(cur.k,ok)+(!ok&&!cur.hold?'<span class="holdnote">今の向きのままなら、記号より矢印のとおりに回してください</span>':'');
 const al=$('gAlign');if(al)al.onclick=()=>alignTo(cur.k==null?0:cur.k);
 // 今の段（持ち替えなら、その次の段まで）を並べる
 const segOf=i=>{let a=i,b=i;const c=G.steps[i];while(a>0&&!G.steps[a-1].hold&&G.steps[a-1].label===c.label&&G.steps[a-1].k===c.k)a--;while(b<G.steps.length-1&&!G.steps[b+1].hold&&G.steps[b+1].label===c.label&&G.steps[b+1].k===c.k)b++;return [a,b];};
 let a,b;if(cur.hold){a=gi;b=G.steps[gi+1]?segOf(gi+1)[1]:gi;}else[a,b]=segOf(gi);
 const lab=cur.hold?(G.steps[gi+1]?G.steps[gi+1].label:''):cur.label;
 $('gSeg').textContent=(cur.hold?'向きを合わせたら：':'')+lab+(!cur.hold&&cur.parts>1&&cur.part===1?'（あと1回）':'');
 faceLabels(cur.k!=null?cur.k:(vk>=0?vk:null));
 $('gChips').innerHTML=guideChips(a,b);
 $('gOne').textContent=cur.hold?'この向きにする':'お手本で1手';}
function guideChips(a,b){const it=[];
 for(let i=a;i<=b;i++){const s=G.steps[i];
  if(s.hold){it.push({hold:true,i0:i,i1:i,t:'持ち替え'+(s.y?' '+s.y:'')});continue;}
  if(s.parts>1&&s.part===1&&it.length&&!it[it.length-1].hold&&it[it.length-1].i0===i-1)continue;
  it.push({i0:i,i1:s.parts>1&&s.part===0?i+1:i,t:s.parts>1?s.full:s.frameMove});}
 const chip=o=>{const cls=o.i1<gi?' done':o.i0<=gi&&gi<=o.i1?' now':'';return `<span class="chip${cls}">${o.t}</span>`;};
 const hs=it.filter(o=>o.hold),ms=it.filter(o=>!o.hold);let k=0;
 return hs.map(chip).join('')+window.CFOP.chunks(ms.map(o=>o.t)).map(c=>{const part=ms.slice(k,k+c.n);k+=c.n;
  return c.name?`<span class="cgrp"><span class="crow">${part.map(chip).join('')}</span><span class="cname">${c.name}</span></span>`:part.map(chip).join('');}).join('');}
function crossMode(){try{return localStorage.getItem('cube-crossmode')==='all'?'all':'one';}catch(_){return 'one';}}
C.setCrossMode(crossMode());
$('gMode').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||busy())return;try{localStorage.setItem('cube-crossmode',b.dataset.cm);}catch(_){}
 C.setCrossMode(b.dataset.cm);guideDirty=true;onIdle();});
function toggleGuide(){if(!guideOn&&cross)crossQuit();if(!guideOn&&cf)cfQuit();guideOn=!guideOn;guideDirty=true;if(!guideOn&&auto)stopAuto();save();if(!busy())onIdle();renderGuide();if(!guideOn){arrowGrp.visible=false;markTarget(null);if(!cross&&!cf)faceLabels(null);}}
function guideOne(){if(busy()||!G||!G.steps[gi])return;const c=G.steps[gi];if(c.hold){alignTo(c.k);return;}doMove(c.model,{dur:200});}
function guideAll(){if(busy()||!G||!G.steps[gi])return;let end=gi;if(G.steps[end].hold)end++;while(end+1<G.steps.length&&!G.steps[end+1].hold)end++;
 if(G.steps[gi].hold)alignTo(G.steps[gi].k);
 const rest=G.steps.slice(gi,end+1).filter(s=>!s.hold);const last=end+1>=G.steps.length;
 rest.forEach(s=>{if(scrambled&&!t0)t0=performance.now();log.push(s.model);redo=[];enqueue(s.model,reduce?60:380,()=>{checkSolved();save();});});
 gi=end+1;if(last)guideDirty=true;arrowGrp.visible=false;renderLog();renderGuide();}

// ---------- 最初から最後まで通しのお手本（ガイドの案内どおりに、持ち替えも回して見せる）
let auto=null;
function startAuto(){if(busy())return;closeSheet();
 if(!guideOn){guideOn=true;guideDirty=true;}
 const needShuffle=isSolved(state);if(needShuffle)scramble();
 auto={paused:false,fast:false,started:false};$('gAuto').hidden=false;$('gButtons').hidden=true;
  $('autoPause').textContent='一時停止';$('autoSpeed').textContent='はやく';
 setTimeout(autoStep,reduce?0:600);}
function autoStep(){if(!auto)return;if(auto.paused)return;
 if(anim||queue.length||viewAnim){setTimeout(autoStep,60);return;}
 if(!auto.started){auto.started=true;scrambled=false;t0=null;tEnd=null;guideDirty=true;onIdle();} // タイムの記録には入れない
 if(guideDirty)onIdle();
 const sp=auto.fast?0.35:1;
 if(!G||G.step===8){renderGuide();$('autoPause').hidden=true;$('autoSpeed').hidden=true;$('autoStop').textContent='閉じる';arrowGrp.visible=false;return;}
 const cur=G.steps[gi];if(!cur){guideDirty=true;setTimeout(autoStep,60);return;}
 if(cur.hold){alignTo(cur.k);setTimeout(()=>{if(!auto)return;const before=gi;advanceHolds();if(gi===before&&G.steps[gi]&&G.steps[gi].hold)gi++;renderGuide();autoStep();},(reduce?50:1300)*sp);return;}
 showArrow(cur.model);
 setTimeout(()=>{if(!auto||auto.paused)return;arrowGrp.visible=false;doMove(cur.model,{dur:(reduce?60:220)*sp});setTimeout(autoStep,(reduce?80:300)*sp);},(reduce?50:650)*sp);}
function stopAuto(){auto=null;$('gAuto').hidden=true;$('autoPause').hidden=false;$('autoSpeed').hidden=false;$('autoStop').textContent='やめる';if(!busy())onIdle();}

// ---------- 手順集（お手本の再生）
let demo=null;
function playDemo(key){const a=ALG[key];if(busy())return;closeSheet();
 const frs=C.frames(state);const vk=viewK();const k=vk<0?0:vk;const fr=frs[k];
 const snap={state:state.slice(),log:log.slice(),redo:redo.slice()};
 const moves=[],disp=[];a.moves.forEach((m,i)=>{if(m.endsWith('2')){const prev=a.moves.slice(0,i).reverse().find(x=>x[0]===m[0]&&!x.endsWith('2'));const one=prev&&prev.endsWith("'")?m[0]+"'":m[0];moves.push(one,one);disp.push(m+'（1/2）',m+'（2/2）');}else{moves.push(m);disp.push(m);}});const title=ALG_TITLE[key];
 demo={snap,moves,key,k};
 const B=$('banner');B.hidden=false;$('bannerRow').hidden=true;$('bannerT').textContent=title;$('bannerW').textContent=vk<0?'黄色が上に見える向きにしてから見ると、記号と合います':`${C.NAMEJ[colorOfNormal(fr.f)]}が手前の向きで回します`;
 let i=0;const step=()=>{if(i>=moves.length){$('bannerT').textContent=title+'　おわり';$('bannerW').textContent='';$('bannerRow').hidden=false;arrowGrp.visible=false;return;}
  const fm=moves[i];const mm=C.frameMoveToModel(fm,fr);$('bannerT').textContent=`${title}　${i+1}/${moves.length}`;$('bannerW').textContent=disp[i];
  showArrow(mm);setTimeout(()=>{arrowGrp.visible=false;enqueueDemo(mm,()=>{i++;setTimeout(step,reduce?0:350);});},reduce?100:650);};
 setTimeout(step,reduce?0:500);}
function enqueueDemo(m,after){queue.push({m,dur:reduce?60:240,after});if(!anim)next();}
function endDemo(keep){if(!demo||anim||queue.length)return;
 if(!keep){state=demo.snap.state;log=demo.snap.log;redo=demo.snap.redo;layout();}
 else{const mv=demo.moves.map(m=>C.frameMoveToModel(m,C.frames(demo.snap.state)[demo.k]));log=log.concat(mv);redo=[];}
 demo=null;$('banner').hidden=true;guideDirty=true;renderLog();save();onIdle();}

// ---------- 下から出る画面
function openSheet(html){$('sheet').innerHTML=html;$('sheetBg').hidden=false;}
function closeSheet(){$('sheetBg').hidden=true;$('sheet').innerHTML='';}
$('sheetBg').addEventListener('click',e=>{if(e.target===$('sheetBg'))closeSheet();});
const head=t=>`<div class="sh"><h2>${t}</h2><button type="button" class="link" data-close>閉じる</button></div>`;
const ALG_TITLE={RS:ALG.RS.name,LS:ALG.LS.name,SUNE:ALG.SUNE.name,YC:'ステップ4：黄色の十字',S6:'ステップ6：コーナーの入れ替え',LSUNE:'ステップ7：スーンを左右反対にした手順'};
function openAlg(){openSheet(head('手順')+`<div class="card"><h3>最初から最後まで通しのお手本</h3><div class="sub">ガイドの7ステップどおりに、持ち替えも見せながら6面そろうまで回します。そろっているときはシャッフルしてから始めます。</div><button type="button" class="p" data-auto>通しで見る</button></div><div class="sub" style="font-size:12px;color:var(--muted)">黄色を上にして持った向きで回します。「見る」で今のキューブでゆっくり回して見せ、最後に元に戻せます。</div>`+
 [['RS','ステップ2・3で使う'],['LS','ステップ2・3で使う'],['YC',''],['SUNE','ステップ5・6・7で使う'],['S6',''],['LSUNE','']]
 .map(([k,use])=>`<div class="card"><h3>${ALG_TITLE[k]}</h3>${use?`<div class="sub">${use}</div>`:''}<div class="llm">${llMoves(ALG[k].moves)}</div><button type="button" data-demo="${k}">見る</button></div>`).join(''));}
function openPractice(){const names=['','白の十字','白のコーナー','真ん中の段','黄色の十字','黄色の面','黄色コーナーの側面','黄色エッジの側面'];
 openSheet(head('練習')+`<div class="sub" style="font-size:12px;color:var(--muted)">選んだステップの手前までそろえた状態から始めます。形は毎回変わります。</div>`+
 `<div class="grid2">${[1,2,3,4,5,6,7].map(n=>`<button type="button" class="wide${n===1?' p':''}" data-practice="${n}">${n===1?'最初から（シャッフル）':'ステップ'+n+'から<br><small>'+names[n]+'</small>'}</button>`).join('')}
 <button type="button" class="wide" data-reset>そろった状態に戻す</button></div>`);
 $('sheet').querySelectorAll('.grid2 .wide').forEach(b=>b.style.height='auto'),$('sheet').querySelectorAll('.grid2 .wide').forEach(b=>b.style.padding='8px');}
function openTime(){const all=records();const modes=['full','p2','p3','p4','p5','p6','p7'];
 const cards=modes.map(m=>{const r=all.filter(x=>x.mode===m);if(!r.length)return '';const best=Math.min(...r.map(x=>x.ms));const last5=r.slice(-5);const avg=last5.reduce((a,x)=>a+x.ms,0)/last5.length;
  const rows=r.slice(-10).reverse().map(x=>{const d=new Date(x.at);return `<tr><td>${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}</td><td>${fmt(x.ms)}</td><td>${x.turns}手</td></tr>`;}).join('');
  return `<div class="card"><h3>${m==='full'?'最初から（シャッフル）':'練習：ステップ'+m.slice(1)+'から'}</h3><div class="grid2"><div><div class="sub">自己ベスト</div><div class="big">${fmt(best)}</div></div><div><div class="sub">直近${last5.length}回の平均</div><div class="big">${fmt(avg)}</div></div></div><table>${rows}</table></div>`;}).join('');
 openSheet(head('タイム')+(cards||'<div class="card"><div class="sub">シャッフルしてから6面そろえると、ここにタイムが残ります。</div></div>'));}
$('sheet').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
 if(t.hasAttribute('data-close'))closeSheet();
 else if(t.dataset.ll!=null)casePractice({list:t.dataset.list,i:+t.dataset.ll});
 else if(t.dataset.demo)playDemo(t.dataset.demo);
 else if(t.hasAttribute('data-auto'))startAuto();
 else if(t.dataset.practice){closeSheet();const n=+t.dataset.practice;n===1?scramble():practice(n);}
 else if(t.hasAttribute('data-reset')){closeSheet();resetCube();}});

// ---------- クロス練習（白を下にして、クロスの最短を読む練習）。計算は cross.js（window.CrossCore）
const X=window.CrossCore;
const LV=[['any','おまかせ'],[5,'5手'],[6,'6手'],[7,'7手'],[8,'8手']];
let cross=null; // {lv,base,phase:'read'|'solve'|'done',t0,read,t1,front,hints,res,sol}
const crossBusy=()=>!!(cross&&(cross.phase==='read'||cross.phase==='demo'));
const toX=s=>X.stickers.map(st=>{const t=s.find(t=>t.p.join()===st.c.join()&&t.n.join()===st.n.join());return t.c;});
const crossTurns=()=>log.length;
// 白のエッジ4つが白センターの側で、横の色もセンターと合っているか（真ん中の列を回していても見る）
function crossSolvedNow(s){const wc=s.find(t=>t.c==='W'&&t.p.filter(v=>v===0).length===2).n;let n=0;
 for(const t of s){if(t.c!=='W'||t.p.filter(v=>v===0).length!==1)continue;if(t.n.join()!==wc.join())return false;
  const o=s.find(u=>u!==t&&u.p.join()===t.p.join());const cc=s.find(u=>u.p.join()===o.n.join()&&u.n.join()===o.n.join());if(cc.c!==o.c)return false;n++;}
 return n===4;}
function crossRecs(){try{return JSON.parse(localStorage.getItem('cube-cross')||'[]');}catch(e){return [];}}
function crossNew(lv){if(busy())return;closeSheet();if(guideOn)toggleGuide();if(cf)cfQuit();
 lv=lv===undefined?(cross?cross.lv:'any'):lv;let pick=null;
 for(let i=0;i<4000;i++){const sc=X.scramble(20);const d=X.crossDist(X.applyMoves(X.solved(),sc));if(lv==='any'||d===lv){pick=sc;break;}if(!pick)pick=sc;}
 const s=C.applyAll(C.solved(),pick.map(m=>X.MOVES[m].name));
 cross={lv,base:s,scr:pick,front:cross?cross.front:0,hints:cross?cross.hints:false};crossStart();}
function crossStart(){state=cross.base.slice();layout();startFresh('cross');scrambled=false;
 Object.assign(cross,{phase:'read',t0:performance.now(),read:0,t1:null,res:null,sol:null,g:null});renderLog();renderCross();hideHint();}
function crossRead(){if(!cross||cross.phase!=='read')return;cross.read=(performance.now()-cross.t0)/1000;cross.phase='solve';cross.t1=performance.now();renderCross();}
function crossAfterMove(){if(cf&&!queue.length){cfSync();renderCF();return;}if(!cross||queue.length)return;
 if(cross.phase==='done'&&cross.g){crossSync();renderCross();return;}
 if(cross.phase!=='solve')return;
 if(crossSolvedNow(state)){crossFinish(true);return;}renderCross();}
function crossFinish(ok){if(cross.phase==='read')cross.read=(performance.now()-cross.t0)/1000;
 const opt=X.crossDist(toX(cross.base));const mine=ok?crossTurns():null;
 cross.phase='done';cross.res={ok,mine,opt,time:cross.t1?(performance.now()-cross.t1)/1000:0};
 const all=crossRecs();all.push({opt,mine,read:+cross.read.toFixed(1),at:Date.now()});try{localStorage.setItem('cube-cross',JSON.stringify(all.slice(-300)));}catch(e){}
 cross.g=null;if(ok){toast(`クロス完成 ${mine}手（最短 ${opt}手）`);renderCross();}else crossGuide(0);}
function crossSol(){if(!cross.sol)cross.sol=X.solutions(toX(cross.base),12,cross.front);return cross.sol;}
// 手前の色：0緑 1オレンジ 2青 3赤（白が下のまま持ち替える）
function crossFront(k){if(!cross||cross.phase==='demo')return;cross.front=k;if(!cross.g)cross.sol=null;const fr=C.frames(cross.base)[k];
 animateView(frameQ(fr),{...DEF_VIEW},700);renderCross();}
// 残りの手を、矢印を出しながら続けて回して見せる
function crossAll(){if(busy()||!cross||!cross.g)return;cross.phase='demo';renderCross();
 const run=()=>{if(!cross||cross.phase!=='demo')return;const e=crossNextModel();
  if(!e||!cross.g){cross.phase='done';renderCross();crossArrow();return;}
  const m=cross.g.half||e;showArrow(m);
  setTimeout(()=>{arrowGrp.visible=false;log.push(m);renderLog();queue.push({m,dur:reduce?60:220,after:()=>{crossSync();renderCross();setTimeout(run,reduce?0:250);}});if(!anim)next();},reduce?60:650);};
 run();}
function crossQuit(){cross=null;faceLabels(null);$('cross').hidden=true;document.querySelector('.strip').hidden=false;$('nCross').classList.remove('on');startFresh('full');renderLog();save();}
const CN={W:'白',Y:'黄',G:'緑',B:'青',O:'オレンジ',R:'赤'};
const sw=c=>`<span class="sw" style="background:${SW[c]}"></span>`;
function renderLv(){const cur=cross?cross.lv:null;$('xLv').innerHTML=LV.map(([v,l])=>`<button type="button" data-xlv="${v}" class="${cur==v?'on':''}">${l}</button>`).join('');}
function renderCross(){renderLv();if(!cf)faceLabels(cross?cross.front:null);const box=$('cross');document.querySelector('.strip').hidden=!!cross;$('nCross').classList.toggle('on',!!cross);box.hidden=!cross;if(!cross)return;
 const ph=cross.phase,res=cross.res;
 let say='';
 const opt=X.crossDist(toX(cross.base));
 if(ph==='read')say=(cross.lv==='any'?'':`最短 ${opt}手。`)+'読み切るまで回さない。手順が決まったら「読めた」を押して、指で回す';
 else if(ph==='solve'){const d=X.needsOnlyD(toX(state));say=`いま ${crossTurns()}手 ／ 最短 ${opt}手　`+(d?`形はできています。下を回して合わせる（${d}）`:'指で回してクロスを作る');}
 else if(ph==='demo'){const g=cross.g;say=g?`見せています　${Math.min(g.i+1,crossSol().list[g.sel].length)}/${crossSol().list[g.sel].length}手目`:'';}
 else say=res.ok?`クロス完成　${res.mine}手（最短 ${res.opt}手）${res.mine===res.opt?'　最短で揃えた':''}`:`最短は ${res.opt}手`;
 const show=ph==='done'||ph==='demo';
 if(ph==='done'){const g=cross.g,p=g?crossSol().list[g.sel]:null;
  if(g&&g.off)say='手順から外れました。左上の戻すで戻るか、「最初から」で問題の形に戻せます';
  else if(g&&g.i>=p.length)say='クロス完成（最短の手順）';
  else if(g)say=`ガイド　${g.i+1}/${p.length}手目：矢印のとおりに回す`+(g.half?'（あと1回）':'');}
 $('xSay').textContent=say;
 const B=[];
 if(ph==='read')B.push('<button type="button" class="p" data-x="read">読めた</button>','<button type="button" data-x="give">答えを見る</button>');
 if(ph==='solve')B.push('<button type="button" data-x="retry">最初から</button>','<button type="button" data-x="give">答えを見る</button>');
 if(ph==='done'){const g=cross.g,p=g?crossSol().list[g.sel]:null;
  if(g&&!g.off&&g.i<p.length)B.push('<button type="button" data-x="one">お手本で1手</button>','<button type="button" data-x="all">通しで見る</button>');
  B.push('<button type="button" data-x="gstart">最初から</button>','<button type="button" class="p" data-x="new">次の問題</button>');}
 $('xBtns').innerHTML=B.join('');
 // ヒント・ほかの手順（細いリンクを1行に）
 const hs=X.pieceHints(toX(state));
 $('xHints').innerHTML=`<button type="button" class="link" data-x="close">クロスを閉じる</button><button type="button" class="link" data-x="hint">${cross.hints?'あと何手を隠す':'あと何手？'}</button>`+
  (show?`<button type="button" class="link" data-x="more">${cross.more?'ほかの手順を閉じる':'ほかの手順（'+crossSol().total+'通り）・向き'}</button>`:'')+
  (cross.hints?hs.map(h=>`<span class="chip">${sw('W')}${sw(h.color)}${CN[h.color]}<small>${h.moves===0?'下にある':'あと'+h.moves+'手'}</small></span>`).join(''):'');
 // 答え：選んだ手順を1行で（済み・今の手）
 $('xAns').hidden=!show;$('xMore').hidden=!(show&&cross.more);
 if(show){const s=crossSol(),g=cross.g,sel=g?g.sel:0,p=s.list[sel];
  const fr=C.frames(state)[cross.front],fc=colorOfCenter(state,fr.f),rc=colorOfCenter(state,fr.r);
  $('xSteps').innerHTML=`<span class="seglabel" style="flex-basis:100%">手前${sw(fc)}${CN[fc]}・右${sw(rc)}${CN[rc]}の向きで　最短 ${s.length}手</span>`+p.map((m,i)=>{const cls=g&&i<g.i?' done':g&&i===g.i?' now':'';return `<span class="chip${cls}">${X.MOVES[X.renameForFront(m,cross.front)].name}</span>`;}).join('');
  if(cross.more){const fr=C.frames(cross.base);
   $('xFront').innerHTML='手前：'+[0,1,2,3].map(k=>{const c=colorOfCenter(cross.base,fr[k].f);return `<button type="button" data-xf="${k}" class="${cross.front===k?'on':''}">${sw(c)}${CN[c]}</button>`;}).join('');
   $('xSols').innerHTML=s.list.map((q,i)=>`<li><b>${q.map(m=>X.MOVES[X.renameForFront(m,cross.front)].name).join(' ')}</b><button type="button" data-xs="${i}" ${ph==='demo'?'disabled':''}>${i===sel?'ガイド中':'これで'}</button></li>`).join('');
   const r=crossRecs().filter(x=>x.mine!=null);const best=r.filter(x=>x.mine===x.opt).length;
   $('xNote').textContent=`最短の手順 ${s.total}通り${s.total>s.list.length?'（'+s.list.length+'通りを表示）':''}。読んだ時間 ${cross.read.toFixed(1)}秒。これまで ${r.length}問中 ${best}問を最短で。`;}}
}
// クロスの間だけ、真ん中のシールに U D F B R L を載せる（選んだ持ち方＝手前の色に対して）。眺めても、どの面が R か分かる
const labelMeshes={};
(function(){for(const L of ['U','D','F','B','R','L']){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.font='900 92px "Hiragino Sans","Noto Sans JP",sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.lineWidth=10;g.strokeStyle='rgba(255,255,255,.85)';g.strokeText(L,64,70);g.fillStyle='rgba(20,24,32,.9)';g.fillText(L,64,70);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(0.62,0.62),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));
  m.visible=false;root.add(m);labelMeshes[L]=m;}})();
function faceLabels(k){const fr=k==null?null:C.frames(state)[k];
 for(const L in labelMeshes){const m=labelMeshes[L];m.visible=!!fr;if(!fr)continue;
  const ng=v=>v.map(x=>-x);const N={U:fr.u,D:ng(fr.u),F:fr.f,B:ng(fr.f),R:fr.r,L:ng(fr.r)}[L];
  // 文字の上向き：横の面は黄（上）の方向、上の面は奥、下の面は手前
  const UP={U:ng(fr.f),D:fr.f}[L]||fr.u;
  const Z=new THREE.Vector3(...N),Y=new THREE.Vector3(...UP),X=new THREE.Vector3().crossVectors(Y,Z);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z));m.position.set(N[0]*1.512,N[1]*1.512,N[2]*1.512);}}
// 答えのガイド：問題の形に戻して、選んだ最短手順の次の1手を矢印で出す。指で回すと進む
function crossGuide(sel){if(busy()||!cross)return;state=cross.base.slice();layout();log=[];redo=[];renderLog();$('toast').hidden=true;
 cross.g={sel,i:0,half:null};cross.phase='done';renderCross();crossArrow();}
function crossNextModel(){const g=cross&&cross.g;if(!g||g.off)return null;const p=crossSol().list[g.sel];return g.i<p.length?X.MOVES[p[g.i]].name:null;}
function crossArrow(){if(!cross||cross.phase!=='done'||!cross.g){arrowGrp.visible=false;return;}const e=crossNextModel();
 if(!e){arrowGrp.visible=false;return;}showArrow(cross.g.half||e);}
// 回した手の記録（log）を最初から手順と照らし合わせて、ガイドの位置を決め直す（戻すと1手前に戻る）。180度はスワイプ2回で1手
function crossSync(){const g=cross&&cross.g;if(!g)return;const p=crossSol().list[g.sel];g.i=0;g.half=null;g.off=false;
 for(const m of log){const e=g.i<p.length?X.MOVES[p[g.i]].name:null;
  if(e&&m===e&&!g.half){g.i++;}
  else if(e&&e.endsWith('2')&&m[0]===e[0]&&!m.endsWith('2')&&(!g.half||g.half===m)){if(g.half){g.i++;g.half=null;}else g.half=m;}
  else{g.off=true;break;}}}
function colorOfCenter(s,n){const t=s.find(t=>t.p.join()===n.join()&&t.n.join()===n.join());return t?t.c:'W';}
$('cross').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||!cross)return;
 else if(b.dataset.xf)crossFront(+b.dataset.xf);
 else if(b.dataset.xs)crossGuide(+b.dataset.xs);
 else if(b.dataset.x==='one'){if(!busy()&&cross.g){const e=crossNextModel();if(e)doMove(cross.g.half||e,{dur:200});}}
 else if(b.dataset.x==='all')crossAll();
 else if(b.dataset.x==='gstart')crossGuide(cross.g?cross.g.sel:0);
 else if(b.dataset.x==='more'){cross.more=!cross.more;renderCross();}
 else if(b.dataset.x==='read')crossRead();
 else if(b.dataset.x==='give'){if(cross.phase!=='demo')crossFinish(false);}
 else if(b.dataset.x==='retry'){if(!busy())crossStart();}
 else if(b.dataset.x==='new')crossNew();
 else if(b.dataset.x==='hint'){cross.hints=!cross.hints;renderCross();}
 else if(b.dataset.x==='close')crossQuit();});

// ---------- CFOP のお手本（クロス → F2L → 2ルック OLL・PLL）。計算は cfop.js（window.CFOP）
// 手順は「そのときの持ち方」の言い方で出す。y（持ち替え）は札として並べ、そこで向きを回して面の文字も付け替える
let cf=null; // {base,steps,tok,g:{i,half,off},ydone:Set,more,auto}
const HOLDC=['G','O','B','R'];
const CNM={G:'緑',O:'オレンジ',B:'青',R:'赤'};
function cfNew(){if(busy())return;closeSheet();if(guideOn)toggleGuide();if(cross)crossQuit();
 const sc=X.scramble(25);const base=C.applyAll(C.solved(),sc.map(m=>X.MOVES[m].name));
 cfStart(base,window.CFOP.solve(toX(base)).steps,null);}
function cfStart(base,steps,kase){const tok=[];
 steps.forEach((st,si)=>{if(st.rot)tok.push({y:st.rot,hold:st.hold,si});st.moves.forEach((m,j)=>tok.push({m:X.MOVES[m].name,nm:st.names[j],si}));});
 cf={base,steps,tok,g:{i:0,half:null,off:false},ydone:new Set(),more:false,auto:false,kase};
 state=base.slice();layout();startFresh(kase==null?'cfop':kase.list);scrambled=false;renderLog();cfSync();renderCF();cfArrow();hideHint();}
// ---------- OLL・PLL 一覧（2ルックの16個）。図は上から見た形で、下が手前（緑）
const LLF=()=>window.CFOP;
function llState(e){return X.applyMoves(X.solved(),LLF().invSeq(e.moves));}
function llSvg(e){const col=llState(e),pll=e.group.startsWith('PLL'),ST=X.stickers;
 const at=(c,n)=>col[ST.findIndex(s=>s.c.join()===c.join()&&s.n.join()===n.join())];
 const fill=v=>pll?SW[v]:v==='Y'?SW.Y:'var(--llgray)';
 const r=(x,y,w,h,v)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="${fill(v)}"/>`;
 let o='';const P=i=>17+i*22;
 for(const x of [-1,0,1])for(const z of [-1,0,1])o+=r(P(x+1),P(z+1),20,20,at([x,1,z],[0,1,0]));
 for(const t of [-1,0,1]){o+=r(P(t+1),84,20,8,at([t,1,1],[0,0,1]));o+=r(P(t+1),8,20,8,at([t,1,-1],[0,0,-1]));
  o+=r(84,P(t+1),8,20,at([1,1,t],[1,0,0]));o+=r(8,P(t+1),8,20,at([-1,1,t],[-1,0,0]));}
 return `<svg viewBox="0 0 100 100" width="84" height="84" aria-hidden="true">${o}</svg>`;}
// F2L の図：右手前の斜め上から見た3面（上・手前・右）。入れる組（白緑オレンジの角と緑オレンジの辺）だけ色を付ける
function f2lSvg(e){const col=llState(e),ST=X.stickers,cub={};
 ST.forEach((s,i)=>{const k=s.c.join();(cub[k]=cub[k]||[]).push(col[i]);});
 const isPair=k=>{const cs=cub[k].slice().sort().join('');return cs==='GOW'||cs==='GO';};
 const pr=p=>[50+(p[0]-p[2])*0.866*15,50+((p[0]+p[2])*0.5-p[1])*15];
 const poly=(pts,fill)=>`<polygon points="${pts.map(p=>pr(p).map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="${fill}"/>`;
 let o='';const Q=1.5,c4=[[-1,-1],[1,-1],[1,1],[-1,1]];
 o+=poly(c4.map(([a,b])=>[a*Q,Q,b*Q]),'#1F2A44')+poly(c4.map(([a,b])=>[a*Q,b*Q,Q]),'#1F2A44')+poly(c4.map(([a,b])=>[Q,a*Q,b*Q]),'#1F2A44');
 ST.forEach((s,i)=>{const n=s.n;if(!(n[1]===1||n[2]===1||n[0]===1))return;
  const ax=[0,1,2].filter(a=>n[a]===0),ctr=s.c.map((x,a)=>x+n[a]*0.5);
  const pts=c4.map(([a,b])=>ctr.map((x,k)=>x+(k===ax[0]?a*0.42:0)+(k===ax[1]?b*0.42:0)));
  o+=poly(pts,isPair(s.c.join())?SW[col[i]]:'var(--llgray)');});
 return `<svg viewBox="0 0 100 100" width="84" height="84" aria-hidden="true">${o}</svg>`;}
const CASE={ll:{list:()=>LLF().LL,title:'OLL・PLL 一覧',svg:e=>llSvg(e),
  intro:'2ルックで覚える16個。図は上から見た形で、下が手前です。黄色を上・白を下にして、図と同じ向きに持って手順を回します。「練習」でキューブがその形になります（上の向きは毎回変わります）。'},
 f2l:{list:()=>LLF().F2L_LIST,title:'F2L 一覧',svg:e=>f2lSvg(e),
  intro:'右手前のスロットに入れる41通り。並びはこのアプリの分け方で、攻略サイトの番号とは違います。図は右手前の斜め上から見た形で、色が付いているのが入れる組（白・緑・オレンジの角と、緑・オレンジの辺）です。左手前に入れるときは、左右を反転した手順（R を L に、回す向きを逆に）になります。「練習」でキューブがその形になります（上の向きは毎回変わります）。'}};
function openList(kind){const K=CASE[kind];let g='';
 const body=K.list().map((e,i)=>{const h=e.group!==g?`<h3 class="llg">${e.group}</h3>`:'';g=e.group;
  return h+`<div class="card llc">${K.svg(e)}<div class="llb"><b>${e.name}</b>${kind==='ll'?`<div class="sub">${e.hint}</div>`:''}<div class="llm">${llMoves(e.moves.map(m=>X.MOVES[m].name))}</div><button type="button" data-list="${kind}" data-ll="${i}">練習</button></div></div>`;}).join('');
 openSheet(head(K.title)+`<div class="sub" style="font-size:12px;color:var(--muted)">${K.intro}</div>`+body);}
// 一覧の手順を型で区切って見せる：名前のある4手は記号の下に名前、3手はかっこ、ほかはそのまま（区切れない手順はそのまま1つの型）
function llMoves(names){let k=0;return window.CFOP.chunks(names).map(c=>{const p=names.slice(k,k+c.n).join(' ');k+=c.n;
 return c.name?`<span class="ck"><span>${p}</span><small>${c.name}</small></span>`:c.n>1?`<span class="nw">(${p})</span>`:p;}).join(' ');}
const openLL=()=>openList('ll');
function casePractice(kase){if(busy())return;closeSheet();if(guideOn)toggleGuide();if(cross)crossQuit();
 const e=CASE[kase.list].list()[kase.i],k=Math.floor(Math.random()*4),AU=['','U','U2',"U'"],AI=['',"U'",'U2','U'];
 const setup=LLF().invSeq(e.moves).map(m=>X.MOVES[m].name).concat(AU[k]?[AU[k]]:[]);
 const base=C.applyAll(C.solved(),setup);
 const mv=LLF().simplify((AI[k]?[X.MOVE_BY_NAME[AI[k]]]:[]).concat(e.moves));
 cfStart(base,[{label:e.name,rot:'',hold:0,note:'',moves:mv,names:mv.map(m=>X.MOVES[m].name)}],kase);}
function cfQuit(){cf=null;faceLabels(null);$('cfop').hidden=true;$('nCfop').classList.remove('on');document.querySelector('.strip').hidden=false;arrowGrp.visible=false;startFresh('full');renderLog();save();}
function cfRestart(){if(busy()||!cf)return;cf.auto=false;state=cf.base.slice();layout();log=[];redo=[];renderLog();cf.ydone=new Set();cfSync();renderCF();cfArrow();}
// 回した手の記録を最初から照らし合わせて、いまの位置を決める（y の札は飛ばして数える。180度はスワイプ2回で1手）
function cfSync(){if(!cf)return;const g=cf.g,T=cf.tok;g.i=0;g.half=null;g.off=false;
 const skipY=()=>{while(g.i<T.length&&T[g.i].y)g.i++;};
 for(const m of log){skipY();const e=g.i<T.length?T[g.i].m:null;
  if(e&&m===e&&!g.half)g.i++;
  else if(e&&e.endsWith('2')&&m[0]===e[0]&&!m.endsWith('2')&&(!g.half||g.half===m)){if(g.half){g.i++;g.half=null;}else g.half=m;}
  else{g.off=true;break;}}
 // 済ませた持ち替えの札は飛ばし、まだのものの所で止まる
 while(!g.half&&g.i<T.length&&T[g.i].y&&cf.ydone.has(g.i))g.i++;}
function cfCur(){return cf&&!cf.g.off?cf.tok[cf.g.i]:null;}
// いまの持ち方：いまの位置より前にある、いちばん新しい持ち替え
function cfHold(){if(!cf)return 0;let h=0;for(let i=0;i<cf.g.i&&i<cf.tok.length;i++)if(cf.tok[i].y)h=cf.tok[i].hold;return h;}
function cfArrow(){if(!cf)return;const t=cfCur();if(!t||t.y||anim||queue.length){arrowGrp.visible=false;return;}showArrow(cf.g.half||t.m);}
function cfDoY(){const t=cfCur();if(!t||!t.y||anim||queue.length)return;cf.ydone.add(cf.g.i);
 animateView(frameQ(C.frames(state)[t.hold]),{...DEF_VIEW},700);cfSync();renderCF();cfArrow();}
function cfOne(){if(busy()||!cf)return;const t=cfCur();if(!t)return;if(t.y){cfDoY();return;}doMove(cf.g.half||t.m,{dur:200});}
function cfAll(){if(busy()||!cf)return;cf.auto=true;renderCF();
 const run=()=>{if(!cf||!cf.auto)return;const t=cfCur();if(!t){cf.auto=false;renderCF();return;}
  if(anim||queue.length||viewAnim){setTimeout(run,80);return;}
  if(t.y){cfDoY();setTimeout(run,reduce?50:900);return;}
  showArrow(cf.g.half||t.m);setTimeout(()=>{if(!cf||!cf.auto)return;arrowGrp.visible=false;doMove(cf.g.half||t.m,{dur:reduce?60:200});setTimeout(run,reduce?60:700);},reduce?40:450);};
 run();}
// 向きを自分で合わせたら、持ち替えの札は済んだことにする
function cfWatchView(){const t=cfCur();if(!t||!t.y||viewAnim)return;if(viewK(state)===t.hold){cf.ydone.add(cf.g.i);cfSync();renderCF();cfArrow();}}
function renderCF(){const box=$('cfop');$('nCfop').classList.toggle('on',!!cf&&cf.kase==null);$('nLL').classList.toggle('on',!!cf&&!!cf.kase&&cf.kase.list==='ll');$('nF2L').classList.toggle('on',!!cf&&!!cf.kase&&cf.kase.list==='f2l');box.hidden=!cf;if(!cf)return;
 document.querySelector('.strip').hidden=true;const g=cf.g,T=cf.tok,t=cfCur();faceLabels(cfHold());
 const si=t?t.si:(g.off&&T[g.i]?T[g.i].si:cf.steps.length-1),st=cf.steps[si];
 let say;
 if(g.off)say='手順から外れました。左上の戻すで戻るか、「最初から」で崩した形に戻せます';
 else if(!t)say=cf.kase!=null?`${st.label}：できました`:'6面そろいました（CFOP のお手本）';
 else if(t.y)say=`持ち替え ${t.y}：${CNM[HOLDC[t.hold]]}を手前に（白は下のまま）`;
 else{const idx=T.filter((x,i)=>x.si===si&&!x.y&&i<g.i).length+1,n=st.moves.length;say=`${st.label}　${idx}/${n}手目`+(g.half?'（あと1回）':'');}
 $('cfSay').textContent=say;
 const own=T.map((x,i)=>({x,i})).filter(o=>o.x.si===si);
 const chip=({x,i})=>{const cls=i<g.i?' done':i===g.i&&!g.off?' now':'';return x.y?`<span class="chip${cls}">持ち替え ${x.y}</span>`:`<span class="chip${cls}">${x.nm}</span>`;};
 let chips;
 if(st.label.startsWith('F2L')){ // F2L は、名前のあるまとまり（右回りの逆セクシーなど）だけ寄せて、下に名前を出す
  const ys=own.filter(o=>o.x.y),ms=own.filter(o=>!o.x.y);let k=0;
  chips=ys.map(chip).join('')+window.CFOP.chunks(st.names).map(c=>{const part=ms.slice(k,k+c.n);k+=c.n;
   return c.name?`<span class="cgrp"><span class="crow">${part.map(chip).join('')}</span><span class="cname">${c.name}</span></span>`:part.map(chip).join('');}).join('');
 }else chips=own.map(chip).join('');
 const hc=HOLDC[st.hold];
 $('cfLine').innerHTML=`<span class="seglabel" style="flex-basis:100%">${st.label}${st.note?'（'+st.note+'）':''}　手前${sw(hc)}${CNM[hc]}の持ち方で</span>`+chips;
 const nx=cf.steps[si+1];$('cfNext').innerHTML=cf.kase!=null?(cf.kase.list==='ll'?'見分け方：':'形：')+CASE[cf.kase.list].list()[cf.kase.i].hint:nx?`次：${nx.label}　${nx.rot?nx.rot+' ':''}${cfParen(nx)}`:'';
 const B=[];
 if(t&&!cf.auto)B.push(t.y?'<button type="button" class="p" data-c="y">持ち替える</button>':'<button type="button" data-c="one">お手本で1手</button>','<button type="button" data-c="all">通しで見る</button>');
 if(cf.auto)B.push('<button type="button" data-c="stop">止める</button>');
 B.push('<button type="button" data-c="restart">最初から</button>',cf.kase!=null?'<button type="button" class="p" data-c="new">もう一度</button>':'<button type="button" class="p" data-c="new">次の問題</button>');
 $('cfBtns').innerHTML=B.join('');
 $('cfLinks').innerHTML=(cf.kase!=null?'<button type="button" class="link" data-c="ll">一覧に戻る</button>':'')+'<button type="button" class="link" data-c="close">'+(cf.kase!=null?'練習を閉じる':'CFOP を閉じる')+'</button><button type="button" class="link" data-c="more">'+(cf.more?'全部の手順を閉じる':'全部の手順')+'</button>';
 $('cfAll').hidden=!cf.more;
 if(cf.more)$('cfAll').innerHTML=`<li><span>持ち方</span><b>白を下・緑を手前</b></li>`+cf.steps.map((x,i)=>`<li class="${i===si?'cur':''}"><span>${x.label}</span><b>${x.rot?x.rot+' ':''}${cfParen(x)}</b></li>`).join('');}
// 全部の手順の一覧：F2L は攻略本と同じく、まとまりをかっこで区切る
function cfParen(st){if(!st.label.startsWith('F2L'))return st.names.join(' ');let k=0;
 return window.CFOP.chunks(st.names).map(c=>{const p=st.names.slice(k,k+c.n).join(' ');k+=c.n;return c.n>1?'<span class="nw">('+p+')</span>':p;}).join(' ');}
$('cfop').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||!cf)return;const c=b.dataset.c;
 if(c==='one')cfOne();else if(c==='y')cfDoY();else if(c==='all')cfAll();else if(c==='stop'){cf.auto=false;renderCF();}
 else if(c==='restart')cfRestart();else if(c==='new'){if(cf.kase!=null)casePractice(cf.kase);else cfNew();}else if(c==='ll')openList(cf.kase.list);else if(c==='close')cfQuit();else if(c==='more'){cf.more=!cf.more;renderCF();}});
$('nCfop').onclick=()=>cf&&cf.kase==null?cfQuit():cfNew();
$('nLL').onclick=()=>openList('ll');
$('nF2L').onclick=()=>openList('f2l');
// ---------- 左から出るメニュー
function openDrawer(){renderLv();$('drawerBg').hidden=false;}
function closeDrawer(){$('drawerBg').hidden=true;}
$('menuBtn').onclick=openDrawer;
$('drawerBg').addEventListener('click',e=>{if(e.target===$('drawerBg')){closeDrawer();return;}
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.xlv){closeDrawer();crossNew(b.dataset.xlv==='any'?'any':+b.dataset.xlv);return;}
 closeDrawer();});
// ---------- ボタン
$('nCross').onclick=()=>cross?crossQuit():crossNew();
$('scramble').onclick=scramble;$('undo').onclick=undo;$('redo').onclick=redoMove;
$('gFull').onclick=startAuto;$('autoStop').onclick=stopAuto;$('autoPause').onclick=()=>{if(!auto)return;auto.paused=!auto.paused;$('autoPause').textContent=auto.paused?'つづける':'一時停止';if(!auto.paused)autoStep();};$('autoSpeed').onclick=()=>{if(!auto)return;auto.fast=!auto.fast;$('autoSpeed').textContent=auto.fast?'ゆっくり':'はやく';};
$('gClose').onclick=toggleGuide;$('gOpen').onclick=()=>{if(!guideOn)toggleGuide();};$('gOne').onclick=guideOne;$('gAll').onclick=guideAll;
$('nAlg').onclick=openAlg;$('nPractice').onclick=openPractice;$('nTime').onclick=openTime;
$('demoUndo').onclick=()=>endDemo(false);$('demoKeep').onclick=()=>endDemo(true);
$('reset-view').onclick=()=>{animateView(baseQ.clone(),{...DEF_VIEW});setTimeout(viewChanged,reduce?0:470);};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(log.join(' '));$('copy').textContent='コピーした';setTimeout(()=>$('copy').textContent='コピー',1500);}catch(e){$('copy').textContent='コピーできない';}};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redoMove():undo();}});

// ---------- 指の操作：ステッカーをスワイプで回す、外側をドラッグで見る向きを変える
const pickBox=new THREE.Mesh(new THREE.BoxGeometry(3,3,3),new THREE.MeshBasicMaterial());pickBox.visible=false;root.add(pickBox);
// 指ごとに別々に追う（両手で同時に回せるように）。見る向きを変えるのは1本だけ
const ray=new THREE.Raycaster();const ndc=new THREE.Vector2();const drags=new Map();
function hit(e){const r=stage.getBoundingClientRect();ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);const h=ray.intersectObject(pickBox,false)[0];if(!h)return null;const q=root.worldToLocal(h.point.clone());const fn=h.face.normal;
 const n=[Math.round(fn.x),Math.round(fn.y),Math.round(fn.z)];const p=[q.x,q.y,q.z].map((v,k)=>n[k]?n[k]:Math.max(-1,Math.min(1,Math.round(v))));
 const k=state.findIndex(t=>t.p.join()===p.join()&&t.n.join()===n.join());return k<0?null:k;}
function toScreen(v){const p=new THREE.Vector3(...v).applyMatrix4(root.matrixWorld).project(camera);const r=stage.getBoundingClientRect();return [(p.x+1)/2*r.width,(1-p.y)/2*r.height];}
stage.addEventListener('pointerdown',e=>{if(demo||auto)return;try{stage.setPointerCapture(e.pointerId);}catch(_){}let i=hit(e);
 if(i!==null&&crossBusy()){if(cross.phase==='read')toast('「読めた」を押してから回す');i=null;}
 const look=i===null&&![...drags.values()].some(d=>d.look);
 const at=i===null?null:{p:state[i].p.slice(),n:state[i].n.slice()};// 番号でなく位置で覚える（払っている間に前の手が回り終わっても、払った場所がずれない）
 drags.set(e.pointerId,{x:e.clientX,y:e.clientY,i,at,look,yaw:view.yaw,pitch:view.pitch,done:i===null&&!look});});
stage.addEventListener('pointermove',e=>{const drag=drags.get(e.pointerId);if(!drag||drag.done)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(drag.i===null){if(viewAnim)return;view.yaw=drag.yaw+dx*0.01;view.pitch=Math.max(-1.35,Math.min(1.35,drag.pitch+dy*0.01));applyView();hideHint();return;}
 if(Math.hypot(dx,dy)<14)return;drag.done=true;
 const n=drag.at.n;const p=drag.at.p;const c=toScreen(p.map((v,k)=>v+n[k]*0.5));
 let best=null;for(let k=0;k<3;k++){if(n[k])continue;const e3=[0,0,0];e3[k]=1;const q=toScreen(p.map((v,j)=>v+n[j]*0.5+e3[j]*0.5));const sx=q[0]-c[0],sy=q[1]-c[1];const len=Math.hypot(sx,sy)||1;const d=(sx*dx+sy*dy)/len/Math.hypot(dx,dy);if(!best||Math.abs(d)>Math.abs(best.d))best={k,d};}
 const v=[0,0,0];v[best.k]=Math.sign(best.d);
 const a=[n[1]*v[2]-n[2]*v[1],n[2]*v[0]-n[0]*v[2],n[0]*v[1]-n[1]*v[0]];const ax=a.findIndex(x=>x!==0);const t=a[ax];
 const m=NAME[ax+'|'+p[ax]+'|'+t];if(m)doMove(m);});
const end=e=>{const drag=drags.get(e.pointerId);drags.delete(e.pointerId);if(drag&&drag.look)viewChanged();};
stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);

load();renderLog();if(log.length)hideHint();onIdle();
window.__cube={get cf(){return cf;},cfNew,cfDoY,get cross(){return cross;},crossNew,crossRead,crossGuide,align:k=>alignTo(k),get state(){return state;},get guide(){return G;},get gi(){return gi;},doMove,busy,toggleGuide,practice,playDemo,endDemo,scramble};
})();
