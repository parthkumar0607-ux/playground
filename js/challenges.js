PG.challenges = (() => {
  const list = [
    'Compliment a classmate on something that is not their outfit.',
    'Take notes for one whole lecture. By hand. We believe in you.',
    'Text a friend you have not spoken to in a month.',
    'Drink a full bottle of water before your next class.',
    'Sit somewhere new in the canteen today.',
    'Explain one thing from your syllabus to a friend in 60 seconds.',
    'Photograph the most dramatic sky you can find on campus.',
    'Reply to that one message you have been avoiding.',
    'Keep your phone in your bag for 30 minutes straight.',
    'Learn the name of someone who works on your campus.'
  ];
  const tasks = ['Narrate your walk to class like a nature documentary', 'Give your water bottle a name and a backstory',
    'Find the best bench on campus and rate it', 'Say "as per my last email" in a real sentence', 'Organise your bag like an adult'];
  const phrase = 'I will start my assignment early this time';
  let root, state, tap, typingFrom;

  const seed = str => [...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const done = () => PG.store.get('completedDays', []);
  const dayBefore = key => { const [y, m, d] = key.split('-').map(Number); return PG.today(new Date(y, m - 1, d - 1)); };

  function streaks() {
    const days = new Set(done());
    // Today not done yet does not break the streak until midnight.
    let day = days.has(PG.today()) ? PG.today() : dayBefore(PG.today()), current = 0;
    while (days.has(day)) { current++; day = dayBefore(day); }
    let best = 0, run = 0, previous;
    [...days].sort().forEach(d => {
      run = dayBefore(d) === previous ? run + 1 : 1;
      previous = d;
      best = Math.max(best, run);
    });
    return { current, best };
  }

  function load() {
    const day = PG.today();
    state = PG.store.get('challenge', null);
    if (!state || state.day !== day) state = { day, index: seed(day) % list.length, done: false };
  }

  function render() {
    load();
    document.querySelectorAll('[data-challenge-text]').forEach(e => (e.textContent = list[state.index]));
    document.querySelectorAll('[data-challenge-done]').forEach(e => (e.textContent = state.done ? '✓ Done (undo)' : 'I did it'));
    document.querySelectorAll('[data-challenge-reroll]').forEach(e => (e.hidden = state.done));
    document.getElementById('done-count').textContent = done().length;
    if (!root) return;
    const s = streaks(), days = new Set(done());
    PG.$('#streak', root).innerHTML = `<b class="big">${s.current}</b><span class="label">day streak · best ${s.best} · ${days.size} total</span>`;
    let key = PG.today();
    const last = [];
    for (let i = 0; i < 14; i++) { last.unshift(key); key = dayBefore(key); }
    PG.$('#dots', root).innerHTML = last.map(k => `<i class="${days.has(k) ? 'on' : ''}" title="${k}${days.has(k) ? ' done' : ''}"></i>`).join('');
    const t = PG.store.get('tasks', {});
    const ticked = t.day === PG.today() ? t.done : [];
    PG.$('#tasks', root).innerHTML = tasks.map((text, i) => `<label><input type="checkbox" data-task="${i}" ${ticked.includes(i) ? 'checked' : ''}> <span>${text}</span></label>`).join('');
  }

  function reroll() {
    load();
    state.index = (state.index + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    PG.store.set('challenge', state);
    PG.sound('pop'); render();
  }

  function toggle() {
    load();
    state.done = !state.done;
    PG.store.set('challenge', state);
    const days = new Set(done());
    state.done ? days.add(state.day) : days.delete(state.day);
    PG.store.set('completedDays', [...days]);
    if (state.done) { PG.sound('win'); PG.toast('Challenge complete. Main character behaviour.'); PG.confetti(); }
    render();
  }

  function stopTap() {
    if (!tap) return;
    clearInterval(tap.timer); tap = null;
    const b = PG.$('#tap', root);
    b.disabled = false; b.textContent = 'Start tapping';
  }

  function tapClick() {
    const b = PG.$('#tap', root), out = PG.$('#tap-out', root);
    if (tap) { tap.count++; b.textContent = `${tap.count} taps`; return PG.sound('click'); }
    let left = 10;
    tap = { count: 0 };
    b.textContent = 'Tap! Tap!'; out.textContent = '10s left';
    tap.timer = setInterval(() => {
      out.textContent = `${--left}s left`;
      if (left > 0) return;
      const n = tap.count, best = Math.max(n, PG.store.get('tapBest', 0));
      stopTap();
      PG.store.set('tapBest', best);
      out.textContent = `${n} taps in 10s · best ${best}`;
      // Short lock so a stray tap does not restart the round.
      b.disabled = true; setTimeout(() => (b.disabled = false), 1200);
      PG.sound('win');
    }, 1000);
  }

  function mount(el) {
    root = el;
    root.innerHTML = PG.head('Daily Challenges', 'Tiny dares.', 'One a day keeps the boredom away.') +
      `<div class="bento">
        <article class="card challenge"><p class="label">Today's challenge</p><h2 data-challenge-text></h2>
          <div class="row"><button class="btn btn-ink" data-challenge-done></button><button class="btn" data-challenge-reroll>Another one ↻</button></div></article>
        <article class="card counter"><div id="streak"></div><div id="dots" class="dots" aria-label="Last 14 days"></div></article>
        <article class="card half"><p class="label">Funny campus tasks · resets daily</p><div id="tasks" class="tasks"></div></article>
        <article class="card half"><p class="label">Mini challenge · tap frenzy</p><button class="btn btn-primary big-btn" id="tap">Start tapping</button><p id="tap-out" aria-live="polite">How many taps in 10 seconds?</p></article>
        <article class="card wide"><p class="label">Mini challenge · speed promise</p><p>Type this exactly: <b>${phrase}</b></p>
          <input id="type" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Type the sentence"><p id="type-out" aria-live="polite">The timer starts with your first letter.</p></article>
      </div>`;
    root.addEventListener('change', e => {
      if (e.target.dataset.task === undefined) return;
      PG.store.set('tasks', { day: PG.today(), done: [...root.querySelectorAll('[data-task]:checked')].map(c => Number(c.dataset.task)) });
      PG.sound('pop');
    });
    PG.$('#tap', root).addEventListener('click', tapClick);
    const input = PG.$('#type', root), out = PG.$('#type-out', root);
    input.addEventListener('paste', e => { e.preventDefault(); PG.toast('No pasting. Nice try.'); });
    input.addEventListener('input', () => {
      if (!input.value) { typingFrom = null; return; }
      typingFrom = typingFrom || performance.now();
      if (input.value.trim().toLowerCase() === phrase.toLowerCase()) {
        out.textContent = `Promise made in ${((performance.now() - typingFrom) / 1000).toFixed(1)}s. Now keep it.`;
        input.value = ''; typingFrom = null; PG.sound('win'); PG.confetti();
      } else out.textContent = phrase.toLowerCase().startsWith(input.value.toLowerCase()) ? 'Keep going…' : 'Typo spotted.';
    });
  }

  // Buttons exist on both Home and Challenges, so listen at document level.
  function init() {
    document.addEventListener('click', e => {
      if (e.target.closest('[data-challenge-reroll]')) reroll();
      else if (e.target.closest('[data-challenge-done]')) toggle();
    });
    render();
  }
  PG.views.challenges = { mount, show: render, hide: stopTap };
  return { init, streaks };
})();
