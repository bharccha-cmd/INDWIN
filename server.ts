import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'app.db');
console.log('Database path:', dbPath);
const db = new Database(dbPath);
try {
  db.prepare('SELECT 1').get();
  console.log('Database connected successfully');
} catch (e) {
  console.error('Database connection failed:', e);
}

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT UNIQUE,
    password TEXT,
    invite_code TEXT,
    coins INTEGER DEFAULT 1000,
    role TEXT DEFAULT 'user'
  );

  CREATE TABLE IF NOT EXISTS game_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    period TEXT UNIQUE,
    number INTEGER,
    color TEXT,
    size TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS bets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    period TEXT,
    type TEXT,
    choice TEXT,
    amount INTEGER,
    multiplier INTEGER,
    status TEXT DEFAULT 'pending',
    win_amount INTEGER DEFAULT 0,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS config (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  INSERT OR IGNORE INTO config (key, value) VALUES ('min_deposit', '100');
  INSERT OR IGNORE INTO config (key, value) VALUES ('max_deposit', '100000');
  INSERT OR IGNORE INTO config (key, value) VALUES ('min_withdraw', '500');
  INSERT OR IGNORE INTO config (key, value) VALUES ('max_withdraw', '50000');
`);

// Game State
let currentPeriod = '';
let timeLeft = 30;
const GAME_DURATION = 30;

function generatePeriod() {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
  const minutes = now.getHours() * 60 + now.getMinutes();
  const seconds = now.getSeconds();
  const periodIndex = Math.floor((minutes * 60 + seconds) / GAME_DURATION);
  return `${dateStr}1000${periodIndex.toString().padStart(5, '0')}`;
}

function tick() {
  timeLeft--;
  const newPeriod = generatePeriod();
  
  if (newPeriod !== currentPeriod) {
    // Period changed, resolve previous bets and generate result
    if (currentPeriod !== '') {
      const number = Math.floor(Math.random() * 10);
      let color = '';
      if (number === 0) color = 'red-violet';
      else if (number === 5) color = 'green-violet';
      else if ([1, 3, 7, 9].includes(number)) color = 'green';
      else color = 'red';
      
      const size = number >= 5 ? 'big' : 'small';
      
      db.prepare('INSERT INTO game_history (period, number, color, size) VALUES (?, ?, ?, ?)').run(currentPeriod, number, color, size);
      
      // Resolve bets (simplified for now)
      const pendingBets = db.prepare('SELECT * FROM bets WHERE period = ? AND status = "pending"').all(currentPeriod);
      for (const bet of pendingBets) {
        let isWin = false;
        let payoutMultiplier = 0;
        
        if (bet.type === 'color') {
          if (bet.choice === 'green' && (color === 'green' || color === 'green-violet')) {
            isWin = true;
            payoutMultiplier = color === 'green-violet' ? 1.5 : 2;
          } else if (bet.choice === 'red' && (color === 'red' || color === 'red-violet')) {
            isWin = true;
            payoutMultiplier = color === 'red-violet' ? 1.5 : 2;
          } else if (bet.choice === 'violet' && (color === 'red-violet' || color === 'green-violet')) {
            isWin = true;
            payoutMultiplier = 4.5;
          }
        } else if (bet.type === 'number') {
          if (parseInt(bet.choice) === number) {
            isWin = true;
            payoutMultiplier = 9;
          }
        } else if (bet.type === 'size') {
          if (bet.choice === size) {
            isWin = true;
            payoutMultiplier = 2;
          }
        }
        
        if (isWin) {
          const winAmount = Math.floor(bet.amount * bet.multiplier * payoutMultiplier);
          db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(winAmount, bet.user_id);
          db.prepare('UPDATE bets SET status = "won", win_amount = ? WHERE id = ?').run(winAmount, bet.id);
        } else {
          db.prepare('UPDATE bets SET status = "lost" WHERE id = ?').run(bet.id);
        }
      }
    }
    currentPeriod = newPeriod;
    timeLeft = GAME_DURATION;
  }
}

setInterval(tick, 1000);

async function startServer() {
  const app = express();
  app.use(express.json());

  // Request logger
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`, req.body);
    next();
  });

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  app.post('/api/signup', (req, res) => {
    console.log('Signup request:', req.body);
    const { phone, password, inviteCode } = req.body;
    
    if (!phone || !password) {
      return res.status(400).json({ error: 'Phone and password are required' });
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      return res.status(400).json({ error: 'Phone number must be exactly 10 digits' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    try {
      // Check if phone already exists explicitly for better error message
      const existing = db.prepare('SELECT id FROM users WHERE phone = ?').get(cleanPhone);
      if (existing) {
        return res.status(400).json({ error: 'This phone number is already registered. Please login instead.' });
      }

      const userCount = db.prepare('SELECT count(*) as count FROM users').get().count;
      console.log('User count:', userCount);
      const role = (userCount === 0 || inviteCode === 'ADMIN123') ? 'admin' : 'user';
      
      const stmt = db.prepare('INSERT INTO users (phone, password, invite_code, role) VALUES (?, ?, ?, ?)');
      const info = stmt.run(cleanPhone, password, inviteCode || null, role);
      
      const newUser = { id: info.lastInsertRowid, phone: cleanPhone, coins: 1000, role };
      console.log('User created:', newUser);
      res.json({ success: true, userId: info.lastInsertRowid, user: newUser });
    } catch (e) {
      console.error('Signup error:', e);
      res.status(500).json({ error: 'Failed to create account. Please try again later.' });
    }
  });

  app.post('/api/login', (req, res) => {
    console.log('Login request:', req.body);
    const { phone, password } = req.body;
    const cleanPhone = phone.replace(/\D/g, '');
    try {
      const user = db.prepare('SELECT id, phone, coins, role FROM users WHERE phone = ? AND password = ?').get(cleanPhone, password);
      if (user) {
        console.log('Login successful:', user);
        res.json({ success: true, user });
      } else {
        console.log('Login failed: Invalid credentials');
        res.status(401).json({ error: 'Invalid credentials' });
      }
    } catch (e) {
      console.error('Login error:', e);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.get('/api/user/:id', (req, res) => {
    const user = db.prepare('SELECT id, phone, coins, role FROM users WHERE id = ?').get(req.params.id);
    if (user) res.json(user);
    else res.status(404).json({ error: 'User not found' });
  });

  app.get('/api/game-state', (req, res) => {
    const history = db.prepare('SELECT * FROM game_history ORDER BY id DESC LIMIT 20').all();
    res.json({
      period: currentPeriod,
      timeLeft,
      history
    });
  });

  app.post('/api/bet', (req, res) => {
    const { userId, type, choice, amount, multiplier } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const totalBet = amount * multiplier;

    if (!user || user.coins < totalBet) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    if (timeLeft <= 5) {
      return res.status(400).json({ error: 'Betting closed for this period' });
    }

    db.prepare('UPDATE users SET coins = coins - ? WHERE id = ?').run(totalBet, userId);
    db.prepare('INSERT INTO bets (user_id, period, type, choice, amount, multiplier) VALUES (?, ?, ?, ?, ?, ?)').run(userId, currentPeriod, type, choice, amount, multiplier);
    
    res.json({ success: true, newBalance: user.coins - totalBet });
  });

  app.post('/api/play', (req, res) => {
    const { userId, choice, betAmount } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    
    if (!user || user.coins < betAmount) {
      return res.status(400).json({ error: 'Insufficient coins' });
    }

    const colors = ['red', 'green', 'blue'];
    const winningColor = colors[Math.floor(Math.random() * colors.length)];
    const isWin = choice === winningColor;
    const winAmount = isWin ? betAmount * 2 : -betAmount;

    db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(winAmount, userId);
    
    res.json({ 
      success: true, 
      winningColor, 
      isWin, 
      newBalance: user.coins + winAmount 
    });
  });

  app.post('/api/wallet', (req, res) => {
    const { userId, amount, type } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const config = db.prepare('SELECT * FROM config').all().reduce((acc: any, curr: any) => {
      acc[curr.key] = parseInt(curr.value);
      return acc;
    }, {});

    if (type === 'deposit') {
      if (amount < config.min_deposit) {
        return res.status(400).json({ error: `Minimum deposit is ${config.min_deposit}` });
      }
      if (amount > config.max_deposit) {
        return res.status(400).json({ error: `Maximum deposit is ${config.max_deposit}` });
      }
    } else if (type === 'withdraw') {
      if (amount < config.min_withdraw) {
        return res.status(400).json({ error: `Minimum withdrawal is ${config.min_withdraw}` });
      }
      if (amount > config.max_withdraw) {
        return res.status(400).json({ error: `Maximum withdrawal is ${config.max_withdraw}` });
      }
      if (user.coins < amount) {
        return res.status(400).json({ error: 'Insufficient balance' });
      }
    }

    const change = type === 'deposit' ? amount : -amount;
    db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(change, userId);
    
    res.json({ success: true, newBalance: user.coins + change });
  });

  app.get('/api/config', (req, res) => {
    const config = db.prepare('SELECT * FROM config').all().reduce((acc: any, curr: any) => {
      acc[curr.key] = curr.value;
      return acc;
    }, {});
    res.json(config);
  });

  app.post('/api/admin/config', (req, res) => {
    const { key, value } = req.body;
    db.prepare('INSERT OR REPLACE INTO config (key, value) VALUES (?, ?)').run(key, value.toString());
    res.json({ success: true });
  });

  // Admin Routes
  app.get('/api/admin/users', (req, res) => {
    const users = db.prepare('SELECT id, phone, coins, role FROM users').all();
    res.json(users);
  });

  app.post('/api/admin/update-coins', (req, res) => {
    const { userId, amount } = req.body;
    db.prepare('UPDATE users SET coins = ? WHERE id = ?').run(amount, userId);
    res.json({ success: true });
  });

  app.post('/api/admin/update-password', (req, res) => {
    const { userId, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(newPassword, userId);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = 3000;
  
  // Error handling middleware
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
