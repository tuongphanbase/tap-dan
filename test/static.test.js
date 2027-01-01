const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('trang nạp đúng tệp, đúng thứ tự', () => {
  const html = read('index.html');
  const scripts = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1])
    .filter((f) => !f.startsWith('/retro/')); // giao diện chung ở gốc tuongphanbase.github.io
  assert.deepEqual(scripts, ['lib.js', 'data.js', 'audio.js', 'app.js']);
  for (const f of [...scripts, 'style.css']) { assert.ok(html.includes(f)); assert.ok(fs.existsSync(path.join(__dirname, '..', f)), f); }
  assert.ok(html.includes('name="viewport"'));
  assert.ok(html.includes('lang="vi"'));
});

test('mọi id app.js dùng đều có trong trang', () => {
  const html = read('index.html'), app = read('app.js');
  const ids = new Set([...app.matchAll(/\$\('([\w-]+)'\)/g)].map((m) => m[1]));
  assert.ok(ids.size > 15);
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), 'thiếu #' + id);
});

test('không gửi tiếng hay dữ liệu đi đâu, không nạp mã từ nơi khác', () => {
  for (const f of ['lib.js', 'data.js', 'audio.js', 'app.js']) {
    const s = read(f);
    assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|MediaRecorder/.test(s), f);
  }
  const html = read('index.html');
  assert.ok(!/<script[^>]+src="https?:/.test(html));
  assert.ok(!/<link[^>]+href="https?:/.test(html));
});

test('micro tắt lọc tiếng của trình duyệt để giữ đúng cao độ', () => {
  const a = read('audio.js');
  assert.match(a, /echoCancellation: false/);
  assert.match(a, /autoGainControl: false/);
});

test('README ghi nguồn phần lấy từ instrument-visualizer', () => {
  const r = read('README.md');
  assert.ok(r.includes('instrument-visualizer'));
  assert.ok(read('lib.js').includes('instrument-visualizer'));
  assert.ok(read('style.css').includes('instrument-visualizer'));
});

test('workflow chạy kiểm thử', () => {
  assert.ok(read('.github/workflows/test.yml').includes('node --test'));
});
