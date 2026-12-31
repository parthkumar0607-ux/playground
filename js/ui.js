// Shared helpers used by every room.
PG.views = {};
PG.$ = (sel, root = document) => root.querySelector(sel);
PG.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
PG.pick = list => list[Math.floor(Math.random() * list.length)];
PG.shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
PG.head = (kicker, title, text) =>
  `<header class="page-head"><p class="label">${kicker}</p><h1>${title}</h1><p class="lede">${text}</p></header>`;

PG.copy = text => {
  const fail = () => PG.toast('Copy is blocked in this browser');
  if (!navigator.clipboard) return fail();
  navigator.clipboard.writeText(text).then(() => PG.toast('Copied. Go spam the group chat.'), fail);
};

// Draws a 1080x1350 share image on a canvas.
PG.cardImage = ({ kicker, title, lines, color }) => {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = '#F8F7F2'; x.strokeStyle = '#22232B'; x.lineWidth = 8;
  x.fillRect(70, 70, 940, 1210); x.strokeRect(70, 70, 940, 1210);
  x.fillStyle = '#22232B';
  let y = 190;
  const write = (text, font, height) => {
    x.font = font;
    let line = '';
    String(text).split(' ').forEach(word => {
      const next = line ? line + ' ' + word : word;
      if (line && x.measureText(next).width > 800) { x.fillText(line, 130, y); y += height; line = word; }
      else line = next;
    });
    x.fillText(line, 130, y); y += height;
  };
  write(kicker.toUpperCase(), '700 32px "Space Mono", monospace', 110);
  write(title, '700 90px "Space Grotesk", sans-serif', 100);
  y += 40;
  lines.forEach(l => { write(l, '400 40px "DM Sans", sans-serif', 56); y += 20; });
  x.font = '700 52px "Space Grotesk", sans-serif';
  x.fillText('PLAYGROUND®', 130, 1210);
  return c;
};

PG.saveCard = card => {
  PG.cardImage(card).toBlob(blob => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'playground-card.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    PG.toast('Card saved');
  });
};

PG.shareCard = card => {
  const text = `${card.kicker}: ${card.title}. ${card.lines.join(' ')} (via PLAYGROUND®)`;
  PG.cardImage(card).toBlob(blob => {
    const file = new File([blob], 'playground-card.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], text }).catch(() => {});
    } else PG.copy(text);
  });
};

// Game statistics, read by Home and Campus Wrapped.
PG.stats = {
  all: () => PG.store.get('stats', {}),
  update(id, change) {
    const all = PG.stats.all();
    all[id] = Object.assign({ plays: 0, best: null, seconds: 0 }, all[id]);
    change(all[id]);
    PG.store.set('stats', all);
  },
  play(id) {
    PG.stats.update(id, s => s.plays++);
    const recent = PG.store.get('recent', []).filter(r => r !== id);
    PG.store.set('recent', [id, ...recent].slice(0, 4));
  },
  best(id, value, lowerWins) {
    let record = false;
    PG.stats.update(id, s => {
      if (s.best === null || (lowerWins ? value < s.best : value > s.best)) { s.best = value; record = true; }
    });
    return record;
  }
};

// One 24px stroke icon set for the whole interface.
PG.icon = name => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${{
  home: '<path d="M4 11 12 4l8 7v9H4z"/>',
  arcade: '<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M7 12.5h4M9 10.5v4M15.5 11.5h.01M17.5 14h.01"/>',
  lab: '<path d="M9 3h6M10 3v6l-5 10h14l-5-10V3M8 15h8"/>',
  confessions: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>',
  more: '<path stroke-width="3" d="M5 12h.01M12 12h.01M19 12h.01"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4zM17 9c2 2 2 4 0 6"/>',
  muted: '<path d="M4 9h4l5-4v14l-5-4H4zM17 10l4 4M21 10l-4 4"/>',
  light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  dark: '<path d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z"/>',
  system: '<rect x="3" y="5" width="18" height="12" rx="1"/><path d="M8 21h8M12 17v4"/>',
  ttt: '<path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
  rps: '<circle cx="7" cy="8" r="4"/><rect x="13" y="4" width="8" height="8"/><path d="m12 14 5 7H7z"/>',
  guess: '<path d="M9 4 7 20M17 4l-2 16M4 9h17M3 15h17"/>',
  reaction: '<path d="M13 2 5 14h6l-1 8 9-13h-6z"/>',
  memory: '<rect x="3" y="3" width="11" height="14"/><path d="M14 7h7v14H10v-4"/>',
  g2048: '<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8" fill="currentColor"/>'
}[name]}</svg>`;
