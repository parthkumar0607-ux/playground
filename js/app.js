(() => {
  const $ = id => document.getElementById(id);
  let muted = PG.store.get('muted', false);
  let audio;

  PG.toast = message => {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    $('toasts').replaceChildren(el);
    setTimeout(() => el.remove(), 2600);
  };

  // Sounds are synthesised, so there are no audio files to load.
  PG.sound = (name = 'click') => {
    if (muted) return;
    const notes = { click: [320], pop: [440, 660], win: [523, 659, 784, 1046] }[name];
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      notes.forEach((freq, i) => {
        const osc = audio.createOscillator(), gain = audio.createGain();
        const t = audio.currentTime + i * 0.07;
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(gain).connect(audio.destination);
        osc.start(t);
        osc.stop(t + 0.13);
      });
    } catch (e) { /* audio unavailable */ }
  };

  PG.confetti = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#3454F5', '#D7F45B', '#FF705E', '#C7B5F5'];
    for (let i = 0; i < 40; i++) {
      const bit = document.createElement('i');
      bit.className = 'confetti';
      bit.style.cssText = `left:${Math.random() * 100}vw;background:${colors[i % 4]};animation-delay:${Math.random() * .5}s`;
      document.body.append(bit);
      setTimeout(() => bit.remove(), 2800);
    }
  };

  function renderMute() {
    $('mute').innerHTML = PG.icon(muted ? 'muted' : 'sound');
    $('mute').setAttribute('aria-pressed', String(muted));
    $('mute').setAttribute('aria-label', muted ? 'Unmute sounds' : 'Mute sounds');
  }

  function initMood() {
    const moods = [
      ['Assignment panic', 'Everyone suddenly remembers the deadline.'],
      ['Low battery', 'The 8 a.m. lecture claims more victims.'],
      ['Unhinged energy', 'Big plans. Zero planning.'],
      ['Canteen o\'clock', 'Chai first, consequences later.'],
      ['Delulu optimism', 'This semester will be different.']
    ];
    const day = new Date();
    const [title, text] = moods[(day.getDate() + day.getMonth()) % moods.length];
    $('mood-title').textContent = title;
    $('mood-text').textContent = text;

    const picks = ['Thriving', 'Surviving', 'Cooked'];
    const render = () => {
      const saved = PG.store.get('myMood', {});
      $('mood-picks').innerHTML = picks.map(p =>
        `<button class="chip" aria-pressed="${saved.day === PG.today() && saved.mood === p}" data-mood="${p}">${p}</button>`).join('');
    };
    $('mood-picks').addEventListener('click', e => {
      const chip = e.target.closest('[data-mood]');
      if (!chip) return;
      PG.store.set('myMood', { day: PG.today(), mood: chip.dataset.mood });
      PG.toast(`Mood logged: ${chip.dataset.mood}`);
      PG.sound('pop');
      render();
    });
    render();
  }

  // Refreshes the parts of Home that change while you use other rooms.
  PG.home = () => {
    const recent = PG.store.get('recent', []).filter(id => PG.games[id]);
    $('recent-list').innerHTML = recent.length
      ? recent.map(id => `<li><a class="chip" href="#/arcade/${id}">${PG.icon(id)} ${PG.games[id].name}</a></li>`).join('')
      : '<li><h2>Nothing yet.</h2><p>Your last games will show up here. <a href="#/arcade"><u>Play one</u></a>.</p></li>';
  };

  function initVisits() {
    const visits = new Set(PG.store.get('visits', []));
    visits.add(PG.today());
    PG.store.set('visits', [...visits]);
    const total = visits.size, el = $('visit-count');
    const start = performance.now();
    el.textContent = total;
    if (total > 1) requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 700));
      el.textContent = Math.round(total * t);
      if (t < 1) requestAnimationFrame(tick);
    });
  }

  function initStickers() {
    document.querySelectorAll('.sticker').forEach(el => {
      let x = 0, y = 0, from = null;
      el.addEventListener('pointerdown', e => {
        from = { x: e.clientX - x, y: e.clientY - y };
        el.setPointerCapture(e.pointerId);
        el.classList.add('dragging');
        PG.sound('click');
      });
      el.addEventListener('pointermove', e => {
        if (!from) return;
        x = e.clientX - from.x;
        y = e.clientY - from.y;
        el.style.setProperty('--x', x + 'px');
        el.style.setProperty('--y', y + 'px');
      });
      const drop = () => { from = null; el.classList.remove('dragging'); };
      el.addEventListener('pointerup', drop);
      el.addEventListener('pointercancel', drop);
    });
  }

  // Easter eggs: tap the logo 5 times, or type "chai".
  function initEggs() {
    let taps = 0, timer, typed = '';
    $('logo').addEventListener('click', () => {
      clearTimeout(timer);
      timer = setTimeout(() => (taps = 0), 1500);
      if (++taps === 5) { taps = 0; PG.confetti(); PG.sound('win'); PG.toast('Secret found: you are officially procrastinating.'); }
    });
    addEventListener('keydown', e => {
      if (e.target.closest('input, textarea, select')) return;
      typed = (typed + e.key.toLowerCase()).slice(-4);
      if (typed === 'chai') { typed = ''; PG.confetti(); PG.sound('win'); PG.toast('Chai break unlocked.'); }
    });
  }

  function init() {
    $('today-label').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    PG.theme.init();
    PG.challenges.init();
    Object.entries(PG.views).forEach(([id, view]) => view.mount($('page-' + id)));
    PG.nav.init();
    renderMute();
    $('mute').addEventListener('click', () => {
      muted = !muted;
      PG.store.set('muted', muted);
      renderMute();
      PG.toast(muted ? 'Sounds off' : 'Sounds on');
      PG.sound('pop');
    });
    $('surprise').addEventListener('click', () => {
      const rooms = PG.pages.slice(1);
      const pick = rooms[Math.floor(Math.random() * rooms.length)];
      PG.sound('pop');
      PG.toast(`Off to ${pick.name}`);
      location.hash = '#/' + pick.id;
    });
    document.querySelector('.skip').addEventListener('click', e => { e.preventDefault(); $('main').focus(); });
    initMood();
    initVisits();
    initStickers();
    initEggs();
  }
  init();
})();
