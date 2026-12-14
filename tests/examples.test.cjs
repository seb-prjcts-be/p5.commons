const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const fixture = require('./fixture.cjs');
async function run(name, ids, broken) {
  const {p,ctx,calls}=fixture(ids,broken);
  const drawn=[], texts=[], messages=[];
  Object.assign(ctx,{
    loadCommons:p.loadCommons.bind(p), loadCommonsSet:p.loadCommonsSet.bind(p),
    createCanvas(w,h){ctx.width=w;ctx.height=h;}, noLoop(){}, background(){},
    floor:Math.floor, translate(){}, scale(){},
    describe:s=>messages.push(s), image:(img,...a)=>drawn.push([img.id,...a]),
    text:s=>texts.push(s), console:{table(){},info(){}}, CONTAIN:'contain', COVER:'cover'
  });
  const file=path.join(__dirname,'..',name?'examples/'+name:'','sketch.js');
  await vm.runInContext(fs.readFileSync(file,'utf8')+'\nsetup()',ctx);
  return { calls, drawn, texts, messages, found:vm.runInContext('found',ctx) };
}
test('main sketch draws four reflections from one request without a document',async()=>{
  const {drawn,calls,found}=await run('',[1]);
  assert.equal(calls.length,1);
  assert.deepEqual(drawn.map(row=>row[0]),[1,1,1,1]);
  assert.match(found.commons.credit,/Image 1/);
});
test('exact file and canvas cover use the same source with different fits',async()=>{
  const one=await run('one_image',[1]);
  const fill=await run('fill_the_canvas',[1]);
  assert.equal(one.calls[0].get('titles'),fill.calls[0].get('titles'));
  assert.match(one.calls[0].get('titles'),/^File:/);
  assert.equal(one.drawn[0].at(-1),'contain');
  assert.equal(fill.drawn[0].at(-1),'cover');
});
test('random draws from valid results and keeps the selected record',async()=>{
  const {found,calls}=await run('one_at_random',[1,0,3]);
  assert.equal(calls[0].get('gsrlimit'),'12');
  assert.equal(found.commons.title,'Image 3');
});
test('grid fills nine separate cells and skips one broken image',async()=>{
  const {found,drawn,messages}=await run('grid_3x3',Array.from({length:12},(_,i)=>i+1),[3]);
  assert.equal(found.length,9);
  assert.equal(found[2].commons.title,'Image 4');
  assert.deepEqual(drawn[0].slice(1,5),[3,3,194,194]);
  assert.deepEqual(drawn[8].slice(1,5),[403,403,194,194]);
  assert.ok(messages.includes('9 of 9 images drawn.'));
});
test('an empty search draws nothing',async()=>{
  for (const name of ['','one_image','one_at_random','fill_the_canvas','grid_3x3']) {
    const {drawn,texts}=await run(name,[]);
    assert.deepEqual(drawn,[]);
    assert.ok(texts.some(line=>/^No images? to draw\.$/.test(line)));
  }
});
