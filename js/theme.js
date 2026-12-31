PG.theme = (() => {
  const order = ['light', 'dark', 'system'];
  const media = matchMedia('(prefers-color-scheme: dark)');
  let pref = PG.store.get('theme', 'system');
  if (!order.includes(pref)) pref = 'system';

  function apply(animate) {
    const root = document.documentElement;
    if (animate) {
      root.classList.add('theming');
      setTimeout(() => root.classList.remove('theming'), 400);
    }
    root.dataset.theme = pref === 'system' ? (media.matches ? 'dark' : 'light') : pref;
    document.querySelectorAll('[data-theme-set]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.themeSet === pref)));
    const cycle = document.getElementById('theme-cycle');
    cycle.innerHTML = PG.icon(pref);
    cycle.setAttribute('aria-label', `Theme: ${pref}. Tap to change.`);
  }

  function set(next) {
    pref = next;
    PG.store.set('theme', pref);
    apply(true);
  }

  function init() {
    document.querySelectorAll('[data-theme-set]').forEach(b => (b.innerHTML = PG.icon(b.dataset.themeSet)));
    document.querySelectorAll('[data-theme-set]').forEach(b =>
      b.addEventListener('click', () => set(b.dataset.themeSet)));
    document.getElementById('theme-cycle').addEventListener('click', () => {
      set(order[(order.indexOf(pref) + 1) % order.length]);
      PG.toast(`Theme: ${pref}`);
    });
    media.addEventListener('change', () => apply(true));
    apply(false);
  }
  return { init };
})();
