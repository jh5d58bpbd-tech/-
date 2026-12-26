import {MeshoptSimplifier as S,MeshoptEncoder as E} from '../mo/node_modules/meshoptimizer/index.js'; import fs from 'fs'; import zlib from 'zlib'
await S.ready; await E.ready; const D='/tmp/claude-0/s/068880560709/scratchpad/y3/',j=JSON.parse(fs.readFileSync(D+'k.json')),b=fs.readFileSync(D+'k.bin'),n=j.nv,st=j.st; const f=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+n*st*4)); let I=new Uint32Array(b.buffer.slice(b.byteOffset+n*st*4,b.byteOffset+n*st*4+j.ni*4))
const pos=new Float32Array(n*3),at=new Float32Array(n*7); for(let i=0;i<n;i++){ const o=i*st; pos.set(f.subarray(o,o+3),i*3); at.set([f[o+3],f[o+4],f[o+5],f[o+6],f[o+7],f[o+10]*(f[o+9]==f[o+8]?0:1),f[o+12]*3],i*7) }
const lods=[I]; let err=[0]; for(const [t,fl] of [[30000,['Prune']],[10000,process.env.PM?['Permissive','Prune']:['Prune']]]){ const [r,e]=S.simplifyWithAttributes(I,pos,3,at,7,[.06,.06,.06,1.2,1.2,.05,.1],null,t*3,1,fl); lods.push(r); err.push(+(e*1.72).toFixed(4)) }
const [remap,uniq]=E.reorderMesh(lods[0].slice(),true,true); 
// 近景の順番に点を並べ、残りの段も同じ点を指す
const L=lods.map((x,i)=>{const c=x.slice(); if(i){ const [r2]=E.reorderMesh(c,true,true); const inv=new Uint32Array(n).fill(0xffffffff); r2.forEach((v,k)=>{ if(v!==0xffffffff) inv[v]=k }); return c.map(v=>remap[inv[v]]) } return null}); { const c=lods[0].slice(); E.reorderMesh(c,true,true); L[0]=c }
let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9]; for(let i=0;i<n;i++) for(let k=0;k<3;k++){ mn[k]=Math.min(mn[k],pos[i*3+k]); mx[k]=Math.max(mx[k],pos[i*3+k]) } const ex=Math.max(...mx.map((v,k)=>v-mn[k]))
const A=new ArrayBuffer(uniq*20),u16=new Uint16Array(A),i8=new Int8Array(A),u8=new Uint8Array(A)
for(let i=0;i<n;i++){ const v=remap[i]; if(v===0xffffffff) continue; const o=i*st; for(let k=0;k<3;k++) u16[v*10+k]=Math.round((f[o+k]-mn[k])/ex*65535); u8[v*20+6]=Math.round(Math.min(1,f[o+11])*255)
 for(let k=0;k<3;k++) i8[v*20+8+k]=Math.round(f[o+3+k]*127); u16[v*10+6]=Math.round(f[o+6]*65535); u16[v*10+7]=Math.round(f[o+7]*65535); u8[v*20+16]=f[o+8]; u8[v*20+17]=f[o+9]; u8[v*20+18]=Math.round(f[o+10]*255) }
const idx=new Uint32Array(L[0].length+L[1].length+L[2].length); idx.set(L[0]); idx.set(L[1],L[0].length); idx.set(L[2],L[0].length+L[1].length)
const ev=E.encodeVertexBuffer(new Uint8Array(A),uniq,20),ei=L.map(x=>E.encodeIndexBuffer(new Uint8Array(x.buffer,x.byteOffset,x.byteLength),x.length,4)); const head={v:uniq,min:mn.map(x=>+x.toFixed(5)),ex:+ex.toFixed(5),i:L.map(x=>x.length),b:[ev.length,...ei.map(x=>x.length)],bind:j.bind}
let h=Buffer.from(JSON.stringify(head)); h=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]); const len=Buffer.alloc(4); len.writeUInt32LE(h.length); const out=Buffer.concat([len,h,ev,...ei]); fs.writeFileSync(D+'yuki.bin',out)
fs.writeFileSync(D+'packed.json',JSON.stringify({...head,err})); console.log(uniq,L.map(x=>x.length/3),err,'raw',A.byteLength+idx.byteLength,'enc',out.length,'gz',zlib.gzipSync(out).length)
