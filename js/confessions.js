PG.views.confessions = (() => {
  const cats = ['College', 'Crushes', 'Funny', 'Academic', 'Random'];
  const reactions = ['❤️', '😂', '😭', '💀'];
  const samples = [
    ['College', 'I have been to the library exactly once. It was for the AC.'],
    ['Crushes', 'I changed my whole route to class to "accidentally" cross paths. We still have not spoken.'],
    ['Funny', 'I waved back at someone who was waving at the person behind me. I now live here, in this moment, forever.'],
    ['Academic', 'I studied the wrong unit all night and still wrote four pages in the exam.'],
    ['Random', 'My assignment is titled final_FINAL_v7_actually_this_one.'],
    ['College', 'I joined three clubs in week one. I have attended none.']
  ].map((s, i) => ({ id: 'sample' + i, cat: s[0], text: s[1], sample: true }));
  const API = window.PG_CONFESSIONS_API || '';
  let root, filter = 'All', spotlight = null, posts = [], loading = false, loadError = false;

  const all = () => [...posts, ...samples];
  const mine = () => PG.store.get('reactions', {});

  function card(c) {
    const picked = mine()[c.id] || [];
    return `<article class="card confession cat-${c.cat.toLowerCase()}">
      <p class="label">${c.cat} · ${c.sample ? 'sample' : 'campus'}</p>
      <p class="quote">${PG.esc(c.text)}</p>
      <div class="chips">${reactions.map(r =>
        `<button class="chip" data-react="${r}" data-id="${c.id}" aria-pressed="${picked.includes(r)}" aria-label="React ${r}">${r} ${picked.includes(r) ? 1 : 0}</button>`).join('')}
      </div></article>`;
  }

  function list() {
    if (!root) return;
    const items = all().filter(c => filter === 'All' || c.cat === filter);
    const listEl = PG.$('#c-list', root);
    if (loading) listEl.innerHTML = '<p>Loading campus confessions…</p>';
    else if (loadError) listEl.innerHTML = '<p>Could not load the shared confession wall. Try refreshing the page.</p>';
    else listEl.innerHTML = items.map(card).join('') || '<p>No confessions here yet. Be the first.</p>';
    const chosen = all().find(c => c.id === spotlight);
    PG.$('#c-spot', root).innerHTML = chosen ? card(chosen) : '';
    root.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
  }

  async function refresh() {
    if (!API) { loadError = true; list(); return; }
    loading = true; loadError = false; list();
    try {
      const response = await fetch(`${API}/api/confessions`);
      if (!response.ok) throw new Error('Could not load confessions');
      posts = await response.json();
    } catch (err) { loadError = true; }
    finally { loading = false; list(); }
  }

  function mount(el) {
    root = el;
    root.innerHTML = `<div class="desk">` + PG.head('Confession Room', 'Spill it.', 'No names, no judgement.') +
      `<p class="notice">Anonymous confessions are shared with everyone who visits this site. Please don’t include names or identifying details.</p>
      <form id="c-form">
        <label class="label" for="c-text">Your confession</label>
        <textarea id="c-text" maxlength="280" rows="3" placeholder="So basically…" required></textarea>
        <div class="row between">
          <label>Category <select id="c-cat">${cats.map(c => `<option>${c}</option>`).join('')}</select></label>
          <span class="label" id="c-count">0 / 280</span>
          <button class="btn btn-primary">Confess</button>
        </div>
      </form></div>
      <div class="feed"><div class="row between toolbar">
        <div class="chips">${['All', ...cats].map(c => `<button class="chip" data-filter="${c}">${c}</button>`).join('')}</div>
        <button class="btn" id="c-random">Random confession</button>
      </div>
      <div id="c-spot" class="spot" aria-live="polite"></div>
      <div id="c-list" class="wall"></div></div>`;

    const text = PG.$('#c-text', root), count = PG.$('#c-count', root);
    text.addEventListener('input', () => (count.textContent = `${text.value.length} / 280`));
    PG.$('#c-form', root).addEventListener('submit', async e => {
      e.preventDefault();
      const value = text.value.trim();
      if (!value) return PG.toast('Write something first');
      if (!API) return PG.toast('The shared confession wall is not connected yet');
      const button = PG.$('button[type="submit"]', e.currentTarget) || e.currentTarget.querySelector('button');
      button.disabled = true;
      try {
        const response = await fetch(`${API}/api/confessions`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cat: PG.$('#c-cat', root).value, text: value })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not post confession');
        text.value = ''; count.textContent = '0 / 280'; filter = 'All';
        PG.sound('win'); PG.toast('Confessed. Feel lighter?');
        await refresh();
      } catch (err) { PG.toast(err.message || 'Could not post confession. Try again.'); }
      finally { button.disabled = false; }
    });
    root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.filter) { filter = b.dataset.filter; spotlight = null; }
      else if (b.id === 'c-random') {
        const pool = all().filter(c => (filter === 'All' || c.cat === filter) && c.id !== spotlight);
        if (!pool.length) return PG.toast('No other confession in this category');
        spotlight = PG.pick(pool).id;
      } else if (b.dataset.react) {
        const r = mine(), picked = new Set(r[b.dataset.id] || []);
        picked.has(b.dataset.react) ? picked.delete(b.dataset.react) : picked.add(b.dataset.react);
        r[b.dataset.id] = [...picked];
        PG.store.set('reactions', r);
      } else return;
      PG.sound('pop'); list();
    });
    window.addEventListener('focus', refresh);
    window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, 30_000);
    refresh();
  }
  return { mount, show: list };
})();
