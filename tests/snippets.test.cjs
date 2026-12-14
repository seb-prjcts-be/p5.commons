const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const fixture = require('./fixture.cjs');

function snippets(folder) {
  const page = fs.readFileSync(path.join(__dirname, '..', folder, 'index.html'), 'utf8');
  return new Map(Array.from(page.matchAll(/<code id="(snippet-\d+)">([\s\S]*?)<\/code>/g),
    ([, id, code]) => [id, code.replaceAll('&gt;', '>').replaceAll('&amp;', '&')]));
}

const reference = snippets('');
test('example snippets match the homepage reference', () => {
  assert.equal(reference.size, 7);
  for (const folder of ['one_image', 'one_at_random', 'grid_3x3', 'fill_the_canvas']) {
    const example = snippets('examples/' + folder);
    assert.equal(example.size, 1);
    for (const [id, code] of example) assert.equal(code, reference.get(id));
  }
});

for (const [id, code] of reference) {
  test(id + ' runs independently with results and empty searches', async () => {
    for (const ids of [[1, 2, 3], []]) {
      const {p, ctx, Commons, calls} = fixture(ids);
      Object.assign(ctx, {
        Commons, loadCommons: p.loadCommons.bind(p), loadCommonsSet: p.loadCommonsSet.bind(p),
        width: 600, height: 450, COVER: 'cover', floor: Math.floor,
        image(img) { assert.ok(img.commons); }, console: {info(value) { assert.ok(value); }}
      });
      await vm.runInContext('(async function setup(){\n' + code + '\n})()', ctx);
      assert.equal(calls.length, 1);
    }
  });
}
