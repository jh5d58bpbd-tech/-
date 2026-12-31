// 第1話「おてつだいのあかり」の映像。render.mjs から道具を受け取り、時刻→1コマを描く関数を返す。画面に文字は出さない
export default async function({g,cv,TL,C,AS,W,H,EP,fc,createCanvas,loadImage,cl,mix,ease,back,rnd,last,star,twinkle,bubble,foam,shine,STEP,water,floats,rays}){
for(const[n,t]of TL.sections)C[n]=t;
const P2=Math.PI*2,sin=Math.sin,cos=Math.cos,S={};
const load=async n=>S[n]=await loadImage(`${AS}/${n}`);
for(const n of['room.jpg','street.jpg','dusk.jpg','lit.jpg','bibi_oo.png','cat_oo.png','sui_hand.png','cat_hand.png','bibi_tail.png','cat_tail.png','bibirun_oo.png'])await load(n);
for(const n of['sui','mir','ast','kim'])for(const e of n=='kim'?'o':'oc')for(const m of'ohcnu')await load(`${n}_${e}${m}.png`);
// ポーズ集: 体1枚＋顔(口5種×目2種)。h は立ち姿の高さにそろえる
const PJ=JSON.parse((await import('fs')).readFileSync(`${AS}/pose/poses.json`)),PM=38.4,PH={};
for(const k in PJ){S['p_'+k]=await loadImage(`${AS}/pose/p_${k}.png`);if(PJ[k].fw)S['f_'+k]=await loadImage(`${AS}/pose/f_${k}.png`);if(k.endsWith('1'))PH[k.slice(0,-1)]=PJ[k].h-2*PM}
function pspr(k,e,m,h,night){const key='P'+k+e+m+Math.round(h)+night;if(cache[key])return cache[key];const j=PJ[k],z=h/PH[k.slice(0,-1)],c=createCanvas(Math.ceil(j.w*z),Math.ceil(j.h*z)),q=c.getContext('2d');q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';
 let im=S['p_'+k];if(j.fw&&(m!='c'||e!='o')){const b=createCanvas(j.w,j.h),r=b.getContext('2d');r.drawImage(im,0,0);r.globalCompositeOperation='source-atop';r.drawImage(S['f_'+k],'ohcnu'.indexOf(m)*j.fw,e=='c'?j.fh:0,j.fw,j.fh,j.x,j.y,j.fw,j.fh);im=b}
 q.drawImage(im,0,0,c.width,c.height);tint(q,c,h,night);return cache[key]=c}
function tint(q,c,h,night){if(night){q.globalCompositeOperation='source-atop';q.fillStyle=night==1?'rgba(52,34,120,.22)':'rgba(255,150,50,.10)';q.fillRect(0,0,c.width,c.height);if(night==1){const l=q.createLinearGradient(c.width,0,0,h*.7);l.addColorStop(0,'rgba(255,232,150,.26)');l.addColorStop(.7,'rgba(255,232,150,0)');q.fillStyle=l;q.fillRect(0,0,c.width,c.height)}}}
// いま話しているか（文の途中の息つぎでは切れない）
const recent=(n,t,d=.8)=>{const a=TL.who[n];if(!a)return 0;let i=last(a,t+.12,x=>x[0]);for(;i>=0&&a[i][0]>t-d;i--)if(a[i][1]!='c')return 1;return 0};
// 場面と気持ちからポーズを選ぶ。0=これまでの絵（すいと猫は手をふる絵）
function pick(n,t,o){if(o.pose!=null)return o.pose;if(o.run)return 0;const b=o.beat?Math.floor(((t-o.t0)/o.beat)/2):0,odd=b%2;
 if(n=='sui')return o.wave?0:o.beat?(odd?4:1):o.happy&&recent(n,t)?4:1;
 if(n=='mir')return o.wave?(EP==4?5:3):o.beat?(odd?5:3):o.mood=='sad'?4:recent(n,t)?3:o.happy?5:1;
 if(n=='kim')return o.wave?5:recent(n,t)?3:1;
 if(n=='ast')return o.wave?1:o.beat?(odd?1:4):recent(n,t)?2:o.happy?4:0;
 if(n=='bibi')return o.beat&&odd?4:0;
 if(n=='cat')return o.wave?0:o.beat&&odd?5:0;return 0}
// 縮小・夜の色つけは一度だけ作って使い回す
const cache={};
function spr(n,h,night){const key=n+h+night;if(cache[key])return cache[key];const im=S[n+'.png'],k=h/im.height,c=createCanvas(Math.ceil(im.width*k),Math.ceil(h)),q=c.getContext('2d');q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(im,0,0,c.width,c.height);tint(q,c,h,night);return cache[key]=c}
function back_(n,x,y,w,blur,p=0,z=0){const key=[n,x,y,w,blur]+'';let c=cache[key];const M=1.08,cw=Math.round(W*M),ch=Math.round(H*M);if(!c){c=createCanvas(cw,ch);const q=c.getContext('2d');q.imageSmoothingQuality='high';if(blur)q.filter=`blur(${blur}px)`;const h=w*9/16;q.drawImage(S[n+'.jpg'],x,y,w,h,-8,-8,cw+16,ch+16);cache[key]=c}
 const s=1+z,dw=cw*s,dh=ch*s;g.drawImage(c,-(dw-W)*(.5+p*.45),-(dh-H)*.5,dw,dh)}
const blink=(t,k)=>{const p=3.3+k*.4,i=Math.floor((t+k*1.3)/p),o=rnd(i+k*31)*2,x=t+k*1.3-i*p-o;return x>0&&x<.13};
const said=(n,t)=>{const a=TL.who[n],i=last(a,t+.03,x=>x[0]);return i<0?['c',9]:[a[i][1],t-a[i][0]]};
const talking=(n,t)=>{const a=TL.who[n],i=last(a,t+.05,x=>x[0]);if(i<0)return 0;for(let j=i;j>=0&&t-a[j][0]<.3;j--)if(a[j][1]!='c')return 1;return a[i][1]!='c'?1:0};
const age=(t,nya)=>{let r=9;for(const[a,k]of TL.bark)if(t>=a&&(k=='nya')==!!nya)r=t-a;return r};
const PIV={sui:[121,152,805],cat:[72,140,385]},TAIL={bibi:[199,208,365],cat:[286,337,385]},ID={sui:0,kim:1,mir:2,ast:3,cat:4,bibi:5};
// キャラ: 足もと(x,y)・高さh。o: night, happy(口を開けて笑う), wave, beat(拍の長さ)
function who(n,t,x,y,h,o={}){const id=ID[n],ps=pick(n,t,o);let im,pe='o',pm='c',hop=0,rot=sin(t*1.5+id*1.7)*.010,sq=.004*sin(t*2.6+id);
 if(n=='bibi'||n=='cat'){im=(o.run?'bibirun':n)+'_oo';const a=age(t,n=='cat'),j=a<.36?sin(a/.36*Math.PI):0;hop-=j*h*.13;rot+=(n=='cat'?-1:1)*j*.05;sq+=j*.03}
 else{const tk=talking(n,t),m=tk?said(n,t)[0]:o.mood=='sad'?'n':o.mood=='wow'?'u':o.happy?'o':'c',e=n!='kim'&&(o.closed||blink(t,id))?'c':'o';im=`${n}_${e}${m}`;pe=e;pm=m;if(talking(n,t)){hop-=Math.abs(sin(t*6.2))*h*.008;rot+=sin(t*3.1)*.008}}
 if(o.beat){const b=((t-o.t0)/o.beat)%2;hop-=Math.abs(sin(b*Math.PI))*h*(n=='bibi'||n=='cat'?.07:.022);rot+=sin((t-o.t0)/o.beat*Math.PI)*.022*(id%2?-1:1)}
 if(o.wave&&(ps||!(n in PIV)))rot+=sin(t*5+id)*.022;
 for(const d of[.04,.08,.12])if(pick(n,t-d,o)!=ps){sq+=.035*(1-d/.16);break}   // ポーズが変わる瞬間は、少し縮んで伸びる
 const c=ps?pspr(n+ps,pe,pm,h,o.night):spr(im,h,o.night),by=ps?PM*h/PH[n]:0;g.save();g.translate(x,y);
 if(o.floor){const l=g.createRadialGradient(0,0,0,0,0,c.width*.5);l.addColorStop(0,'rgba(60,20,50,.40)');l.addColorStop(1,'rgba(60,20,50,0)');g.save();g.scale(1,.13);g.fillStyle=l;g.beginPath();g.arc(0,0,c.width*.5,0,P2);g.fill();g.restore()}
 g.translate(0,hop);g.rotate(rot);g.scale((o.flip?-1:1)*(1-sq),1+sq);g.globalAlpha*=o.a??1;
 g.shadowColor='rgba(70,30,60,.32)';g.shadowBlur=20;g.shadowOffsetY=6;
 if(!ps&&n in TAIL&&!o.run){const[px,py,ph]=TAIL[n],k=h/ph,q=spr(n+'_tail',h,o.night),a=o.mood=='sad'?0:n=='bibi'?sin(t*11)*.26:sin(t*1.8)*.10;g.save();g.translate(-c.width/2+px*k,-h+py*k);g.rotate(a);g.drawImage(q,-px*k,-py*k);g.restore();g.shadowColor='transparent'}
 if(!ps&&n in PIV){const[px,py,ph]=PIV[n],k=h/ph,q=spr(n+'_hand',h,o.night),a=o.wave||(n=='cat'&&age(t,1)<1)?sin(t*9)*.22:sin(t*2+id)*.05,X=-c.width/2+px*k,Y=-h+py*k;g.save();g.translate(X,Y);g.rotate(a);g.drawImage(q,-px*k,-py*k);g.restore();g.shadowColor='transparent'}
 g.drawImage(c,-c.width/2,by-c.height);g.restore()}
// ---- おもちゃ
const G=(x0,y0,x1,y1,a,b)=>{const l=g.createLinearGradient(x0,y0,x1,y1);l.addColorStop(0,a);l.addColorStop(1,b);return l},OUTL='#7a3b2a';
const poly=(p,f)=>{g.fillStyle=f;g.strokeStyle=OUTL;g.lineWidth=5;g.lineJoin='round';g.beginPath();p.forEach(q=>g.lineTo(...q));g.closePath();g.fill();g.stroke()};
const TOY={red(r){poly([[-r,-r*.35],[-r*.45,-r*.85],[r,-r*.85],[r*.5,-r*.35]],'#ff8f86');poly([[r*.5,-r*.35],[r,-r*.85],[r,r*.5],[r*.5,r]],'#c9283a');poly([[-r,-r*.35],[r*.5,-r*.35],[r*.5,r],[-r,r]],G(-r,-r,r,r,'#ff5a55','#e3323f'));star(-r*.25,r*.33,r*.36,'#ffd9d2')},
 blue(r){const l=g.createRadialGradient(-r*.35,-r*.4,r*.1,0,0,r);l.addColorStop(0,'#8fd0ff');l.addColorStop(.5,'#3b8fe8');l.addColorStop(1,'#1c56b5');g.fillStyle=l;g.strokeStyle='#28407c';g.lineWidth=5;g.beginPath();g.arc(0,0,r*.95,0,P2);g.fill();g.stroke();star(r*.05,r*.05,r*.42,'#fff');shine(r)},
 yellow(r){star(0,0,r*1.0,'#c97a12');star(0,0,r*.94,'#ffcf2e');star(-r*.06,-r*.08,r*.5,'#ffe680');shine(r*.6)}};
const COL=['red','blue','yellow'];
const toy=(c,x,y,r,rot=0,s=1)=>{if(s<=0)return;g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);TOY[c](r);g.restore()};
const BX=960,BY=770,BWD=560;
function boxBack(){poly([[BX-BWD/2+50,BY-60],[BX+BWD/2-50,BY-60],[BX+BWD/2,BY],[BX-BWD/2,BY]],G(0,BY-60,0,BY,'#7c4423','#a5653a'))}
function boxFront(){g.save();g.shadowColor='rgba(70,30,40,.4)';g.shadowBlur=30;g.shadowOffsetY=12;poly([[BX-BWD/2,BY],[BX+BWD/2,BY],[BX+BWD/2-24,BY+250],[BX-BWD/2+24,BY+250]],G(0,BY,0,BY+250,'#eeb27a','#cf8549'));g.restore();g.strokeStyle='rgba(122,59,42,.35)';g.lineWidth=4;for(const k of[.34,.67]){g.beginPath();g.moveTo(BX-BWD/2+24*k,BY+250*k);g.lineTo(BX+BWD/2-24*k,BY+250*k);g.stroke()}g.fillStyle='#f7c994';g.strokeStyle=OUTL;g.lineWidth=5;g.beginPath();g.roundRect(BX-BWD/2-14,BY-14,BWD+28,40,14);g.fill();g.stroke();star(BX,BY+140,44,'#fff1d6')}
const petals=(t,n)=>floats(t,'petal',n);
const pop=(x,y,a,cols=['#ffd02e','#ff7fb8','#7fd8ff','#fff'],n=14,R=260)=>{if(a<0||a>1.1)return;g.save();g.globalAlpha=1-cl((a-.5)/.6);for(let i=0;i<n;i++){const q=i/n*P2+.3,r=(1-Math.exp(-a*5))*R*(.6+.5*rnd(i));star(x+cos(q)*r,y+sin(q)*r+a*a*80,15*(1-a*.5),cols[i%cols.length],a*5+i)}g.restore()};
// カメラ: [[時刻,倍率,x,y],...] を順になめらかにつなぐ
function cam(t,K,d=.7){let[z,x,y]=K[0].slice(1);for(const k of K.slice(1)){const e=ease((t-k[0])/d);if(e<=0)break;z=mix(z,k[1],e);x=mix(x,k[2],e);y=mix(y,k[3],e)}const ox=cl(x-W/2/z,0,W-W/z),oy=cl(y-H/2/z,0,H-H/z);g.setTransform(z,0,0,z,-ox*z,-oy*z)}
// ---- 場面
function street(t){const k=cl(t/2.4),z=mix(1.12,1.0,ease(k)),w=W*z,h=H*z;g.drawImage(S['street.jpg'],-(w-W)*.35,-(h-H)*.4,w,h);petals(t+3,12);for(let i=0;i<14;i++)twinkle(rnd(i+20)*W,rnd(i+60)*H,8+14*rnd(i),.5+.5*sin(t*4+i*2),'255,250,210')}
function hello(t){cam(t,[[0,1,W/2,H/2],[C.what-.35,1.32,1330,420],[C.wash-.35,1.22,560,400]]);back_('room',440,60,1340,3,sin(t*.2),.0);
 who('kim',t,540,1290,1230);const k=ease((t-C.shop+.2)/.9);who('sui',t,mix(1900,1300,k),1230,1070,{wave:t<C.what-.4&&t>C.hello+.6});who('bibi',t,mix(2300,1720,k),1060,430);petals(t,8)}
