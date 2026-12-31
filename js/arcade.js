// Each game: setup(stage, api) draws itself and returns an optional cleanup function.
PG.games = {
  ttt: {
    name: 'Tic Tac Toe', unit: '', label: 'Best win streak',
    help: 'You are X. Get three in a row before the computer does. Chill plays randomly; Sharp never loses.',
    setup(el, api) {
      const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      const winner = b => { const l = lines.find(([x,y,z]) => b[x] && b[x] === b[y] && b[x] === b[z]); return l ? b[l[0]] : b.every(Boolean) ? 'draw' : null; };
      const minimax = (b, turn) => {
        const w = winner(b);
        if (w) return { score: w === 'O' ? 1 : w === 'X' ? -1 : 0 };
        const moves = b.map((v, i) => i).filter(i => !b[i]).map(i => {
          b[i] = turn;
          const score = minimax(b, turn === 'O' ? 'X' : 'O').score;
          b[i] = '';
          return { i, score };
        });
        return moves.reduce((a, m) => (turn === 'O' ? m.score > a.score : m.score < a.score) ? m : a);
      };
      let board = Array(9).fill(''), busy = false, over = false, timer;
      const tally = api.session.ttt = api.session.ttt || { w: 0, l: 0, d: 0, streak: 0, level: 'chill' };
      el.innerHTML = `<div class="chips"><button class="chip" data-level="chill">Chill</button><button class="chip" data-level="sharp">Sharp</button></div>
        <p class="status" aria-live="polite">Your move</p><div class="ttt">${board.map((_, i) => `<button data-cell="${i}" aria-label="Square ${i + 1}"></button>`).join('')}</div><p class="label score"></p>`;
      const draw = () => {
        el.querySelectorAll('[data-cell]').forEach((c, i) => (c.textContent = board[i]));
        el.querySelectorAll('[data-level]').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.level === tally.level)));
        PG.$('.score', el).textContent = `Wins ${tally.w} · Losses ${tally.l} · Draws ${tally.d}`;
      };
      const finish = () => {
        const w = winner(board);
        if (!w) return false;
        over = true;
        if (w === 'X') { tally.w++; tally.streak++; api.record(tally.streak); api.win(); }
        else if (w === 'O') { tally.l++; tally.streak = 0; }
        else tally.d++;
        PG.$('.status', el).textContent = w === 'X' ? 'You win!' : w === 'O' ? 'Computer wins.' : 'Draw.';
        return true;
      };
      el.onclick = e => {
        const level = e.target.dataset.level;
        if (level) { if (level !== tally.level) { tally.level = level; tally.streak = 0; api.restart(); } return; }
        const i = e.target.dataset.cell;
        if (i === undefined || board[i] || busy || over) return;
        if (board.every(v => !v)) api.start();
        board[i] = 'X'; PG.sound('click');
        if (!finish()) {
          busy = true;
          timer = setTimeout(() => {
            const free = board.map((v, n) => n).filter(n => !board[n]);
            board[tally.level === 'sharp' ? minimax([...board], 'O').i : PG.pick(free)] = 'O';
            busy = false; finish(); draw();
          }, 350);
        }
        draw();
      };
      draw();
      return () => clearTimeout(timer);
    }
  },

  rps: {
    name: 'Rock Paper Scissors', unit: '', label: 'Best win streak',
    help: 'Pick a move. Rock beats scissors, scissors beats paper, paper beats rock.',
    setup(el, api) {
      const moves = { rock: '✊', paper: '✋', scissors: '✌️' }, beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
      let you = 0, cpu = 0, streak = 0, started = false;
      el.innerHTML = `<p class="duel">❔ <small>vs</small> ❔</p><p class="status" aria-live="polite">Choose your weapon</p>
        <div class="row center">${Object.entries(moves).map(([k, v]) => `<button class="btn big-btn" data-move="${k}" aria-label="${k}">${v}</button>`).join('')}</div><p class="label score">You 0 · CPU 0</p>`;
      el.onclick = e => {
        const b = e.target.closest('[data-move]');
        if (!b) return;
        if (!started) { started = true; api.start(); }
        const mine = b.dataset.move, theirs = PG.pick(Object.keys(moves));
        let message = 'Tie. Again!';
        if (beats[mine] === theirs) { you++; streak++; message = 'You win!'; api.record(streak); PG.sound('win'); }
        else if (mine !== theirs) { cpu++; streak = 0; message = 'CPU wins.'; PG.sound('click'); }
        else PG.sound('pop');
        PG.$('.duel', el).innerHTML = `${moves[mine]} <small>vs</small> ${moves[theirs]}`;
        PG.$('.status', el).textContent = message;
        PG.$('.score', el).textContent = `You ${you} · CPU ${cpu} · Streak ${streak}`;
      };
    }
  },

  guess: {
    name: 'Number Guessing', unit: ' guesses', label: 'Fewest', lower: true,
    help: 'I am thinking of a number from 1 to 100. Guess it in as few tries as possible.',
    setup(el, api) {
      const secret = 1 + Math.floor(Math.random() * 100);
      let tries = 0, over = false;
      el.innerHTML = `<p class="status" aria-live="polite">Guess a number from 1 to 100</p>
        <form class="row center"><input type="number" min="1" max="100" required inputmode="numeric" aria-label="Your guess"><button class="btn btn-primary">Guess</button></form><p class="label score">Tries 0</p><p class="history"></p>`;
      PG.$('form', el).onsubmit = e => {
        e.preventDefault();
        const input = PG.$('input', el), n = Number(input.value);
        if (over) return;
        if (!Number.isInteger(n) || n < 1 || n > 100) return PG.toast('Whole numbers, 1 to 100');
        if (!tries) api.start();
        tries++;
        over = n === secret;
        PG.$('.status', el).textContent = over ? `Got it in ${tries}!` : n < secret ? 'Higher ↑' : 'Lower ↓';
        PG.$('.score', el).textContent = `Tries ${tries}`;
        PG.$('.history', el).textContent += `${n}${over ? ' ✓' : n < secret ? '↑' : '↓'}  `;
        if (over) { api.record(tries); api.win(); } else PG.sound('click');
        input.value = ''; input.focus();
      };
    }
  },

  reaction: {
    name: 'Reaction Time', unit: ' ms', label: 'Fastest', lower: true,
    help: 'Tap the box, wait for it to turn lime, then tap as fast as you can. Tapping early does not count.',
    setup(el, api) {
      let state = 'idle', timer, from;
      const times = [];
      el.innerHTML = '<button class="pad">Tap to start</button><p class="label score">No attempts yet</p>';
      const pad = PG.$('.pad', el);
      const set = (next, text) => { state = next; pad.dataset.state = next; pad.textContent = text; };
      pad.onpointerdown = press;
      pad.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); press(); } };
      function press() {
        if (state === 'idle') {
          api.start();
          set('wait', 'Wait for lime…');
          timer = setTimeout(() => { set('go', 'TAP!'); from = performance.now(); }, 1200 + Math.random() * 2500);
        } else if (state === 'wait') {
          clearTimeout(timer);
          set('idle', 'Too early! Tap to retry');
        } else {
          const ms = Math.round(performance.now() - from);
          times.push(ms); api.record(ms); PG.sound('pop');
          set('idle', `${ms} ms. Tap to go again`);
          PG.$('.score', el).textContent = `Attempts ${times.length} · Average ${Math.round(times.reduce((a, b) => a + b) / times.length)} ms`;
        }
      }
      return () => clearTimeout(timer);
    }
  },

  memory: {
    name: 'Memory Cards', unit: ' moves', label: 'Fewest', lower: true,
    help: 'Flip two cards at a time and match all eight pairs in as few moves as possible.',
    setup(el, api) {
      const faces = ['☕', '📚', '🎧', '🍕', '🛵', '🎓', '🐸', '🌵'];
      const deck = PG.shuffle([...faces, ...faces]);
      let open = [], found = 0, moves = 0, timer;
      el.innerHTML = `<p class="label score" aria-live="polite">Moves 0 · Pairs 0/8</p><div class="memory">${deck.map((_, i) => `<button data-card="${i}" aria-label="Hidden card ${i + 1}">?</button>`).join('')}</div>`;
      const show = (i, up) => {
        const c = PG.$(`[data-card="${i}"]`, el);
        c.textContent = up ? deck[i] : '?';
        c.classList.toggle('up', up);
        c.setAttribute('aria-label', up ? `Card ${deck[i]}` : `Hidden card ${i + 1}`);
      };
      el.onclick = e => {
        const c = e.target.closest('[data-card]');
        if (!c || open.length === 2 || c.classList.contains('up')) return;
        const i = Number(c.dataset.card);
        if (!moves && !open.length) api.start();
        show(i, true); open.push(i); PG.sound('click');
        if (open.length < 2) return;
        moves++;
        if (deck[open[0]] === deck[open[1]]) {
          found++; open = []; PG.sound('pop');
          if (found === 8) { api.record(moves); api.win(); }
        } else timer = setTimeout(() => { open.forEach(n => show(n, false)); open = []; }, 800);
        PG.$('.score', el).textContent = found === 8 ? `Cleared in ${moves} moves!` : `Moves ${moves} · Pairs ${found}/8`;
      };
      return () => clearTimeout(timer);
    }
  },

  g2048: {
    name: '2048', unit: ' points', label: 'High score',
    help: 'Slide tiles with arrow keys, WASD, a swipe or the buttons. Equal tiles merge. Reach 2048.',
    setup(el, api) {
      let grid = Array(16).fill(0), score = 0, moved = false, won = false, start = null;
      const spawn = () => {
        const free = grid.map((v, i) => i).filter(i => !grid[i]);
        if (free.length) grid[PG.pick(free)] = Math.random() < 0.9 ? 2 : 4;
      };
      // Indices of each line, ordered from the side the tiles slide towards.
      const lines = dir => [0, 1, 2, 3].map(a => [0, 1, 2, 3].map(b =>
        ({ left: a * 4 + b, right: a * 4 + 3 - b, up: b * 4 + a, down: (3 - b) * 4 + a })[dir]));
      const slide = (from, dir) => {
        const next = [...from];
        let gained = 0;
        lines(dir).forEach(line => {
          const tiles = line.map(i => from[i]).filter(Boolean), out = [];
          for (let i = 0; i < tiles.length; i++) {
            if (tiles[i] === tiles[i + 1]) { out.push(tiles[i] * 2); gained += tiles[i] * 2; i++; }
            else out.push(tiles[i]);
          }
          line.forEach((cell, i) => (next[cell] = out[i] || 0));
        });
        return { next, gained, changed: next.some((v, i) => v !== from[i]) };
      };
      el.innerHTML = `<p class="label score"></p><p class="status" aria-live="polite">Make a move</p><div class="g2048"></div>
        <div class="row center">${[['left', '←'], ['up', '↑'], ['down', '↓'], ['right', '→']].map(([d, a]) => `<button class="btn" data-dir="${d}" aria-label="Move ${d}">${a}</button>`).join('')}</div>`;
      const board = PG.$('.g2048', el);
      const draw = () => {
        board.innerHTML = grid.map(v => `<div class="t${v > 2048 ? 2048 : v}">${v || ''}</div>`).join('');
        PG.$('.score', el).textContent = `Score ${score}`;
      };
      const move = dir => {
        const r = slide(grid, dir);
        if (!r.changed) return;
        if (!moved) { moved = true; api.start(); }
        grid = r.next; score += r.gained; spawn(); draw(); PG.sound('click');
        if (score) api.record(score, true);
        const status = PG.$('.status', el);
        status.textContent = 'Keep going';
        if (!won && grid.includes(2048)) { won = true; api.win(); }
        if (won) status.textContent = 'You reached 2048! Keep sliding.';
        if (!['left', 'right', 'up', 'down'].some(d => slide(grid, d).changed)) status.textContent = 'Game over. Hit restart.';
      };
      const key = e => {
        const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' }[e.key];
        if (dir && !e.ctrlKey && !e.metaKey) { e.preventDefault(); move(dir); }
      };
      el.onclick = e => { const b = e.target.closest('[data-dir]'); if (b) move(b.dataset.dir); };
      board.onpointerdown = e => { start = [e.clientX, e.clientY]; board.setPointerCapture(e.pointerId); };
      board.onpointerup = e => {
        if (!start) return;
        const dx = e.clientX - start[0], dy = e.clientY - start[1];
        start = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 25) move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      };
      document.addEventListener('keydown', key);
      spawn(); spawn(); draw();
      return () => document.removeEventListener('keydown', key);
    }
  }
};

