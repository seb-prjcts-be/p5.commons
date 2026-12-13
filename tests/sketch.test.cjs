const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../sketch.js'), 'utf8');
const item = name => ({ title: name, preview: name, credit: 'credit ' + name });
function sketch(search, loadImage = async name => ({ name, width: 100, height: 50 })) {
  const calls = [], drawn = [], logs = [];
  const ctx = vm.createContext({ Commons: { search(query, options) {
    calls.push(query);
    assert.equal(options.limit, 1);
    return search(query, options);
  } }, loadImage, background() {}, width: 640, height: 480,
  min: Math.min, image(img, ...coords) { drawn.push([img.name, ...coords]); },
  console: { info: text => logs.push(text), error: text => logs.push(String(text)) },
  AbortController, setTimeout, clearTimeout, noLoop() {}, describe() {}, createCanvas() { return {}; } });
  vm.runInContext(source,ctx);
  return { calls, drawn, logs, value: () => vm.runInContext('found',ctx), run: code => vm.runInContext(code,ctx) };
}
test('the ordinary sketch draws with no page controls or document', async () => {
  const app = sketch(async q => ({results:[item(q)]}));
  app.run('setup()');
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(app.calls,['cyanotype']);
  assert.deepEqual(app.drawn,[['cyanotype',0,80,640,320]]);
  assert.equal(app.value().title,'cyanotype');
  assert.ok(app.logs.includes('credit cyanotype'));
});
test('Surprise searches two different terms without another service', async () => {
  const app = sketch(async q => ({results:[item(q)]}));
  await app.run('surpriseMe()');
  await app.run('surpriseMe()');
  assert.equal(app.calls.length,2);
  assert.notEqual(app.calls[0],app.calls[1]);
  assert.equal(app.value().title,app.calls[1]);
});
test('late images and failed searches cannot replace the last drawn image', async () => {
  let complete;
  const app = sketch(async q => ({results: q === 'empty' ? [] : [item(q)]}), name =>
    name === 'slow' ? new Promise(resolve => { complete = resolve; }) : Promise.resolve({name,width:32,height:32}));
  const slow = app.run('searchAndDraw("slow")');
  await new Promise(resolve => setImmediate(resolve));
  await app.run('searchAndDraw("new")');
  complete({name:'slow',width:32,height:32});
  await slow;
  await app.run('searchAndDraw("empty")');
  assert.equal(app.value().title,'new');
  assert.deepEqual(app.drawn.map(row=>row[0]),['new']);
});