const steps=()=>{const a=C.song1,d=(C.s2-a)/4.1;return[['v11',a-.3],['v12',a+d],['v20',a+2*d],['v30',a+3*d]]};
function wash(t){cam(t,[[0,1,W/2,H/2]]);back_('room',0,470,1060,3,sin(t*.3));const o={beat:.33*2,t0:C.song1};
 who('sui',t,600,1230,1060,{...o,happy:0});who('bibi',t,1010,1050,390,o);
 // びびの前足ぱしゃぱしゃ
 for(let i=0;i<12;i++){const k=(t*1.6+rnd(i))%1,a=-Math.PI*(.1+.8*rnd(i+5));g.fillStyle='rgba(170,225,255,.95)';g.beginPath();g.arc(1000+cos(a)*k*190,1010+sin(a)*k*170+k*k*120,11*(1-k*.6),0,P2);g.fill()}foam(935,1035,40,1,t);foam(1070,1038,36,3,t);
 const st=steps();let n=0;st.forEach((s,i)=>{if(t>=s[1])n=i});const a=t-st[n][1],s=back((t-st[0][1])/.5);
 if(s>0){g.save();g.translate(1470,440);g.scale(s,s);g.save();g.shadowColor='rgba(80,40,60,.4)';g.shadowBlur=30;g.fillStyle='#fff';g.beginPath();g.arc(0,0,384,0,P2);g.fill();g.restore();g.beginPath();g.arc(0,0,356,0,P2);g.clip();g.fillStyle=G(0,-340,0,340,'#bfeaff','#fff0fa');g.fillRect(-360,-360,720,720);g.strokeStyle='rgba(255,255,255,.65)';g.lineWidth=5;for(let i=-3;i<4;i++){g.beginPath();g.moveTo(i*110,-360);g.lineTo(i*110,360);g.moveTo(-360,i*110);g.lineTo(360,i*110);g.stroke()}const p=1+.1*(1-cl(a/.25));g.scale(p,p);STEP[st[n][0]](t);g.restore()}
 floats(t,'bubble',16)}
