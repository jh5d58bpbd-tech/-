// 映像を描く。使い方: node render.mjs 話数 assets timeline.json フォント still 出力.png 秒,秒,...
//                    または ... video 出力.mp4 開始フレーム 終了フレーム
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import fs from 'fs';import {spawn} from 'child_process';import {once} from 'events';
const [EP_,AS,TLF,FONT,MODE,OUT,...R]=process.argv.slice(2);const EP=+EP_,W=1920,H=1080,FPS=24;
GlobalFonts.registerFromPath(FONT,'M');const TL=JSON.parse(fs.readFileSync(TLF));const C=TL.cues;
const cv=createCanvas(W,H),g=cv.getContext('2d');
const P2=Math.PI*2,sin=Math.sin,cos=Math.cos,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
const ease=k=>{k=cl(k);return k*k*(3-2*k)},back=k=>{k=cl(k);const c=1.9;return 1+(c+1)*(k-1)**3+c*(k-1)**2};
const rnd=i=>{const x=sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const ink='#4a3560',RED='#f0424f',BLU='#2f8ff0',YEL='#ffd02e',PNK='#ff7fb8';
// ---- 素材
const S={};
async function spr(n,h,night){const i=await loadImage(`${AS}/${n}.png`);const k=h/i.height,c=createCanvas(Math.ceil(i.width*k),h),q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(i,0,0,c.width,h);
 if(night){q.globalCompositeOperation='source-atop';q.fillStyle='rgba(38,40,120,.30)';q.fillRect(0,0,c.width,h);const l=q.createLinearGradient(c.width,0,0,h);l.addColorStop(0,'rgba(255,225,150,.20)');l.addColorStop(.6,'rgba(255,225,150,0)');q.fillStyle=l;q.fillRect(0,0,c.width,h)}return c}
if(EP<4){
for(const e of 'oc')for(const m of 'ohc'){S['y'+e+m]=await spr('sui_'+e+m,1000);if(EP==3)S['ny'+e+m]=await spr('sui_'+e+m,1000,1)}
for(const e of 'oc'){S['m'+e]=await spr('bibi_'+e,620);if(EP==3)S['nm'+e]=await spr('bibi_'+e,620,1)}
S.cat=await spr('cat',620);S.day=await loadImage(`${AS}/bg_day.jpg`);S.night=await loadImage(`${AS}/bg_night.jpg`);}
// ---- 時刻から状態
const last=(arr,t,f=x=>x)=>{let a=0,b=arr.length;while(a<b){const m=(a+b)>>1;f(arr[m])<=t?a=m+1:b=m}return a-1};
const mouthAt=t=>{const i=last(TL.mouth,t+.03,x=>x[0]);return i<0?'c':TL.mouth[i][1]};
const secAt=t=>{let r='';for(const [n,a] of TL.sections)if(a<=t)r=n;return r};
const secStart=n=>TL.sections.find(s=>s[0]==n)[1];
const beatK=t=>{const i=last(TL.beats,t);if(i<0||i>=TL.beats.length-1)return[0,0,0];const d=TL.beats[i+1]-TL.beats[i];return[cl((t-TL.beats[i])/d),i,d]};
const since=(n,t)=>n in C?t-C[n]:-1,barkAge=(t,k)=>{let r=9;for(const[a,b]of TL.bark)if(t>=a&&(k=='nya')==(b=='nya'))r=t-a;return r};
const blink=t=>{const p=3.7,i=Math.floor(t/p),o=rnd(i)*2.2;const x=t-i*p-o;return x>0&&x<.14};
// ---- 図形
function star(x,y,r,col,rot=0,face=0,q=g){q.save();q.translate(x,y);q.rotate(rot);q.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,s=i%2?r*.55:r;q.lineTo(cos(a)*s,sin(a)*s)}q.closePath();q.lineJoin='round';q.lineWidth=r*.28;q.strokeStyle=col;q.stroke();q.fillStyle=col;q.fill();if(face)fc(q,r*.5);q.restore()}
function fc(q,r){q.fillStyle=ink;for(const s of[-1,1]){q.beginPath();q.ellipse(s*r*.5,0,r*.13,r*.19,0,0,P2);q.fill()}q.strokeStyle=ink;q.lineWidth=r*.12;q.lineCap='round';q.beginPath();q.arc(0,r*.12,r*.28,.3,Math.PI-.3);q.stroke();q.fillStyle='rgba(255,110,140,.5)';for(const s of[-1,1]){q.beginPath();q.ellipse(s*r*.85,r*.25,r*.2,r*.13,0,0,P2);q.fill()}}
function twinkle(x,y,r,a=1,col='255,255,255'){g.save();g.globalAlpha=a;g.translate(x,y);g.fillStyle=`rgb(${col})`;g.beginPath();for(let i=0;i<8;i++){const an=i*Math.PI/4,s=i%2?r*.16:r;g.lineTo(cos(an)*s,sin(an)*s)}g.closePath();g.fill();const l=g.createRadialGradient(0,0,0,0,0,r);l.addColorStop(0,`rgba(${col},.6)`);l.addColorStop(1,`rgba(${col},0)`);g.fillStyle=l;g.beginPath();g.arc(0,0,r,0,P2);g.fill();g.restore()}
function bubble(x,y,r,face=0,al=1){g.save();g.globalAlpha=al;g.translate(x,y);let l=g.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r);l.addColorStop(0,'rgba(255,255,255,.55)');l.addColorStop(.65,'rgba(190,232,255,.28)');l.addColorStop(.88,'rgba(255,190,235,.42)');l.addColorStop(1,'rgba(255,255,255,.9)');g.fillStyle=l;g.beginPath();g.arc(0,0,r,0,P2);g.fill();g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.ellipse(-r*.42,-r*.45,r*.2,r*.12,-.7,0,P2);g.fill();if(face)fc(g,r*.6);g.restore()}
function foam(x,y,r,seed=0,t=0){for(const pass of[0,1])for(let i=0;i<9;i++){const a=i/9*P2+seed,d=r*.55,rr=r*(.42+.14*rnd(i+seed*7))*(1+.05*sin(t*5+i));g.fillStyle=pass?'#fff':'#bfe3f7';g.beginPath();g.arc(x+cos(a)*d*(i%3?1:.3),y+sin(a)*d*.75*(i%3?1:.3)+(pass?-3:3),rr,0,P2);g.fill()}}
function shine(r){g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-r*.42,-r*.4,r*.2,r*.11,-.7,0,P2);g.fill()}
const OBJ={ // それぞれの色のもの
 red(r){const l=g.createRadialGradient(-r*.3,-r*.3,r*.1,0,0,r*1.2);l.addColorStop(0,'#ff7d7d');l.addColorStop(.5,RED);l.addColorStop(1,'#c21f3b');g.fillStyle=l;g.beginPath();g.moveTo(0,-r*.62);g.bezierCurveTo(r*.5,-r*1.05,r*1.15,-r*.6,r,r*.15);g.bezierCurveTo(r*.85,r*.85,r*.35,r*1.05,0,r*.85);g.bezierCurveTo(-r*.35,r*1.05,-r*.85,r*.85,-r,r*.15);g.bezierCurveTo(-r*1.15,-r*.6,-r*.5,-r*1.05,0,-r*.62);g.fill();g.strokeStyle='#7a4a2c';g.lineWidth=r*.1;g.lineCap='round';g.beginPath();g.moveTo(0,-r*.6);g.quadraticCurveTo(r*.02,-r*.9,r*.14,-r*1.1);g.stroke();g.fillStyle='#54c06a';g.beginPath();g.ellipse(r*.42,-r*.98,r*.3,r*.14,-.45,0,P2);g.fill();shine(r)},
 blue(r){g.strokeStyle='#8a5cc8';g.lineWidth=r*.1;g.lineCap='round';g.beginPath();g.moveTo(0,-r*.2);g.lineTo(0,r*.75);g.arc(r*.18,r*.75,r*.18,Math.PI,0,true);g.stroke();const l=g.createLinearGradient(0,-r,0,r*.2);l.addColorStop(0,'#66b8ff');l.addColorStop(1,'#1f74dd');g.fillStyle=l;g.beginPath();g.arc(0,0,r,Math.PI,0);for(let i=2;i>=0;i--){const x=(i-1)*r*2/3;g.quadraticCurveTo(x,-r*.28,x-r/3,0)}g.fill();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=r*.035;for(const s of[-1,1]){g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(s*r*.36,-r*.6,s*r/3,0);g.stroke()}g.strokeStyle='#8a5cc8';g.lineWidth=r*.09;g.beginPath();g.moveTo(0,-r);g.lineTo(0,-r*1.14);g.stroke();g.save();g.translate(-r*.12,-r*.2);shine(r);g.restore()},
 yellow(r){star(0,0,r*.95,'#f0ab12');star(0,-r*.03,r*.88,YEL,0,1);shine(r*.7)},
 pink(r){for(let i=0;i<6;i++){const a=i/6*P2-Math.PI/2;g.save();g.rotate(a);const l=g.createRadialGradient(r*.3,0,0,r*.6,0,r*.5);l.addColorStop(0,'#ff5fa4');l.addColorStop(1,'#ffa6d0');g.fillStyle=l;g.beginPath();g.ellipse(r*.6,0,r*.42,r*.34,0,0,P2);g.fill();g.restore()}g.fillStyle='#ffe06a';g.beginPath();g.arc(0,0,r*.34,0,P2);g.fill();fc(g,r*.28)}};
