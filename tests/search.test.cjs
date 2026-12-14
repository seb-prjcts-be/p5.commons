const test = require('node:test');
const assert = require('node:assert/strict');
const Commons = require('../p5.commons.js');
const fake = (t, fn) => {
  const prior = globalThis.fetch;
  globalThis.fetch = fn;
  t.after(() => { globalThis.fetch = prior; });
};
const reply = data => ({ok:true,json:async()=>data});
const entry = (pageid,index) => ({
  pageid,index,title:'File:Foto '+pageid+'.jpg',imageinfo:[{
    mime:'image/jpeg',width:2000,height:1000,thumbwidth:640,thumbheight:320,
    url:'https://upload.wikimedia.org/example.jpg',
    thumburl:'https://thumb.wikimedia.org/example-small.jpg',
    descriptionurl:'https://commons.wikimedia.org/wiki/File:Example.jpg',
    extmetadata:{
      Artist:{value:'<b>A &amp; B</b>'},LicenseShortName:{value:'CC BY 4.0'},
      LicenseUrl:{value:'https://creativecommons.org/licenses/by/4.0/'},
      AttributionRequired:{value:'true'}
    }
  }]
});
test('searches only files and keeps search rank without credentials',async t=>{
  const ac=new AbortController();
  fake(t,async(url,request)=>{
    const u=new URL(url);
    assert.equal(u.origin,'https://commons.wikimedia.org');
    assert.equal(u.searchParams.get('origin'),'*');
    assert.equal(u.searchParams.get('generator'),'search');
    assert.equal(u.searchParams.get('gsrnamespace'),'6');
    assert.equal(u.searchParams.get('gsrsearch'),'blauw + rood filetype:bitmap');
    assert.equal(u.searchParams.get('gsrlimit'),'25');
    assert.equal(u.searchParams.get('iiurlwidth'),'160');
    assert.equal(request.credentials,'omit');
    assert.equal(request.headers['Api-User-Agent'], 'p5.commons/' + require('../package.json').version);
    assert.equal(request.signal,ac.signal);
    return reply({query:{pages:[entry(2,2),entry(1,1)]}});
  });
  const result=await Commons.search(' blauw + rood ',{limit:99,width:2,signal:ac.signal});
  assert.deepEqual(result.results.map(r=>r.id),[1,2]);
  assert.equal(result.results[0].author,'A & B');
  assert.match(result.results[0].credit,/Foto 1.jpg · A & B · CC BY 4.0/);
  assert.equal(result.results[0].previewWidth,640);
  assert.equal(result.results[0].preview,'https://thumb.wikimedia.org/example-small.jpg');
  assert.equal(result.results[0].attributionRequired,true);
  assert.equal(result.next,null);
});
test('reads creation dates and descriptions as plain text', async t=>{
  const pages = [entry(1,1),entry(2,2),entry(3,3)];
  Object.assign(pages[0].imageinfo[0].extmetadata, {
    DateTimeOriginal:{value:'1902-08-03 12:00:00'},
    ImageDescription:{value:'<b>Sea</b> &amp; sky'}
  });
  pages[1].imageinfo[0].extmetadata.DateTimeOriginal={value:'circa <i>1850</i>–1860'};
  delete pages[2].imageinfo[0].extmetadata;
  fake(t,async url=>{
    const fields=new URL(url).searchParams.get('iiextmetadatafilter').split('|');
    assert.ok(fields.includes('DateTimeOriginal') && fields.includes('ImageDescription'));
    return reply({query:{pages}});
  });
  const {results:[exact,approx,missing]}=await Commons.search('sea');
  assert.equal(exact.description,'Sea & sky');
  assert.equal(exact.date,'1902-08-03 12:00:00');
  assert.equal(exact.year,1902);
  assert.equal(approx.year,1850);
  assert.equal(missing.date,'');
  assert.equal(missing.year,null);
  assert.equal(missing.description,'');
});
test('keeps pagination attached to the original query', async t=>{
  let count=0;
  fake(t,async(url)=>{
    const p=new URL(url).searchParams;
    if(++count===1) return reply({continue:{gsroffset:12,continue:'gsroffset||'}});
    assert.equal(p.get('gsroffset'),'12');
    assert.equal(p.get('continue'),'gsroffset||');
    return reply({});
  });
  const {next}=await Commons.search('cyanotype');
  assert.ok(next);
  await assert.rejects(Commons.search('hout',{cursor:next}),/next page/);
  assert.equal((await Commons.search('cyanotype',{cursor:next})).next,null);
});
test('exact file search rejects unusable and unsafe URLs', async t=>{
  const good=entry(3,1);
  good.title='File:Exact.svg';
  good.imageinfo[0].mime='image/svg+xml';
  good.imageinfo[0].thumburl='https://upload.wikimedia.org.evil.example/fake.png';
  good.imageinfo[0].descriptionurl='javascript:alert(0)';
  good.imageinfo[0].extmetadata.LicenseUrl.value='javascript:alert(0)';
  fake(t,async url=>{
    const p=new URL(url).searchParams;
    assert.equal(p.get('titles'),'File:Exact.svg');
    assert.equal(p.get('redirects'),'1');
    assert.equal(p.get('generator'),null);
    return reply({query:{pages:[good,{title:'File:Missing.png',missing:true},{title:'File:Audio.ogg',imageinfo:[{mime:'audio/ogg'}]}]}});
  });
  const {results}=await Commons.search('file:Exact.svg');
  assert.equal(results.length,1);
  assert.equal(results[0].preview,null);
  assert.equal(results[0].licenseURL,null);
  assert.equal(results[0].file,'https://commons.wikimedia.org/wiki/File%3AExact.svg');
});
test('distinguishes empty results, rate limit and API errors',async t=>{
  let n=0;
  fake(t,async()=>++n===1?reply({}):n===2?{ok:false,status:429,headers:new Headers({'Retry-After':'20'})}:reply({error:{code:'badsearch',info:'foute zoekterm'}}));
  await assert.rejects(Commons.search('  '),TypeError);
  assert.deepEqual(await Commons.search('geen'),{results:[],next:null});
  await assert.rejects(Commons.search('limiet'), err=>err.status===429&&err.retryAfter==='20');
  await assert.rejects(Commons.search('api'), err=>err.code==='badsearch');
});
test('aborted requests reject instead of returning no results',async t=>{
  fake(t,async(_,options)=>{options.signal.throwIfAborted();});
  const ac=new AbortController();ac.abort();
  await assert.rejects(Commons.search('test',{signal:ac.signal}),{name:'AbortError'});
});

