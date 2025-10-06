const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'qwertyuiop';
const SALT_ROUNDS = 10;

app.use(cors());
app.use(bodyParser.json());

// Connect to SQLite database
const db = new sqlite3.Database('./chess.db', (err) => {
  if (err) console.error(err.message);
  else console.log('✅ Connected to SQLite database');
});

// Create users table (if not exists)
db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    username TEXT,
    games_played INTEGER DEFAULT 0,
    wins INTEGER DEFAULT 0,
    losses INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// ✅ Register new user
app.post('/register', async (req, res) => {
  const { email, password, username } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  try {
    // Hash password
    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
    const display_username = username || email.split('@')[0];

    db.run(
      `INSERT INTO users (email, password_hash, username) VALUES (?, ?, ?)`,
      [email, password_hash, display_username],
      function(err) {
        if (err) {
          res.status(400).json({ error: 'User already exists' });
        } else {
          // Generate JWT token
          const token = jwt.sign(
            { id: this.lastID, email, username: display_username },
            JWT_SECRET,
            { expiresIn: '7d' }
          );
          res.json({ 
            success: true, 
            token,
            user: { id: this.lastID, email, username: display_username }
          });
        }
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ✅ Login
app.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  db.get(
    `SELECT * FROM users WHERE email = ?`,
    [email],
    async (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Server error' });
      }
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      try {
        // Compare password with hash
        const match = await bcrypt.compare(password, user.password_hash);
        if (!match) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate JWT token
        const token = jwt.sign(
          { id: user.id, email: user.email, username: user.username },
          JWT_SECRET,
          { expiresIn: '7d' }
        );

        res.json({ 
          success: true, 
          token,
          user: {
            id: user.id,
            email: user.email,
            username: user.username,
            games_played: user.games_played,
            wins: user.wins,
            losses: user.losses
          }
        });
      } catch (error) {
        res.status(500).json({ error: 'Server error' });
      }
    }
  );
});

// ✅ Get user profile (protected route)
app.get('/profile', authenticateToken, (req, res) => {
  db.get(
    `SELECT id, email, username, games_played, wins, losses FROM users WHERE id = ?`,
    [req.user.id],
    (err, user) => {
      if (err) return res.status(500).json({ error: 'Server error' });
      if (!user) return res.status(404).json({ error: 'User not found' });
      res.json({ user });
    }
  );
});

// ✅ Update stats (protected route)
app.post('/update-stats', authenticateToken, (req, res) => {
  const { result } = req.body; // "win" or "loss"
  
  if (!['win', 'loss'].includes(result)) {
    return res.status(400).json({ error: 'Result must be "win" or "loss"' });
  }

  const column = result === 'win' ? 'wins' : 'losses';
  
  db.run(
    `UPDATE users SET games_played = games_played + 1, ${column} = ${column} + 1 WHERE id = ?`,
    [req.user.id],
    (err) => {
      if (err) {
        res.status(500).json({ error: 'Failed to update stats' });
      } else {
        // Return updated stats
        db.get(
          `SELECT games_played, wins, losses FROM users WHERE id = ?`,
          [req.user.id],
          (err, stats) => {
            if (err) return res.status(500).json({ error: 'Server error' });
            res.json({ success: true, stats });
          }
        );
      }
    }
  );
});

// ✅ Get leaderboard
/*app.get('/leaderboard', (req, res) => {
  db.all(
    `SELECT username, games_played, wins, losses, 
     ROUND(CAST(wins AS FLOAT) / NULLIF(games_played, 0) * 100, 1) as win_rate
     FROM users 
     WHERE games_played > 0
     ORDER BY wins DESC, win_rate DESC
     LIMIT 10`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Server error' });
      res.json({ leaderboard: rows });
    }
  );
});*/

app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));