// SPDX-License-Identifier: GPL-3.0-only
// Copyright (c) 2026 XYUniverse
const loc=(k,...a)=>globalThis.PatcherI18n?PatcherI18n.t(k,...a):k+(a.length?': '+a.join(' '):'');
'use strict';
const te=new TextEncoder(),td=new TextDecoder();
const u8=x=>x instanceof Uint8Array?x:new Uint8Array(x);
const cat=(...x)=>{let n=x.reduce((s,a)=>s+a.length,0),o=new Uint8Array(n),p=0;for(const a of x){o.set(a,p);p+=a.length}return o};
const le=(n,l=4)=>{let a=new Uint8Array(l);for(let i=0;i<l;i++){a[i]=n%256;n=Math.floor(n/256)}return a};
const be=(n,l=4)=>le(n,l).reverse();const box=x=>cat(le(x.length),x);
const hex=x=>Array.from(x,b=>b.toString(16).padStart(2,'0')).join('');
const unhex=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const sha=async x=>u8(await crypto.subtle.digest('SHA-256',x));
const hexdigest=async x=>hex(await sha(x));
const zipStream=async(x,type,compress)=>u8(await new Response(new Blob([x]).stream().pipeThrough(compress?new CompressionStream(type):new DecompressionStream(type))).arrayBuffer());
const inflate=x=>zipStream(x,'deflate',false),rawInflate=x=>zipStream(x,'deflate-raw',false),deflate=x=>zipStream(x,'deflate',true);
const rawDeflate=async x=>(await deflate(x)).slice(2,-4);
const crcTable=Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0);return i>>>0});
function crc(x){let c=0xffffffff;for(let k=0;k<x.length;k++)c=(c>>>8)^crcTable[(c^x[k])&255];return(c^0xffffffff)>>>0}
const dv=x=>new DataView(x.buffer,x.byteOffset,x.byteLength);
function readZip(x){
 const v=dv(x);let e=x.length-22;while(e>=Math.max(0,x.length-65557)&&v.getUint32(e,true)!==0x06054b50)e--;
 if(e<0)throw Error('APK ZIP not recognized');
 let n=v.getUint16(e+10,true),p=v.getUint32(e+16,true),m=new Map();
 for(let i=0;i<n;i++){
  if(v.getUint32(p,true)!==0x02014b50)throw Error('Invalid central directory');
  let flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),sum=v.getUint32(p+16,true),cs=v.getUint32(p+20,true),size=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),el=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
  const name=td.decode(x.subarray(p+46,p+46+nl));p+=46+nl+el+cl;
  if(flags&1||m.has(name)||![0,8].includes(method))throw Error('Unsupported entry: '+name);
  if(v.getUint32(off,true)!==0x04034b50)throw Error('Bad local header');
  let dataOff=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true);
  if(dataOff+cs>x.length)throw Error('Truncated entry');
  m.set(name,{name,method,crc:sum,size,data:x.subarray(dataOff,dataOff+cs)});
 }
 return m;
}
async function entryBytes(e){if(!e)return new Uint8Array();let a=e.method===0?e.data:await rawInflate(e.data);if(a.length!==e.size||crc(a)!==e.crc)throw Error('Entry checksum failure: '+e.name);return a}
async function applyEntry(base,r){
 if(await hexdigest(base)!==r.base)throw Error('Base entry hash error');
 let p=await inflate(from64(r.data)),v=dv(p),out=new Uint8Array(r.length),i=0,o=0;
 while(i<p.length){let op=p[i++],n,off;
  if(op===0){off=v.getUint32(i,true);n=v.getUint32(i+4,true);i+=8;if(off+n>base.length)throw Error('COPY range');out.set(base.subarray(off,off+n),o)}
  else if(op===1){n=v.getUint32(i,true);i+=4;if(i+n>p.length)throw Error('LITERAL range');out.set(p.subarray(i,i+n),o);i+=n}
  else throw Error('Unknown patch opcode');
  o+=n;if(o>out.length)throw Error('Patch overflow');
 }
 if(o!==out.length||await hexdigest(out)!==r.result)throw Error('Patched entry hash error');
 return out;
}
const paeth=(a,b,c)=>{let p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c};
function pngChunk(t,b){let s=cat(te.encode(t),b);return cat(be(b.length),s,be(crc(s)))}
async function atlasTransform(src){
 let v=dv(src),p=8,header=null,idat=[];
 while(p<src.length){let n=v.getUint32(p),t=td.decode(src.subarray(p+4,p+8)),s=src.subarray(p+8,p+8+n);if(t==='IHDR')header=s;if(t==='IDAT')idat.push(s);p+=12+n}
 if(!header||hex(header)!=='00000800000008000806000000')throw Error('Unexpected atlas format');
 const w=2048,h=2048,row=w*4,pixels=new Uint8Array(row*h),raw=await inflate(cat(...idat));
 if(raw.length!==h*(row+1))throw Error('PNG size error');
 for(let y=0;y<h;y++){let f=raw[y*(row+1)];if(f>4)throw Error('PNG filter error');
  for(let x=0;x<row;x++){let i=y*row+x,a=x>=4?pixels[i-4]:0,b=y?pixels[i-row]:0,c=y&&x>=4?pixels[i-row-4]:0;
    pixels[i]=(raw[y*(row+1)+1+x]+(f===1?a:f===2?b:f===3?((a+b)>>1):f===4?paeth(a,b,c):0))&255;
  }
 }
 function swap(sx,sy,dx,dy,W,H){for(let y=0;y<H;y++)for(let x=0;x<W;x++){let a=((sy+y)*w+sx+x)*4,b=((dy+y)*w+dx+x)*4;pixels[b]=pixels[a+2];pixels[b+1]=pixels[a];pixels[b+2]=pixels[a+1];pixels[b+3]=pixels[a+3]}}
 swap(1664,0,1408,0,128,448);swap(256,128,320,64,64,64);
 // Original custom icons are drawn procedurally, no embedded raster.
 let path=[];for(let side=0;side<2;side++)for(let i=0;i<=64;i++){let t=i/64,u=1-t,ax=side?52.5:11.5,bx=side?11.5:52.5,cy=side?61:3;path.push([u*u*ax+2*t*u*32+t*t*bx,(u*u+t*t)*32+2*u*t*cy])}
 function segmentDist(x,y,a,b){let dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)}
 function shape(x,y,closed){let on=Math.hypot(x-32,y-32)<=7;for(let i=1;!on&&i<path.length;i++)on=segmentDist(x,y,path[i-1],path[i])<=4;if(closed){let d=segmentDist(x,y,[16,49],[48,15]);if(d<=6.5)on=d<=4}return on}
 for(let k=0;k<2;k++)for(let y=0;y<64;y++)for(let x=0;x<64;x++){let n=0;for(let j=0;j<4;j++)for(let i=0;i<4;i++)n+=shape(x+(i+.5)/4,y+(j+.5)/4,!!k);let o=((512+y)*w+1280+k*64+x)*4;pixels[o]=pixels[o+1]=pixels[o+2]=255;pixels[o+3]=Math.round(n*255/16)}
 let filtered=new Uint8Array((row+1)*h);
 for(let y=0;y<h;y++){let p=y*(row+1);filtered[p]=1;for(let i=0;i<row;i++)filtered[p+1+i]=(pixels[y*row+i]-(i>=4?pixels[y*row+i-4]:0))&255}
 return cat(unhex('89504e470d0a1a0a'),pngChunk('IHDR',header),pngChunk('IDAT',await deflate(filtered)),pngChunk('IEND',new Uint8Array()));
}
const signatureEntry=n=>/^META-INF\/[^/]+\.(?:SF|RSA|DSA|EC|MF)$/i.test(n);
async function buildUnsigned(input,log){
 if(await hexdigest(input)!==PATCH.sha256)throw Error(loc('hashError'));
 log(loc('verifiedHash'));
 let m=readZip(input),entries=[],removed=new Set(PATCH.deleteNames);
 for(let [name,e] of m){
  if(signatureEntry(name)||removed.has(name))continue;
  let out=null;
  if(PATCH.records[name]){out=await applyEntry(await entryBytes(e),PATCH.records[name]);log(loc('verified',name.split('/').pop()))}
  else if(name==='assets/t_atlas.png'){out=await atlasTransform(await entryBytes(e));log(loc('atlas'))}
  if(PATCH.postRecords[name]){if(!out)out=await entryBytes(e);out=await applyEntry(out,PATCH.postRecords[name]);log(loc('verifiedUpdate',name.split('/').pop()))}
  if(out){let data=e.method===0?out:await rawDeflate(out);entries.push({name,method:e.method,crc:crc(out),size:out.length,data})}
  else entries.push(e);
 }
 for(let [name,r] of Object.entries(PATCH.records))if(!m.has(name)){let out=await applyEntry(new Uint8Array(),r);entries.push({name,method:8,crc:crc(out),size:out.length,data:await rawDeflate(out)});log(loc('verified',name))}
 log(loc('removed',removed.size));
 let bodies=[],central=[],offset=0,cLength=0;
 for(const e of entries){
  let name=te.encode(e.name),extra=new Uint8Array(),align=e.method===0?(e.name.startsWith('lib/')?16384:4):1;
  let pad=(align-(offset+30+name.length)%align)%align;
  if(pad){if(pad<4)pad+=align;extra=cat(le(0xd935,2),le(pad-4,2),new Uint8Array(pad-4))}
  let common=cat(le(20,2),le(0x800,2),le(e.method,2),le(0,2),le(0x5d93,2),le(e.crc),le(e.data.length),le(e.size),le(name.length,2));
  let local=cat(le(0x04034b50),common,le(extra.length,2),name,extra);
  let ce=cat(le(0x02014b50),le(20,2),common,le(0,2),le(0,2),le(0,2),le(0,2),le(0),le(offset),name);
  bodies.push(local,e.data);central.push(ce);offset+=local.length+e.data.length;cLength+=ce.length;
 }
 let end=cat(le(0x06054b50),new Uint8Array(4),le(entries.length,2),le(entries.length,2),le(cLength),le(offset),le(0,2));
 return {body:cat(...bodies),index:cat(...central),end};
}
const der=(tag,data)=>{let n=data.length,len=n<128?Uint8Array.of(n):n<256?Uint8Array.of(0x81,n):cat(Uint8Array.of(0x82),be(n,2));return cat(Uint8Array.of(tag),len,data)};
const seq=(...x)=>der(0x30,cat(...x));
const alg=unhex('300d06092a864886f70d01010b0500');
const signAlg={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
// The release build signs new installations with a persistent, non-exportable
// Android Keystore key. Alpha certificates are migrated without changing them.
function to64(bytes){let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(str)}
async function webIdentity(stored){
 let key,publicKey;
 if(stored){let j=JSON.parse(stored);key=await crypto.subtle.importKey('jwk',j.private,signAlg,true,['sign']);publicKey=await crypto.subtle.importKey('jwk',j.public,signAlg,true,['verify'])}
 else {let k=await crypto.subtle.generateKey({...signAlg,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},true,['sign','verify']);key=k.privateKey;publicKey=k.publicKey;
  if(globalThis.localStorage)localStorage.setItem('mekit-signing-v1',JSON.stringify({private:await crypto.subtle.exportKey('jwk',key),public:await crypto.subtle.exportKey('jwk',publicKey)}))}
 let pub=u8(await crypto.subtle.exportKey('spki',publicKey)),name=seq(der(0x31,seq(unhex('0603550403'),der(0x0c,te.encode('Mekit Patcher Local')))));
 // Must stay identical to Alpha for package-update compatibility.
 let validity=seq(der(0x17,te.encode('250101000000Z')),der(0x17,te.encode('490101000000Z')));
 let tbs=seq(der(2,Uint8Array.of(1)),alg,name,validity,name,pub);
 let signature=u8(await crypto.subtle.sign(signAlg,key,tbs));
 return {key,pub,cert:seq(tbs,alg,der(3,cat(Uint8Array.of(0),signature))),sign:async bytes=>u8(await crypto.subtle.sign(signAlg,key,bytes))};
}
function nativeIdentity(){
 let cert=from64(String(Native.getSigningCertificate())),pub=from64(String(Native.getSigningPublicKey()));
 if(!cert.length||!pub.length)throw Error(loc('certificateError'));
 return {pub,cert,sign:async bytes=>from64(String(Native.signWithKeystore(to64(bytes))))};
}
async function checkIdentity(id){
 const test=te.encode('Mekit Patcher identity check v1');
 const publicKey=await crypto.subtle.importKey('spki',id.pub,signAlg,false,['verify']);
 if(!await crypto.subtle.verify(signAlg,publicKey,await id.sign(test),test))throw Error(loc('keyError'));
}
async function getSigningIdentity(log){
 if(globalThis.Native){
  const stored=Native.readIdentity();
  if(stored){
   const legacy=await webIdentity(String(stored));
   // Import a prior Alpha key if supported. Verify its exact certificate and
   // a challenge signature before deleting the old private-key material.
   try{
    const pkcs8=u8(await crypto.subtle.exportKey('pkcs8',legacy.key));
    Native.importLegacyKey(to64(pkcs8),to64(legacy.cert));pkcs8.fill(0);
    const migrated=nativeIdentity();
    if(hex(migrated.cert)!==hex(legacy.cert)||hex(migrated.pub)!==hex(legacy.pub))throw Error(loc('certMismatch'));
    await checkIdentity(migrated);
    try{Native.writeIdentity('')}catch(_){}
    log(loc('migrated'));
    return migrated;
   }catch(_){log(loc('legacy'));return legacy}
  }
  const id=nativeIdentity();await checkIdentity(id);log(loc('persistent'));return id;
 }
 let stored=null;try{stored=globalThis.localStorage?.getItem('mekit-signing-v1')}catch(_){}
 return webIdentity(stored);
}
async function signApk(parts,log){
 let {body,index,end}=parts;
 let chunks=[];for(let p of [body,index,end])for(let i=0;i<p.length;i+=1048576){let c=p.subarray(i,i+1048576);chunks.push(await sha(cat(Uint8Array.of(0xa5),le(c.length),c)))}
 let digest=await sha(cat(Uint8Array.of(0x5a),le(chunks.length),...chunks));
 let {sign,pub,cert}=await getSigningIdentity(log);
 log(loc('fingerprint',(await hexdigest(cert)).slice(0,16).toUpperCase()));
 let signed=cat(box(box(cat(le(0x0103),box(digest)))),box(box(cert)),box(new Uint8Array()));
 let sig=await sign(signed);
 let signer=cat(box(signed),box(box(cat(le(0x0103),box(sig)))),box(pub));
 let pair=cat(le(0x7109871a),box(box(signer))),size=le(pair.length+32,8);
 let block=cat(size,le(pair.length,8),pair,size,te.encode('APK Sig Block 42'));
 let finalEnd=end.slice();dv(finalEnd).setUint32(16,body.length+block.length,true);
 log(loc('signed'));
 return cat(body,block,index,finalEnd);
}
async function patchAPK(input,log=()=>{}){let unsigned=await buildUnsigned(input,log);return signApk(unsigned,log)}
globalThis.MekitEngine={patchAPK,readZip,entryBytes,atlasTransform,hexdigest};
