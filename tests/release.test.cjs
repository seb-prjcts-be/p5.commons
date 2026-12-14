const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {version} = require('../package.json');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('library and docs agree on the release and pinned install URL', () => {
  assert.ok(read('p5.commons.js').startsWith('/* p5.commons ' + version + ' |'));
  assert.ok(read('index.html').includes('API / p5.commons ' + version + '<'));
  const log = read('CHANGELOG.md');
  assert.equal(log.match(/^## (.+)$/m)[1], version);
  assert.equal(log.match(/\/tree\/([^)]+)\)/)[1], 'v' + version);
  const url = 'https://cdn.jsdelivr.net/gh/seb-prjcts-be/p5.commons@' + version + '/p5.commons.js';
  const readme = read('README.md');
  assert.ok(readme.includes('[p5.commons ' + version + '](CHANGELOG.md)'));
  assert.ok(readme.includes('<script src="' + url + '"></script>'));
  for (const file of ['index.html', ...fs.readdirSync(path.join(__dirname, '../examples'), {withFileTypes: true})
    .filter(entry => entry.isDirectory()).map(entry => 'examples/' + entry.name + '/index.html')]) {
    assert.ok(read(file).includes('<code id="install">&lt;script src="' + url + '"&gt;&lt;/script&gt;'), file);
  }
});
