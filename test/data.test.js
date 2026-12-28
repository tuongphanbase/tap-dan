const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../lib.js');
const BAI = require('../data.js');

test('mỗi bài có đủ phần và tên không trùng', () => {
  const ids = new Set();
  for (const b of BAI) {
    assert.ok(b.id && !ids.has(b.id), 'trùng ' + b.id); ids.add(b.id);
    for (const k of ['group', 'title', 'about']) assert.ok(typeof b[k] === 'string' && b[k].length > 2, b.id + '.' + k);
    assert.ok(b.bpm >= 40 && b.bpm <= 140, b.id + ' bpm');
    assert.ok(!b.only || L.INSTRUMENTS[b.only], b.id + ' only');
  }
  assert.ok(BAI.length >= 10);
});

test('nốt của mọi bài đọc được và nằm trong tầm đàn khi hò là Đô4', () => {
  for (const b of BAI) {
    const ns = L.parseNotes(b.notes);
    for (const inst of b.only ? [b.only] : Object.keys(L.INSTRUMENTS)) {
      const { low, high } = L.INSTRUMENTS[inst];
      for (const mode of ['bac', 'nam']) for (const n of ns) {
        const m = L.noteMidi(n, 60, mode);
        assert.ok(m >= low && m <= high, `${b.id} ${inst} ${mode}: ${L.noteLabel(n)} = ${m}`);
      }
    }
  }
});

test('cả hai đàn đều có bài ở mỗi nhóm', () => {
  for (const inst of Object.keys(L.INSTRUMENTS)) {
    const groups = new Set(BAI.filter((b) => !b.only || b.only === inst).map((b) => b.group));
    assert.ok(groups.size >= 4, inst);
  }
});

test('bài đầu tiên của mỗi đàn mở được', () => {
  for (const inst of Object.keys(L.INSTRUMENTS)) assert.ok(BAI.find((b) => !b.only || b.only === inst));
});