const COL={red:RED,blue:BLU,yellow:'#f2b200',pink:'#ff5fa4'},SOFT={red:'#ffd0d0',blue:'#c9e6ff',yellow:'#fff2b8',pink:'#ffd9ec'};
function obj(c,x,y,r,rot=0,s=1){g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);g.shadowColor='rgba(80,40,110,.28)';g.shadowBlur=22;g.shadowOffsetY=10;g.globalAlpha*=1;OBJ[c](r);g.restore()}
// 手（手のひら側/甲側）。原点=手のひら中心、指は上向き
function hand(x,y,rot,s,flip=1,o={}){g.save();g.translate(x,y);g.rotate(rot);g.scale(s*flip,s);
 const cap=(a,b,c,d,w)=>{g.lineCap='round';g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.lineWidth=w;g.stroke()};
 const draw=(col,ex)=>{g.strokeStyle=col;g.fillStyle=col;const f=o.fold?.45:1;
  cap(-42,-40,-54,-40-92*f,34+ex);cap(-14,-50,-18,-50-112*f,36+ex);cap(16,-50,18,-50-106*f,36+ex);cap(44,-38,54,-38-78*f,31+ex);
  if(!o.noThumb)cap(-48,24,-98,-22,36+ex);g.beginPath();g.roundRect(-64-ex/2,-66-ex/2,128+ex,140+ex,50);g.fill();cap(0,60,0,250,80+ex)};
 draw('#b5654c',12);draw(o.back?'#f7c3a0':'#ffd3b4',0);
 if(o.back){g.fillStyle='#ffe9e2';for(const[a,b]of[[-54,-134],[-18,-164],[18,-158],[54,-118]]){g.beginPath();g.ellipse(a,o.fold?b*.45-26:b-2,9,11,0,0,P2);g.fill()}}
 else{g.strokeStyle='rgba(205,120,95,.65)';g.lineWidth=4;g.beginPath();g.arc(-52,40,54,-1.2,.5);g.stroke();g.beginPath();g.moveTo(-38,-22);g.quadraticCurveTo(6,2,50,-26);g.stroke()}
 g.restore()}
