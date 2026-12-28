const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../lib.js');

const RATE = 44100;
const sine = (f, n = 2048, rate = RATE, harm = [1]) => {
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) harm.forEach((a, h) => { b[i] += a * Math.sin(2 * Math.PI * f * (h + 1) * i / rate); });
  return b;
};

test('đổi tần số và nốt', () => {
  assert.equal(L.midiToFreq(69), 440);
  assert.ok(Math.abs(L.freqToMidi(261.6256) - 60) < 1e-4);
  assert.equal(L.pitchName(60), 'Đô4');
  assert.equal(L.pitchName(69), 'La4');
  assert.ok(Math.abs(L.cents(445, 69) - 19.56) < 0.1);
  assert.ok(Math.abs(L.cents(880, 69, true)) < 1e-9, 'lệch một quãng tám vẫn là 0 khi fold');
  assert.ok(Math.abs(L.cents(880, 69, false) - 1200) < 1e-9);
});

test('đọc cách viết nốt', () => {
  const ns = L.parseNotes("ho xu' cong, xang^2:2 xe'':0.5");
  assert.deepEqual(ns, [
    { deg: 0, oct: 0, press: 0, beats: 1 },
    { deg: 1, oct: 1, press: 0, beats: 1 },
    { deg: 4, oct: -1, press: 0, beats: 1 },
    { deg: 2, oct: 0, press: 2, beats: 2 },
    { deg: 3, oct: 2, press: 0, beats: 0.5 },
  ]);
  assert.throws(() => L.parseNotes('ho do'), /do/);
  assert.throws(() => L.parseNotes('ho^4'), /ho\^4/);
  assert.throws(() => L.parseNotes(''), /không có nốt/);
});

test('nốt theo hò và hơi', () => {
  const ns = L.parseNotes("ho xu xang xe cong ho'");
  assert.deepEqual(ns.map((n) => L.noteMidi(n, 60, 'bac')), [60, 62, 65, 67, 69, 72]);
  assert.deepEqual(ns.map((n) => L.noteMidi(n, 60, 'nam')), [60, 63, 65, 67, 70, 72]);
  assert.equal(L.noteMidi(L.parseNotes('xu^2')[0], 60, 'bac'), 64, 'xự nhấn một cung ra Mi');
  assert.equal(L.stringMidi(L.parseNotes('xu^2')[0], 60, 'bac'), 62);
  assert.equal(L.noteLabel(L.parseNotes("xang''^1")[0]), "xang''↑½");
  assert.equal(L.noteLabel(L.parseNotes('cong,')[0]), 'cống,');
});

test('gọi tên nốt nghe được', () => {
  assert.equal(L.nameOf(67, 60, 'bac').label, 'xê');
  assert.equal(L.nameOf(64, 60, 'bac').label, 'xự↑1');
  assert.equal(L.nameOf(57, 60, 'bac').label, 'cống,');
  assert.equal(L.nameOf(74, 60, 'bac').label, "xự'");
  assert.equal(L.nameOf(63, 60, 'nam').label, 'xự');
});

test('lịch phát mẫu', () => {
  const s = L.schedule(L.parseNotes('ho xu:2 xang'), 120);
  assert.deepEqual(s, [{ start: 0, dur: 0.5 }, { start: 0.5, dur: 1 }, { start: 1.5, dur: 0.5 }]);
});

test('YIN nghe đúng cao độ tiếng sin và tiếng nhiều bồi âm', () => {
  for (const f of [98, 130.81, 220, 261.63, 440, 880, 1174.66]) {
    const r = L.yin(sine(f), RATE);
    assert.ok(r, 'nghe được ' + f);
    assert.ok(Math.abs(L.cents(r.freq, L.freqToMidi(f))) < 5, f + ' → ' + r.freq);
    assert.ok(r.clarity > 0.9);
  }
  const rich = L.yin(sine(196, 2048, 48000, [1, 0.8, 0.6, 0.4, 0.3]), 48000);
  assert.ok(Math.abs(L.cents(rich.freq, L.freqToMidi(196))) < 5, 'không nhầm sang bồi âm: ' + rich.freq);
});

test('YIN không bịa cao độ từ tiếng ồn', () => {
  let s = 7; const noise = new Float32Array(2048).map(() => { s = (s * 1103515245 + 12345) % 2147483648; return s / 1073741824 - 1; });
  const r = L.yin(noise, RATE);
  assert.ok(r === null || r.clarity < 0.75, 'tiếng ồn phải bị bỏ');
  assert.equal(L.yin(new Float32Array(2048), RATE), null);
});

