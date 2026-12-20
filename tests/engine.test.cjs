// SPDX-License-Identifier: GPL-3.0-only
// Copyright (c) 2026 XYUniverse
// Synthetic fixture only: no game data, original images, or private keys.
const assert = require('node:assert/strict');
const {readFileSync, mkdtempSync, rmSync, writeFileSync} = require('node:fs');
const {join} = require('node:path');
const {tmpdir} = require('node:os');
const {createHash, createPublicKey, verify, X509Certificate} = require('node:crypto');
const {deflateSync} = require('node:zlib');
const {execFileSync} = require('node:child_process');
const vm = require('node:vm');
const src = join(__dirname,'..','app','src','main','assets');
const digest = x => createHash('sha256').update(x).digest('hex');
function record(a,b) {
  const h=Buffer.alloc(5); h[0]=1; h.writeUInt32LE(b.length,1);
  return {base:digest(a),result:digest(b),length:b.length,data:deflateSync(Buffer.concat([h,b])).toString('base64')};
}
function take(b,p){const n=b.readUInt32LE(p);return [b.subarray(p+4,p+4+n),p+4+n]}
function verifyV2(out){
  const e=out.lastIndexOf(Buffer.from([0x50,0x4b,5,6]));
  const cd=out.readUInt32LE(e+16);
  assert.equal(out.subarray(cd-16,cd).toString(),'APK Sig Block 42');
  const size=Number(out.readBigUInt64LE(cd-24)),start=cd-size-8;
  assert.equal(Number(out.readBigUInt64LE(start)),size);
  assert.equal(out.readUInt32LE(start+16),0x7109871a);
  const [seq]=take(out,start+20),[signer]=take(seq,0);
  const [signed,p1]=take(signer,0),[sigs,p2]=take(signer,p1),[pub]=take(signer,p2);
  const [sigRec]=take(sigs,0),[sig]=take(sigRec,4);
  assert.equal(sigRec.readUInt32LE(0),0x103);
  const [digests,q]=take(signed,0),[certs]=take(signed,q),[cert]=take(certs,0);
  assert(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'}).equals(pub));
  assert(verify('RSA-SHA256',signed,createPublicKey({key:pub,type:'spki',format:'der'}),sig));
  const [digestRec]=take(digests,0),[expected]=take(digestRec,4);
  const end=Buffer.from(out.subarray(e));end.writeUInt32LE(start,16);
  const chunks=[];
  for(const sec of [out.subarray(0,start),out.subarray(cd,e),end])for(let i=0;i<sec.length;i+=1048576){
    const chunk=sec.subarray(i,i+1048576),pre=Buffer.alloc(5);pre[0]=0xa5;pre.writeUInt32LE(chunk.length,1);
    chunks.push(createHash('sha256').update(pre).update(chunk).digest());
  }
  const header=Buffer.alloc(5);header[0]=0x5a;header.writeUInt32LE(chunks.length,1);
  assert(createHash('sha256').update(header).update(Buffer.concat(chunks)).digest().equals(expected));
}
(async()=>{
  const dir=mkdtempSync(join(tmpdir(),'mekit-test-'));
  try {
    const base=join(dir,'base.zip');
    const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
    execFileSync(python,['-c',`import zipfile,sys
with zipfile.ZipFile(sys.argv[1], 'w', compression=zipfile.ZIP_DEFLATED) as z:
 z.writestr('keep.txt', 'same')
 z.writestr('change.txt', 'old')
 z.writestr('remove.txt', 'delete me')
`,base]);
    const input=readFileSync(base),old=Buffer.from('old'),mid=Buffer.from('mid'),target=Buffer.from('new');
    globalThis.PATCH={sha256:digest(input),records:{'change.txt':record(old,mid),'added.txt':record(Buffer.alloc(0),Buffer.from('added'))},postRecords:{'change.txt':record(mid,target)},deleteNames:['remove.txt']};
    // Node WebCrypto fallback generates an ephemeral test key.
    vm.runInThisContext(readFileSync(join(src,'i18n.js'),'utf8'),{filename:'i18n.js'});
    vm.runInThisContext(readFileSync(join(src,'engine.js'),'utf8'),{filename:'engine.js'});
    const logs=[];
    const out=Buffer.from(await MekitEngine.patchAPK(new Uint8Array(input),s=>logs.push(s)));
    const files=MekitEngine.readZip(out);
    assert.deepEqual([...files.keys()].sort(),['added.txt','change.txt','keep.txt']);
    for (const [n,expected] of [['added.txt','added'],['change.txt','new'],['keep.txt','same']]){
      assert.equal(Buffer.from(await MekitEngine.entryBytes(files.get(n))).toString(),expected);
    }
    assert(logs.some(s=>s.includes('SHA-256')));
    verifyV2(out);
    const wrong=Buffer.from(input);wrong[0]^=1;
    await assert.rejects(MekitEngine.patchAPK(wrong),/verification failed/i);
    console.log('PASS: fixture patch, add/remove/post-record, wrong-input rejection, APK v2 signature and digest.');
  } finally {rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