// 袖: 顔・衣装と同じ青緑
function sleeve(x,y,rot,s){g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);g.fillStyle='#17a097';g.beginPath();g.roundRect(-72,160,144,220,24);g.fill();g.fillStyle=EP==4?'#3cc9bd':'#ffcf3d';g.beginPath();g.roundRect(-76,150,152,34,17);g.fill();g.restore()}
const H1=(x,y,r,s,f,o)=>{hand(x,y,r,s,f,o);sleeve(x,y,r,s)};
function water(x,y0,y1,w,t){const l=g.createLinearGradient(x-w,0,x+w,0);l.addColorStop(0,'rgba(120,205,255,.85)');l.addColorStop(.5,'rgba(230,248,255,.95)');l.addColorStop(1,'rgba(120,205,255,.85)');g.fillStyle=l;g.beginPath();g.moveTo(x-w,y0);for(let y=y0;y<=y1;y+=20)g.lineTo(x-w+sin(y*.05-t*22)*4,y);for(let y=y1;y>=y0;y-=20)g.lineTo(x+w+sin(y*.05-t*22+1)*4,y);g.fill();g.fillStyle='rgba(190,232,255,.95)';for(let i=0;i<14;i++){const k=(t*1.7+rnd(i))%1,a=-Math.PI*(.12+.76*rnd(i+9));g.beginPath();g.arc(x+cos(a)*k*170,y1+sin(a)*k*120+k*k*170,10*(1-k*.6),0,P2);g.fill()}}
function faucet(x,y){g.lineCap='round';for(const[c,w]of[['#7d8fae',58],['#dfe8f5',44],['#fff',10]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x+190,y-60);g.lineTo(x+60,y-60);g.quadraticCurveTo(x,y-60,x,y);g.stroke()}g.fillStyle=PNK;g.beginPath();g.roundRect(x+70,y-140,110,34,17);g.fill()}
// 手洗いの手順。丸いカードの中 (中心0,0・半径330)
const STEP={
 v10(t){faucet(-10,-205);H1(-85,120,.25,1,1);H1(95,120,-.25,1,-1);water(-10,-185,60,26,t)},
 v11(t){const k=(t*1)%1,p=k<.3?sin(k/.3*Math.PI)*22:0;H1(-60,130,.35,1.15,1);g.fillStyle='#ffd0e8';g.beginPath();g.roundRect(70,-60,170,250,40);g.fill();g.fillStyle='#fff';g.beginPath();g.roundRect(92,20,126,100,24);g.fill();star(155,70,30,PNK);g.fillStyle='#8a6fd8';g.beginPath();g.roundRect(130,-105+p,50,60,12);g.fill();g.beginPath();g.roundRect(0,-140+p,190,42,21);g.fill();if(k>.2){const y=mix(-95,70,cl((k-.2)*2));foam(14,y,20,1,t)}foam(-50,110,46,2,t)},
 v12(t){const d=sin(t*12.5)*34;H1(-20,90-d,.18,1.15,1);H1(34,100+d,-.18,1.15,-1,{back:1});foam(-60,40,50,1,t);foam(95,95,46,3,t);foam(20,-60,34,5,t)},
 v13(t){const d=sin(t*12.5)*34;H1(20,90,-.1,1.15,1,{back:1});hand(-30+d,60,.95,1.05,-1,{back:1});foam(70+d,10,52,1,t);foam(-70,110,46,3,t)},
 v20(t){const d=sin(t*12.5)*20;H1(-70,120,.55,1.15,-1,{back:1});H1(80+d,120-d,-.55,1.15,1,{back:1});foam(5,-55+d,50,1,t);foam(-90,10,34,3,t);foam(100,15,38,5,t)},
 v21(t){const d=sin(t*14)*26;H1(-50,110,.15,1.25,1);hand(120+d,20,-1.15,1.05,-1,{back:1,fold:1});foam(-30,70,46,1,t);foam(110,100,34,3,t)},
 v22(t){const a=t*6;H1(40,120,.0,1.25,1);hand(-105,92,1.0+sin(a)*.28,.85,-1,{back:1,fold:1});foam(-105+cos(a)*46,50+sin(a)*34,38,1,t);foam(-30,140,36,4,t);g.strokeStyle='#ff7fb8';g.lineWidth=12;g.lineCap='round';g.beginPath();g.arc(-120,60,130,a%P2,a%P2+1.6);g.stroke()},
 v23(t){const a=t*6;H1(40,20,.1,1.1,1,{back:1});hand(-70+sin(a)*22,190,1.35,.95,-1,{back:1,fold:1});foam(30+cos(a)*50,175,42,1,t);foam(-60,130,34,4,t)},
 v30(t){faucet(-10,-205);H1(-85,120,.25,1,1);H1(95,120,-.25,1,-1);water(-10,-185,60,34,t);for(let i=0;i<5;i++){const k=(t*.8+i/5)%1;foam(-120+i*60,120+k*200,22*(1-k),i,t)}},
 v31(t){H1(-95,110+sin(t*9)*8,.2+sin(t*6)*.12,1.1,1);H1(105,110-sin(t*9)*8,-.2-sin(t*6)*.12,1.1,-1);for(let i=0;i<10;i++){const k=(t*.45+rnd(i))%1;bubble(-260+i*56+sin(t*2+i)*16,200-k*480,16+rnd(i+4)*30,i%3==0)}},
 v32(t){const d=sin(t*9)*26;H1(-85+d,90,.2,1.05,1);H1(95+d,90,-.2,1.05,-1);g.save();g.translate(d*-1,0);const l=g.createLinearGradient(0,-20,0,240);l.addColorStop(0,'#fff6c9');l.addColorStop(1,'#ffdf7a');g.fillStyle=l;g.beginPath();g.moveTo(-230,10);for(let i=0;i<=10;i++)g.lineTo(-230+i*46,10+sin(i*1.3+t*5)*14);g.lineTo(230,240);g.lineTo(-230,240);g.fill();for(const[x,c]of[[-120,PNK],[0,'#53c4c0'],[120,PNK]])star(x,130,30,c);g.restore()},
 v33(t){H1(-95,90,.15+sin(t*6)*.1,1.15,1);H1(105,90,-.15-sin(t*6)*.1,1.15,-1);for(let i=0;i<8;i++){const a=i/8*P2+t*.4;twinkle(cos(a)*235,sin(a)*190-20,30+18*sin(t*6+i*2),.95,'255,214,80')}}};
