const express = require('express');
const path = require('path');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

const app = express();
const dbPath = path.join(__dirname, 'data.sqlite');
const AUTH_COOKIE_NAME = 'crm-auth';

const defaultConfig = {
  siteTitle: 'Mon site configurable',
  siteTagline: 'Bienvenue sur mon site dynamique.',
  heroHeading: 'Titre de la page',
  heroText: 'Ici, vous pouvez afficher un message personnalisé qui change selon la configuration.',
  siteContact: 'contact@monsite.com',
  themeColor: '#4a90e2',
  pages: [
    {
      slug: 'a-propos',
      title: 'À propos',
      content: '<p>Cette page est gérée par le CRM et présentée automatiquement sur le site.</p>',
    },
    {
      slug: 'services',
      title: 'Services',
      content: '<p>Ajoutez des pages personnalisées depuis le CRM pour décrire votre offre.</p>',
    },
  ],
};

const db = new sqlite3.Database(dbPath, (error) => {
  if (error) {
    console.error('Erreur d’ouverture de la base de données :', error);
    process.exit(1);
  }
});

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (error) {
      if (error) return reject(error);
      resolve(this);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => {
      if (error) return reject(error);
      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) return reject(error);
      resolve(rows);
    });
  });
}

async function createUser(username, password, role = 'admin') {
  const existing = await get('SELECT id FROM users WHERE username = ?', [username]);
  if (existing) {
    const error = new Error('Utilisateur déjà existant');
    error.code = 'USER_EXISTS';
    throw error;
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  await run(
    'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
    [username, hashedPassword, role]
  );
}

async function initializeDatabase() {
  await run(
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin'
    )`
  );

  await run(
    `CREATE TABLE IF NOT EXISTS config (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT NOT NULL
    )`
  );

  await run(
    `CREATE TABLE IF NOT EXISTS pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL
    )`
  );

  const userCount = (await get('SELECT COUNT(*) AS count FROM users')).count;
  if (userCount === 0) {
    await createUser('admin', 'admin123');
  }

  const configCount = (await get('SELECT COUNT(*) AS count FROM config')).count;
  if (configCount === 0) {
    await setConfig(defaultConfig);
  }
}

async function getConfig() {
  const rows = await all('SELECT key, value FROM config');
  const config = { ...defaultConfig };
  rows.forEach((row) => {
    config[row.key] = row.value;
  });

  const pages = await all('SELECT slug, title, content FROM pages ORDER BY id');
  config.pages = pages.length ? pages : defaultConfig.pages;
  return config;
}

async function setConfig(config) {
  await run('BEGIN TRANSACTION');
  try {
    const keys = ['siteTitle', 'siteTagline', 'heroHeading', 'heroText', 'siteContact', 'themeColor'];
    for (const key of keys) {
      const value = config[key] ?? defaultConfig[key];
      await run(
        'INSERT INTO config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        [key, value]
      );
    }

    await run('DELETE FROM pages');
    if (Array.isArray(config.pages)) {
      for (const page of config.pages) {
        await run('INSERT INTO pages (slug, title, content) VALUES (?, ?, ?)', [page.slug, page.title, page.content]);
      }
    }

    await run('COMMIT');
  } catch (error) {
    await run('ROLLBACK');
    throw error;
  }
}

async function resetConfig() {
  await setConfig(defaultConfig);
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  return header.split(';').reduce((cookies, part) => {
    const [name, value] = part.trim().split('=');
    if (!name) return cookies;
    cookies[name] = value;
    return cookies;
  }, {});
}

function isAuthenticated(req) {
  const cookies = parseCookies(req);
  return cookies[AUTH_COOKIE_NAME] === '1';
}

function requireAuth(req, res, next) {
  if (!isAuthenticated(req)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

app.get('/api/auth', (req, res) => {
  res.json({ authenticated: isAuthenticated(req) });
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Utilisateur ou mot de passe manquant' });
  }

  try {
    const user = await get('SELECT * FROM users WHERE username = ?', [username]);
    if (!user) {
      return res.status(401).json({ error: 'Identifiants invalides' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Identifiants invalides' });
    }

    res.cookie(AUTH_COOKIE_NAME, '1', {
      httpOnly: true,
      sameSite: 'lax',
    });
    res.json({ authenticated: true });
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.post('/api/logout', (req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME);
  res.json({ authenticated: false });
});

app.get('/api/users', requireAuth, async (req, res) => {
  try {
    const users = await all('SELECT id, username, role FROM users ORDER BY id');
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Impossible de charger les utilisateurs' });
  }
});

app.post('/api/users', requireAuth, async (req, res) => {
  const { username, password, role = 'admin' } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Utilisateur et mot de passe requis' });
  }

  try {
    await createUser(username, password, role);
    const user = await get('SELECT id, username, role FROM users WHERE username = ?', [username]);
    res.json(user);
  } catch (error) {
    if (error.code === 'USER_EXISTS') {
      return res.status(409).json({ error: 'Utilisateur déjà existant' });
    }
    res.status(500).json({ error: 'Impossible de créer l’utilisateur' });
  }
});

app.delete('/api/users/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'ID invalide' });
  }

  try {
    await run('DELETE FROM users WHERE id = ?', [id]);
    res.json({ deleted: true });
  } catch (error) {
    res.status(500).json({ error: 'Impossible de supprimer l’utilisateur' });
  }
});

app.get('/api/config', async (req, res) => {
  try {
    res.json(await getConfig());
  } catch (error) {
    res.status(500).json({ error: 'Impossible de lire la configuration' });
  }
});

app.post('/api/config', requireAuth, async (req, res) => {
  try {
    const config = { ...defaultConfig, ...req.body };
    await setConfig(config);
    res.json(config);
  } catch (error) {
    res.status(500).json({ error: 'Impossible de sauvegarder la configuration' });
  }
});

app.post('/api/reset', requireAuth, async (req, res) => {
  try {
    await resetConfig();
    res.json(defaultConfig);
  } catch (error) {
    res.status(500).json({ error: 'Impossible de réinitialiser la configuration' });
  }
});

const port = process.env.PORT || 3000;
initializeDatabase().catch((error) => {
  console.error('Échec de l’initialisation de la base de données :', error);
  process.exit(1);
});

app.listen(port, () => {
  console.log(`Serveur démarré sur http://localhost:${port}`);
});