function tidy(t){cam(t,[[0,1,W/2,H/2],[C.song2+2.7,1.08,960,560]]);back_('room',520,330,1240,4,sin(t*.2));
 const sing=t>C.song2,o=sing?{beat:.64,t0:C.song2}:{};
 who('mir',t,360,1260,1180,{...o});who('sui',t,1560,1230,1040,{...o,happy:!sing&&t>C.red});boxBack();
 COL.forEach((c,i)=>{const x=BX-165+i*165,rest=BY-24,a=t-C[c],n=t-C['n'+(i+1)];if(a<0&&t<C.red){return}
  if(a<0)return;const k=cl(a/.6),bx=[420,960,1500][i];let X=mix(bx,x,ease(k)),Y=k<1?mix(-90,rest,k*k)-sin(k*Math.PI)*60:rest-Math.abs(sin(cl((a-.6)/.35)*Math.PI))*34,s=1,r=(1-k)*3;
  if(n>0){const u=cl(n/.3)*(1-ease((t-C.song2+.35)/.35));Y-=back(u)*250;X+=(i-1)*62*u;s=1+.35*u;r=sin(t*3+i)*.12*u;}
  if(sing)Y=rest-Math.abs(sin((t-C.song2)/.32*Math.PI/2+i*.9))*70;toy(c,X,Y,88,r,s)});
 if(sing)for(let i=0;i<8;i++){const T=C.song2+.32*i*1.0,a=(t-T)/.62;if(a>0&&a<1){toy(COL[i%3],mix(i%2?1500:420,BX+(rnd(i)-.5)*300,a),mix(560,BY,a)-sin(a*Math.PI)*420,54,a*5)}}
 boxFront();COL.forEach((c,i)=>{pop(BX-165+i*165,BY-60,t-C[c]-.57,[['#ff6b66','#ffd1cc'],['#4aa3ff','#d2ebff'],['#ffd02e','#fff2b0']][i],10,200);pop(BX-165+i*165,BY-280,t-C['n'+(i+1)],undefined,12,210)});
 if(t>C.song2+4.1)rays(t,BX,BY,.2);petals(t,5)}