// ---- 背景
function bg(t,night){const im=night?S.night:S.day,z=1.06+.02*sin(t*.12),w=W*z,h=H*z;g.drawImage(im,-(w-W)/2+sin(t*.1)*30,-(h-H)*.5+cos(t*.13)*12,w,h);
 const l=g.createLinearGradient(0,H*.45,0,H);if(night){l.addColorStop(0,'rgba(34,30,92,0)');l.addColorStop(1,'rgba(34,30,92,.85)')}else{l.addColorStop(0,'rgba(255,214,236,0)');l.addColorStop(1,'rgba(255,196,226,.88)')}g.fillStyle=l;g.fillRect(0,0,W,H)}
function floats(t,kind,n=16){for(let i=0;i<n;i++){const k=(t*(.045+.03*rnd(i))+rnd(i+50))%1,x=rnd(i+20)*W+sin(t*.8+i)*40;if(kind=='bubble')bubble(x,H+80-k*(H+200),18+rnd(i+3)*46);else if(kind=='petal'){g.save();g.translate(x-k*160,-40+k*(H+90));g.rotate(t+i);g.fillStyle='rgba(255,170,206,.9)';g.beginPath();g.ellipse(0,0,15,9,.4,0,P2);g.fill();g.restore()}else if(kind=='color')star(x,H+60-k*(H+160),16+rnd(i)*16,[RED,BLU,YEL,PNK][i%4],t+i);else twinkle(rnd(i+20)*W,rnd(i+60)*H*.55,8+10*rnd(i),.35+.5*Math.abs(sin(t*1.3+i*2)),'255,246,200')}}
function rays(t,cx,cy,a,col='255,240,180'){g.save();g.translate(cx,cy);g.globalCompositeOperation='screen';for(let i=0;i<14;i++){g.save();g.rotate(i/14*P2+t*.05);const l=g.createLinearGradient(0,0,0,1500);l.addColorStop(0,`rgba(${col},${a})`);l.addColorStop(1,`rgba(${col},0)`);g.fillStyle=l;g.beginPath();g.moveTo(-14,0);g.lineTo(14,0);g.lineTo(150,1500);g.lineTo(-150,1500);g.fill();g.restore()}g.restore()}
// ---- キャラ（元絵の切り抜きを動かすだけ。形・色は変えない）
function sui(t,x,s,o={}){const[b,i]=beatK(t);let m=o.mouth??mouthAt(t),e=(o.closed||blink(t))?'c':'o';const hop=o.calm?sin(t*1.5)*5:Math.abs(sin(b*Math.PI))*-20,tilt=o.calm?sin(t*.8)*.006:sin(t*Math.PI/(b?1:1)*.9)*.014;const im=S[(o.night?'ny':'y')+e+m];g.save();g.translate(x,H+34);g.rotate(tilt);const q=o.calm?0:.012*cos(b*P2);g.scale(s*(1+q),s*(1-q));g.shadowColor='rgba(70,40,110,.35)';g.shadowBlur=26;g.shadowOffsetY=8;g.drawImage(im,-im.width*.45,-im.height+hop);g.restore()}
function bibi(t,x,y,s,o={}){const[b]=beatK(t+.06);const a=barkAge(t),j=a<.3?sin(a/.3*Math.PI):0;const im=S[(o.night?'nm':'m')+(o.closed||blink(t+1.7)?'c':'o')];const hop=o.calm?sin(t*1.7+1)*6:-Math.abs(sin(b*Math.PI))*34;g.save();g.translate(x,y+hop-j*46);g.rotate((o.calm?0:sin(t*5)*.03)-j*.06+(o.rot||0));g.scale(s*(1+j*.05),s*(1+j*.05));g.shadowColor='rgba(70,40,110,.35)';g.shadowBlur=22;g.shadowOffsetY=8;g.drawImage(im,-im.width/2,-im.height/2);g.restore()}
function cat(t,x,y,s){const[b]=beatK(t);g.save();g.translate(x,y);g.rotate(sin(t*4)*.03);g.scale(s,s*(1-.02*cos(b*P2)));g.shadowColor='rgba(70,40,110,.35)';g.shadowBlur=22;g.drawImage(S.cat,-S.cat.width/2,-S.cat.height);g.restore()}
// ---- 文字
function txt(s,x,y,px,fill,o={}){g.font=`${px}px M`;g.textAlign=o.al||'center';g.textBaseline='middle';g.lineJoin='round';if(o.sh!==0){g.save();g.shadowColor='rgba(60,30,90,.35)';g.shadowBlur=14;g.shadowOffsetY=6;g.strokeStyle=o.out||ink;g.lineWidth=px*.30;g.strokeText(s,x,y);g.restore()}g.strokeStyle='#fff';g.lineWidth=px*.15;if(o.in!==0)g.strokeText(s,x,y);g.fillStyle=fill;g.fillText(s,x,y)}
function sub(t,night){for(const s of TL.subs){if(t<s.a||t>=s.b||t<C.hello&&t>=C.title)continue;let px=104;g.font=`${px}px M`;let w=g.measureText(s.t).width;if(w>1640){px*=1640/w;w=1640}
 const k=back((t-s.a)/.22),y=H-112;g.save();g.globalAlpha=cl((t-s.a)/.1)*cl((s.b-t)/.1);g.translate(W/2,y);g.scale(.9+.1*k,.9+.1*k);
 if(s.who)txt(s.t,0,0,px,s.who=='neko'?'#1aa7a0':'#8a5a3c');
 else if(s.song){txt(s.t,0,0,px,'#fff',{in:0});const n=s.on.length;let i=last(s.on,t),f=0;if(i>=0){const nx=i+1<n?s.on[i+1]:s.b;f=(i+cl((t-s.on[i])/Math.min(.35,nx-s.on[i])))/n}
  g.save();g.beginPath();g.rect(-w/2-20,-px,w*f+20,px*2);g.clip();const l=g.createLinearGradient(-w/2,0,w/2,0);const cs=t<C.gend+.1?['#ffb52e','#ff8a3d']:EP==3?['#ffd86b','#ffb3d9']:['#ff5fa4','#ff9d2e'];l.addColorStop(0,cs[0]);l.addColorStop(1,cs[1]);g.fillStyle=l;g.fillText(s.t,0,0);g.restore()}
 else txt(s.t,0,0,px,night?'#6a62d8':'#ff4f93');g.restore()}}
