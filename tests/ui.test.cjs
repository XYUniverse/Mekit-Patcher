// SPDX-License-Identifier: GPL-3.0-only
// Copyright (c) 2026 XYUniverse
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=path.join(__dirname,'..','app','src','main','assets');
const html=fs.readFileSync(path.join(folder,'index.html'),'utf8');
const i18n=fs.readFileSync(path.join(folder,'i18n.js'),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
const store=new Map(),els={},calls=[],events={};
const tags=[...html.matchAll(/data-i18n="([^"]+)"/g)].map(m=>({dataset:{i18n:m[1]},textContent:''}));
const el=()=>({textContent:'',value:'0',checked:false,hidden:true,files:[],classList:{toggle(){},add(){},remove(){}},setAttribute(){},disabled:false});
els.settings=el();
const c={console,Uint8Array,URL,Blob,setTimeout,clearTimeout,btoa,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},document:{documentElement:{},getElementById(id){return els[id]??=el()},querySelectorAll(){return tags},addEventListener(n,cb){events[n]=cb}},Native:{beginOutput(){},writeOutput(){},finishOutput(){},exportOutput(){calls.push('export')}},MekitEngine:{async patchAPK(){return new Uint8Array([1,2,3])}}};
c.window=c;vm.createContext(c);vm.runInContext(i18n,c);vm.runInContext(script,c);
(async()=>{
  assert.equal(c.PatcherI18n.language,'en');assert(els.settings.hidden);
  els.settingsButton.onclick();assert(!els.settings.hidden);els.settingsButton.onclick();assert(els.settings.hidden);
  assert(!els.closeSettings);assert(html.includes('-webkit-user-select:none'));
  assert(!html.includes('id="autoInstall"'));
  for(const evt of ['copy','contextmenu']){let prevented=false;events[evt]({preventDefault(){prevented=true}});assert(prevented)}
  for(const lang of ['ru','zh-CN','zh-TW','en']){
    els.language.value=lang;els.language.onchange();assert.equal(c.document.documentElement.lang,lang);
    for (let tr of tags)assert.equal(tr.textContent,c.PatcherI18n.t(tr.dataset.i18n));
  }
  els.file.files=[{name:'test.apk',size:5,arrayBuffer:async()=>new ArrayBuffer(5)}];els.file.onchange();await els.patch.onclick();
  assert(!els.export.disabled);els.export.onclick();assert.deepEqual(calls,['export']);
  assert(els.export.disabled);c.onNativeResult('exportCanceled');assert(!els.export.disabled);
  els.export.onclick();c.onNativeResult('exported');c.onExportPath('primary:Download/test.apk');
  assert(!els.export.disabled);assert(els.log.textContent.includes('primary:Download/test.apk'));
  console.log('PASS: four languages, settings toggle, selection prevention, export/cancel/path callbacks.');
})().catch(e=>{console.error(e);process.exitCode=1})