function pets(t){cam(t,[[0,1,W/2,H/2]]);back_('room',900,420,1100,5,sin(t*.3));who('sui',t,960,1330,1130,{});who('cat',t,370,1075,830);who('bibi',t,1590,1065,760);
 for(const[a,k]of TL.bark){const d=t-a;pop(k=='nya'?370:1590,360,d,['#ff9fd0','#ffd86b','#9fe0ff'],10,300)}}
function moon(t){cam(t,[[0,1,W/2,H/2],[C.kira-.2,1.06,960,440]],1.6);back_('dusk',985,70,800,2,sin(t*.15),0);
 const l=g.createRadialGradient(960,390,40,960,390,620);l.addColorStop(0,'rgba(255,238,160,.40)');l.addColorStop(1,'rgba(255,238,160,0)');g.fillStyle=l;g.fillRect(-100,-100,W+200,H+200);
 for(let i=0;i<36;i++)twinkle(300+rnd(i+30)*1320,rnd(i+80)*640,5+9*rnd(i),.25+.6*Math.abs(sin(t*1.4+i*2)),'255,246,205');
 const sg=t>C.song3,o=sg?{beat:.8,t0:C.song3,night:1}:{night:1};
 who('ast',t,400,1310,1230,o);who('sui',t,1540,1260,1060,{...o});who('bibi',t,990,1165,470,o);
 [[700,190],[960,110],[1220,190]].forEach(([x,y],i)=>{const a=t-C['m'+(i+1)];if(a<0)return;const b=sg?.16*Math.max(0,sin((t-C.song3)/.8*P2-i*1.1)):0,k=back(a/.45);const q=g.createRadialGradient(x,y,5,x,y,190);q.addColorStop(0,'rgba(255,232,130,.65)');q.addColorStop(1,'rgba(255,232,130,0)');g.fillStyle=q;g.fillRect(x-190,y-190,380,380);star(x,y+sin(t*2+i)*8,66*k*(1+b),'#ffd84a',sin(t*1.6+i)*.12,1);pop(x,y,a,['#fff','#ffe680'],12,240)})}
