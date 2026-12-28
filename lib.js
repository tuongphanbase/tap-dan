/* Phần tính toán của trang tập đàn, không đụng tới giao diện nên chạy được cả trong Node để kiểm thử.
 *
 * Tên năm dây (hò, xự, xang, xê, cống) và hai hơi Bắc, Nam lấy theo khung "Nốt đàn tranh"
 * (tap-dan-tranh.js) của repo tuongphanbase/instrument-visualizer.
 *
 * Cách viết nốt trong bài tập (xem README):
 *   ho xu xang xe cong     năm bậc
 *   '  ,                   lên hoặc xuống một quãng tám, viết nhiều lần được: ho''  cong,
 *   ^1 ^2 ^3               nhấn dây lên 1, 2, 3 nửa cung
 *   :2  :0.5               số phách, mặc định 1
 * Ví dụ: "ho xu xang:2 xu^2 cong, ho':4" */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TapDan = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEGREES = ['hò', 'xự', 'xang', 'xê', 'cống'];
  const KEYS = ['ho', 'xu', 'xang', 'xe', 'cong'];
  const TUNINGS = {
    bac: { name: 'Hơi Bắc', steps: [0, 2, 5, 7, 9] },
    nam: { name: 'Hơi Nam', steps: [0, 3, 5, 7, 10] },
  };
  const PITCH = ['Đô', 'Đô♯', 'Rê', 'Rê♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  const INSTRUMENTS = {
    tranh: { name: 'Đàn tranh', low: 48, high: 86 },   // Đô3 tới Rê6, cây 16 dây lên thang năm âm
    bau: { name: 'Đàn bầu', low: 48, high: 84 },       // Đô3 tới Đô6, phần hay dùng của đàn bầu
  };

  const mod = (a, n) => ((a % n) + n) % n;
  const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const freqToMidi = (f) => 69 + 12 * Math.log2(f / 440);
  const pitchName = (m) => PITCH[mod(Math.round(m), 12)] + (Math.floor(Math.round(m) / 12) - 1);

  /* Lệch bao nhiêu cent so với nốt đích. fold: không kể lệch quãng tám, kết quả trong [-600, 600). */
  function cents(freq, target, fold) {
    let c = (freqToMidi(freq) - target) * 100;
    if (fold) c = mod(c + 600, 1200) - 600;
    return c;
  }

  function parseNotes(text) {
    const out = [];
    for (const tok of String(text).trim().split(/\s+/).filter(Boolean)) {
      const m = /^([a-z]+)([',]*)(?:\^([1-3]))?(?::(\d+(?:\.\d+)?))?$/.exec(tok);
      const deg = m ? KEYS.indexOf(m[1]) : -1;
      if (deg < 0) throw new Error('Không hiểu nốt "' + tok + '"');
      const marks = m[2];
      const oct = (marks.match(/'/g) || []).length - (marks.match(/,/g) || []).length;
      const beats = m[4] ? Number(m[4]) : 1;
      if (!(beats > 0)) throw new Error('Số phách phải lớn hơn 0: "' + tok + '"');
      out.push({ deg, oct, press: m[3] ? Number(m[3]) : 0, beats });
    }
    if (!out.length) throw new Error('Bài không có nốt nào');
    return out;
  }

  /* Dây gảy (chưa nhấn) và nốt phải ra (đã nhấn) của một nốt, với hò ở hoMidi. */
  function stringMidi(n, ho, mode) { return ho + 12 * n.oct + TUNINGS[mode].steps[n.deg]; }
  function noteMidi(n, ho, mode) { return stringMidi(n, ho, mode) + n.press; }

  const PRESS = ['', '↑½', '↑1', '↑1½'];
  function noteLabel(n) {
    return DEGREES[n.deg] + (n.oct > 0 ? "'".repeat(n.oct) : ','.repeat(-n.oct)) + PRESS[n.press];
  }

  /* Gọi tên một nốt nghe được theo hò và hơi: dây gần nhất bên dưới, cộng số nửa cung phải nhấn. */
  function nameOf(midi, ho, mode) {
    const r = Math.round(midi), d = mod(r - ho, 12), steps = TUNINGS[mode].steps;
    let i = 4; while (steps[i] > d) i--;
    const oct = Math.floor((r - ho) / 12);
    return { deg: i, oct, press: d - steps[i], name: DEGREES[i], label: noteLabel({ deg: i, oct, press: Math.min(3, d - steps[i]) }) };
  }

  /* Thời điểm bắt đầu (giây) và độ dài từng nốt khi phát mẫu. */
  function schedule(notes, bpm) {
    const beat = 60 / bpm; let t = 0;
    return notes.map((n) => { const s = { start: t, dur: n.beats * beat }; t += s.dur; return s; });
  }

  function rms(buf) { let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; return Math.sqrt(s / (buf.length || 1)); }

  /* YIN (de Cheveigné và Kawahara, 2002): tìm cao độ của một khung tiếng.
   * Trả về { freq, clarity } (clarity gần 1 là tiếng rõ cao độ) hoặc null nếu không thấy. */
  function yin(buf, rate, opt) {
    const o = Object.assign({ threshold: 0.15, minF: 65, maxF: 1600 }, opt);
    const W = Math.floor(buf.length / 2);
    const tauMin = Math.max(2, Math.floor(rate / o.maxF)), tauMax = Math.min(W - 1, Math.ceil(rate / o.minF));
    if (tauMax <= tauMin) return null;
    const d = new Float64Array(tauMax + 2);
    for (let tau = 1; tau <= tauMax + 1; tau++) {
      let s = 0;
      for (let i = 0; i < W; i++) { const x = buf[i] - buf[i + tau]; s += x * x; }
      d[tau] = s;
    }
    const c = new Float64Array(tauMax + 2); c[0] = 1;
    let run = 0;
    for (let tau = 1; tau <= tauMax + 1; tau++) { run += d[tau]; c[tau] = run > 0 ? d[tau] * tau / run : 1; }
    let tau = -1;
    for (let t = tauMin; t <= tauMax; t++) {
      if (c[t] < o.threshold) { while (t + 1 <= tauMax && c[t + 1] < c[t]) t++; tau = t; break; }
    }
    if (tau < 0) {
      let best = tauMin; for (let t = tauMin; t <= tauMax; t++) if (c[t] < c[best]) best = t;
      if (c[best] > 0.35) return null;
      tau = best;
    }
    const a = c[tau - 1], b = c[tau], e = c[tau + 1], den = a - 2 * b + e;
    const shift = den > 0 ? Math.max(-1, Math.min(1, (a - e) / (2 * den))) : 0;
    return { freq: rate / (tau + shift), clarity: Math.max(0, Math.min(1, 1 - b)) };
  }

  /* Tiếng dây gảy (Karplus-Strong) cho nốt mẫu đàn tranh. seed để tiếng giống nhau mỗi lần. */
  function pluck(freq, rate, dur, seed) {
    const n = Math.floor(rate * dur), out = new Float32Array(n);
    const p = Math.max(2, Math.round(rate / freq)), line = new Float32Array(p);
    let s = (seed >>> 0) || 1;
    const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 * 2 - 1; };
    for (let i = 0; i < p; i++) line[i] = rnd();
    for (let i = 1; i < p; i++) line[i] = 0.5 * (line[i] + line[i - 1]);   // gảy bằng móng mềm hơn một chút
    const decay = Math.pow(0.001, p / (rate * Math.max(0.8, Math.min(3, 1200 / freq))));  // mỗi vòng dây; nốt thấp ngân lâu hơn
    let prev = 0;
    for (let i = 0; i < n; i++) {
      const j = i % p, v = line[j];
      out[i] = v;
      line[j] = decay * 0.5 * (v + prev);   // trung bình với giá trị cũ của ô trước
      prev = v;
    }
    let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
    if (peak > 0) for (let i = 0; i < n; i++) out[i] = out[i] / peak * 0.8;
    return out;
  }

  /* Chấm một lượt tập. Trang chờ người chơi đánh đúng nốt đang tới rồi mới sang nốt sau.
   *   const m = makeMatcher([60, 62, 65], { tol: 35, hold: [150, 150, 150], fold: true });
   *   m.feed({ freq, rms }, giờ_ms)  → { state, index, cents, hit }  (freq null nếu không nghe ra)
   * Hai nốt liền nhau cùng cao độ: phải ngắt tiếng (hoặc gảy lại cho to lên) rồi mới tính nốt sau. */
  function makeMatcher(targets, opt) {
    const o = Object.assign({ tol: 35, fold: true, release: 60, hold: null, holdMs: 150 }, opt);
    const hold = (i) => (o.hold ? o.hold[i] : o.holdMs);
    let i = 0, since = -1, needRelease = false, offSince = -1, lowRms = Infinity;
    const results = targets.map(() => ({ cents: [], tries: 0, hitAt: null }));
    let startedAt = null;
    function feed(frame, now) {
      if (i >= targets.length) return { state: 'done', index: i };
      if (startedAt === null) startedAt = now;
      const f = frame && frame.freq;
      const c = f ? cents(f, targets[i], o.fold) : null;
      const on = c !== null && Math.abs(c) <= o.tol;
      if (needRelease) {
        if (frame && frame.rms) lowRms = Math.min(lowRms, frame.rms);
        if (!on) { if (offSince < 0) offSince = now; if (now - offSince >= o.release) needRelease = false; }
        else { offSince = -1; if (frame && frame.rms && lowRms < Infinity && frame.rms > lowRms * 1.6) needRelease = false; }
        if (needRelease) return { state: 'release', index: i, cents: c };
      }
      if (c !== null && Math.abs(c) <= 300) results[i].cents.push(c);
      if (on) {
        if (since < 0) { since = now; results[i].tries++; }
        if (now - since >= hold(i)) {
          results[i].hitAt = now - startedAt;
          const was = targets[i];
          i++; since = -1;
          const next = targets[i];
          needRelease = next !== undefined && Math.abs(cents(midiToFreq(was), next, o.fold)) < 1;
          offSince = -1; lowRms = frame && frame.rms ? frame.rms : Infinity;
          return { state: i >= targets.length ? 'done' : 'hit', index: i - 1, cents: c, hit: true };
        }
        return { state: 'holding', index: i, cents: c };
      }
      since = -1;
      return { state: c === null ? 'listen' : 'off', index: i, cents: c };
    }
    function summary() {
      const done = results.filter((r) => r.hitAt !== null);
      const near = done.map((r) => { const ok = r.cents.filter((x) => Math.abs(x) <= o.tol); return ok.reduce((a, b) => a + Math.abs(b), 0) / (ok.length || 1); });
      return {
        total: targets.length, done: done.length,
        avgCents: near.length ? Math.round(near.reduce((a, b) => a + b, 0) / near.length) : null,
        ms: done.length ? done[done.length - 1].hitAt : 0,
        perNote: results.map((r) => ({ hit: r.hitAt !== null, tries: r.tries })),
      };
    }
    return { feed, summary, get index() { return i; }, results };
  }

  return { DEGREES, KEYS, TUNINGS, PITCH, INSTRUMENTS, mod, midiToFreq, freqToMidi, pitchName, cents, parseNotes, stringMidi, noteMidi, noteLabel, nameOf, schedule, rms, yin, pluck, makeMatcher };
});
