'use strict';
/* Mama Duck: 家族を1つ押すと、お母さんの向く方へ、ふさがれる所まで泳ぐ。前が空いていれば池を出る。
   前にしか進めないので、順番を間違えると詰む。1手ずつ戻せる。
   流れの升に乗ると、列はそこから流れの向きへ曲がる。
   葦の升は、大きな葉の上に誰かがいる間だけ伏せて、頭が入れる。 */
const D=[[0,-1],[1,0],[0,1],[-1,0]],SEC=['Calm','Tricky','Deep'],$=i=>document.getElementById(i),TAU=Math.PI*2;
const cv=$('c'),g=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// ---- 続きの保存（枠の中で保存が断られても、遊びは止めない）
setTimeout(()=>{const e=$('wait');if(e&&!failed)e.textContent='Still loading. If nothing happens, please reload the page.'},15000);
let failed=0;const KEY='mama-duck-5';let S={at:[0,0],won:{},star:{},mid:{},snd:1};
try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');if(o&&typeof o=='object')S={...S,...o}}catch(e){}
const okAt=a=>Array.isArray(a)&&Number.isInteger(a[0])&&Number.isInteger(a[1])&&PONDS[a[0]]&&PONDS[a[0]][a[1]];if(!okAt(S.at))S.at=[0,0];for(const k of['won','star','mid'])if(!S[k]||typeof S[k]!='object')S[k]={};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const id=(l,i)=>l*100+i;
// ---- 絵
const IMG={},NIGHT={},SIL={};let ready=0,need=0;
const fetchImg=(src,ok,no,n=0)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>n<3?setTimeout(()=>fetchImg(src,ok,no,n+1),400*(n+1)):no();i.src='art/'+src+(n?'?'+n:'')};
const load1=(src,to)=>{need++;fetchImg(src,i=>{ready++;to(i)},()=>{failed++;$('wait').textContent='Some pictures did not load. Please reload the page.'})};
let PONDT,PONDW;const REED={};for(const k of['pad','up','down'])load1('g-'+k+'.png',i=>REED[k]=i);load1('pond.jpg',i=>PONDT=i);load1('pond-wide.jpg',i=>PONDW=i);
for(let k=0;k<5;k++)for(const r of'mb')for(const d of'rfb'){const n=r+k+d;load1('d'+n+'.png',im=>{IMG[n]=im;const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const q=c.getContext('2d');q.drawImage(im,0,0);q.globalCompositeOperation='source-atop';q.fillStyle='rgba(22,40,86,.42)';q.fillRect(0,0,c.width,c.height);NIGHT[n]=c})}
function shapeOf(n){if(!SIL[n]){const o=SIL[n]={c:null};fetchImg('s-'+n+'.png',i=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const q=c.getContext('2d');q.drawImage(i,0,0);q.globalCompositeOperation='source-atop';const l=q.createLinearGradient(0,0,0,c.height);l.addColorStop(0,'#fffdf0');l.addColorStop(.55,'#ffeeb6');l.addColorStop(1,'#f3cf86');q.fillStyle=l;q.fillRect(0,0,c.width,c.height);const p=Math.ceil(Math.max(i.width,i.height)*.16),G=document.createElement('canvas');G.width=i.width+2*p;G.height=i.height+2*p;G.pad=p;const w=G.getContext('2d');w.shadowColor='rgba(255,226,150,.95)';w.shadowBlur=p*.8;w.shadowOffsetX=G.width*2;w.drawImage(c,p-G.width*2,p);w.drawImage(c,p-G.width*2,p);o.glow=G;o.c=c},()=>delete SIL[n])}return SIL[n]}
// ---- 盤
let b,off,hist=[],gone,mov,W=0,H=0,dpr=1,cell=10,ox=0,oy=0,A={x:0,y:0,w:0,h:0},rip=[],dusk=0,done=false,glow=-1,glowT=0,helped=false,flies=[],home=null,homeT=0,shut=-1,shutT=0,bed=null,over=-1,sayT=0,turn=0,newLit=false;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function parse([n,w,h,best,f,fl='',ga='']){const at36=k=>[parseInt(ga[k],36),parseInt(ga[k+1],36)];const flow=new Map();for(let i=0;i<fl.length;i+=3)flow.set(parseInt(fl[i+1],36)+','+parseInt(fl[i+2],36),+fl[i]);
  return{n,W:w,H:h,best,flow,pad:ga?at36(0):null,gate:ga?at36(2):null,fam:f.split(' ').map(s=>{const c=[],d=+s[0];for(let i=1;i<s.length;i+=2)c.push([parseInt(s[i],36),parseInt(s[i+1],36)]);
    // p: お母さんがこれから通る升 [x,y,そこから出る向き]。流れの升で曲がり、池の外へ出るまで
    const p=[[...c[0],d]];for(let[x,y]=c[0],e=d;;){x+=D[e][0];y+=D[e][1];if(x<0||y<0||x>=w||y>=h||p.length>99)break;e=flow.get(x+','+y)??e;p.push([x,y,e])}return{d,c,p}})}}