function thanks(t){cam(t,[[0,1.32,480,440],[C.light-.7,1,W/2,H/2]],1.0);const k=ease((t-C.light)/1.1);back_('dusk',0,0,2048,0);if(k>0){g.save();g.globalAlpha=k;back_('lit',0,0,2048,0);g.restore()}
 // あかりが1つずつともる
 [[95,175],[295,310],[655,150],[815,130],[965,175],[735,310],[888,315],[1028,330],[1168,195],[1580,90],[350,450],[1790,260],[1895,440],[1770,440]].forEach(([x,y],i)=>{const a=t-C.light-i*.07;if(a<0)return;const f=cl(a/.25),X=x*W/2048,Y=y*H/1152,r=150+30*sin(t*2+i),b=(.34+.5*Math.exp(-a*3))*f;const l=g.createRadialGradient(X,Y,8,X,Y,r);l.addColorStop(0,`rgba(255,226,140,${b})`);l.addColorStop(1,'rgba(255,190,90,0)');g.save();g.globalCompositeOperation='screen';g.fillStyle=l;g.fillRect(X-r,Y-r,2*r,2*r);g.restore()});
 if(t>C.wave)floats(t,'color',Math.round(14*ease((t-C.wave)/1)));
 const by=t>C.bye-.1,o={happy:by||k>.3,wave:by,floor:1},cast=[['ast',1395,1010,770],['kim',350,1035,790],['mir',650,1074,780],['sui',1050,1050,730],['cat',1680,1035,400],['bibi',1290,1058,330]];
 if(k<1)for(const[n,x,y,h]of cast)who(n,t,x,y,h,{...o,night:1});if(k>0)for(const[n,x,y,h]of cast)who(n,t,x,y,h,{...o,night:2,a:k,floor:0});
 if(k>0)for(let i=0;i<30;i++){const u=(t*(.05+.05*rnd(i))+rnd(i+9))%1;twinkle(rnd(i+30)*W+sin(t+i)*30,H-u*H,6+rnd(i+2)*14,sin(u*Math.PI)*.8*k,'255,232,150')}
 pop(W/2,420,t-C.light,undefined,26,820)}