function title(t){const a=t-C.title,out=1-ease((t-C.hello+.35)/.35);if(a<0||out<=0)return;const s=TL.title,cs=['#ff5fa4','#ff9d2e','#f2b200','#23b5a8','#2f8ff0','#8b5fe0'];const px=Math.min(170,1500/s.length);g.font=`${px}px M`;const ws=[...s].map(c=>g.measureText(c).width),tw=ws.reduce((x,y)=>x+y,0);let x=W/2-tw/2;[...s].forEach((c,i)=>{const k=back((a-i*.07)/.4);if(k>0&&c!=' '){g.save();g.globalAlpha=out*cl((a-i*.07)*8);g.translate(x+ws[i]/2,190+sin(t*4+i*.7)*9);g.scale(k,k);txt(c,0,0,px,cs[i%6]);g.restore()}x+=ws[i]})}
function card(t,k,name){if(k<=0)return;const age=since(name,t);g.save();g.translate(1385,440);const s=back(k);g.scale(s,s);g.save();g.shadowColor='rgba(80,40,110,.35)';g.shadowBlur=30;g.fillStyle='#fff';g.beginPath();g.arc(0,0,372,0,P2);g.fill();g.restore();g.beginPath();g.arc(0,0,346,0,P2);g.save();g.clip();const l=g.createLinearGradient(0,-340,0,340);l.addColorStop(0,'#bfeaff');l.addColorStop(1,'#fff0fa');g.fillStyle=l;g.fillRect(-350,-350,700,700);g.strokeStyle='rgba(255,255,255,.65)';g.lineWidth=5;for(let i=-3;i<4;i++){g.beginPath();g.moveTo(i*110,-350);g.lineTo(i*110,350);g.moveTo(-350,i*110);g.lineTo(350,i*110);g.stroke()}
 const p=1+.12*(1-cl(age/.25));g.scale(p,p);STEP[name](t);g.restore();const n=Object.keys(STEP).indexOf(name)+1;g.fillStyle=['#ff5fa4','#ff9d2e','#23b5a8','#2f8ff0'][n%4];g.beginPath();g.arc(-265,-265,68,0,P2);g.fill();g.strokeStyle='#fff';g.lineWidth=10;g.stroke();g.fillStyle='#fff';g.font='72px M';g.textAlign='center';g.textBaseline='middle';g.fillText(n,-265,-262);g.restore()}
const curStep=(t,re)=>{let r=null;for(const n in C)if(re.test(n)&&C[n]<=t&&(!r||C[n]>C[r]))r=n;return r};
// ---- 場面
function opening(t){const p=t/C.gend,big=ease((t-C.g2)/3),n=EP==3;bg(t,n);
 g.save();g.globalAlpha=.30-.22*big;const d=g.createLinearGradient(0,0,0,H);d.addColorStop(0,n?'#2a2470':'#5a4bb8');d.addColorStop(1,'rgba(255,170,210,.5)');g.fillStyle=d;g.fillRect(0,0,W,H);g.restore();
 rays(t,W*.5,-120,.20+.24*big+.03*sin(t*2));
 const l=g.createRadialGradient(W/2,420,60,W/2,420,900);l.addColorStop(0,`rgba(255,238,170,${.45+.3*big})`);l.addColorStop(1,'rgba(255,238,170,0)');g.fillStyle=l;g.fillRect(0,0,W,H);
 for(let i=0;i<46;i++){const k=(t*(.05+.05*rnd(i))+rnd(i+9))%1,a=sin(k*Math.PI)*(.4+.6*big);twinkle(rnd(i+30)*W+sin(t+i)*30,H-k*H,6+rnd(i+2)*18,a,'255,236,160')}
 const z=mix(.90,1.06,ease(p))+.012*sin(t*1.1);const long=t>C.g3+1.12*3+.56*2&&t<C.gend-.3||t>C.g1+3.9&&t<C.g1+6;
 if(t>C.g2-.3){const k=back((t-C.g2+.3)/.6);bibi(t,mix(W+400,1560,k),800,.98,{calm:1})}
 sui(t,mix(960,880,ease((t-C.g2)/1.2)),z,{calm:1,closed:long});
 if(big>0){floats(t,'petal',Math.round(26*big));for(let i=0;i<5;i++)star(140+i*410,110+sin(t*1.5+i)*22,30*big,[YEL,PNK,'#8fe0d8',YEL,PNK][i],sin(t+i)*.3)}
 const f=t-(C.gend-.56*5);if(f>0&&f<2.6)for(let i=0;i<40;i++){const a=rnd(i)*P2,r=(1-Math.exp(-f*2.2))*(300+700*rnd(i+3))+300;star(W/2+cos(a)*r,460+sin(a)*r*.7+f*f*50,14+rnd(i+8)*18,[YEL,PNK,'#7fd8ff','#fff'][i%4],f*3+i)}
 if(t<6.2){g.save();g.globalAlpha=cl((t-.5)/.8)*cl((6-t)/.8);txt('すいと びびの あかりやさん',W/2,82,88,'#ff5fa4');txt('♪ アメイジング・グレイス',W/2,176,44,'#ff9d2e');g.restore()}
 if(t<1){g.fillStyle=`rgba(255,250,235,${1-ease(t)})`;g.fillRect(0,0,W,H)}}
