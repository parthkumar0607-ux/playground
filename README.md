# PLAYGROUND®

Open `index.html` in a browser for local development. Personal settings and activity are stored in browser LocalStorage (keys start with `pg:`).

Confessions are shared through the Node API in `backend/` and stored in PostgreSQL. Configure `DATABASE_URL` for the API. The Render Blueprint in `render.yaml` connects the API, database, and static site; it builds `js/confessions-config.js` with the API host.

Fonts load from Google Fonts; offline, system fonts are used. Sounds are generated with the Web Audio API, so `assets/sounds` is intentionally empty.
