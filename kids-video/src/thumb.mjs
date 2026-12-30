// サムネイル。使い方: node thumb.mjs 素材フォルダ(tale) フォント 出力.jpg（第2話）
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';import fs from 'fs';
const [A,F,O]=process.argv.slice(2);GlobalFonts.registerFromPath(F,'M');const c=createCanvas(1280,720),g=c.getContext('2d');g.imageSmoothingQuality='high';
const im=async n=>loadImage(`${A}/${n}.png`);g.drawImage(await loadImage(`${A}/dusk.jpg`),1000,90,760,427.5,0,0,1280,720);
g.fillStyle='rgba(30,16,80,.30)';g.fillRect(0,0,1280,720);
const mx=600,my=335,r=205;let l=g.createRadialGradient(mx,my,80,mx,my,430);l.addColorStop(0,'rgba(255,236,150,.85)');l.addColorStop(1,'rgba(255,236,150,0)');g.fillStyle=l;g.fillRect(0,0,1280,720);
const mc=createCanvas(1280,720),q=mc.getContext('2d');l=q.createLinearGradient(0,my-r,0,my+r);l.addColorStop(0,'#fff3a6');l.addColorStop(1,'#ffd043');q.fillStyle=l;q.beginPath();q.arc(mx,my,r,0,7);q.fill();q.globalCompositeOperation='destination-out';for(const[a,b,k]of[[.95,-.45,.36],[1.02,.1,.32],[.68,-.86,.28]]){q.beginPath();q.arc(mx+a*r,my+b*r,k*r,0,7);q.fill()}g.drawImage(mc,0,0);
g.fillStyle='#4a3560';for(const s of[-1,1]){g.beginPath();g.ellipse(mx-30+s*58,my-5,14,21,0,0,7);g.fill();g.fillStyle='rgba(255,110,140,.55)';g.beginPath();g.ellipse(mx-30+s*98,my+30,24,15,0,0,7);g.fill();g.fillStyle='#4a3560'}g.beginPath();g.ellipse(mx-30,my+45,15,20,0,0,7);g.fill();
const put=async(L,x,y,h)=>{g.save();g.shadowColor='rgba(255,255,255,.95)';g.shadowBlur=16;for(const n of L){const i=await im(n),w=i.width*h/i.height;g.drawImage(i,x-w/2,y-h,w,h)}g.restore()};
await put(['cat_hand','cat_tail','cat_oo'],205,735,500);await put(['sui_hand','sui_ou'],1040,1150,1090);
const T=(s,x,y,p,f)=>{g.font=`${p}px M`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#3a1f7a';g.lineWidth=p*.36;g.strokeText(s,x,y);g.strokeStyle='#fff';g.lineWidth=p*.17;g.strokeText(s,x,y);g.fillStyle=f;g.fillText(s,x,y)};
T('おつきさま',400,78,112,'#ff4f93');T('たべたの だあれ？',590,640,108,'#ff8a1e');
fs.writeFileSync(O,c.toBuffer('image/jpeg',92));