function ending(t){const a=t-secStart('end'),n=EP==3;bg(t,n);if(!n)rays(t,W/2,300,.22);floats(t,n?'tw':EP==1?'bubble':'color',n?30:14)}
const slide=(a,d=.5)=>back(a/d);
function ep1(t,sec){bg(t);if(sec=='song'||t<C.cho1){floats(t,'bubble',18);const n=curStep(t,/^v\d\d$/),on=n&&t-C[n]<4;const ks=['v10','v20','v30'];let k=0;for(const q of[['v10','cho2'],['v30','cho3']])k=Math.max(k,Math.min(ease((t-C[q[0]]+.25)/.4),1-ease((t-C[q[1]]+.1)/.3)));
  sui(t,mix(840,560,k),mix(1,.92,k));bibi(t,mix(1500,1700,k),mix(740,860,k),mix(1.05,.62,k));if(on&&k>0)card(t,k,n);
  if(k<.5&&t>C.cho1)for(let i=0;i<4;i++)bubble(230+i*480+sin(t+i)*40,150+cos(t*1.3+i)*36,52+8*sin(t*2+i),1)}
 else if(sec=='story'){const mud=t>C.mud&&t<C.rinse+1.3,cold=t>C.cold&&t<C.bub;floats(t,t>C.bub?'bubble':'petal',14);sui(t,600,.96,{calm:1});const mx=1400,my=560;bibi(t,mx,my,1.2,{calm:t<C.clean});
  if(mud){const f=1-cl((t-C.rinse-.4)/.9);g.save();g.globalAlpha=f*.92;g.fillStyle='#b07c46';const hy=sin(t*1.7+1)*6;for(const[a,b,r]of[[-245,10,36],[-205,40,22],[-58,215,34],[-20,190,22],[52,305,34],[215,300,38],[180,270,22],[60,120,20]]){g.beginPath();for(let i=0;i<9;i++){const an=i/9*P2,q=r*(.8+.35*rnd(i+r));g.lineTo(mx+a+cos(an)*q,my+b+hy+sin(an)*q*.8)}g.fill()}g.restore()}
  if(cold)for(let i=0;i<5;i++){const x=1080+i*150,y=130+sin(t*2+i)*18;g.fillStyle='#7cc8ff';g.beginPath();g.moveTo(x,y-46);g.bezierCurveTo(x+52,y+14,x+30,y+48,x,y+48);g.bezierCurveTo(x-30,y+48,x-52,y+14,x,y-46);g.fill();g.save();g.translate(x,y+14);fc(g,24);g.restore()}
  if(t>C.bub&&t<C.rinse+1){const k=ease((t-C.bub)/.8);for(let i=0;i<6;i++)bubble(1010+i*150+sin(t*1.6+i)*24,mix(-100,150+(i%2)*90,k),58,1)}
  if(t>C.rub&&t<C.rinse+1.2){const f=1-cl((t-C.rinse-.4)/.8);g.save();g.globalAlpha=f;for(const[a,b,r]of[[-240,15,58],[-55,210,56],[50,300,50],[210,295,56],[80,120,40]])foam(mx+a+sin(t*13)*12,my+b,r,a,t);g.restore()}
  if(t>C.rinse+.2&&t<C.clean){for(const x of[-240,215])water(mx+x,40,my+(x<0?20:270),24,t+x)}
  if(t>C.clean)for(let i=0;i<9;i++){const a=i/9*P2+t*.5;twinkle(mx+cos(a)*400,my+sin(a)*320-20,34+20*sin(t*6+i),.95,'255,224,90')}}
 else{sui(t,800,1.02);bibi(t,1470,730,1.15);if(t>C.done&&t<C.feel)for(let i=0;i<30;i++){const f=t-C.done,a=rnd(i)*P2,r=f*(300+400*rnd(i+4));star(W/2+cos(a)*r,420+sin(a)*r*.7+f*f*140,18,[YEL,PNK,'#7fd8ff'][i%3],f*4)}}}
