PG.views.party = (() => {
  const questions = ['bunk an exam?', 'become a millionaire?', 'fall in love first?', 'survive a zombie apocalypse?',
    'sleep through their own viva?', 'become famous by accident?', 'text their ex at 2 a.m.?', 'start a startup and pivot four times?',
    'cry over a group project?', 'forget their own birthday plans?', 'befriend the canteen staff?', 'get a job first?',
    'move abroad and never call?', 'win a reality show?', 'adopt five stray dogs?', 'laugh at the worst possible moment?',
    'say "on the way" from bed?', 'become a professor at this college?', 'spend their whole budget on food?', 'still be your friend in 20 years?'];
  let root;
  const load = () => Object.assign({ players: [], game: null, rounds: 0 }, PG.store.get('party', {}));
  const save = s => PG.store.set('party', s);
  const deal = () => PG.shuffle(questions.map((_, i) => i));

  function draw() {
    const s = load(), g = s.game;
    const head = PG.head('Party Games', 'Who\'s most likely to…', 'Pass one phone around. Read the card, point on three, tap the winner.');
    if (!g) {
      root.innerHTML = head + `<div class="card stage"><p class="label">Players (2 to 10)</p>
        <form class="row" id="p-form"><input id="p-name" maxlength="16" placeholder="Name" aria-label="Player name" required><button class="btn">Add player</button></form>
        <div class="chips">${s.players.map((p, i) => `<button class="chip" data-remove="${i}" aria-label="Remove ${PG.esc(p)}">${PG.esc(p)} ✕</button>`).join('')}</div>
        <button class="btn btn-primary" data-party="start" ${s.players.length < 2 ? 'disabled' : ''}>Start game</button></div>`;
    } else if (g.over) {
      const ranked = s.players.map((p, i) => [p, g.scores[i]]).sort((a, b) => b[1] - a[1]);
      root.innerHTML = head + `<div class="card stage"><h2>Final accusations</h2><p class="label">${g.round} rounds played</p>
        <ol class="board">${ranked.map(([p, n]) => `<li><span>${PG.esc(p)}</span><b>${n}</b></li>`).join('')}</ol>
        <button class="btn btn-primary" data-party="start">Play again</button><button class="btn" data-party="edit">Change players</button></div>`;
    } else {
      root.innerHTML = head + `<div class="card stage question"><p class="label">Round ${g.round + 1}</p>
        <h2>Who is most likely to ${questions[g.deck[g.at]]}</h2></div>
        <div class="votes">${s.players.map((p, i) => `<button class="btn" data-vote="${i}">${PG.esc(p)} <small>${g.scores[i]}</small></button>`).join('')}</div>
        <div class="row center"><button class="chip" data-party="skip">Skip question</button><button class="chip" data-party="end">End game</button></div>`;
    }
  }

  // Move to the next card; reshuffle once every question has been seen.
  const advance = g => { if (++g.at >= g.deck.length) { g.deck = deal(); g.at = 0; } };

  function mount(el) {
    root = el;
    root.addEventListener('submit', e => {
      e.preventDefault();
      const s = load(), name = PG.$('#p-name', root).value.trim();
      if (!name) return;
      if (s.players.length >= 10) return PG.toast('10 players max');
      if (s.players.some(p => p.toLowerCase() === name.toLowerCase())) return PG.toast('That name is taken');
      s.players.push(name); save(s); PG.sound('pop'); draw(); PG.$('#p-name', root).focus();
    });
    root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const s = load(), d = b.dataset, g = s.game;
      if (d.remove !== undefined) s.players.splice(Number(d.remove), 1);
      else if (d.party === 'start') s.game = { deck: deal(), at: 0, round: 0, scores: s.players.map(() => 0), over: false };
      else if (d.vote !== undefined) { g.scores[d.vote]++; g.round++; s.rounds++; advance(g); PG.toast(`${s.players[d.vote]} takes this one`); }
      else if (d.party === 'skip') advance(g);
      else if (d.party === 'end') { g.over = true; PG.confetti(); }
      else if (d.party === 'edit') s.game = null;
      else return;
      save(s); PG.sound('pop'); draw();
    });
  }
  return { mount, show: draw };
})();
