const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const cors = require('cors');
const User = require('./models/User');
const File = require('./models/File');

const app = express();
const PORT = process.env.PORT !== undefined ? Number(process.env.PORT) : 3000;
const MONGODB_URI = process.env.MONGODB_URI;
const isProduction = process.env.NODE_ENV === 'production';

if (!process.env.SESSION_SECRET) {
  console.warn('SESSION_SECRET is not set; using a random per-process secret.');
}
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// ===== Snippet metadata helpers =====
const LANGUAGE_IDS = new Set([
  'plaintext', 'javascript', 'typescript', 'python', 'html', 'css', 'json',
  'markdown', 'sql', 'bash', 'java', 'c', 'cpp', 'csharp', 'go', 'rust',
  'php', 'ruby', 'yaml'
]);
const EXTENSION_LANGUAGES = {
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript',
  ts: 'typescript', tsx: 'typescript', py: 'python', html: 'html', htm: 'html',
  xml: 'html', svg: 'html', css: 'css', scss: 'css', less: 'css', json: 'json',
  jsonc: 'json', md: 'markdown', mdx: 'markdown', sql: 'sql', sh: 'bash',
  bash: 'bash', zsh: 'bash', java: 'java', c: 'c', h: 'c', cpp: 'cpp',
  cc: 'cpp', cxx: 'cpp', hpp: 'cpp', cs: 'csharp', go: 'go', rs: 'rust',
  php: 'php', rb: 'ruby', yml: 'yaml', yaml: 'yaml'
};
const LANGUAGE_ALIASES = {
  js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
  py: 'python', htm: 'html', sh: 'bash', shell: 'bash', zsh: 'bash',
  yml: 'yaml', rs: 'rust', cs: 'csharp', rb: 'ruby', md: 'markdown',
  'c++': 'cpp', 'c#': 'csharp'
};
const USERNAME_RE = /^[A-Za-z0-9._-]{3,32}$/;
const MAX_TAGS = 8;
const MAX_TAG_LENGTH = 24;
const MAX_SNIPPET_LENGTH = 900000;

function inferLanguage(filename = '') {
  const name = String(filename).toLowerCase();
  const dot = name.lastIndexOf('.');
  if (dot === -1) return 'plaintext';
  return EXTENSION_LANGUAGES[name.slice(dot + 1)] || 'plaintext';
}

function resolveLanguage(value, filename = '') {
  if (value === undefined || value === null || String(value).trim() === '') {
    return inferLanguage(filename);
  }
  const raw = String(value).trim().toLowerCase();
  const normalized = LANGUAGE_ALIASES[raw] || raw;
  return LANGUAGE_IDS.has(normalized) ? normalized : null;
}

function normalizeTags(tags) {
  const raw = Array.isArray(tags) ? tags : typeof tags === 'string' ? tags.split(',') : [];
  const seen = new Set();
  const result = [];
  for (const tag of raw) {
    if (typeof tag !== 'string') continue;
    const clean = tag.trim().replace(/^#+/, '').replace(/\s+/g, ' ').slice(0, MAX_TAG_LENGTH);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= MAX_TAGS) break;
  }
  return result;
}

function hasOwn(body, key) {
  return Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined;
}

function parseSnippet(body = {}, { requireCore = false } = {}) {
  const data = {};

  if (requireCore || hasOwn(body, 'filename')) {
    const filename = typeof body.filename === 'string' ? body.filename.trim() : '';
    if (!filename) return { error: 'Filename is required' };
    if (filename.length > 120) return { error: 'Filename must be 120 characters or fewer' };
    data.filename = filename;
  }

  if (requireCore || hasOwn(body, 'content')) {
    if (typeof body.content !== 'string' || !body.content.trim()) {
      return { error: 'Content is required' };
    }
    if (body.content.length > MAX_SNIPPET_LENGTH) {
      return { error: 'Snippet is too large (900,000 characters max)' };
    }
    data.content = body.content;
  }

  if (hasOwn(body, 'language')) {
    const language = resolveLanguage(body.language, data.filename || '');
    if (!language) return { error: 'Unsupported language' };
    data.language = language;
  } else if (requireCore) {
    data.language = inferLanguage(data.filename);
  }

  if (hasOwn(body, 'description')) {
    if (typeof body.description !== 'string') return { error: 'Description must be text' };
    const description = body.description.trim();
    if (description.length > 500) return { error: 'Description must be 500 characters or fewer' };
    data.description = description;
  } else if (requireCore) {
    data.description = '';
  }

  if (hasOwn(body, 'tags')) {
    if (!Array.isArray(body.tags) && typeof body.tags !== 'string') {
      return { error: 'Tags must be a list' };
    }
    data.tags = normalizeTags(body.tags);
  } else if (requireCore) {
    data.tags = [];
  }

  if (hasOwn(body, 'favorite')) {
    if (typeof body.favorite !== 'boolean') return { error: 'Favorite must be true or false' };
    data.favorite = body.favorite;
  } else if (requireCore) {
    data.favorite = false;
  }

  return { data };
}

function serializeFile(file) {
  const doc = typeof file.toObject === 'function' ? file.toObject() : file;
  const createdAt = doc.createdAt || new Date(0);
  return {
    _id: doc._id,
    owner: doc.owner,
    filename: doc.filename,
    content: doc.content,
    language: resolveLanguage(doc.language, doc.filename) || 'plaintext',
    description: typeof doc.description === 'string' ? doc.description : '',
    tags: normalizeTags(doc.tags),
    favorite: Boolean(doc.favorite),
    createdAt,
    updatedAt: doc.updatedAt || createdAt
  };
}

function wantsJson(req) {
  return req.query.format === 'json' || String(req.get('accept') || '').includes('application/json');
}

// ===== Middleware =====
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    maxAge: 7 * 24 * 60 * 60 * 1000
  }
}));

