// 第1〜6話のサムネイル。使い方: node thumb.mjs 素材フォルダ(tale) フォント 出力フォルダ
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';import fs from 'fs';
const [A,F,O]=process.argv.slice(2);GlobalFonts.registerFromPath(F,'M');
const W=1280,H=720,P2=Math.PI*2,cache={};let c,g;
const im=async(n,e='png')=>cache[n]??=await loadImage(`${A}/${n}.${e}`);
const bg=async(n,x,y,w,tint)=>{g.drawImage(await im(n,'jpg'),x,y,w,w*9/16,0,0,W,H);if(tint){g.fillStyle=tint;g.fillRect(0,0,W,H)}};
const put=async(L,x,y,h,flip)=>{g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.shadowColor='rgba(255,255,255,.95)';g.shadowBlur=16;for(const n of L){const i=await im(n),w=i.width*h/i.height;g.drawImage(i,-w/2,-h,w,h)}g.restore()};
const T=(s,x,y,p,f)=>{g.font=`${p}px M`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#3a1f7a';g.lineWidth=p*.36;g.strokeText(s,x,y);g.strokeStyle='#fff';g.lineWidth=p*.17;g.strokeText(s,x,y);g.fillStyle=f;g.fillText(s,x,y);const w=g.measureText(s).width+p*.36;if(x-w/2<20||x+w/2>1260)console.log('文字が端に近い',s,Math.round(x-w/2),Math.round(x+w/2))};
const glow=(x,y,r,a=.85)=>{const l=g.createRadialGradient(x,y,r*.18,x,y,r);l.addColorStop(0,`rgba(255,236,150,${a})`);l.addColorStop(1,'rgba(255,236,150,0)');g.fillStyle=l;g.fillRect(0,0,W,H)};
const el=(x,y,a,b,f)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,0,0,P2);g.fill()};
const face=(x,y,s,m='smile')=>{for(const k of[-1,1]){el(x+k*58*s,y,14*s,21*s,'#4a3560');el(x+k*98*s,y+35*s,24*s,15*s,'rgba(255,110,140,.55)')}
 if(m==='o')el(x,y+50*s,15*s,20*s,'#4a3560');else{g.strokeStyle='#4a3560';g.lineWidth=9*s;g.lineCap='round';g.beginPath();if(m==='sad')g.arc(x,y+75*s,28*s,Math.PI*1.15,Math.PI*1.85);else g.arc(x,y+28*s,28*s,.2*Math.PI,.8*Math.PI);g.stroke()}};