const CS=['red','blue','yellow','pink'];
function tint(c,k){g.save();g.globalAlpha=.62*k;g.fillStyle=SOFT[c];g.fillRect(0,0,W,H);g.restore()}
function ep2(t,sec){bg(t);if(sec=='song'||t<C.cho1){let v=null;for(const c of CS)if(t>=C['v_'+c]&&t<C['v_'+c]+8)v=c;
  if(v){const a=t-C['v_'+v];tint(v,ease(a/.4));for(let i=0;i<12;i++){const k=(t*.09+rnd(i))%1;g.save();g.globalAlpha=.5;obj(v,rnd(i+7)*W,-60+k*(H+120),34,t+i);g.restore()}
   sui(t,560,.94);const s=slide(a),m=a>4?ease((a-4)/.4):0;let x=1380,y=430,r=0,o=1;
   if(v=='red'){x+=sin((a-4)*2.2)*200*m;r=sin((a-4)*2.2)*1.6*m}if(v=='blue'){o=mix(.8,1.15,m);r=sin(t*2)*.12}if(v=='yellow'){r=sin(t*2.5)*.2;if(m)for(let i=0;i<8;i++){const q=i/8*P2+t*.7;twinkle(x+cos(q)*370,y+sin(q)*320,44+20*sin(t*7+i),m,'255,255,255')}}if(v=='pink'){y+=sin(t*2.4)*50*m;r=t*.5*m}
   obj(v,x,y,245,r,s*o*(1+.05*sin(beatK(t)[0]*Math.PI)));bibi(t,1680,850,.62)}
  else{floats(t,'color',18);sui(t,820,1);bibi(t,1500,760,1.02);const ci=curStep(t,/^cho\d$/);if(ci){const a=t-C[ci];if(a<16){const w=[0,1,2,4,8,9,10,12];CS.forEach((c,i)=>{const hit=[w[i],w[i+4]].reduce((r,q)=>{const d=a-q;return d>=0&&d<1?Math.max(r,1-d):r},0);if(a>w[i])obj(c,190+i*(i>1?513:0)+(i==1?300:0)+0,i==1?170:170,82,sin(t*2+i)*.15,slide(a-w[i],.35)*(1+.35*hit))})}}}}
 else if(sec=='story'){let q=null;for(const c of CS)if(t>=C['q_'+c])q=c;if(t>=C.cat)q=null;if(q)tint(q,.0);floats(t,'color',10);sui(t,t>C.cat?500:560,.94,{calm:1});
  if(q){const a=t-C['q_'+q],w=t-C['w_'+q],an=t-C['a_'+q],ok=an>0;if(ok)tint(q,ease(an/.3)*.0);
   g.save();g.translate(1390,420);const s=slide(a);g.scale(s,s);g.shadowColor='rgba(80,40,110,.3)';g.shadowBlur=28;g.fillStyle='#fff';g.beginPath();g.arc(0,0,350,0,P2);g.fill();g.shadowBlur=0;g.fillStyle=ok?SOFT[q]:'#eef6ff';g.beginPath();g.arc(0,0,322,0,P2);g.fill();g.restore();
   obj(q,1390,ok?370:410,ok?165:205,sin(t*2.5)*.1,s*(ok?1+.15*(1-cl(an/.4)):1));
   if(w>0&&!ok)for(let i=0;i<3;i++){const k=back((w-i*.8)/.3);if(k>0)star(1290+i*100,700,34*k,'#ff9d2e')}
   if(!ok){const k=back((a-.3)/.4);if(k>0){g.save();g.translate(1710,170);g.scale(k,k);g.rotate(sin(t*4)*.12);txt('？',0,0,190,'#8b5fe0');g.restore()}}
   if(ok){g.save();const k=back(an/.35);g.translate(1390,640);g.scale(k,k);txt({red:'あか',blue:'あお',yellow:'きいろ',pink:'ピンク'}[q],0,0,150,COL[q]);g.restore();for(let i=0;i<16;i++){const d=an*620,z=rnd(i)*P2;if(an<1)star(1390+cos(z)*d,420+sin(z)*d,20*(1-an),YEL,an*5)}}
   bibi(t,1760,890,.55)}
  else if(t>C.cat){const k=back((t-C.cat)/.6);cat(t,1380,mix(H+700,1000,k),1.12);bibi(t,1760,850,.6);if(t>C.all)for(let i=0;i<10;i++){const a=i/10*P2+t*.6;star(1380+cos(a)*470,560+sin(a)*430,26,[RED,BLU,YEL,PNK][i%4],t*2)}}
  else{bibi(t,1480,740,1.05);CS.forEach((c,i)=>obj(c,300+i*440,150,76,sin(t*2+i)*.2,slide(t-C.quiz-i*.12,.4)))}}
 else{const lk=t>C.like&&t<C.bye;sui(t,820,1);bibi(t,1480,760,1.0);cat(t,190,1010,.62);CS.forEach((c,i)=>obj(c,lk?300+i*440:260+i*467,lk?165:150,lk?100:76,sin(t*2+i)*.2,1+(lk?.12*Math.max(0,sin(t*4-i*1.2)):0)))}}
function ep3(t,sec){bg(t,1);floats(t,'tw',34);const sl=t>C.sleepy+1.5,late=t>C.last-1;
 // 街のあかり: お話が始まると1つずつ消える
 for(let i=0;i<16;i++){const off=C.lights+.6+i*.42,k=1-cl((t-off)/.7);if(k>0){const x=60+rnd(i+70)*1160,y=600+rnd(i+90)*230;const l=g.createRadialGradient(x,y,2,x,y,46);l.addColorStop(0,`rgba(255,226,140,${.95*k})`);l.addColorStop(.25,`rgba(255,196,96,${.6*k})`);l.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=l;g.fillRect(x-46,y-46,92,92)}}
 if(sec=='song'){for(let i=0;i<6;i++){const a=t-C.ver1-4-i*5;const k=ease(a/1.2);if(k>0){g.save();g.globalAlpha=k*.9;star(130+i*190+(i>3?10:0),110+(i%2)*70+sin(t+i)*8,20+4*sin(t*2+i),'#ffe9a0',.1*sin(t+i));g.restore()}}}
 const ys=sec=='end'||late;const slow=sec=='song'&&(t%17>14.5);sui(t,sec=='story'?600:720,sec=='story'?.94:.96,{calm:1,night:1,closed:ys&&t<C.feel||slow||t>C.bye+1.2||sl&&t<C.sleepy+4});
 const lone=sec=='story'&&t>C.lonely-.2;const mx=sec=='story'?mix(1440,1290,ease((t-C.here)/2)):1400;bibi(t,mx,720,1.12,{calm:1,night:1,closed:sl||ys,rot:sl?.05*ease((t-C.sleepy-1.5)/2):0});
 if(sec=='story'||sec=='end')for(let i=0;i<3;i++){const a=t-C['th'+i]-.3;if(a>0){const k=back(a/.7),up=ease((a-1)/1.5),tx=300+i*250,ty=150+(i==1?-40:20);const h=t>C.three&&t<C.sleepy?.18*sin((t-C.three)*4-i):0;const x=tx,y=mix(-120,ty,ease(a/1.4));const l=g.createRadialGradient(x,y,10,x,y,170);l.addColorStop(0,'rgba(255,232,140,.55)');l.addColorStop(1,'rgba(255,232,140,0)');g.fillStyle=l;g.fillRect(x-170,y-170,340,340);star(x,y,62*k*(1+h),YEL,sin(t+i)*.1,1)}}
 if(sl)for(let i=0;i<3;i++){const k=((t*.28+i/3)%1);g.save();g.globalAlpha=sin(k*Math.PI)*.9;txt('z',mx+190+k*130+sin(k*6)*20,500-k*230,50+k*50,'#8f86f0');g.restore()}
 const dk=.28*ease((t-C.last)/8)+.3*ease((t-C.bye-2)/3);if(dk>0){g.fillStyle=`rgba(16,14,56,${dk})`;g.fillRect(0,0,W,H)}}
