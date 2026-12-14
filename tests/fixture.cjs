const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const library = fs.readFileSync(path.join(__dirname, '../p5.commons.js'), 'utf8');

function fixture(ids, broken = []) {
  class P5 {
    static registerAddon(addon) { addon(this, this.prototype); }
    random(n) { return n - 0.5; }
    async loadImage(url) {
      const id = Number(new URL(url).pathname.slice(1));
      loaded.push(id);
      if (broken.includes(id)) throw new Error('Broken ' + id);
      return {id, width: 640, height: 480};
    }
  }
  const loaded = [], calls = [];
  const ctx = vm.createContext({ p5: P5, URL, URLSearchParams, fetch: async url => {
    calls.push(new URL(url).searchParams);
    return {ok:true, json:async()=>({query:{pages:ids.map((id,index)=>({
      pageid:id, index, title:'File:Image ' + id,
      imageinfo:[{mime:'image/jpeg',thumburl:id ? 'https://upload.wikimedia.org/' + id : null}]
    }))}})};
  }});
  vm.runInContext(library,ctx);
  const p = new P5();
  return { p, calls, loaded, ctx, Commons:P5.Commons };
}

module.exports = fixture;
