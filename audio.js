/* Tiếng mẫu và micro. Cần lib.js nạp trước.
 *   const a = TapDanAudio.create();
 *   a.play(midi, khi_nào_giây, dài_giây, 'tranh' | 'bau')   phát một nốt; trả về giờ của AudioContext lúc nốt vang
 *   a.stop()                                                 tắt mọi nốt đang chờ
 *   await a.listen((frame, giờ_ms) => ...)                    mở micro, gọi khoảng 30 lần mỗi giây
 *   a.mute()                                                  tắt micro
 * Tiếng từ micro chỉ được tính ngay trong trình duyệt, không ghi lại, không gửi đi đâu. */
(function (root) {
  'use strict';
  const L = root.TapDan;

  function create() {
    let ctx = null, out = null, voices = [], stream = null, raf = 0;
    const cache = new Map();

    function ensure() {
      if (!ctx) {
        const AC = root.AudioContext || root.webkitAudioContext;
        ctx = new AC();
        out = ctx.createGain(); out.gain.value = 0.7; out.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    function tranh(freq, at, dur) {
      const key = Math.round(freq * 10);
      let buf = cache.get(key);
      if (!buf) {
        const data = L.pluck(freq, ctx.sampleRate, Math.min(3, Math.max(1.2, dur + 0.8)), key);
        buf = ctx.createBuffer(1, data.length, ctx.sampleRate); buf.copyToChannel(data, 0);
        cache.set(key, buf);
      }
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buf; g.gain.value = 0.9;
      g.gain.setValueAtTime(0.9, at + dur + 0.3); g.gain.linearRampToValueAtTime(0, at + dur + 0.45);
      src.connect(g); g.connect(out); src.start(at); src.stop(at + dur + 0.5);
      return [src];
    }

    /* Đàn bầu nghe gần như tiếng sáo trong: âm gốc mạnh, bồi âm nhẹ, rung chậm sau nửa giây. */
    function bau(freq, at, dur) {
      const g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = 5.2; depth.gain.setValueAtTime(0, at); depth.gain.linearRampToValueAtTime(0, at + 0.45); depth.gain.linearRampToValueAtTime(14, at + 0.9);
      lfo.connect(depth);
      const parts = [[1, 1], [2, 0.18], [3, 0.06]].map(([h, v]) => {
        const o = ctx.createOscillator(), og = ctx.createGain();
        o.type = 'sine'; o.frequency.value = freq * h; og.gain.value = v;
        depth.connect(o.detune); o.connect(og); og.connect(g);
        o.start(at); o.stop(at + dur + 0.4);
        return o;
      });
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.5, at + 0.04);
      g.gain.setValueAtTime(0.5, at + Math.max(0.05, dur - 0.05)); g.gain.exponentialRampToValueAtTime(0.001, at + dur + 0.35);
      g.connect(out); lfo.start(at); lfo.stop(at + dur + 0.4);
      return parts.concat(lfo);
    }

    function play(midi, when, dur, kind) {
      ensure();
      const at = ctx.currentTime + 0.05 + (when || 0);
      const made = (kind === 'bau' ? bau : tranh)(L.midiToFreq(midi), at, dur || 0.6);
      voices.push(...made);
      made[0].onended = () => { voices = voices.filter((v) => !made.includes(v)); };
      return at;
    }

    function stop() { voices.forEach((v) => { try { v.stop(); } catch (e) { /* đã dừng */ } }); voices = []; }

    async function listen(cb) {
      ensure();
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
      an.fftSize = 2048; src.connect(an);
      const buf = new Float32Array(an.fftSize);
      let last = 0;
      const loop = (t) => {
        raf = root.requestAnimationFrame(loop);
        if (t - last < 30) return;
        last = t;
        an.getFloatTimeDomainData(buf);
        const level = L.rms(buf);
        const p = level > 0.008 ? L.yin(buf, ctx.sampleRate) : null;
        cb({ freq: p && p.clarity > 0.75 ? p.freq : null, rms: level, clarity: p ? p.clarity : 0 }, t);
      };
      raf = root.requestAnimationFrame(loop);
    }

    function mute() {
      root.cancelAnimationFrame(raf); raf = 0;
      if (stream) stream.getTracks().forEach((tr) => tr.stop());
      stream = null;
    }

    return { play, stop, listen, mute, get listening() { return !!stream; }, now: () => (ctx ? ctx.currentTime : 0) };
  }

  root.TapDanAudio = { create };
})(typeof self !== 'undefined' ? self : this);