// カメラ: 顔や表情に寄る [倍率, 中心x, 中心y]
function cam(t,sec){const w=(a,b,z,x,y,d=.45)=>{const k=Math.min(ease((t-a)/d),1-ease((t-b)/d));return k>0?[1+(z-1)*k,x,y]:null};
 if(t<C.gend)return w(C.g1,C.g2-.4,1.38,1040,470,1.4)||w(C.g3-.2,C.g3+3.6,1.3,980,440,1.2);
 const kuu=TL.bark.find(b=>b[1]=='kuu'&&t>b[0]-.3&&t<b[0]+1.7);
 if(EP==1){for(const c of['cho1','cho2','cho3']){const r=w(C[c]+4,C[c]+7.7,1.32,960,420)||w(C[c]+8,C[c]+11.7,1.3,1420,480);if(r)return r}if(kuu&&sec=='story')return w(kuu[0]-.2,kuu[0]+1.3,1.3,1400,520,.35)}
 if(EP==3){for(const c of['ver1','ver2']){const r=w(C[c]+17.3,C[c]+25.6,1.28,900,440,1.8);if(r)return r}if(kuu&&sec=='story')return w(kuu[0]-.3,kuu[0]+1.6,1.22,1400,620,.6)}
 return w(C.feel,C.bye-.3,1.22,1000,470,.8)}
function frame(t){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';const sec=secAt(t);const cm=cam(t,sec);if(cm){const[z,x,y]=cm,ox=cl(x-W/2/z,0,W-W/z),oy=cl(y-H/2/z,0,H-H/z);g.setTransform(z,0,0,z,-ox*z,-oy*z)}
 if(t<C.gend+.5)opening(t);else{if(sec=='end')ending(t);[0,ep1,ep2,ep3][EP](t,sec=='open'?'song0':sec);if(sec!='end'&&t<C.gend+1.1){g.fillStyle=`rgba(${EP==3?'30,28,86':'255,255,255'},${cl(1-(t-C.gend-.5)/.6)})`;g.fillRect(0,0,W,H)}if(t<C.hello)title(t)}
 g.setTransform(1,0,0,1,0,0);
 if(t>C.gend&&t<C.gend+.5){g.fillStyle=`rgba(${EP==3?'30,28,86':'255,255,255'},${(t-C.gend)/.5})`;g.fillRect(0,0,W,H)}
 sub(t,EP==3&&t>C.gend);
 if(t>TL.end-2.6){g.save();g.globalAlpha=cl((t-TL.end+2.6)*3)*.95;g.font='24px M';g.textAlign='right';g.textBaseline='top';g.lineJoin='round';const s='うた・こえ：HTS Voice "Mei" © Nagoya Institute of Technology（CC BY 3.0）';g.strokeStyle='rgba(40,30,80,.8)';g.lineWidth=7;g.strokeText(s,W-30,24);g.fillStyle='#fff';g.fillText(s,W-30,24);g.restore()}
 const f=cl((t-TL.end+1)/.95);if(f>0){g.fillStyle=EP==3?`rgba(12,10,44,${f})`:`rgba(255,255,255,${f})`;g.fillRect(0,0,W,H)}}
const FRAME=EP>=4?await (await import('./tale.mjs')).default({g,cv,TL,C,AS:AS+'/tale',W,H,EP,fc,createCanvas,loadImage,cl,mix,ease,back,rnd,last,star,twinkle,bubble,foam,shine,STEP,water,floats,rays}):frame;
if(MODE=='still'){const ts=R[0].split(',').map(Number),n=ts.length,co=+(R[1]||3),w=n==1?W:640,h=w*9/16,c=createCanvas(w*Math.min(co,n),h*Math.ceil(n/co)),q=c.getContext('2d');q.imageSmoothingQuality='high';ts.forEach((t,i)=>{FRAME(t);q.drawImage(cv,(i%co)*w,Math.floor(i/co)*h,w,h)});fs.writeFileSync(OUT,OUT.endsWith('png')?c.toBuffer('image/png'):c.toBuffer('image/jpeg',90))}
else{const[a,b]=R.map(Number);const ff=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-r',FPS,'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-threads','1','-preset','veryfast','-crf','20','-g','48','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',OUT],{stdio:['pipe','inherit','inherit']});
 for(let f=a;f<b;f++){FRAME(f/FPS);if(!ff.stdin.write(Buffer.from(cv.data())))await once(ff.stdin,'drain')}ff.stdin.end();await once(ff,'close')}