// 盤の決まり。o[i] = 家族 i が進んだ升の数、OUT = 池を出た
const OUT=99;
function cells(o){const m=new Int8Array(b.W*b.H).fill(-1);b.fam.forEach((f,i)=>{if(o[i]==OUT)return;for(let k=0;k<f.c.length;k++){const s=o[i]-k,[x,y]=s>0?f.p[s]:f.c[-s];m[y*b.W+x]=i}});return m}
// 家族 f が s 升進んだ時、体のどこかが升 c にあるか
const sits=(f,s,c)=>s!=OUT&&f.c.some((_,k)=>{const u=s-k,q=u>0?f.p[u]:f.c[-u];return q[0]==c[0]&&q[1]==c[1]});
const held=o=>!!b.gate&&b.fam.some((f,i)=>sits(f,o[i],b.pad));
// 葦が伏せて見えるべきか。決まりのとおり（葉に誰かがいる）か、葦の上に体があるか、これから葦を抜ける途中の家族がいる間
const reedsDown=()=>held(off)||b.fam.some((f,i)=>{if(sits(f,off[i],b.gate))return true;const m=mov.get(i),q=f.p.findIndex(p=>p[0]==b.gate[0]&&p[1]==b.gate[1]);return!!m&&m.kind!='nudge'&&q>0&&Math.max(m.from,m.to)>=q&&Math.min(m.from,m.to)<q+f.c.length&&(f.s??0)<q+f.c.length});
// 家族 i が今から泳いで止まる所と、止めた家族（REEDS = 葦が止めた）
const REEDS=-2;
function reach(o,i,m=cells(o)){const f=b.fam[i],p=f.p,G=b.gate,by=G&&b.fam.some((q,j)=>j!=i&&sits(q,o[j],b.pad));for(let s=o[i];;s++){if(s+1>=p.length)return{to:OUT,j:-1};const[x,y]=p[s+1],j=m[y*b.W+x];if(j>=0)return{to:s,j};if(G&&x==G[0]&&y==G[1]&&!by&&!sits(f,s,b.pad))return{to:s,j:REEDS}}}
// 今の形から全部を出す、一番短い順。無ければ null（幅の順に全部調べる。面は6,000通り以下に選んである）
function solve(o){const key=a=>String.fromCharCode(...a),q=[o.slice()],from=new Map([[key(o),null]]);for(let h=0;h<q.length&&h<20000;h++){const a=q[h],ka=key(a);if(a.every(v=>v==OUT)){const r=[];for(let k=ka,p;(p=from.get(k));k=p[0])r.unshift(p[1]);return r}const m=cells(a);for(let i=0;i<a.length;i++){if(a[i]==OUT)continue;const t=reach(a,i,m).to;if(t==a[i])continue;const c=a.slice();c[i]=t;const k=key(c);if(!from.has(k)){from.set(k,[ka,i]);q.push(c)}}}return null}
const canMove=()=>{const m=cells(off);return b.fam.some((_,i)=>off[i]!=OUT&&reach(off,i,m).to!=off[i])};
const mix=(a,c,t)=>a.map((v,i)=>v+(c[i]-v)*t),rgb=a=>`rgb(${a.map(v=>v|0).join()})`;
const KIN=[[250,250,246],[190,140,88],[255,150,126],[126,164,214],[255,214,84]];
function tint(){const o=new Map(),adj=b.fam.map(()=>new Set());b.fam.forEach((f,i)=>f.c.forEach(([x,y])=>o.set(x+','+y,i)));
  b.fam.forEach((f,i)=>f.c.forEach(([x,y])=>D.forEach(([p,q])=>{const j=o.get((x+p)+','+(y+q));if(j!==undefined&&j!==i)adj[i].add(j)})));
  const use=KIN.map(()=>0);b.fam.forEach((f,i)=>{const bad=new Set([...adj[i]].map(j=>b.fam[j].k)),free=KIN.map((_,k)=>k).filter(k=>!bad.has(k));f.k=(free.length?free:KIN.map((_,k)=>k)).sort((p,q)=>use[p]-use[q])[0];use[f.k]++})}
function size(){const was=document.body.classList.contains('tall');dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  const tall=W<H*1.02,low=H<470;document.body.classList.toggle('tall',tall);document.body.classList.toggle('low',low);if(b&&was!=tall)show();
  // 遊ぶ場所: 横の画面は右の札をよけ、縦の画面は上と下の札をよける。一言の場所を下に残す
  A=tall?{x:8,y:78,w:W-16,h:H-78-124}:{x:12,y:10,w:W-12-198,h:H-10-(low?56:70)};A.w=Math.max(40,A.w);A.h=Math.max(40,A.h);
  if(b){cell=Math.max(4,Math.min(A.w/b.W,A.h/(b.H+.5),92));ox=A.x+(A.w-cell*b.W)/2;oy=A.y+(A.h-cell*(b.H+.3))/2+cell*.15;shoal();if(home)gather(homeT)}
  const say=$('say'),nx=$('next'),cx=A.x+A.w/2;say.style.left=nx.style.left=cx+'px';say.style.maxWidth=Math.max(200,Math.min(A.w,2*cx-8))+'px';fitSay();nx.style.bottom=(tall?74:low?8:16)+'px';say.dataset.b=tall?74:low?6:12;say.dataset.n=tall?140:low?72:82;say.style.bottom=(done?say.dataset.n:say.dataset.b)+'px';
  const r=rng(77);flies=[...Array(26)].map(()=>({x:r()*W,y:H*.08+r()*H*.8,p:r()*6.3,s:.4+r()}))}
// 家族のいる浅瀬。ぼかしは影で作る（filter の無いブラウザでも同じに見える）
function shoal(){const c=document.createElement('canvas'),p=cell*.5,w=(b.W+1)*cell,h=(b.H+1)*cell;c.width=Math.ceil(w*dpr);c.height=Math.ceil(h*dpr);const q=c.getContext('2d'),far=c.width+50;q.shadowColor='#fff';q.shadowBlur=cell*.16*dpr;q.shadowOffsetX=far;q.setTransform(dpr,0,0,dpr,-far,0);q.fillStyle='#fff';
  const on=new Set(b.fam.flatMap(f=>f.c).map(([x,y])=>x+','+y));q.beginPath();on.forEach(k=>{const[x,y]=k.split(',').map(Number),X=p+x*cell,Y=p+y*cell+cell*.1,e=cell*.08,s=cell*1.16;blob(q,X-e,Y-e,s,s,cell*.42);if(on.has((x+1)+','+y))q.rect(X+cell*.4,Y-e,cell*1.2,s);if(on.has(x+','+(y+1)))q.rect(X-e,Y+cell*.4,s,cell*1.2)});q.fill();bed=c}
function blob(q,x,y,w,h,r){q.moveTo(x+r,y);q.arcTo(x+w,y,x+w,y+h,r);q.arcTo(x+w,y+h,x,y+h,r);q.arcTo(x,y+h,x,y,r);q.arcTo(x,y,x+w,y,r);q.closePath()}
function open_(l,i,fresh){turn++;S.at=[l,i];S.fin=-1;newLit=false;gain=null;lastTap=null;b=parse(PONDS[l][i]);const k=id(l,i),m=!fresh&&S.mid[k];off=b.fam.map(()=>0);hist=[];helped=false;
  // 途中の面は、押した順を頭からなぞって戻す（合わない所で止める）
  if(m&&Array.isArray(m.g)){for(const j of m.g){if(!Number.isInteger(j)||!(j>=0&&j<off.length)||off[j]==OUT)break;const t=reach(off,j).to;if(t==off[j])break;hist.push([j,off[j]]);off[j]=t}helped=!!m.h}if(off.every(v=>v==OUT)){off.fill(0);hist=[];helped=false}
  if(fresh)delete S.mid[k];sync();mov=new Map();rip=[];done=false;glow=shut=over=-1;bow01=b.gate&&reedsDown()?1:0;home=null;dusk=.55*gone.size/b.fam.length;document.body.classList.remove('night');$('say').style.bottom=$('say').dataset.b+'px';shapeOf(b.n);tint();size();save();show();
  const T=matchMedia('(pointer:coarse)').matches?'Tap':'Click';note(hist.length?canMove()?'':STUCK:l==0&&i==0?`Lead every family off the screen.\n${T} a family. It swims the way Mama is facing.`:l==0&&i==2?'Nobody can leave yet, but a family still swims\nas far as it can. That makes room behind it.':l==0&&i==5?'Order matters now. Undo is free, so try things.':l==0&&i==8?'New: running water turns a whole family.\nThey go wherever it flows.':l==1&&i==0?'New: the reeds stay down only while\nsomeone sits on the big lily pad.':l==1&&i==1?'Leave the lily pad too early,\nand the reeds spring back up.':l==1&&i==2?'Nobody is on the lily pad yet.\nPark a family there.':l==2&&i==0?'Deep lake: running water and reeds,\nin the same pond.':b.flow.size&&l==0&&i<12?'Follow the running water to see where they end up.':'',0)}