const star=(x,y,r,f,rot=0)=>{g.save();g.translate(x,y);g.rotate(rot);g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.52:r;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.closePath();g.lineJoin='round';g.strokeStyle='#fff';g.lineWidth=r*.34;g.stroke();g.strokeStyle=f;g.lineWidth=r*.16;g.stroke();g.fillStyle=f;g.fill();g.restore()};
const cloud=(x,y,s,f='#fff',u='#d6eafa')=>{for(const[d,k]of[[14,u],[0,f]]){g.fillStyle=k;g.beginPath();for(const[a,b,r]of[[-80,10,46],[-30,-28,58],[38,-22,52],[86,14,42],[0,22,52]]){g.moveTo(x+a*s+r*s,y+(b+d)*s);g.arc(x+a*s,y+(b+d)*s,r*s,0,P2)}g.fill()}};
const sky=()=>{const l=g.createLinearGradient(0,0,0,H);l.addColorStop(0,'#3fa9f5');l.addColorStop(1,'#e6f7ff');g.fillStyle=l;g.fillRect(0,0,W,H)};
const hill=()=>{el(300,900,900,320,'#b5eb9a');el(1000,930,900,330,'#7fd47a')};
const rays=(x,y)=>{g.fillStyle='rgba(255,255,255,.22)';for(let i=0;i<16;i++){const a=i*P2/16;g.beginPath();g.moveTo(x,y);g.lineTo(x+1500*Math.cos(a),y+1500*Math.sin(a));g.lineTo(x+1500*Math.cos(a+.2),y+1500*Math.sin(a+.2));g.fill()}};
const drop=(x,y,r,m)=>{const l=g.createLinearGradient(0,y-r*2,0,y+r);l.addColorStop(0,'#a9e4ff');l.addColorStop(1,'#2f8fe8');g.beginPath();g.moveTo(x,y-r*2.1);g.bezierCurveTo(x+r*.25,y-r*1.35,x+r,y-r*.7,x+r,y);g.arc(x,y,r,0,Math.PI);g.bezierCurveTo(x-r,y-r*.7,x-r*.25,y-r*1.35,x,y-r*2.1);g.closePath();g.lineJoin='round';g.strokeStyle='#fff';g.lineWidth=r*.14;g.stroke();g.fillStyle=l;g.fill();el(x-r*.45,y-r*.5,r*.13,r*.26,'rgba(255,255,255,.8)');if(m)face(x,y-r*.05,r/150,m)};
const blob=(x,y,r,f,m='smile')=>{g.save();g.translate(x,y);g.beginPath();for(let i=0;i<=40;i++){const a=i*P2/40,q=r*(1+.05*Math.sin(3*a+x));g.lineTo(q*Math.cos(a),q*Math.sin(a))}g.closePath();g.strokeStyle='#fff';g.lineWidth=r*.18;g.stroke();g.fillStyle=f;g.fill();g.restore();el(x-r*.45,y-r*.5,r*.18,r*.1,'rgba(255,255,255,.7)');face(x,y-r*.05,r/150,m)};
const pole=(x1,y1,x2,y2,w,f='#e0a35c')=>{g.lineCap='round';for(const[k,s]of[[w+10,'#8a5426'],[w,f]]){g.strokeStyle=s;g.lineWidth=k;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}};
const pic={
 '04-otetsudai':async()=>{await bg('lit',250,120,1500);g.fillStyle='rgba(255,170,60,.12)';g.fillRect(0,0,W,H);glow(560,330,480,.75);
  await put(['kim_oh'],205,1130,1010);await put(['sui_hand','sui_oh'],1040,1150,1090);await put(['bibi_oo','bibi_tail'],620,600,370);
  star(415,300,52,'#ff5a6e',-.2);star(590,190,52,'#3f94f0');star(760,300,52,'#ffc928',.2);T('おてつだいの',430,78,100,'#ff4f93');T('あかり',620,625,150,'#ff8a1e')},
 '05-otsukisama':async()=>{await bg('dusk',1000,90,760,'rgba(30,16,80,.30)');const mx=600,my=335,r=205;glow(mx,my,430);
  const mc=createCanvas(W,H),q=mc.getContext('2d'),l=q.createLinearGradient(0,my-r,0,my+r);l.addColorStop(0,'#fff3a6');l.addColorStop(1,'#ffd043');q.fillStyle=l;q.beginPath();q.arc(mx,my,r,0,P2);q.fill();q.globalCompositeOperation='destination-out';for(const[a,b,k]of[[.95,-.45,.36],[1.02,.1,.32],[.68,-.86,.28]]){q.beginPath();q.arc(mx+a*r,my+b*r,k*r,0,P2);q.fill()}g.drawImage(mc,0,0);face(mx-30,my-5,1,'o');
  await put(['cat_hand','cat_tail','cat_oo'],205,735,500);await put(['sui_hand','sui_ou'],1040,1150,1090);T('おつきさま',400,78,112,'#ff4f93');T('たべたの だあれ？',590,640,108,'#ff8a1e')},
 '06-niji':async()=>{sky();cloud(110,250,1);hill();const B=['#ff4d5e',0,'#ffd42e',0,'#3f94f0',0];B.forEach((f,i)=>{const R=590-i*46;g.beginPath();g.arc(560,760,R,Math.PI,P2);g.lineCap='butt';if(f){g.setLineDash([]);g.strokeStyle=f;g.lineWidth=46}else{g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=46;g.stroke();g.setLineDash([22,16]);g.strokeStyle='#fff';g.lineWidth=6}g.stroke()});g.setLineDash([]);
  await put(['sui_hand','sui_ou'],1050,1150,1090);await put(['bibi_oo','bibi_tail'],160,725,330);blob(385,480,74,'#ff9a2e','o');blob(560,410,74,'#46cf6b','o');blob(735,480,74,'#9b5de5','o');T('きえた',250,82,122,'#ff4f93');T('にじの いろ',570,632,126,'#ff8a1e')},
 '07-kage':async()=>{const l=g.createRadialGradient(620,330,60,620,330,800);l.addColorStop(0,'#fff0c0');l.addColorStop(1,'#e08f4f');g.fillStyle=l;g.fillRect(0,0,W,H);g.fillStyle='rgba(255,255,255,.12)';for(let x=0;x<W;x+=160)g.fillRect(x,0,80,H);g.fillStyle='#8d5236';g.fillRect(0,640,W,80);
  const sh=createCanvas(520,730),q=sh.getContext('2d');for(const n of['bibi_oo','bibi_tail'])q.drawImage(await im(n),0,0);q.globalCompositeOperation='source-in';q.fillStyle='#5b3f78';q.fillRect(0,0,520,730);g.save();g.globalAlpha=.86;g.filter='blur(3px)';g.drawImage(sh,335,20,470,660);g.restore();
  for(const x of[525,625]){el(x,250,30,36,'#fff');el(x+4,256,14,18,'#3a1f7a')}
  await put(['mir_ou'],160,1130,1010);await put(['sui_hand','sui_ou'],1050,1150,1090);T('おおきな かげ',430,78,100,'#ff4f93');T('だれじゃろう？',600,632,118,'#ff8a1e')},
 '08-shizuku':async()=>{sky();rays(560,360);cloud(240,265,1.25);cloud(800,190,.8);hill();for(const[x,y,r]of[[330,440,26],[770,400,26],[820,520,20],[300,530,18]])drop(x,y,r);
  drop(555,425,142,'smile');await put(['sui_hand','sui_oh'],1050,1150,1090);await put(['bibi_oo','bibi_tail'],150,725,330);T('しずくちゃんの',455,78,100,'#ff4f93');T('だいぼうけん',580,632,128,'#ff8a1e')},
 '09-ouchi':async()=>{sky();cloud(110,240,1);cloud(800,150,.8);hill();g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=9;g.lineCap='round';for(const[x,y]of[[20,340],[60,420],[10,500]]){g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+90,y-34,x+150,y+30,x+250,y-8);g.stroke()}
  const k=70,x1=330,x2=690,y1=330,y2=640;g.fillStyle='#fff3d4';g.beginPath();g.moveTo(x1,y2);g.lineTo(x2,y2);g.lineTo(x2+k,y1);g.lineTo(x1+k,y1);g.fill();
  pole(x1,y2,x2,y2,26);pole(x1,y2,x1+k,y1,26);pole(x2,y2,x2+k,y1,26);pole(x1+k,y1,x2+k,y1,26);g.beginPath();g.moveTo(x1+k-60,y1);g.lineTo(x2+k+60,y1);g.lineTo((x1+x2)/2+k+45,150);g.closePath();g.fillStyle='#f0506e';g.strokeStyle='#8c2342';g.lineWidth=12;g.lineJoin='round';g.fill();g.stroke();face((x1+x2)/2+k+10,430,.95,'o');
  await put(['bibirun_oo'],170,730,330);await put(['sui_hand','sui_ou'],1050,1150,1090);T('びびの おうち',430,78,104,'#ff4f93');T('たおれちゃう！？',590,632,108,'#ff8a1e')},
 '10-oto':async()=>{const l=g.createLinearGradient(0,0,0,H);l.addColorStop(0,'#ff8fbe');l.addColorStop(1,'#fff0c4');g.fillStyle=l;g.fillRect(0,0,W,H);rays(480,360);
  const cup=(x,y,h,lv,f,m)=>{const w=h*.62,P=()=>{g.beginPath();g.moveTo(x-w/2,y-h);g.lineTo(x-w*.4,y);g.lineTo(x+w*.4,y);g.lineTo(x+w/2,y-h);g.closePath()};g.lineJoin='round';P();g.strokeStyle='#3a7bc8';g.lineWidth=22;g.stroke();P();g.fillStyle='#eefaff';g.fill();g.save();P();g.clip();g.fillStyle=f;g.fillRect(x-w,y-h*lv,w*2,h*lv);g.restore();P();g.strokeStyle='#fff';g.lineWidth=12;g.stroke();face(x,y-h*.52,h/480,m)};
  const wv=(x,y,n,d,lw,f)=>{g.strokeStyle=f;g.lineWidth=lw;g.lineCap='round';for(let i=0;i<n;i++)for(const k of[0,Math.PI]){g.beginPath();g.arc(x,y,112+i*d,k-.5,k+.5);g.stroke()}};
  wv(330,400,2,40,17,'#3f7fe6');wv(690,400,4,19,8,'#ff4f93');cup(330,545,310,.80,'#5aa8f5','o');cup(690,545,310,.22,'#ff9fc4','smile');
  await put(['sui_hand','sui_ou'],1050,1150,1090);await put(['bibi_oo','bibi_tail'],140,725,300);T('どっちが',400,78,112,'#ff4f93');T('たかい おと？',590,640,116,'#ff8a1e')},
};
for(const n in pic){c=createCanvas(W,H);g=c.getContext('2d');g.imageSmoothingQuality='high';await pic[n]();fs.writeFileSync(`${O}/${n}.jpg`,c.toBuffer('image/jpeg',92))}