const SH=EP>4?(await import('./stories.mjs')).default({g,TL,C,EP,S,W,H,P2,createCanvas,fc,cl,mix,ease,back,rnd,star,twinkle,bubble,foam,shine,floats,rays,spr,back_,who,talking,age,G,poly,toy,pop,petals,cam,street}):[[0,street],[C.shop,hello],[C.song1-.3,wash],[C.s2,tidy],[C.pets-.1,pets],[C.s3,moon],[C.s4,thanks]];
const buf=createCanvas(W,H),bq=buf.getContext('2d');
return t=>{const base=()=>{g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.shadowColor='transparent'};
 let i=0;SH.forEach((s,j)=>{if(t>=s[0])i=j});const d=EP>4?(SH[i][2]??.4):i>4?.7:.35,k=(t-SH[i][0])/d;base();
 if(i&&k<1){SH[i-1][1](t);base();bq.drawImage(cv,0,0)}
 SH[i][1](t);base();if(i&&k<1){g.globalAlpha=1-ease(k);g.drawImage(buf,0,0);g.globalAlpha=1}
 const f=Math.max(1-cl(t/.4),cl((t-TL.end+.9)/.85));if(f>0){g.fillStyle=`rgba(255,244,222,${f})`;g.fillRect(0,0,W,H)}}}
