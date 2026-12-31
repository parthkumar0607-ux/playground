PG.views.wrapped = (() => {
  let root, armed;
  const time = s => s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;

  function show() {
    armed = false;
    const stats = PG.stats.all();
    const games = Object.entries(PG.games).map(([id, g]) => ({ g, s: stats[id] })).filter(x => x.s && x.s.plays);
    const total = games.reduce((n, x) => n + x.s.plays, 0);
    const seconds = games.reduce((n, x) => n + x.s.seconds, 0);
    const top = [...games].sort((a, b) => b.s.plays - a.s.plays)[0];
    const quizzes = Object.values(PG.store.get('quizResults', {})).sort((a, b) => b.at - a.at);
    const days = PG.store.get('completedDays', []).length;
    const rounds = PG.store.get('party', {}).rounds || 0;
    const confessed = PG.store.get('confessions', []).length;
    const tile = (label, value, cls = '') => `<article class="card stat ${cls}"><p class="label">${label}</p><p class="stat-value">${value}</p></article>`;
    const empty = !total && !quizzes.length && !days && !rounds && !confessed;

    root.innerHTML = PG.head('Campus Wrapped', 'Your lore, so far.', 'Built only from your activity in this browser.') +
      (empty ? '<div class="card stage"><h2>Nothing to unwrap yet.</h2><p>Play a game or take a quiz, then come back.</p><a class="btn btn-primary" href="#/arcade">Go play</a></div>' :
      `<div class="tiles">
        ${tile('Most played game', top ? top.g.name : 'None yet', 'lead')}
        ${tile('Rounds played', total)}
        ${tile('Active game time', time(seconds))}
        ${tile('Quiz personality', quizzes.length ? quizzes[0].title : 'Untested', 'persona')}
        ${tile('Challenge days', days)}
        ${tile('Best streak', PG.challenges.streaks().best)}
        ${tile('Party rounds', rounds)}
        ${tile('Confessions written', confessed)}
      </div>
      <article class="card scores"><p class="label">Best scores</p><ul class="board">${games.filter(x => x.s.best !== null).map(x => `<li><span>${x.g.name}</span><b>${x.s.best}${x.g.unit}</b></li>`).join('') || '<li>Finish a game to set one.</li>'}</ul></article>
      <div class="row center"><button class="btn btn-primary" data-wrap="share">Share my Wrapped</button><button class="btn" data-wrap="save">Download card</button></div>`) +
      '<p class="row center"><button class="chip" data-wrap="reset">Erase all my data</button></p>';

    root.card = { kicker: 'My Campus Wrapped', title: quizzes.length ? quizzes[0].title : 'Professional Procrastinator', color: '#3454F5',
      lines: [`Favourite game: ${top ? top.g.name : 'none yet'}`, `Rounds played: ${total}`, `Challenge days: ${days}`, `Game time: ${time(seconds)}`] };
  }

  function mount(el) {
    root = el;
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-wrap]');
      if (!b) return;
      if (b.dataset.wrap === 'share') PG.shareCard(root.card);
      else if (b.dataset.wrap === 'save') PG.saveCard(root.card);
      else if (!armed) { armed = true; b.textContent = 'Tap again to erase everything'; }
      else {
        try { Object.keys(localStorage).filter(k => k.startsWith('pg:')).forEach(k => localStorage.removeItem(k)); } catch (err) { /* nothing stored */ }
        location.hash = '#/home';
        location.reload();
      }
    });
  }
  return { mount, show };
})();