const sync=()=>gone=new Set(off.map((v,i)=>v==OUT?i:-1).filter(i=>i>=0));
function show(){const[l,i]=S.at;$('lv').textContent='Pond '+(l*30+i+1);$('sec').textContent=`${SEC[l]} lake: ${lit(l)} of 30`;const n=b.fam.length-gone.size;$('num').textContent=n||'All out';$('numt').textContent=n==1?'family to go':n?'families to go':'everyone is home';
  const h=hist.length,lost=helped||h>b.best||h+n>b.best&&n>0;$('star').className='card'+(lost?' off':'');$('start').textContent=document.body.classList.contains('tall')?(helped?'hint':h+' / '+b.best):(h==1?'1 swim':h+' swims')+'\n'+(helped?'hint used':'star: up to '+b.best);$('undo').disabled=!h||done;$('hint').disabled=done;$('next').disabled=!done;$('snd').textContent=S.snd?'Sound: on':'Sound: off'}
let stuckT=0;const STUCK='Everyone is stuck. Undo a swim or two.';
function fitSay(){const e=$('say');e.style.width='';if(e.textContent)e.style.width=2*Math.ceil(e.getBoundingClientRect().width/2)+'px'}
// 動ける家族がいない間は、ほかの一言が消えた後に、必ず詰みの知らせへ戻る
function note(t,ms){const e=$('say');clearTimeout(sayT);clearTimeout(stuckT);if(t){e.textContent=t;fitSay()}e.style.opacity=t?1:0;if(t&&ms)sayT=setTimeout(()=>!done&&gone.size<b.fam.length&&!canMove()?note(STUCK,0):e.style.opacity=0,ms)}
function keep(){const k=id(...S.at);if(hist.length||helped)S.mid[k]={g:hist.map(h=>h[0]),h:helped?1:0};else delete S.mid[k];save()}
// 列の道: 全員が、お母さんの通った同じ道をたどる
function at(f,i,s){const k=s-i;if(k>=0){const n=f.p.length-1,a=Math.min(n,Math.floor(k+1e-6)),t=k-a,p=f.p[a],[u,v]=D[p[2]],h=Math.atan2(v,u);let dh=0;if(a<n&&t>.55){const[q,w]=D[f.p[a+1][2]];dh=Math.atan2(w,q)-h;while(dh>Math.PI)dh-=TAU;while(dh<-Math.PI)dh+=TAU}return[p[0]+u*t,p[1]+v*t,h+dh*(t-.55)/.45]}
  const q=-k,a=Math.min(Math.floor(q),f.c.length-1),t=q-a,p=f.c[a],n=f.c[Math.min(a+1,f.c.length-1)],pr=a?f.c[a-1]:[p[0]+D[f.d][0],p[1]+D[f.d][1]];
  const h1=Math.atan2(pr[1]-p[1],pr[0]-p[0]),h2=a+1<f.c.length?Math.atan2(p[1]-n[1],p[0]-n[0]):h1;let dh=h2-h1;while(dh>Math.PI)dh-=TAU;while(dh<-Math.PI)dh+=TAU;return[p[0]+(n[0]-p[0])*t,p[1]+(n[1]-p[1])*t,h1+dh*t]}
let AC;function snd(fs,d=.09,v=.07,type='triangle'){if(!S.snd||document.hidden)return;try{AC=AC||new(window.AudioContext||webkitAudioContext)();const play=()=>fs.forEach(([f0,f1,t])=>{const o=AC.createOscillator(),a=AC.createGain(),n=AC.currentTime+t;o.type=type;o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(f1,n+d);a.gain.setValueAtTime(0,n);a.gain.linearRampToValueAtTime(v,n+.012);a.gain.exponentialRampToValueAtTime(.0008,n+d);o.connect(a).connect(AC.destination);o.start(n);o.stop(n+d+.02)});const t0=performance.now();if(AC.state=='running')play();else AC.resume().then(()=>{if(performance.now()-t0<500&&S.snd)play()},()=>{})}catch(e){}}
for(const k of['pointerup','click'])addEventListener(k,()=>{if(S.snd&&AC&&AC.state!='running'&&!document.hidden)AC.resume().catch(()=>{});music()});
// 流れる曲（tools/music.py）。最初に触った後に読み、ゆっくり大きくなる。音を消すと一緒に消える。読めなくても遊びは止めない
let MU=0,MG;function music(){if(MG)MG.gain.setTargetAtTime(S.snd?.18:0,AC.currentTime,S.snd?1.2:.05);if(MU||!S.snd||document.hidden)return;MU=1;try{AC=AC||new(window.AudioContext||webkitAudioContext)();fetch('art/pond.m4a').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>new Promise((y,n)=>AC.decodeAudioData(d,y,n))).then(d=>{const s=AC.createBufferSource();MG=AC.createGain();MG.gain.value=0;s.buffer=d;s.loop=true;s.loopStart=.25;s.loopEnd=.25+75.7895;s.connect(MG).connect(AC.destination);s.start(0,.25);music()}).catch(()=>{})}catch(e){}}
function tap(i){if(done||off[i]==OUT)return;const me=turn,r=reach(off,i),at0=off[i],t=performance.now();glow=-1;
  if(r.to==at0){if(mov.has(i)&&mov.get(i).kind!='nudge')return;shut=r.j;shutT=t+120;mov.set(i,{t:0,kind:'nudge',j:r.j});snd([[330,250,.05],[300,230,.15]],.1,.05,'sawtooth');note(r.j==REEDS?'The reeds are up. They bow down while\nsomeone sits on the big lily pad.':'No room to swim. The red glow shows who is in the way.',r.j==REEDS?3400:2400);return}
  hist.push([i,at0]);off[i]=r.to;over=shut=-1;sync();const out=r.to==OUT;const m0=mov.get(i);mov.set(i,{t:0,kind:'swim',from:m0&&m0.kind!='nudge'?Math.min(b.fam[i].s??at0,at0+.2):at0,to:r.to,out,j:r.j});
  snd([[620,420,0],...b.fam[i].c.slice(1,7).map((_,k)=>[1250+k*70,1700+k*70,.13+k*.085]),...(out?[]:[[300,230,.16+(r.to-at0)*.09]])]);note('');keep();show();
  if(gone.size==b.fam.length)won();if(gone.size==b.fam.length)setTimeout(()=>{if(me==turn&&gone.size==b.fam.length)end()},calm?500:1300);
  else if(!canMove())stuckT=setTimeout(()=>{if(me==turn&&!done&&!canMove())note(STUCK,0)},500)}
