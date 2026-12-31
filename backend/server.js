const express = require('express');
const { Pool } = require('pg');
const { randomUUID } = require('node:crypto');

const app = express();
app.set('trust proxy', 1);
const port = Number(process.env.PORT || 3000);
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false }
});
const categories = new Set(['College', 'Crushes', 'Funny', 'Academic', 'Random']);
const submissions = new Map();

app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '4kb' }));

app.get('/api/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ ok: true }); }
  catch (_err) { res.status(503).json({ ok: false }); }
});

app.get('/api/confessions', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, category AS cat, body AS text FROM confessions ORDER BY created_at DESC LIMIT 500'
    );
    res.json(rows);
  } catch (err) {
    console.error('Failed to load confessions:', err.message);
    res.status(503).json({ error: 'The confession wall is temporarily unavailable.' });
  }
});

app.post('/api/confessions', async (req, res) => {
  const now = Date.now();
  const ip = req.ip || 'unknown';
  const recent = (submissions.get(ip) || []).filter(time => now - time < 60_000);
  if (recent.length >= 5) return res.status(429).json({ error: 'Please wait a minute before posting again.' });
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
  const cat = req.body.cat;
  if (!text || text.length > 280 || !categories.has(cat)) {
    return res.status(400).json({ error: 'Add a confession under 280 characters and choose a category.' });
  }
  try {
    const id = randomUUID();
    await pool.query('INSERT INTO confessions (id, category, body) VALUES ($1, $2, $3)', [id, cat, text]);
    recent.push(now);
    submissions.set(ip, recent);
    res.status(201).json({ id, cat, text });
  } catch (err) {
    console.error('Failed to save confession:', err.message);
    res.status(503).json({ error: 'Could not save that confession. Please try again.' });
  }
});

async function start() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS confessions (
      id text PRIMARY KEY,
      category text NOT NULL,
      body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 280),
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  app.listen(port, () => console.log(`Confessions API listening on ${port}`));
}

start().catch(err => {
  console.error('API startup failed:', err);
  process.exit(1);
});
