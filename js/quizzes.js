PG.views.lab = (() => {
  // Type quizzes: the nth answer of every question points to the nth result.
  const quizzes = {
    student: {
      title: 'What type of college student are you?',
      questions: [
        ['It is 9 a.m. You are…', 'In the front row', 'Asleep', 'At the canteen', 'Running a club meeting'],
        ['Exam is tomorrow. You…', 'Revise your neat notes', 'Start the syllabus at 2 a.m.', 'Ask friends what is important', 'Study between two events'],
        ['Group project role?', 'Does everything', 'Appears at the deadline', 'Brings snacks and vibes', 'Makes the schedule'],
        ['Your bag contains…', 'Highlighters', 'A single pen, borrowed', 'Cards and chips', 'Three lanyards'],
        ['Free period plan?', 'Library', 'Nap', 'Gossip', 'Organise something']
      ],
      results: [
        ['The Topper', 'Colour-coded and terrifyingly prepared.'],
        ['The Last-Minute Legend', 'Powered by panic. Somehow it works.'],
        ['The Canteen Resident', 'Your real degree is in hanging out.'],
        ['The Club Overlord', 'Booked, busy, and carrying a lanyard.']
      ]
    },
    campus: {
      title: 'What is your campus personality?',
      questions: [
        ['At the college fest you are…', 'On stage', 'Behind the camera', 'Finding the food', 'Leaving early'],
        ['Pick a spot.', 'Main lawn', 'Rooftop', 'Food stall', 'Quiet corner'],
        ['Your phone is mostly…', 'Stories', 'Aesthetic photos', 'Food orders', 'On silent'],
        ['A stranger says hi. You…', 'Make a new best friend', 'Smile mysteriously', 'Ask where they got that snack', 'Look behind you'],
        ['Dream weekend?', 'House party', 'Photo walk', 'Street food crawl', 'Bed and a series']
      ],
      results: [
        ['Main Character', 'The campus is your set and everyone knows it.'],
        ['The Aesthetic One', 'You see golden hour before anyone else.'],
        ['Snack Scout', 'You know every price on every stall.'],
        ['Friendly Ghost', 'Rarely seen. Always passing somehow.']
      ]
    },
    cooked: {
      title: 'How cooked are you academically?', scored: true,
      questions: [
        ['Attendance right now?', 'Comfortably safe', 'Just above the line', 'Negotiable', 'What attendance?'],
        ['Assignments pending?', 'None', 'One or two', 'A small pile', 'I stopped counting'],
        ['Syllabus covered?', 'Most of it', 'Half', 'The first unit', 'There is a syllabus?'],
        ['Your notes are…', 'Complete', 'Patchy', 'Photos of a friend\'s notes', 'Imaginary'],
        ['Sleep before exams?', 'A full night', 'A few hours', 'A nap', 'Sleep is a myth']
      ],
      results: [
        ['Raw', 'Barely warm. Please share your secrets.'],
        ['Medium', 'Slightly toasted, fully recoverable.'],
        ['Well Done', 'Smoke detected. Open a book today.'],
        ['Deep Fried', 'Crispy. Ask for help, make a list, start small.']
      ]
    },
    friend: {
      title: 'What is your friendship personality?',
      questions: [
        ['A friend is sad. You…', 'Listen for hours', 'Make them laugh', 'Make an action plan', 'Send food'],
        ['In the group chat you…', 'Check on everyone', 'Send memes', 'Fix the dates', 'React only'],
        ['On a trip you carry…', 'Tissues', 'The speaker', 'All the tickets', 'Snacks'],
        ['Birthday move?', 'A long letter', 'A surprise prank', 'A planned party', 'Cake at midnight'],
        ['Friends call you when…', 'They need to vent', 'They are bored', 'They are lost', 'They are hungry']
      ],
      results: [
        ['The Therapist Friend', 'Unpaid, unlicensed, deeply loved.'],
        ['The Entertainer', 'The chat dies without you.'],
        ['The Planner', 'Without you nothing ever happens.'],
        ['The Snack Provider', 'Love is a shared packet of chips.']
      ]
    }
  };
  const colors = ['#3454F5', '#FF705E', '#D7F45B', '#C7B5F5'];
  let root, id, step, answers, timer;

  function menu() {
    const done = PG.store.get('quizResults', {});
    root.innerHTML = PG.head('Personality Lab', 'Know thyself-ish.', 'Deeply unscientific. Extremely shareable.') +
      `<div class="tiles">${Object.entries(quizzes).map(([key, q], n) => `<a class="card tile q${n}" href="#/lab/${key}">
        <span class="num">0${n + 1}</span><h2>${q.title}</h2>
        <p class="label">${done[key] ? 'Last result: ' + done[key].title : q.questions.length + ' questions'}</p></a>`).join('')}</div>`;
  }

  function question() {
    const q = quizzes[id].questions[step];
    const total = quizzes[id].questions.length;
    root.innerHTML = `<div class="column"><a class="back" href="#/lab">← All quizzes</a>
      <div class="card stage"><p class="label">Question ${step + 1} of ${total}</p>
      <progress max="${total}" value="${step}">${step} of ${total}</progress>
      <h2>${q[0]}</h2>
      <div class="options">${q.slice(1).map((o, i) => `<button class="option" data-answer="${i}">${o}</button>`).join('')}</div>
      ${step ? '<button class="chip" data-quiz="back">← Previous</button>' : ''}</div></div>`;
  }

  function score() {
    const quiz = quizzes[id];
    if (quiz.scored) {
      const sum = answers.reduce((a, b) => a + b, 0), max = quiz.questions.length * 3;
      return { index: Math.min(3, Math.floor(sum / (max + 1) * 4)), percent: Math.round(sum / max * 100) };
    }
    const tally = [0, 0, 0, 0];
    answers.forEach(a => tally[a]++);
    const top = Math.max(...tally);
    // On a tie, the most recent answer among the leaders wins.
    return { index: [...answers].reverse().find(a => tally[a] === top) };
  }

  function result() {
    const quiz = quizzes[id], r = score();
    const [title, text] = quiz.results[r.index];
    const lines = r.percent === undefined ? [text] : [`Cooked level: ${r.percent}%`, text];
    const card = { kicker: quiz.title, title, lines, color: colors[r.index] };
    const saved = PG.store.get('quizResults', {});
    saved[id] = { title, at: Date.now() };
    PG.store.set('quizResults', saved);
    root.innerHTML = `<div class="column"><a class="back" href="#/lab">← All quizzes</a>
      <div class="card result r${r.index}"><p class="label">${quiz.title}</p><h1>${title}</h1>${lines.map(l => `<p>${l}</p>`).join('')}<p class="label">PLAYGROUND®</p></div>
      <div class="row center"><button class="btn btn-primary" data-quiz="share">Share</button>
      <button class="btn" data-quiz="save">Download card</button><button class="btn" data-quiz="again">Restart</button></div></div>`;
    root.card = card;
    PG.sound('win'); PG.confetti();
  }

  function start() { step = 0; answers = []; question(); }

  function mount(el) {
    root = el;
    root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.answer !== undefined) {
        answers[step] = Number(b.dataset.answer);
        step++; PG.sound('pop');
        if (step < quizzes[id].questions.length) return question();
        root.innerHTML = '<div class="card stage loading" role="status"><span class="spinner"></span><h2>Consulting the canteen oracle…</h2></div>';
        timer = setTimeout(result, 900);
      } else if (b.dataset.quiz === 'back') { step--; question(); }
      else if (b.dataset.quiz === 'again') start();
      else if (b.dataset.quiz === 'share') PG.shareCard(root.card);
      else if (b.dataset.quiz === 'save') PG.saveCard(root.card);
    });
  }

  function show(sub) {
    clearTimeout(timer);
    id = quizzes[sub] ? sub : null;
    id ? start() : menu();
  }
  return { mount, show, hide: () => clearTimeout(timer) };
})();