// 終わりを待つ間に戻したら、その1回で付いた灯りと星も戻す
let gain=null;
function undo(){if(done||!hist.length)return;turn++;if(gain&&gone.size==b.fam.length){if(gain[1])delete S.won[gain[0]];if(gain[2])delete S.star[gain[0]];newLit=false}gain=null;const[i,o]=hist.pop();const was=off[i];off[i]=o;sync();const m0=mov.get(i),e0=was==OUT?b.fam[i].p.length+b.fam[i].c.length+Math.ceil(Math.max(0,ox,oy,W-ox-cell*b.W,H-oy-cell*b.H)/cell):was;mov.set(i,{t:0,kind:'back',from:m0&&m0.kind=='back'?b.fam[i].s??e0:m0&&m0.kind=='swim'?Math.min(b.fam[i].s??e0,e0):e0,to:o});over=-1;glow=shut=-1;S.fin=-1;note('');snd([[420,620,0]],.12,.05);keep();show()}
function won(){const k=id(...S.at),best=hist.length<=b.best&&!helped;if(gone.size==b.fam.length&&!done&&!gain)gain=[k,!S.won[k],best&&!S.star[k]];newLit=newLit||!S.won[k];S.won[k]=1;if(best)S.star[k]=1;delete S.mid[k];S.fin=k;S.fresh=newLit?1:0;save();return best}
function end(){if(done)return;done=true;const best=won();gather(performance.now());document.body.classList.add('night');$('say').style.bottom=$('say').dataset.n+'px';show();note(`Look, ${NAMES[b.n]} of moonlight!`.replace('the moon of moonlight','the moon')+(best?' Perfect order.':''));
  $('next').textContent=newLit&&lit(S.at[0])%5==0?'See the lake':lastOf()?'All ponds':'Next pond';snd([[523,523,0],[659,659,.16],[784,784,.32],[1046,1046,.5]],.5,.05,'sine')}
const lastOf=()=>S.at[1]+1>=PONDS[S.at[0]].length&&S.at[0]==2;
// 5面ごとと、段の最後は、湖を見てから次へ（解き直しでは出さない）
function next(){if(!done)return;const[l,i]=S.at;if(newLit&&(lit(l)%5==0||lit(l)==30))return book(l,i);if(lastOf())return book();step()}
function step(){let[l,i]=S.at;i++;if(i>=PONDS[l].length){l++;i=0}open_(l,i)}
// 帰る場所: 月明かりの周りの2つの輪。家族をちぎらず、重ならない間隔まで詰める
function gather(t0){const cx=A.x+A.w/2,lowH=H<470,cy=A.y+A.h*(lowH?.42:.47),R0=Math.min(A.w,A.h)*(lowH?.42:.5),R1=R0*.56,R2=R0*.83;home=[];home.c=[cx,cy,R1];
  for(let step=R1*.33;step>4;step*=.97){let ring=0,arc=0,ok=true;home.length=0;b.fam.forEach((f,i)=>{const need=(f.c.length+.9)*step;if(!ring&&arc+need>TAU*R1){ring=1;arc=0}const R=ring?R2:R1;if(arc+need>TAU*R)ok=false;f.c.forEach((_,k)=>{const an=(arc+k*step)/R-1.2;home.push({i,k,x:cx+Math.cos(an)*R,y:cy+Math.sin(an)*R,h:an-Math.PI/2,from:an,r:step})});arc+=need});if(ok)break}
  homeT=t0}
function hint(){if(done||gone.size==b.fam.length||mov.size&&[...mov.values()].some(m=>m.kind=='back'))return;const r=solve(off);if(!r){clearTimeout(stuckT);const back=n=>{const o=off.slice();for(let q=1;q<=n;q++){const[i,v]=hist[hist.length-q];o[i]=v}return o};let k=hist.length;for(let a=1;a<k;){const m=(a+k)>>1;if(solve(back(m)))k=m;else a=m+1}note(`It cannot be done from here. Undo ${k==1?'1 swim':k+' swims'}.`,0);snd([[330,250,0]],.14,.05);$('undo').classList.add('ask');setTimeout(()=>$('undo').classList.remove('ask'),2600);return}helped=true;glow=r[0];glowT=performance.now();keep();show();note('Try this family next.',2600);snd([[520,520,0],[780,780,.08]],.14,.05,'sine')}
const dirOf=h=>((Math.round(h/(Math.PI/2))%4)+4)%4;
function shade(x,y,r,mom,d){const w=r*(mom?1.12:.92)*(d%2?.86:1.06);g.fillStyle='rgba(12,58,70,.26)';g.beginPath();g.ellipse(x,y+r*.56,w,r*.42,0,0,7);g.fill();g.strokeStyle='rgba(255,255,255,.42)';g.lineWidth=Math.max(1,r*.07);g.beginPath();g.ellipse(x,y+r*.6,w*1.02,r*.42,0,.35,Math.PI-.35);g.stroke()}
function duck(o,n){const{x,y,r,k,mom,ph}=o,d=o.look??dirOf(o.h),nm=(mom?'m'+k:'b'+[4,1,2,3,0][k])+'rfrb'[d],im=IMG[nm];if(!im||!im.width)return;
  const hh=r*(mom?2.62:2.12),w=hh*im.width/im.height*(d%2?1:.9),H1=d%2?hh:hh*.9,sq=o.sq||0;shade(x,y,r,mom,d);g.save();g.translate(x,y+r*.86+Math.sin(ph)*r*.05);g.rotate((o.tilt||0)+Math.sin(ph*.7)*.022);g.scale((d==2?-1:1)*(1+sq*.16),1-sq*.14);g.drawImage(im,-w/2,-H1,w,H1);if(n>.02&&NIGHT[nm]){g.globalAlpha=Math.min(1,n);g.drawImage(NIGHT[nm],-w/2,-H1,w,H1)}g.restore()}
