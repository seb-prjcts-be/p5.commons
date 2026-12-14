const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../studio.js'), 'utf8');
for (const mode of ['dots', 'strips', 'tiles']) {
  test(mode + ' exports a standalone sketch with the selected density and filename', async () => {
    const technique = {value: mode};
    const density = {value: 32};
    const img = {commons: {title: 'A "blue" print.jpg'}, pixels: [0, 100, 0, 255], width: 1, height: 1};
    let code;
    vm.runInNewContext(source, {
      document: {
        getElementById: id => ({technique, density})[id] || {},
        querySelectorAll: () => [], addEventListener() {}
      },
      window: {addEventListener() {}}, found: img,
      showCode(element, text) { code = text; }
    });
    technique.onchange();
    density.value = 6;
    density.oninput();
    let marks = 0;
    const mark = () => marks++;
    await vm.runInNewContext(code + '\nsetup()', {
      createCanvas() {}, noLoop() {}, console: {info() {}},
      loadCommons: async title => {
        assert.equal(title, 'File:' + img.commons.title);
        return img;
      },
      width: 600, height: 600, floor: Math.floor, sqrt: Math.sqrt, sin: Math.sin, PI: Math.PI,
      circle: mark, image: mark, fill() {}, noStroke() {}, background() {},
      push() {}, pop() {}, translate() {}, scale() {}
    });
    assert.equal(marks, mode === 'strips' ? 6 : 36);
  });
}
