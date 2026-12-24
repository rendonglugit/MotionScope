import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeReview,reviewSummary,evaluateBudget,reviewContext,frameDifference} from '../src/review.js';
import {reviewPanel} from '../src/review-panel.js';
const meta={format:'Spritesheet',width:128,height:128,frames:24,duration:1,fps:24};
test('new review has six pending checks instead of claiming pass',()=>{
  const review=normalizeReview();
  assert.deepEqual(reviewSummary(review),{pending:6,pass:0,fail:0,na:0,unresolved:0});
  assert.deepEqual(evaluateBudget(review.budget,meta,1),[]);
});
test('review rejects invalid statuses, numeric limits and excess marks; imported text is escaped',()=>{
  const input={checks:{spec:'pass',alpha:'__proto__',loop:{toString:1}},budget:{maxMB:0.5,minFPS:25,maxWidth:-1},marks:[{time:0.5,frame:12,context:'test',note:'<img onerror="evil">',severity:'major'},{time:-1,frame:0,context:'test',note:'bad'}]};
  const review=normalizeReview(input);
  assert.equal(review.checks.spec,'pass');assert.equal(review.checks.alpha,'pending');assert.equal(review.checks.loop,'pending');assert.equal(review.marks.length,1);
  assert.equal(reviewSummary(review).unresolved,1);assert.equal(review.budget.maxWidth,undefined);
  const html=reviewPanel(review,meta,1024*1024,{key:'test',label:'test'},0.5,12);
  assert.ok(html.includes('&lt;img onerror=&quot;evil&quot;&gt;'));assert.ok(!html.includes('<img onerror='));
  assert.equal(normalizeReview({marks:Array.from({length:150},()=>input.marks[0])}).marks.length,100);
});
test('budget evaluates bundle bytes and metadata, unset rules are omitted',()=>{
  const review=normalizeReview({budget:{maxMB:1,maxWidth:128,maxHeight:100,minFPS:25,maxDuration:1}});
  const result=evaluateBudget(review.budget,meta,1024*1024);
  assert.deepEqual(result.map(x=>[x.id,x.pass]),[['maxMB',true],['maxWidth',true],['maxHeight',false],['maxDuration',true],['minFPS',false]]);
});
test('marks remain scoped to animation or sprite grid, not skin or view',()=>{
  const ctx=reviewContext(meta,{action:'idle',skin:'red'},{columns:6,rows:4,count:24,fps:24});
  assert.equal(ctx.key,reviewContext(meta,{action:'idle',skin:'green',mode:'grid'},{columns:6,rows:4,count:24,fps:24}).key);
  assert.notEqual(ctx.key,reviewContext(meta,{action:'run'},{columns:6,rows:4,count:24,fps:24}).key);
  assert.notEqual(ctx.key,reviewContext(meta,{action:'idle'},{columns:4,rows:6,count:24,fps:24}).key);
});
test('pixel difference ignores hidden RGB and compares alpha/premultiplied colors',()=>{
  const a=new Uint8ClampedArray([255,0,0,0,100,100,100,255,0,0,0,255,25,25,25,128]);
  const b=new Uint8ClampedArray([0,255,0,0,104,100,100,255,0,0,0,128,100,25,25,128]);
  const result=new Uint8ClampedArray(a.length);
  assert.deepEqual(frameDifference(a,b,8,result),{changed:2,total:4,percent:50,threshold:8});
  assert.equal(result[3],0);assert.equal(result[7],0);assert.equal(result[11],230);assert.equal(result[15],230);
  assert.throws(()=>frameDifference(a,b.slice(4)),/不一致/);
});
test('comparison report contains metadata only; restored values are bounded',()=>{
  const fr={name:'abc.png',format:'GIF',time:0,frame:0,width:256,height:256,contextLabel:'GIF',canvas:'secret-pixels'};
  const review=normalizeReview({comparisons:[{baseline:fr,current:{...fr,name:'new.png'},percent:1.2,threshold:100},{baseline:{...fr,width:-1},current:fr,percent:20}]});
  assert.equal(review.comparisons.length,1);assert.equal(review.comparisons[0].percent,1.2);assert.equal(review.comparisons[0].threshold,8);assert.equal(review.comparisons[0].baseline.canvas,undefined);
});
test('builtin scene presets restore without an external screenshot',async()=>{
  const {normalizeSettings}=await import('../src/core.js');
  const {sceneMockup}=await import('../src/scenes.js');
  assert.equal(normalizeSettings({background:'room'},1).background,'room');
  assert.equal(normalizeSettings({background:'live'},1).background,'live');
  assert.equal(normalizeSettings({background:'scene'},1).background,'checker');
  assert.equal((sceneMockup('room').match(/麦位 [1-8]/g)||[]).length,8);
  assert.ok(sceneMockup('live').includes('直播画面区域'));
});
test('portable Markdown summary includes pending state, times and escaped notes without HTML',async()=>{
  const {reviewMarkdown}=await import('../src/review.js');
  const r=normalizeReview({marks:[{note:'<img> [x](link)',time:.5,frame:12,context:'abc',severity:'major'}]});
  const text=reviewMarkdown('a.json',{...meta,frameSource:'用户配置'},100,r);
  assert.ok(text.includes('待检查')&&text.includes('0.500s / F12')&&text.includes('阻塞问题'));
  assert.ok(!text.includes('<img>'));assert.ok(text.includes('不代表 Android / iOS'));
});
test('phone templates use the selected screen ratio and do not duplicate status chrome',async()=>{
  const {sceneMockup,deviceOverlay}=await import('../src/scenes.js');
  const room=sceneMockup('room',1080,2400);
  assert.ok(room.includes('viewBox="0 0 360 800"'));
  assert.ok(room.includes('preserveAspectRatio="none"'));
  assert.equal((room.match(/麦位 [1-8]/g)||[]).length,8);
  assert.ok(!room.includes('9:41'));
  assert.equal((deviceOverlay('hole',1080,2400).match(/9:41/g)||[]).length,1);
});