function wake(px,k,t,seed,n,lit){if(px.length<2)return;const pts=[];for(let i=0;i<px.length-1;i++){const p=px[i],q=px[i+1],m=Math.max(1,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/6));for(let j=0;j<m;j++)pts.push([p[0]+(q[0]-p[0])*j/m,p[1]+(q[1]-p[1])*j/m])}pts.push(px[px.length-1]);
  const L=pts.length,off=cell*.12,up=[],dn=[];for(let i=0;i<L;i++){const p=pts[Math.max(0,i-2)],q=pts[Math.min(L-1,i+2)],a=Math.atan2(q[1]-p[1],q[0]-p[0])+Math.PI/2,w=cell*(.33-.10*i/L)+Math.sin(i*.8-t/260+seed)*cell*.028,x=pts[i][0],y=pts[i][1]+off;up.push([x+Math.cos(a)*w,y+Math.sin(a)*w]);dn.push([x-Math.cos(a)*w,y-Math.sin(a)*w])}
  const c=lit==2?[238,92,70]:lit?[255,222,84]:k?mix(KIN[k],[255,255,255],.06):[206,192,240],line=(q,f)=>q.forEach((p,i)=>i||f?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));
  // 線を先に描き、塗りで上から隠す（内側の角で線がもつれて見えないように）
  g.lineWidth=lit?7:4;g.strokeStyle=lit?'#fffbe0':`rgba(255,255,255,${.9-.45*n})`;for(const q of[up,dn]){g.beginPath();line(q);g.stroke()}
  g.fillStyle=`rgba(${c.map(v=>v|0)},${lit?.95:.84-.34*n})`;g.beginPath();line(up);line(dn.reverse(),1);g.closePath();g.fill();dn.reverse();
  g.save();g.lineWidth=1.5;g.setLineDash([cell*.13,cell*.3]);g.lineDashOffset=-t/60;g.strokeStyle=`rgba(255,255,255,${.6-.2*n})`;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]+off):g.moveTo(p[0],p[1]+off));g.stroke();g.restore()}
function bow(x,y,h,t,seed,n){const c=Math.cos(h),q=Math.sin(h);for(let j=0;j<2;j++){const u=(t/1500+seed*.37+j*.5)%1,e=cell*(.5+.16*u);g.strokeStyle=`rgba(255,255,255,${.85*Math.sin(u*Math.PI)*(1-.4*n)})`;g.lineWidth=2;g.beginPath();g.arc(x+c*(e-cell*.26),y+cell*.12+q*(e-cell*.26),cell*.27,h-.62,h+.62);g.stroke()}}
// 流れの升: 水の色が濃く、しま模様が流れの向きへ動く。お母さんの印（濃い丸に矢印）とは、形も大きさも変える
function stream(x,y,d,t,a){const r=cell*.5,u=calm?.5:t/900%1;g.save();g.translate(x,y);g.rotate(Math.atan2(D[d][1],D[d][0]));g.globalAlpha=a;g.beginPath();blob(g,-r*.94,-r*.8,r*1.88,r*1.6,r*.5);const l=g.createLinearGradient(-r,0,r,0);l.addColorStop(0,'rgba(28,122,150,.10)');l.addColorStop(1,'rgba(16,98,140,.62)');g.fillStyle=l;g.fill();g.clip();g.lineCap=g.lineJoin='round';
  for(let j=-1;j<3;j++){const X=-r+(j+u)*r*.78,k=Math.max(0,Math.min(1,(X+r)/(r*.8)));g.strokeStyle=`rgba(235,252,255,${.35+.6*k})`;g.lineWidth=cell*.075;g.beginPath();g.moveTo(X-r*.2,-r*.5);g.quadraticCurveTo(X+r*.34,-r*.12,X+r*.36,0);g.quadraticCurveTo(X+r*.34,r*.12,X-r*.2,r*.5);g.stroke()}g.restore()}
// 大きな葉（乗ると葦が伏せる）と葦。2つが組だと分かるように、同じ金の輪と、間を流れる光の粒でつなぐ
let bow01=1;
function pads(t,a){const P=c=>[ox+(c[0]+.5)*cell,oy+(c[1]+.5)*cell],[px,py]=P(b.pad),[gx,gy]=P(b.gate),d=REED.down,p=REED.pad;g.save();g.globalAlpha=a;
  const n=Math.max(3,Math.round(Math.hypot(gx-px,gy-py)/cell*2.2));for(let j=0;j<n;j++){const u=(j+(calm?0:t/900%1))/n,k=Math.sin(u*Math.PI);g.fillStyle=`rgba(255,226,120,${(.55+.45*bow01)*k})`;g.beginPath();g.arc(px+(gx-px)*u,py+(gy-py)*u+cell*.12,cell*.07,0,7);g.fill()}
  g.lineWidth=cell*.05;g.strokeStyle='rgba(232,176,44,.95)';g.fillStyle=`rgba(255,232,150,${.22+.2*bow01})`;g.beginPath();g.ellipse(gx,gy+cell*.14,cell*.56,cell*.36,0,0,7);g.fill();g.stroke();
  const w=cell*1.34;g.drawImage(p,px-w/2,py+cell*.14-w*p.height/p.width/2,w,w*p.height/p.width);
  if(bow01>.02){const q=cell*1.12;g.globalAlpha=a*bow01;g.drawImage(d,gx-q/2,gy+cell*.12-q*d.height/d.width/2,q,q*d.height/d.width)}g.restore()}
function reeds(t,a){if(bow01>.98)return;const u=REED.up,[gx,gy]=[ox+(b.gate[0]+.5)*cell,oy+(b.gate[1]+.5)*cell],hit=shut==REEDS&&t-shutT<700&&t>shutT?Math.sin((t-shutT)/40)*(1-(t-shutT)/700):0,h=cell*1.36*(1-.75*bow01),w=cell*1.36*u.width/u.height;
  g.save();g.translate(gx,gy+cell*.5);g.rotate(hit*.12+(calm?0:Math.sin(t/900)*.02));g.globalAlpha=a*Math.min(1,(1-bow01)*2.5);if(hit){g.shadowColor='rgba(238,70,50,.95)';g.shadowBlur=14*dpr}g.drawImage(u,-w/2,-h,w,h);g.restore()}
