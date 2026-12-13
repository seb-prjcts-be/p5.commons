const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const load = name => fs.readFileSync(path.join(__dirname, '../examples', name, 'sketch.js'), 'utf8');
const item = i => ({ preview: 'item' + i, title: 'Image ' + i, credit: 'credit' + i });
async function run(name, results, fail = null) {
  const calls = [], drawn = [], texts = [], messages = [];
  const ctx = vm.createContext({width:600,height:name==='grid_3x3'?600:450,
    Commons:{search:async (query,o)=>{calls.push([query,o.limit]);return {results};}},
    select:()=>null, createCanvas:()=>({}), noLoop(){}, background(){}, floor:Math.floor,
    loadImage:async url=>{if(url===fail) throw new Error('test failure');return {url,width:640,height:400};},
    describe:s=>messages.push(s), image:(img,...a)=>drawn.push([img.url,...a]),
    text:s=>texts.push(s), document:{dispatchEvent(){}}, Event:globalThis.Event,
    console:{table(){},info(){},warn(){},error(){}}, random:array=>array[1], CONTAIN:'contain', COVER:'cover' });
  await vm.runInContext(load(name)+'\nsetup()',ctx);
  return { calls, drawn, texts, messages, found:vm.runInContext('found',ctx) };
}
test('exact file and canvas cover use the same source with different fits', async () => {
  const one=await run('one_image',[item(1)]);
  const fill=await run('fill_the_canvas',[item(1)]);
  assert.deepEqual(one.calls,fill.calls);
  assert.match(one.calls[0][0],/^File:/);
  assert.equal(one.calls[0][1],1);
  assert.equal(one.drawn[0].at(-1),'contain');
  assert.equal(fill.drawn[0].at(-1),'cover');
  assert.equal(fill.found.credit,'credit1');
});
test('random draws from valid results and keeps the selected record', async () => {
  const {found,calls}=await run('one_at_random',[item(1),{...item(2),preview:null},item(3)]);
  assert.equal(calls[0][1],12);
  assert.equal(found.title,'Image 3');
});
test('grid fills nine separate cells and skips one broken image', async () => {
  const {found,drawn,messages}=await run('grid_3x3',Array.from({length:12},(_,i)=>item(i)),'item2');
  assert.equal(found.length,9);
  assert.equal(found[2].title,'Image 3');
  assert.deepEqual(drawn[0].slice(1,5),[3,3,194,194]);
  assert.deepEqual(drawn[8].slice(1,5),[403,403,194,194]);
  assert.ok(messages.includes('9 of 9 images drawn.'));
});
test('an empty search draws nothing', async () => {
  for (const name of ['one_image','one_at_random','fill_the_canvas','grid_3x3']) {
    const {drawn,texts}=await run(name,[]);
    assert.deepEqual(drawn,[]);
    assert.ok(texts.some(line => /^No images? to draw\.$/.test(line)));
  }
});