PG.views.arcade = (() => {
  let root, current, cleanup, clock, lastInput = 0;
  const session = {};
  const bestText = id => {
    const s = PG.stats.all()[id], g = PG.games[id];
    return s && s.best !== null ? `${g.label}: ${s.best}${g.unit}` : 'No high score yet';
  };

  function stop() {
    if (cleanup) cleanup();
    cleanup = null;
    clearInterval(clock);
  }

  function launch() {
    stop();
    const id = current, game = PG.games[id];
    root.innerHTML = `<div class="column"><a class="back" href="#/arcade">← All games</a>
      <div class="card game"><div class="row between game-head"><h2>${game.name}</h2><button class="btn" data-restart>Restart ↻</button></div>
      <details><summary>How to play</summary><p>${game.help}</p></details>
      <p class="label best">${bestText(id)}</p><div class="play"></div></div></div>`;
    const api = {
      session,
      restart: launch,
      start: () => PG.stats.play(id),
      win: () => { PG.sound('win'); PG.confetti(); },
      record(value, quiet) {
        if (PG.stats.best(id, value, game.lower)) {
          PG.$('.best', root).textContent = bestText(id);
          if (!quiet) PG.toast('New high score!');
        }
      }
    };
    cleanup = game.setup(PG.$('.play', root), api);
    // Count a second only while the tab is visible and you touched the game in the last 30s.
    lastInput = 0;
    clock = setInterval(() => {
      if (!document.hidden && lastInput && Date.now() - lastInput < 30000) PG.stats.update(id, s => s.seconds++);
    }, 1000);
  }

  function mount(el) {
    root = el;
    const touched = () => (lastInput = Date.now());
    root.addEventListener('pointerdown', touched);
    document.addEventListener('keydown', () => { if (!root.hidden) touched(); });
    root.addEventListener('click', e => { if (e.target.closest('[data-restart]')) launch(); });
  }

  function show(sub) {
    stop();
    current = PG.games[sub] ? sub : null;
    if (current) return launch();
    root.innerHTML = PG.head('Campus Arcade', 'Insert zero coins.', 'Six games. Your high scores stay on this device.') +
      `<div class="tiles">${Object.entries(PG.games).map(([id, g]) => `<a class="card tile" href="#/arcade/${id}">
        ${PG.icon(id)}<h2>${g.name}</h2><p class="label">${bestText(id)}</p></a>`).join('')}</div>`;
  }
  return { mount, show, hide: stop };
})();