let last=0;
function frame(t){requestAnimationFrame(frame);if(!b)return;if(over<0&&cv.className)cv.className='';const dt=Math.min(.05,(t-last)/1000||0);last=t;const want=done?1:.55*gone.size/b.fam.length;dusk+=(want-dusk)*Math.min(1,dt*1.3);const n=dusk,far=Math.ceil(Math.max(W,H)/cell)+2;
  g.setTransform(dpr,0,0,dpr,0,0);
  const POND=W<H*1.02?PONDT:PONDW;if(POND.width){const k=Math.max(W/POND.width,H/POND.height),w=POND.width*k,h=POND.height*k;g.drawImage(POND,(W-w)/2,(H-h)/2,w,h)}
  g.globalCompositeOperation='multiply';g.fillStyle=rgb(n<.55?mix([255,255,255],[232,206,226],n/.55):mix([232,206,226],[46,72,140],(n-.55)/.45));g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
  g.lineWidth=1.5;g.strokeStyle='rgba(255,255,255,.13)';for(let i=0;i<15;i++){const y=(i+.5)*H/15+6*Math.sin(t/2100+i),x=(i*137*Math.max(1,W/700))%W+18*Math.sin(t/3300+i*2);g.beginPath();g.moveTo(x-26,y);g.quadraticCurveTo(x,y-5,x+26,y);g.stroke()}
  const sil=SIL[b.n]&&SIL[b.n].c;
  if(done&&n>.6&&sil&&home){const[cx,cy,R1]=home.c,k=(n-.6)/.4,z=R1*1.3/Math.max(sil.width,sil.height),w=sil.width*z,h=sil.height*z,x=cx-w/2,y=cy-h/2;g.save();
    const gl=g.createRadialGradient(cx,cy,R1*.1,cx,cy,R1*.95);gl.addColorStop(0,`rgba(255,240,190,${.34*k})`);gl.addColorStop(1,'rgba(255,240,190,0)');g.fillStyle=gl;g.fillRect(cx-R1,cy-R1,R1*2,R1*2);
    // 水に映った月明かり: にじみ → 波でゆれる面 → 下へ伸びる揺らぎ → 光の粒
    {const gw=SIL[b.n].glow,p=gw.pad;g.globalAlpha=k*.75;g.drawImage(gw,x-p*z,y-p*z,gw.width*z,gw.height*z)}
    for(let v=0;v<h;v+=2){const u=v/h,o=(1.2+2.6*u)*Math.sin(t/760+v*.11)+1.1*Math.sin(t/430+v*.31);g.globalAlpha=k;g.drawImage(sil,0,v/z,sil.width,2.6/z,x+o,y+v,w,2.6)}
    for(let j=0;j<16;j++){const u=(j*.618)%1,v=(j*.377)%1,s=Math.max(0,Math.sin(t/700+j*2.1));g.globalAlpha=k*s*.8;g.fillStyle='#fff';g.beginPath();g.ellipse(cx+(u-.5)*w*1.25,cy+(v-.5)*h*1.25+4,7*s,1.3,0,0,7);g.fill()}g.restore()}
  if(bed){g.globalAlpha=.46*(done?Math.min(1,Math.max(0,1-(n-.5)/.22)):1);g.drawImage(bed,ox-cell*.5,oy-cell*.5,bed.width/dpr,bed.height/dpr);g.globalAlpha=1}
  if(b.flow.size&&n<.98)b.flow.forEach((d,k)=>{const[x,y]=k.split(',').map(Number);stream(ox+(x+.5)*cell,oy+(y+.6)*cell,d,t,1-n)});
  if(b.gate&&n<.98)pads(t,1-n);
  rip=rip.filter(r=>(r.t+=dt)<1);rip.forEach(r=>{g.strokeStyle=`rgba(255,255,255,${.34*(1-r.t)})`;g.lineWidth=1.6;g.beginPath();g.arc(r.x,r.y,cell*(.2+r.t*.55),0,7);g.stroke()});
  const nn=Math.max(0,(n-.5)*1.5),all=[],lead=[];
  const bumped=new Map();b.fam.forEach((f,i)=>{const m=mov.get(i);let s=off[i];if(m){m.t+=dt;
      if(m.kind=='swim'){const go=m.t<.25?m.t*m.t*18:1.125+(m.t-.25)*13;if(m.out){s=m.from+go;if(s>f.p.length+f.c.length+far)mov.delete(i)}
        else{const L=m.to-m.from,u=go/L;if(u<1)s=m.from+go;else{m.hit=m.hit??m.t;const v=m.t-m.hit;s=m.to+.2*Math.max(0,Math.sin(Math.min(1,v/.26)*Math.PI));bumped.set(m.j,Math.max(0,1-v/.45));if(v>.45)mov.delete(i)}}}
      else if(m.kind=='back'){const u=Math.min(1,m.t/.32),e=1-Math.pow(1-u,3);s=m.from+(m.to-m.from)*e;if(u==1)mov.delete(i)}
      else{const v=m.t;s=off[i]+.24*Math.sin(Math.min(1,v/.3)*Math.PI);if(v>.12)bumped.set(m.j,Math.max(0,1-(v-.12)/.45));if(v>.6)mov.delete(i)}}f.s=s});
  if(b.gate){const w=reedsDown()?1:0,was=bow01;bow01=calm?w:Math.max(0,Math.min(1,bow01+(w?1:-1)*dt*5));if(!done&&(was<.5)!=(bow01<.5))snd(w?[[520,260,0]]:[[260,520,0],[390,780,.06]],.12,.04)}
  mov.forEach((m,i)=>{const f=b.fam[i];if(m.kind=='swim'&&f.s<off.length+40){const p=at(f,0,f.s);lead.push([i,p[0],p[1]])}});
  b.fam.forEach((f,i)=>{if(gone.has(i)&&!mov.has(i))return;const lit=glow==i&&t-glowT<4200,m=mov.get(i);f.px=f.c.map((_,k)=>{let s=f.s;if(m&&m.kind=='nudge')s=off[i]+(s-off[i])*Math.max(.35,1-k*.16);const p=at(f,k,s);return[ox+(p[0]+.5)*cell,oy+(p[1]+.5)*cell,p[2]]});wake(f.px,f.k,t,i*1.7,nn,lit&&(calm||Math.sin(t/170)>-.4)?1:shut==i&&t>shutT&&t-shutT<1700?2:0);
    if(over==i&&!m){g.save();g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=3;g.lineJoin=g.lineCap='round';g.globalAlpha=.55;g.beginPath();f.px.forEach((p,k)=>k?g.lineTo(p[0],p[1]+cell*.12):g.moveTo(p[0],p[1]+cell*.12));g.lineWidth=cell*.8;g.globalAlpha=.28;g.stroke();const r=reach(off,i),out=r.to==OUT,n0=out?f.p.length-off[i]+1:r.to-off[i],z=cell*.17;for(let j=1;j<=n0;j++){const[qx,qy,mh]=at(f,0,off[i]+j),dx=Math.cos(mh),dy=Math.sin(mh),X=ox+(qx+.5)*cell,Y=oy+(qy+.6)*cell;g.globalAlpha=calm?.9:.55+.45*Math.sin(t/170-j);g.lineWidth=cell*.085;g.strokeStyle='#fffbe0';g.beginPath();if(!out&&j==n0)g.arc(X,Y,cell*.3,0,7);else{g.moveTo(X-dx*z-dy*z,Y-dy*z+dx*z);g.lineTo(X+dx*z*.3,Y+dy*z*.3);g.lineTo(X-dx*z+dy*z,Y-dy*z-dx*z)}g.stroke()}g.restore()}});
  b.fam.forEach((f,i)=>{if(gone.has(i)&&!mov.has(i))return;const px=f.px,m=mov.get(i),go=m&&m.kind=='swim'&&!m.hit;if(!go)bow(px[0][0],px[0][1],px[0][2],t,i,nn);
    else if(m.t>.12){const[x,y,h]=px[0],a=Math.min(1,m.t*4);g.lineCap='round';g.strokeStyle=`rgba(255,255,255,${.75*a})`;g.lineWidth=2.6;for(const q of[-1,1]){g.beginPath();g.moveTo(x+Math.cos(h)*cell*.5,y+Math.sin(h)*cell*.5+cell*.12);g.quadraticCurveTo(x+Math.cos(h+q*1.35)*cell*.62,y+Math.sin(h+q*1.35)*cell*.62,x+Math.cos(h+q*2.45)*cell*1.35,y+Math.sin(h+q*2.45)*cell*1.35);g.stroke()}}
    const hit=bumped.get(i)||0,own=m&&m.kind=='nudge'?Math.max(0,1-Math.abs(m.t-.15)/.15):m&&m.hit?Math.max(0,1-Math.abs(m.t-m.hit-.13)/.13):0;
    for(let k=px.length-1;k>=0;k--){const[x,y,h]=px[k];if(x<-80||y<-80||x>W+80||y>H+80)continue;if(go&&Math.random()<dt*(k?.8:3))rip.push({x,y:y+cell*.12,t:0});let look;
      if(k&&!go){const near=lead.find(l=>l[0]!=i&&Math.hypot(ox+(l[1]+.5)*cell-x,oy+(l[2]+.5)*cell-y)<cell*2.3);if(near)look=dirOf(Math.atan2(oy+(near[2]+.5)*cell-y,ox+(near[1]+.5)*cell-x));else if((t/1000+i*3.1+k*7.7)%13<.8)look=(dirOf(h)+1+(i+k)%2*2)%4}
      all.push({x,y,h,look,r:cell*(k?.345:.40),k:f.k,mom:!k,ph:calm?0:t/(go?70:620)+k*1.3+i,tilt:hit*Math.sin(t/90+k)*.24,sq:k?0:own})}});
  const tips=[];b.fam.forEach((f,i)=>{if(!done&&!gone.has(i)&&!(mov.has(i)&&mov.get(i).kind!='nudge')&&f.px)tips.push(f.px[0])});
  if(home)home.forEach(o=>{const q=Math.min(1,Math.max(0,(t-homeT-150-o.k*70-o.i*45)/1500)),e=1-Math.pow(1-q,3),dx=Math.cos(o.from),dy=Math.sin(o.from),d=(1-e)*Math.max(W,H)*.6;if(q<=0)return;all.push({x:o.x+dx*d,y:o.y+dy*d+Math.sin(t/1100+o.i+o.k*.5)*1.2,h:q<.9?Math.atan2(-dy,-dx):o.h,r:Math.min(cell,o.r)*(o.k?.44:.56),k:b.fam[o.i].k,mom:!o.k,ph:t/1500+o.k,night:.6})});
  if(b.gate&&n<.98)all.push({y:oy+(b.gate[1]+.5)*cell,reeds:1});
  all.sort((p,q)=>p.y-q.y).forEach(o=>o.reeds?reeds(t,1-n):duck(o,o.night??nn));
  tips.forEach(([x,y,h],i)=>{const c=Math.cos(h),s=Math.sin(h),e=cell*(.30+(calm?0:.03*Math.sin(t/330+i))),z=cell*.15,X=x+c*e,Y=y+s*e+cell*(s>.5?.14:s<-.5?.06:.17);g.fillStyle='rgba(20,62,66,.82)';g.beginPath();g.arc(X-c*z*.1,Y-s*z*.1,cell*.215,0,7);g.fill();g.lineCap=g.lineJoin='round';for(const[w,k]of[[.085,'#fff6cf']]){g.lineWidth=cell*w;g.strokeStyle=k;g.beginPath();g.moveTo(X-c*z*.7-s*z,Y-s*z*.7+c*z);g.lineTo(X+c*z*.5,Y+s*z*.5);g.lineTo(X-c*z*.7+s*z,Y-s*z*.7-c*z);g.stroke()}});
  if(n>.62)flies.forEach(f=>{const k=(n-.62)/.38*(.5+.5*Math.sin(t/600*f.s+f.p)),x=f.x+14*Math.sin(t/1700*f.s+f.p),y=f.y+10*Math.cos(t/1500+f.p);g.fillStyle=`rgba(255,238,140,${.2*k})`;g.beginPath();g.arc(x,y,9,0,7);g.fill();g.fillStyle=`rgba(255,248,190,${k})`;g.beginPath();g.arc(x,y,2.2,0,7);g.fill()})}
