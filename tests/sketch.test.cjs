const test = require('node:test');
const assert = require('node:assert/strict');
const fixture = require('./fixture.cjs');

test('reloads a discovery by numeric ID and keeps numeric strings searchable',async()=>{
  const {p,calls,loaded}=fixture([17049754]);
  const found=await p.loadCommons('17049754',{random:true});
  assert.equal(calls[0].get('generator'),'search');
  const saved=await p.loadCommons(found.commons.id,{width:800,language:'nl'});
  assert.equal(saved.commons.id,17049754);
  assert.deepEqual(loaded,[17049754,17049754]);
  assert.equal(calls[1].get('pageids'),'17049754');
  assert.equal(calls[1].has('generator'),false);
  assert.equal(calls[1].has('titles'),false);
  assert.equal(calls[1].get('iiurlwidth'),'800');
  assert.equal(calls[1].get('iiextmetadatalanguage'),'nl');
});

test('rejects invalid IDs before fetching and returns null for missing images',async()=>{
  const {p,calls,loaded}=fixture([]);
  for(const id of [0,-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1])
    await assert.rejects(p.loadCommons(id),{name:'RangeError'});
  assert.equal(calls.length,0);
  assert.equal(await p.loadCommons(42),null);
  assert.deepEqual(loaded,[]);
});

test('loads a chosen record once, without another search',async()=>{
  const {p,Commons,calls,loaded}=fixture([1,2]);
  const {results}=await Commons.search('moon');
  const img=await p.loadCommons(results[1]);
  assert.equal(img.commons,results[1]);
  assert.equal(img.id,2);
  assert.equal(calls.length,1);
  assert.deepEqual(loaded,[2]);
});

test('one image skips missing and broken previews and preserves its credit',async()=>{
  const {p,loaded}=fixture([0,1,2,3],[1]);
  const img=await p.loadCommons('moon');
  assert.deepEqual(loaded,[1,2]);
  assert.match(img.commons.credit,/Image 2/);
});

test('random uses the p5 instance and samples without replacement',async()=>{
  const {p,calls,loaded}=fixture([1,0,2,3]);
  const imgs=await p.loadCommonsSet('moon',2,{random:true,width:400});
  assert.equal(calls[0].get('gsrlimit'),'12');
  assert.equal(calls[0].get('iiurlwidth'),'400');
  assert.deepEqual(loaded,[3,2]);
  assert.deepEqual(Array.from(imgs,img=>img.commons.id),[3,2]);
});

test('large random sets ask for enough candidates',async()=>{
  const {p,calls}=fixture([]);
  await p.loadCommonsSet('moon',20,{random:true});
  assert.equal(calls[0].get('gsrlimit'),'23');
});

test('partial sets keep rank with up to three concurrent downloads',async()=>{
  const {p}=fixture([1,2,3,4,5],[2]);
  const load=p.loadImage.bind(p);
  let active=0, peak=0;
  p.loadImage=async url=>{
    peak=Math.max(peak,++active);
    await new Promise(resolve=>setTimeout(resolve,url.endsWith('/1')?12:1));
    active--;
    return load(url);
  };
  const imgs=await p.loadCommonsSet('moon',6);
  assert.equal(peak,3);
  assert.deepEqual(Array.from(imgs,img=>img.id),[1,3,4,5]);
});

test('empty results differ from failed loads and invalid counts',async()=>{
  const {p,loaded}=fixture([]);
  assert.equal(await p.loadCommons('moon'),null);
  assert.equal((await p.loadCommonsSet('moon',3)).length,0);
  assert.equal(await p.loadCommons({preview:'https://example.com/image.jpg'}),null);
  assert.equal(loaded.length,0);
  for (const n of [0,1.5,26]) await assert.rejects(p.loadCommonsSet('moon',n),/count/);
  await assert.rejects(fixture([1],[1]).p.loadCommons('broken'),/Broken 1/);
});

test('abort during loading discards late results and stops the next batch',async()=>{
  const {p,loaded}=fixture([1,2,3,4]);
  const controller=new AbortController();
  const load=p.loadImage.bind(p);
  p.loadImage=async url=>{const img=await load(url);controller.abort();return img;};
  await assert.rejects(p.loadCommonsSet('moon',4,{signal:controller.signal}),{name:'AbortError'});
  assert.deepEqual(loaded,[1,2,3]);
});
