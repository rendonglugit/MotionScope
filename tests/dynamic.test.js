import test from 'node:test';
import assert from 'node:assert/strict';
import {dynamicSlots,slotKey,inferBinding,createDynamicCase,normalizeOptions,normalizePortable,portableDynamic,caseSummary,imageFitRect,effectiveFit,graphemes,ellipsize,presetText} from '../src/dynamic.js';
const slots=dynamicSlots([{id:'banner',type:'imageText',width:100,height:50,label:'横幅'},{id:'[imgUser]',type:'image',width:64,height:64,fit:'centerCrop'},{id:'[textAnchor]',type:'text',width:125,height:35}]);
test('SVGA image and text on the same key have independent typed identities',()=>{
  assert.equal(slots.length,4);assert.notEqual(slotKey('banner','image'),slotKey('banner','text'));
  const c=createDynamicCase();
  c.applied.set(slotKey('banner','text'),{id:'banner',type:'text',value:'',options:{}});
  c.applied.set(slotKey('banner','image'),{id:'banner',type:'image',value:'data:image/png;base64,private',options:{fit:'cover',circle:true},image:{name:'avatar.png',sha256:'a'.repeat(64),size:100,width:240,height:60}});
  const out=portableDynamic(c,slots);
  assert.equal(out.slots.filter(s=>s.status==='applied').length,2);
  assert.equal(out.slots.find(s=>s.type==='text'&&s.id==='banner').value,'');
  assert.ok(!JSON.stringify(out).includes('base64,private'));
  const restored=normalizePortable(out,slots);
  assert.equal(restored.applied.get(slotKey('banner','text')).value,'');
  assert.equal(restored.pending.get(slotKey('banner','image')).image.sha256,'a'.repeat(64));
  assert.equal(restored.pending.get(slotKey('banner','image')).options.circle,true);
});
test('legacy replacement records migrate to typed state without treating missing images as restored',()=>{
  const c=normalizePortable(undefined,slots,{banner:{type:'image',requiresReselect:true},'[textAnchor]':{type:'text',value:'昵称'}});
  assert.equal(c.pending.size,1);assert.equal(c.applied.size,1);
  c.bindings.set(slotKey('banner','image'),{name:'sender.avatar',required:true});
  assert.equal(caseSummary(c,slots).missing.length,1);
});
test('duplicate records and unknown dynamic case versions reject ambiguities',()=>{
  assert.throws(()=>normalizePortable({version:99,slots:[]},slots),/版本/);
  assert.throws(()=>normalizePortable({version:1,slots:[{id:'banner',type:'text',value:'a'},{id:'banner',type:'text',value:'b'}]},slots),/重复/);
});
test('only explicit business name suggestions, ambiguous numbered avatars need confirmation',()=>{
  assert.equal(inferBinding('[imgUser]','image'),'sender.avatar');assert.equal(inferBinding('[textAnchor]','text'),'receiver.name');
  assert.equal(inferBinding('avatar1','image'),'');assert.equal(inferBinding('10','text'),'');
});
test('image geometry covers, contains, stretches, and VAP centerCrop defaults to cover',()=>{
  assert.deepEqual(imageFitRect(240,60,100,100,'cover'),{x:-150,y:0,w:400,h:100});
  assert.deepEqual(imageFitRect(240,60,100,100,'contain'),{x:0,y:37.5,w:100,h:25});
  assert.deepEqual(imageFitRect(240,60,100,100,'stretch'),{x:0,y:0,w:100,h:100});
  assert.equal(effectiveFit({fit:'centerCrop'},normalizeOptions({},'image')),'cover');
});
test('text options sanitize CSS data and truncate by grapheme, not UTF-16 code unit',()=>{
  assert.deepEqual(normalizeOptions({fontSize:999999,color:'url(http://x)',family:'evil',direction:'rtl'},'text'),{fontSize:0,color:'',family:'native',bold:false,overflow:'native',direction:'rtl'});
  const family='👨‍👩‍👧‍👦';assert.equal(graphemes(family).length,1);
  assert.equal(ellipsize(family+'abc',s=>graphemes(s).length,2),family+'…');
  assert.equal(presetText('empty','sender.name'),'');assert.match(presetText('arabic','receiver.name'),/[\u0600-\u06ff]/);
});