// ---- 指とマウス
// 絵は升より上へはみ出す。見えている絵の真ん中で比べ、お母さんの頭を押しても上の家族が動かないように（iPhone 版と同じ）
function pick(e){const x=e.clientX,y=e.clientY;let p=-1,bd=.85*cell;b.fam.forEach((f,i)=>{if(gone.has(i))return;for(let k=0;k<f.c.length;k++){const a=at(f,k,off[i]),d=Math.hypot(x-ox-(a[0]+.5)*cell,y-oy-(a[1]+.5-(k?.07:.18))*cell);if(d<bd){bd=d;p=i}}});return p}
let lastTap=null;
cv.addEventListener('pointerdown',e=>{if(e.button>0||!b||done)return;const i=pick(e),t=performance.now(),q=lastTap;if(i<0)return;if(q&&q.i!=i&&t-q.t<300&&Math.hypot(e.clientX-q.x,e.clientY-q.y)<cell*.6)return;lastTap={i,t,x:e.clientX,y:e.clientY};tap(i)});
cv.addEventListener('pointermove',e=>{if(e.pointerType!='mouse'||!b)return;over=done?-1:pick(e);cv.className=over>=0?'on':''});cv.addEventListener('pointerleave',()=>over=-1);
// ---- 面の一覧
// 夜の湖: 解いた面の形が空に灯り、1面ごとにカモが1羽ずつ帰って来る（5面で1家族）。金の灯りは星（最少の手・ヒント無し）
const lit=l=>PONDS[l].reduce((n,_,i)=>n+(S.won[id(l,i)]?1:0),0),SPOT=[[.14,.14,1],[.9,.2,0],[.5,.4,0],[.12,.52,1],[.62,.62,1],[.56,.9,0]];
// 段の終わりの手前で、次の段に新しい事があると知らせる
const i5=(on,w)=>on&&w==25&&S.at[0]<2?['Something new grows in the Tricky lake, from pond 31.','In the Deep lake, water and reeds meet. From pond 61.'][S.at[0]]:'';
// 湖が開いている間、後ろのボタンはキーでも読み上げでも押せない。閉じたら、開いたボタンへ戻る
let cameFrom=null;const behind=on=>{for(const i of['c','say','panel','next'])$(i).inert=on};
let tab=0,after=false,lastLit=-1;function book(l=S.at[0],fresh=-1,a=fresh>=0){const inTabs=$('tabs').contains(document.activeElement);if($('book').hidden)cameFrom=document.activeElement;tab=l;after=a;if(fresh>=0)lastLit=fresh;$('tabs').textContent='';SEC.forEach((s,i)=>{const e=document.createElement('button');e.textContent=s;e.className=i==l?'on':'';e.onclick=()=>rebook(i);$('tabs').append(e)});
  const G=$('grid'),Q=$('lake'),tall=W<H*1.02,top=tall?128:H<470?68:104,cols=tall?6:10,rows=30/cols,hz=Math.max(H-.372*Math.max(H,W*2/3),top+rows*40),ch=(hz-top-(H<470?0:6))/rows,cw=Math.min((W-20)/cols,130),x0=(W-cw*cols)/2,z=Math.min(cw*.8,ch*(H<470?.84:.8),70);G.textContent='';Q.textContent='';let w=0,st=0,here=null;
  PONDS[l].forEach((p,i)=>{const k=id(l,i),e=document.createElement('button'),c=i%cols,r=i/cols|0,m=Math.max(0,Math.min(1,(ch-z)/z*2));e.style.cssText=`left:${x0+(c+.5)*cw+Math.sin(i*2.4)*cw*.07}px;top:${top+(r+.5)*ch+Math.sin(i*1.7+l)*(ch-z)*.45*m}px;width:${Math.max(40,z)}px;height:${Math.max(38,z)}px`;
    if(S.won[k]){w++;const g=document.createElement('i'),u=`url(art/s-${p[0]}.png)`;g.style.maskImage=g.style.webkitMaskImage=u;g.style.animationDelay=-(i*.7%4)+'s';e.append(g);e.classList.add('won')}else{const b=document.createElement('span');b.textContent=l*30+i+1;e.append(b)}
    if(S.star[k]){st++;e.classList.add('star')}if(i==fresh)e.classList.add('fresh');if(l==S.at[0]&&i==S.at[1]&&!after)e.classList.add('here');e.setAttribute('aria-label','Pond '+(l*30+i+1)+(S.won[k]?', '+NAMES[p[0]]+(S.star[k]?', gold':'')+', solved':''));e.onclick=()=>{shutBook();open_(l,i)};G.append(e)});
  const wh=H-hz-(after?H<470?tall?0:46:tall?130:64:0);for(let i=0;i<w;i++){const f=i/5|0,q=i%5,[fx,f0,back]=SPOT[f],fy=tall?.03+f*.165:f0,h=Math.max(22,Math.min(wh*.22,W*(tall?.135:.11)))*(.7+.5*fy),k=(f+l)%5,e=new Image();e.src=`art/d${q?'b'+[4,1,2,3,0][k]:'m'+k}r.png`;e.alt='';const hh=h*(q?.62:1),dir=back?-1:1,mx=back?Math.min(fx*W,W-h*3.5):Math.max(fx*W,h*3.5);
    e.style.cssText=`height:${hh}px;left:${mx-dir*(q?h*(.55+q*.62):0)}px;top:${hz+fy*wh*.86+wh*.1+Math.sin(q*1.9+f)*h*.1}px;--f:${dir}`;if(fresh>=0&&i==w-1)e.className='fresh';else e.style.animationDelay=-(i*1.3%3)+'s';Q.append(e)}
  $('sum').textContent=after&&l==S.at[0]?(lit(0)+lit(1)+lit(2)==90?'All 90 ponds are lit, and every duck is home. Thank you for playing!':w==30?`Every light over the ${SEC[l]} lake is lit!`:i5(fresh>=0,w)?i5(fresh>=0,w):w%5?`${w} of 30 lights are lit.`:`${w} lights over the lake, and a whole family is home.`):w?`${w} of 30 lit. ${st?st+' in gold: fewest':'Gold means the fewest'} swims, no hints.`:'Every pond you solve hangs its light here.';
  $('shut').textContent=after?(lastOf()?'Close':'Next pond'):'Back';$('shut').className=after?'go':'';$('book').classList.toggle('after',after);$('book').hidden=false;behind(true);if(inTabs)$('tabs').children[l].focus();else if(!$('book').contains(document.activeElement))$('shut').focus()}
