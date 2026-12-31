// All persistence goes through here. Falls back to memory if storage is blocked.
window.PG = window.PG || {};
PG.store = (() => {
  const memory = {};
  return {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem('pg:' + key);
        if (raw !== null) return JSON.parse(raw);
      } catch (e) { /* blocked or corrupt */ }
      return key in memory ? memory[key] : fallback;
    },
    set(key, value) {
      memory[key] = value;
      try { localStorage.setItem('pg:' + key, JSON.stringify(value)); } catch (e) { /* keep in memory */ }
    }
  };
})();

// Local calendar date (not UTC), so "today" flips at the user's midnight.
PG.today = (d = new Date()) => {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
};
