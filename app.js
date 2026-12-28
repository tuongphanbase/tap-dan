/* Giao diện trang tập đàn. Cần lib.js, data.js, audio.js nạp trước. */
(function () {
  'use strict';
  const L = window.TapDan, BAI = window.TapDanBai, audio = window.TapDanAudio.create();
  const $ = (id) => document.getElementById(id);
  const STORE = 'tap-dan:v1';

  const saved = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } })();
  const st = Object.assign({ inst: 'tranh', hoPitch: 0, hoOct: 4, mode: 'bac', tol: 35, fold: true, id: BAI[0].id }, saved);
  st.bpm = null;   // tốc độ theo bài, không lưu
  let matcher = null, timers = [], mode = 'idle';   // idle | demo | practice | tune

  const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ inst: st.inst, hoPitch: st.hoPitch, hoOct: st.hoOct, mode: st.mode, tol: st.tol, fold: st.fold, id: st.id })); } catch (e) { /* không lưu được thì thôi */ } };
  const ho = () => 12 * (st.hoOct + 1) + st.hoPitch;
  const lessons = () => BAI.filter((b) => !b.only || b.only === st.inst);
  const lesson = () => lessons().find((b) => b.id === st.id) || lessons()[0];
  const notes = () => L.parseNotes(lesson().notes);
  const targets = () => notes().map((n) => L.noteMidi(n, ho(), st.mode));

  /* ---------- Cài đặt ---------- */
  L.PITCH.forEach((p, i) => $('hoPitch').add(new Option(p, i)));
  [3, 4, 5].forEach((o) => $('hoOct').add(new Option('quãng ' + o, o)));
  document.querySelectorAll('input[name="inst"]').forEach((r) => {
    r.checked = r.value === st.inst;
    r.addEventListener('change', () => { st.inst = r.value; st.bpm = null; stopAll(); renderList(); renderLesson(); save(); });
  });
  $('hoPitch').value = st.hoPitch; $('hoOct').value = st.hoOct; $('mode').value = st.mode; $('tol').value = st.tol; $('fold').checked = st.fold;
  $('hoPitch').addEventListener('change', (e) => { st.hoPitch = +e.target.value; changed(); });
  $('hoOct').addEventListener('change', (e) => { st.hoOct = +e.target.value; changed(); });
  $('mode').addEventListener('change', (e) => { st.mode = e.target.value; changed(); });
  $('tol').addEventListener('change', (e) => { st.tol = +e.target.value; save(); });
  $('fold').addEventListener('change', (e) => { st.fold = e.target.checked; save(); });
  $('bpm').addEventListener('input', (e) => { st.bpm = +e.target.value; $('bpmText').textContent = st.bpm + ' phách/phút'; });
  function changed() { stopAll(); renderLesson(); save(); }

  /* ---------- Danh sách bài ---------- */
  function renderList() {
    const nav = $('list'); nav.textContent = '';
    let group = null;
    lessons().forEach((b) => {
      if (b.group !== group) { group = b.group; const h = document.createElement('h3'); h.textContent = group; nav.append(h); }
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'item'; btn.textContent = b.title; btn.dataset.id = b.id;
      btn.addEventListener('click', () => { st.id = b.id; st.bpm = null; stopAll(); renderLesson(); save(); });
      nav.append(btn);
    });
  }

  function renderLesson() {
    const b = lesson(); st.id = b.id;
    document.querySelectorAll('#list .item').forEach((x) => x.setAttribute('aria-current', x.dataset.id === b.id ? 'true' : 'false'));
    $('title').textContent = b.title;
    if (st.bpm === null) st.bpm = b.bpm;
    $('bpm').value = st.bpm; $('bpmText').textContent = st.bpm + ' phách/phút';
    const ns = notes(), h = ho(), inst = L.INSTRUMENTS[st.inst];
    const ol = $('notes'); ol.textContent = '';
    let outside = false;
    ns.forEach((n, i) => {
      const m = L.noteMidi(n, h, st.mode);
      if (m < inst.low || m > inst.high) outside = true;
      const li = document.createElement('li'), btn = document.createElement('button');
      btn.type = 'button'; btn.dataset.i = i; li.style.flexBasis = Math.round(58 * Math.min(4, Math.max(1, n.beats))) + 'px';
      btn.innerHTML = '<b></b><small></small>';
      btn.firstChild.textContent = L.noteLabel(n);
      btn.lastChild.textContent = L.pitchName(m);
      btn.title = 'Nghe nốt ' + L.noteLabel(n) + ' (' + L.pitchName(m) + ')' + (n.beats !== 1 ? ', ' + n.beats + ' phách' : '');
      btn.addEventListener('click', () => { if (mode !== 'practice') audio.play(m, 0, 0.9, st.inst); });
      li.append(btn); ol.append(li);
    });
    $('about').textContent = b.about + (outside ? ' Có nốt nằm ngoài tầm hay dùng của ' + inst.name.toLowerCase() + ', thử đổi quãng của hò.' : '');
    $('result').hidden = true;
    mark(-1);
    say('Bấm Nghe mẫu để nghe trước, hoặc Bắt đầu tập rồi đánh theo.');
  }

  function mark(cur, done) {
    document.querySelectorAll('#notes button').forEach((b) => {
      const i = +b.dataset.i;
      b.classList.toggle('now', i === cur);
      b.classList.toggle('done', done !== undefined && i < done);
    });
  }
  const say = (t, tone) => { const s = $('status'); s.textContent = t; s.dataset.tone = tone || ''; };

  /* ---------- Nghe mẫu ---------- */
  function demo() {
    stopAll();
    const ns = notes(), h = ho(), plan = L.schedule(ns, st.bpm);
    mode = 'demo'; setButtons();
    ns.forEach((n, i) => {
      audio.play(L.noteMidi(n, h, st.mode), plan[i].start, plan[i].dur, st.inst);
      timers.push(setTimeout(() => mark(i), plan[i].start * 1000 + 50));
    });
    const end = plan[plan.length - 1].start + plan[plan.length - 1].dur;
    timers.push(setTimeout(() => { mode = 'idle'; mark(-1); setButtons(); }, end * 1000 + 400));
    say('Đang phát mẫu ở ' + st.bpm + ' phách/phút.');
  }

  /* ---------- Tập ---------- */
  async function practice() {
    stopAll();
    const ns = notes(), tg = targets();
    const base = st.inst === 'bau' ? 220 : 120;
    const hold = ns.map((n) => (lesson().holdByBeats ? Math.min(2400, 500 * n.beats) : base));
    matcher = L.makeMatcher(tg, { tol: st.tol, fold: st.fold, hold });
    mode = 'practice'; setButtons(); $('result').hidden = true;
    mark(0, 0);
    say('Đang mở micro…');
    try {
      await audio.listen(onFrame);
      ask(0);
    } catch (e) {
      mode = 'idle'; setButtons(); mark(-1);
      say('Trang không mở được micro. Hãy cho phép trang dùng micro trong trình duyệt rồi bấm lại.', 'bad');
    }
  }
  function ask(i) { const n = notes()[i]; say('Đánh nốt ' + L.noteLabel(n) + ' (' + L.pitchName(targets()[i]) + ').'); }

  function onFrame(frame, t) {
    if (mode === 'tune') return showTune(frame);
    if (mode !== 'practice' || !matcher) return;
    const tg = targets(), r = matcher.feed(frame, t);
    showHeard(frame, r.state === 'done' ? null : tg[r.index]);
    if (r.hit) {
      mark(matcher.index, matcher.index);
      if (r.state === 'done') return finish();
      ask(matcher.index);
      return;
    }
    if (r.state === 'release') say('Ngắt tiếng rồi đánh lại ' + L.noteLabel(notes()[r.index]) + '.');
    else if (r.state === 'holding') say('Đúng rồi, giữ thêm chút.', 'good');
    else if (r.state === 'off') {
      const c = Math.round(r.cents);
      if (Math.abs(c) > 300) ask(r.index);
      else say((c > 0 ? 'Cao hơn ' : 'Thấp hơn ') + Math.abs(c) + ' cent, ' + (c > 0 ? 'hạ xuống một chút.' : 'nâng lên một chút.'), 'warn');
    }
  }

  function finish() {
    const s = matcher.summary();
    audio.mute(); mode = 'idle'; setButtons(); mark(-1, s.total);
    const hard = s.perNote.map((p, i) => (p.tries > 2 ? L.noteLabel(notes()[i]) : null)).filter(Boolean);
    const box = $('result'); box.hidden = false; box.textContent = '';
    const p1 = document.createElement('p'); p1.innerHTML = '<b></b>';
    p1.firstChild.textContent = 'Xong ' + s.done + '/' + s.total + ' nốt trong ' + Math.round(s.ms / 1000) + ' giây.';
    box.append(p1);
    if (s.avgCents !== null) { const p = document.createElement('p'); p.textContent = 'Lúc đúng, nốt lệch trung bình ' + s.avgCents + ' cent.'; box.append(p); }
    if (hard.length) { const p = document.createElement('p'); p.textContent = 'Các nốt phải đánh lại nhiều lần: ' + hard.join(', ') + '.'; box.append(p); }
    say('Xong bài. Bấm Tập lại từ đầu để tập lần nữa.', 'good');
    matcher = null;
  }

  /* ---------- Khung nghe và lên dây ---------- */
  function showHeard(frame, target) {
    if (!frame.freq) { $('heard').textContent = '–'; $('heardPitch').textContent = ''; needle(null); return; }
    const m = L.freqToMidi(frame.freq), nm = L.nameOf(m, ho(), st.mode);
    $('heard').textContent = nm.label;
    $('heardPitch').textContent = L.pitchName(m) + ' · ' + Math.round(frame.freq) + ' Hz';
    needle(target === null || target === undefined ? (m - Math.round(m)) * 100 : L.cents(frame.freq, target, st.fold));
  }
  function nearestString(m) {
    const h = ho(), steps = L.TUNINGS[st.mode].steps; let best = null;
    for (let oct = -3; oct <= 3; oct++) steps.forEach((s, deg) => { const x = h + 12 * oct + s; if (!best || Math.abs(m - x) < Math.abs(m - best.m)) best = { m: x, deg, oct }; });
    return best;
  }
  function showTune(frame) {
    if (!frame.freq) { showHeard(frame); return; }
    const m = L.freqToMidi(frame.freq), s = nearestString(m);
    $('heard').textContent = L.noteLabel({ deg: s.deg, oct: s.oct, press: 0 });
    $('heardPitch').textContent = 'dây ' + L.pitchName(s.m) + ' · nghe ' + Math.round(frame.freq) + ' Hz';
    needle((m - s.m) * 100);
  }
  function needle(c) {
    const n = $('needle');
    if (c === null) { n.style.opacity = 0.25; n.style.left = '50%'; $('centsText').textContent = '–'; return; }
    const v = Math.max(-50, Math.min(50, c));
    n.style.opacity = 1; n.style.left = (50 + v) + '%';
    n.dataset.ok = Math.abs(c) <= st.tol ? '1' : '0';
    $('centsText').textContent = (c > 0 ? '+' : '') + Math.round(c) + ' cent';
  }
  function zone() { $('zone').style.left = (50 - Math.min(50, st.tol)) + '%'; $('zone').style.width = 2 * Math.min(50, st.tol) + '%'; }
  $('tol').addEventListener('change', zone);

  async function tune() {
    if (mode === 'tune') { stopAll(); return; }
    stopAll(); mode = 'tune'; setButtons();
    try { await audio.listen(onFrame); say('Micro đang mở để lên dây. Đánh từng dây một.'); }
    catch (e) { mode = 'idle'; setButtons(); say('Trang không mở được micro. Hãy cho phép trang dùng micro trong trình duyệt rồi bấm lại.', 'bad'); }
  }

  /* ---------- Nút ---------- */
  function stopAll() {
    timers.forEach(clearTimeout); timers = []; audio.stop(); audio.mute();
    if (mode === 'practice') say('Đã dừng.');
    mode = 'idle'; matcher = null; setButtons(); mark(-1); needle(null); $('heard').textContent = '–'; $('heardPitch').textContent = '';
  }
  function setButtons() {
    $('start').hidden = mode === 'practice'; $('stop').hidden = mode !== 'practice';
    $('demo').textContent = mode === 'demo' ? 'Dừng mẫu' : 'Nghe mẫu';
    $('tune').textContent = mode === 'tune' ? 'Tắt micro' : 'Mở micro để lên dây';
  }
  $('demo').addEventListener('click', () => (mode === 'demo' ? stopAll() : demo()));
  $('start').addEventListener('click', practice);
  $('stop').addEventListener('click', stopAll);
  $('again').addEventListener('click', practice);
  $('tune').addEventListener('click', tune);

  renderList(); renderLesson(); zone(); setButtons();
})();