// Serve frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// ===== Auth Middleware =====
function isLoggedIn(req, res, next) {
  if (!req.session.userId) return res.status(401).send('Not logged in');
  next();
}

// ===== Auth Routes =====
app.post('/api/register', async (req, res) => {
  const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!username || !password) return res.status(400).send('Username and password are required');
  if (!USERNAME_RE.test(username)) {
    return res.status(400).send('Username must be 3-32 characters using letters, numbers, dots, dashes, or underscores');
  }
  if (password.length < 8) return res.status(400).send('Password must be at least 8 characters');
  if (password.length > 128) return res.status(400).send('Password must be 128 characters or fewer');

  const existing = await User.findOne({ username });
  if (existing) return res.status(400).send('Username already exists');

  const hashed = await bcrypt.hash(password, 10);
  try {
    await User.create({ username, password: hashed });
  } catch (err) {
    if (err && err.code === 11000) return res.status(400).send('Username already exists');
    throw err;
  }
  res.send('Registered successfully');
});

app.post('/api/login', async (req, res) => {
  const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!username || !password) return res.status(400).send('Username and password are required');

  const user = await User.findOne({ username });
  if (!user) return res.status(401).send('Invalid credentials');

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).send('Invalid credentials');

  await new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
  req.session.userId = user._id;
  await new Promise((resolve, reject) => {
    req.session.save((err) => (err ? reject(err) : resolve()));
  });
  res.send('Login successful');
});

app.get('/api/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.send('Logged out');
  });
});

app.get('/api/me', isLoggedIn, async (req, res) => {
  const user = await User.findById(req.session.userId).select('username').lean();
  if (!user) {
    return req.session.destroy(() => res.status(401).send('Not logged in'));
  }
  res.json({ id: String(user._id), username: user.username });
});

// ===== Snippet Routes =====
app.get('/api/files', isLoggedIn, async (req, res) => {
  const files = await File.find({ owner: req.session.userId }).sort({ createdAt: -1 }).lean();
  res.json(files.map(serializeFile));
});

app.post('/api/files', isLoggedIn, async (req, res) => {
  const { data, error } = parseSnippet(req.body, { requireCore: true });
  if (error) return res.status(400).send(error);

  const now = new Date();
  const file = new File({
    owner: req.session.userId,
    ...data,
    createdAt: now,
    updatedAt: now
  });
  await file.save();

  if (wantsJson(req)) {
    return res.status(201).json({ message: 'File saved', file: serializeFile(file) });
  }
  res.send('File saved');
});

app.get('/api/files/:id', isLoggedIn, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).send('File not found');
  const file = await File.findOne({ _id: req.params.id, owner: req.session.userId }).lean();
  if (!file) return res.status(404).send('File not found');
  res.json(serializeFile(file));
});

app.put('/api/files/:id', isLoggedIn, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).send('File not found');
  const { data, error } = parseSnippet(req.body);
  if (error) return res.status(400).send(error);
  if (Object.keys(data).length === 0) return res.status(400).send('No valid fields to update');

  // Favoriting is a library action, not an edit: keep "updated" timestamps meaningful.
  const contentChanged = ['filename', 'content', 'language', 'description', 'tags']
    .some((key) => hasOwn(data, key));
  const update = contentChanged ? { ...data, updatedAt: new Date() } : data;

  const file = await File.findOneAndUpdate(
    { _id: req.params.id, owner: req.session.userId },
    { $set: update },
    { new: true, runValidators: true }
  ).lean();

  if (!file) return res.status(404).send('File not found');
  res.json({ message: 'File updated', file: serializeFile(file) });
});

app.delete('/api/files/:id', isLoggedIn, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).send('File not found');
  const file = await File.findOneAndDelete({ _id: req.params.id, owner: req.session.userId });
  if (!file) return res.status(404).send('File not found');
  res.send('File deleted');
});

// ===== Password Routes =====
// The original unauthenticated reset endpoint allowed anyone who knew a username
// to replace that user's password. It is intentionally disabled until a verified
// recovery channel (email tokens, admin flow) exists.
app.post('/api/reset-password', (req, res) => {
  res.status(410).send('Password reset is disabled. Sign in and change your password from Settings > Security.');
});

app.post('/api/change-password', isLoggedIn, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || !currentPassword || !newPassword) {
    return res.status(400).send('All fields are required');
  }
  if (newPassword.length < 8) return res.status(400).send('New password must be at least 8 characters');
  if (newPassword.length > 128) return res.status(400).send('New password must be 128 characters or fewer');

  const user = await User.findById(req.session.userId);
  if (!user) return res.status(401).send('Not logged in');

  const match = await bcrypt.compare(currentPassword, user.password);
  if (!match) return res.status(401).send('Current password is incorrect');
  if (currentPassword === newPassword) {
    return res.status(400).send('New password must be different from your current password');
  }

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.send('Password changed successfully');
});

// ===== Fallbacks =====
app.use('/api', (req, res) => res.status(404).send('Not found'));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err && err.type === 'entity.too.large') {
    return res.status(413).send('Snippet is too large. Keep it under 1 MB.');
  }
  if (err && err.status === 400 && 'body' in err) {
    return res.status(400).send('Invalid request body');
  }
  console.error(err);
  res.status(500).send('Something went wrong. Please try again.');
});

// ===== Startup =====
async function start() {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured. Add it to backend/.env (see .env.example).');
  }
  await mongoose.connect(MONGODB_URI);
  console.log('MongoDB connected');
  return app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start CodeVault:', err.message);
    process.exit(1);
  });
}

module.exports = { app, start };
