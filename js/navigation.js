PG.pages = [
  { id: 'home', name: 'Home', icon: '⌂' },
  { id: 'confessions', name: 'Confessions', accent: 'var(--coral)', text: 'Spill it anonymously. Saved only on this device.' },
  { id: 'arcade', name: 'Arcade', accent: 'var(--lime)', text: 'Six games between you and your assignment.' },
  { id: 'lab', name: 'Personality Lab', accent: 'var(--lilac)', text: 'Deeply unscientific quizzes. Very shareable.' },
  { id: 'party', name: 'Party Games', accent: 'var(--coral)', text: 'Who is most likely to? One phone, many accusations.' },
  { id: 'challenges', name: 'Challenges', accent: 'var(--lime)', text: 'Tiny daily dares and streaks.' },
  { id: 'wrapped', name: 'Campus Wrapped', accent: 'var(--lilac)', text: 'Your own stats, gift-wrapped.' }
];

PG.nav = (() => {
  const $ = id => document.getElementById(id);
  const primary = ['home', 'arcade', 'lab', 'confessions'];
  const link = p => `<a href="#/${p.id}" data-nav="${p.id}">${p.name}</a>`;

  function closeSheet() {
    $('more-sheet').hidden = true;
    const more = $('more-btn');
    if (more) more.setAttribute('aria-expanded', 'false');
  }

  let active;

  function render() {
    const [id, sub] = (location.hash.replace(/^#\/?/, '') || 'home').split('/');
    if (id === 'main') return; // skip link, not a route
    const page = PG.pages.find(p => p.id === id) || PG.pages[0];
    if (active && active.hide) active.hide();
    document.querySelectorAll('.page').forEach(el => (el.hidden = el.dataset.page !== page.id));
    active = PG.views[page.id];
    if (active) active.show(sub);
    if (page.id === 'home') PG.home();
    document.querySelectorAll('[data-nav]').forEach(a =>
      a.dataset.nav === page.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const more = $('more-btn');
    primary.includes(page.id) ? more.removeAttribute('aria-current') : more.setAttribute('aria-current', 'page');
    document.title = page.id === 'home' ? 'PLAYGROUND® — your campus, off the syllabus' : `${page.name} · PLAYGROUND®`;
    closeSheet();
    window.scrollTo(0, 0);
  }

  function init() {
    $('topnav').innerHTML = PG.pages.map(link).join('');
    const short = { home: 'Home', arcade: 'Arcade', lab: 'Quizzes', confessions: 'Confess' };
    $('bottomnav').innerHTML = primary.map(id => {
      const p = PG.pages.find(x => x.id === id);
      return `<a href="#/${id}" data-nav="${id}">${PG.icon(id)}${short[id]}</a>`;
    }).join('') + `<button id="more-btn" aria-expanded="false">${PG.icon('more')}More</button>`;
    $('more-sheet').innerHTML = PG.pages.filter(p => !primary.includes(p.id)).map(link).join('');
    $('features').innerHTML = PG.pages.slice(1).map((p, i) => `
      <a class="feature" href="#/${p.id}" style="--accent:${p.accent}">
        <span class="num">0${i + 1}</span><h3>${p.name}</h3><p>${p.text}</p><span class="go" aria-hidden="true">→</span>
      </a>`).join('');

    $('more-btn').addEventListener('click', e => {
      e.stopPropagation();
      const open = $('more-sheet').hidden;
      $('more-sheet').hidden = !open;
      $('more-btn').setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', e => { if (!$('more-sheet').contains(e.target)) closeSheet(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
    addEventListener('hashchange', render);
    render();
  }
  return { init };
})();