test('tiếng gảy mẫu: đúng cao độ, tắt dần, giống nhau mỗi lần', () => {
  const a = L.pluck(261.63, RATE, 1.5, 3), b = L.pluck(261.63, RATE, 1.5, 3);
  assert.equal(a.length, Math.floor(RATE * 1.5));
  assert.deepEqual(a, b);
  const r = L.yin(a.subarray(4410, 4410 + 2048), RATE);
  assert.ok(Math.abs(L.cents(r.freq, 60)) < 15, 'Đô4 ra ' + r.freq);
  assert.ok(L.rms(a.subarray(0, 4410)) > 3 * L.rms(a.subarray(a.length - 4410)), 'tiếng nhỏ dần');
});

/* Đưa vào bộ chấm một chuỗi khung tiếng, mỗi khung 30 ms */
function run(m, frames) { let t = 0; const out = []; for (const f of frames) { out.push(m.feed(f, t)); t += 30; } return out; }
const at = (midi, n, cents = 0, rms = 0.1) => Array(n).fill({ freq: L.midiToFreq(midi + cents / 100), rms });
const quiet = (n) => Array(n).fill({ freq: null, rms: 0.001 });

test('chấm: đúng từng nốt thì sang nốt sau', () => {
  const m = L.makeMatcher([60, 62, 65], { tol: 35, holdMs: 90 });
  const r = run(m, [...at(60, 5), ...at(62, 5, 20), ...at(65, 5, -30)]);
  assert.equal(r.filter((x) => x.hit).length, 3);
  assert.equal(r[r.length - 1].state, 'done');
  const s = m.summary();
  assert.equal(s.done, 3); assert.equal(s.total, 3);
  assert.ok(s.avgCents >= 15 && s.avgCents <= 20, 'lệch trung bình ' + s.avgCents);
});

test('chấm: lệch quá ngưỡng thì không tính, báo cao thấp', () => {
  const m = L.makeMatcher([60], { tol: 35, holdMs: 90 });
  const r = run(m, at(60, 8, 60));
  assert.ok(r.every((x) => !x.hit));
  assert.equal(r[0].state, 'off');
  assert.ok(r[0].cents > 55);
  assert.equal(run(m, at(60, 2, -10)).filter((x) => x.hit).length, 0, 'chưa giữ đủ lâu');
});

test('chấm: chạm thoáng qua chưa đủ, phải giữ', () => {
  const m = L.makeMatcher([60], { tol: 35, holdMs: 150 });
  const r = run(m, [...at(60, 3), ...quiet(2), ...at(60, 3)]);
  assert.ok(r.every((x) => !x.hit));
  assert.equal(m.summary().perNote[0].tries, 2);
});

test('chấm: lệch quãng tám tuỳ ô fold', () => {
  assert.equal(run(L.makeMatcher([60], { holdMs: 60 }), at(72, 4)).filter((x) => x.hit).length, 1);
  assert.equal(run(L.makeMatcher([60], { holdMs: 60, fold: false }), at(72, 4)).filter((x) => x.hit).length, 0);
});

test('chấm: hai nốt giống nhau liền nhau phải ngắt tiếng hoặc gảy lại', () => {
  const m = L.makeMatcher([67, 67, 69], { holdMs: 60 });
  let r = run(m, at(67, 10));
  assert.equal(r.filter((x) => x.hit).length, 1, 'ngân mãi một tiếng chỉ tính một nốt');
  assert.equal(r[r.length - 1].state, 'release');
  r = run(m, [...quiet(3), ...at(67, 4)]);
  assert.equal(r.filter((x) => x.hit).length, 1, 'ngắt rồi đánh lại thì tính');
  const m2 = L.makeMatcher([67, 67], { holdMs: 60 });
  r = run(m2, [...at(67, 4, 0, 0.1), ...at(67, 3, 0, 0.03), ...at(67, 4, 0, 0.12)]);
  assert.equal(r.filter((x) => x.hit).length, 2, 'gảy lại to lên cũng tính');
});

test('chấm: mỗi nốt giữ lâu khác nhau', () => {
  const m = L.makeMatcher([60, 62], { hold: [300, 60] });
  const r = run(m, [...at(60, 12), ...at(62, 4)]);
  assert.equal(r.findIndex((x) => x.hit), 10, 'nốt dài tính ở khung thứ 11');
  assert.equal(r[r.length - 1].state, 'done');
});
