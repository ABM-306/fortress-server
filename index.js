const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4000;
const DB_PATH = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json());

function initDb() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({ items: [], users: [] }, null, 2));
  }
}

function readDb() {
  initDb();
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

function writeDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

app.get('/health', (_req, res) => res.json({ ok: true }));

app.get('/items', (_req, res) => {
  const db = readDb();
  res.json(db.items || []);
});

app.post('/items', (req, res) => {
  const db = readDb();
  const item = req.body?.item || req.body;
  const type = req.body?.type || item?.type || 'unknown';
  if (!item || !item.id) {
    return res.status(400).json({ error: 'Invalid item' });
  }
  const idx = (db.items || []).findIndex(i => i.id === item.id);
  if (idx >= 0) db.items[idx] = { ...item, type };
  else db.items.push({ ...item, type });
  db.items = db.items.sort((a, b) => (a.endTime || 0) - (b.endTime || 0));
  writeDb(db);
  res.json({ ok: true });
});

app.post('/items/clear', (_req, res) => {
  const db = readDb();
  db.items = [];
  writeDb(db);
  res.json({ ok: true });
});

app.get('/users', (_req, res) => {
  const db = readDb();
  res.json(db.users || []);
});

app.post('/users', (req, res) => {
  const db = readDb();
  const user = req.body?.user || req.body;
  if (!user || !user.id || !user.name) {
    return res.status(400).json({ error: 'Invalid user' });
  }
  const list = db.users || [];
  const idx = list.findIndex(u => u.id === user.id);
  if (idx >= 0) list[idx] = user; else list.push(user);
  db.users = list;
  writeDb(db);
  res.json({ ok: true });
});

app.post('/users/hide', (req, res) => {
  const db = readDb();
  const { id, hidden } = req.body || {};
  if (!id || typeof hidden !== 'boolean') {
    return res.status(400).json({ error: 'Invalid hide request' });
  }
  db.users = (db.users || []).map(u => u.id === id ? { ...u, hidden } : u);
  writeDb(db);
  res.json({ ok: true });
});

app.post('/users/rank', (req, res) => {
  const db = readDb();
  const { id, rank } = req.body || {};
  if (!id || !rank) {
    return res.status(400).json({ error: 'Invalid rank request' });
  }
  db.users = (db.users || []).map(u => u.id === id ? { ...u, rank } : u);
  writeDb(db);
  res.json({ ok: true });
});

app.post('/users/delete', (req, res) => {
  const db = readDb();
  const { id } = req.body || {};
  if (!id) {
    return res.status(400).json({ error: 'Invalid delete request' });
  }
  db.users = (db.users || []).filter(u => u.id !== id);
  writeDb(db);
  res.json({ ok: true });
});

app.post('/users/clear', (_req, res) => {
  const db = readDb();
  db.users = [];
  writeDb(db);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Fortress server running on port ${PORT}`);
});