// 段を替えた時と画面の大きさが変わった時に、「次へ進む途中」を忘れない
const rebook=l=>book(l,after&&l==S.at[0]?lastLit:-1,after);
const shutBook=()=>{$('book').hidden=true;after=false;if(S.fin>=0&&!done){S.fin=-1;save()}behind(false);if(cameFrom)cameFrom.focus();cameFrom=null};
$('list').onclick=()=>{if(gone.size==b.fam.length)end();book()};$('shut').onclick=()=>{const go=after;shutBook();if(go&&!lastOf())step()};
$('hint').onclick=hint;$('undo').onclick=undo;$('again').onclick=()=>open_(...S.at,true);$('next').onclick=next;$('snd').onclick=()=>{S.snd=S.snd?0:1;save();show();music()};
addEventListener('wheel',e=>{if(!e.ctrlKey)e.preventDefault()},{passive:false});
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(/^(Arrow|Page|Home|End)/.test(e.key)||e.key==' '&&e.target.tagName!='BUTTON')e.preventDefault();if(!b)return;const k=e.key.toLowerCase();if(e.repeat&&'mrhn'.includes(k))return;if(!$('book').hidden){if(k=='escape'||after&&k=='n')$('shut').click();return}if(k=='h')hint();else if(k=='u'||k=='z'||k=='backspace')undo();else if(k=='r')open_(...S.at,true);else if(k=='m')$('snd').click();else if(k=='n'&&done)next()});
addEventListener('resize',()=>{if(!b)return;size();if(!$('book').hidden)rebook(tab)});document.addEventListener('visibilitychange',()=>{if(AC)document.hidden?AC.suspend():AC.resume()});document.addEventListener('contextmenu',e=>e.preventDefault());
behind(true);
const go=setInterval(()=>{if(ready<need)return;clearInterval(go);behind(false);const[l,i]=S.at,f=S.fin===id(l,i),y=S.fresh&&(lit(l)%5==0||lit(l)==30);open_(l,i);if(f&&(y||lastOf())){S.fin=id(l,i);save();y?book(l,i):book()}else if(f)step();requestAnimationFrame(frame);$('wait').style.pointerEvents='none';$('wait').style.opacity=0;setTimeout(()=>$('wait').remove(),450)},40);
