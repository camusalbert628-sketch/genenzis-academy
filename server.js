const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET_KEY = process.env.JWT_SECRET || 'your_secret_key_here'; // Fallback for local testing only

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(cookieParser());

// Database setup
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) {
        console.error('Error opening database', err);
    } else {
        console.log('Database connected');
        // Create users table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nom TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'user',
            niveau_etude TEXT,
            derniere_connexion DATETIME
        )`);

        // Create projects table
        db.run(`CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            type TEXT,
            title TEXT,
            status TEXT,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )`);
    }
});

// Middleware for authentication
const authenticateJWT = (req, res, next) => {
    const token = req.cookies.token;

    if (token) {
        jwt.verify(token, SECRET_KEY, (err, user) => {
            if (err) {
                return res.redirect('/login.html');
            }
            req.user = user;
            next();
        });
    } else {
        res.redirect('/login.html');
    }
};

const authorizeAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).send("Accès refusé. Vous n'êtes pas administrateur.");
    }
};

// Serve static files (public HTML, CSS, JS) - public pages
app.use(express.static(path.join(__dirname, 'public'), { index: false })); // Don't serve index.html automatically

// Public Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Protected routes using wildcard
app.get('/admin-dashboard.html', authenticateJWT, authorizeAdmin, (req, res) => {
    res.sendFile(path.join(__dirname, 'protected', 'admin-dashboard.html'));
});

app.get('/user-dashboard.html', authenticateJWT, (req, res) => {
    res.sendFile(path.join(__dirname, 'protected', 'user-dashboard.html'));
});

// Allow access to academic pages only if logged in
['/rapport-stage.html', '/memoire.html', '/article-scientifique.html', '/investissement-dashboard.html'].forEach(page => {
    app.get(page, authenticateJWT, (req, res) => {
        res.sendFile(path.join(__dirname, 'protected', page));
    });
});

// API Routes

// Register
app.post('/api/auth/register', async (req, res) => {
    const { nom, email, password, niveau_etude } = req.body;

    // Check if user exists
    db.get("SELECT * FROM users WHERE email = ?", [email], async (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (row) return res.status(400).json({ error: "Email déjà utilisé" });

        const hashedPassword = await bcrypt.hash(password, 10);
        // Default first user to admin, others to user (simple logic for demonstration)
        db.get("SELECT COUNT(*) as count FROM users", [], (err, row) => {
            let role = 'user';
            if (row && row.count === 0) role = 'admin';

            db.run(`INSERT INTO users (nom, email, password, role, niveau_etude, derniere_connexion) VALUES (?, ?, ?, ?, ?, datetime('now'))`,
                [nom, email, hashedPassword, role, niveau_etude],
                function(err) {
                    if (err) return res.status(500).json({ error: err.message });
                    res.redirect('/login.html');
                }
            );
        });
    });
});

// Login
app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;

    db.get("SELECT * FROM users WHERE email = ?", [email], async (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!user) return res.status(400).json({ error: "Utilisateur non trouvé" });

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) return res.status(400).json({ error: "Mot de passe incorrect" });

        // Update last login
        db.run("UPDATE users SET derniere_connexion = datetime('now') WHERE id = ?", [user.id]);

        const token = jwt.sign({ id: user.id, role: user.role, nom: user.nom }, SECRET_KEY, { expiresIn: '2h' });
        res.cookie('token', token, { httpOnly: true });

        if (user.role === 'admin') {
            res.redirect('/admin-dashboard.html');
        } else {
            res.redirect('/user-dashboard.html');
        }
    });
});

// Logout
app.get('/api/auth/logout', (req, res) => {
    res.clearCookie('token');
    res.redirect('/');
});

// Admin API
app.get('/api/admin/users', authenticateJWT, authorizeAdmin, (req, res) => {
    db.all("SELECT id, nom, email, role, niveau_etude, derniere_connexion FROM users", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// User API (Get current user data)
app.get('/api/user/me', authenticateJWT, (req, res) => {
    db.get("SELECT id, nom, email, niveau_etude FROM users WHERE id = ?", [req.user.id], (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(user);
    });
});

app.get('/api/user/projects', authenticateJWT, (req, res) => {
    db.all("SELECT * FROM projects WHERE user_id = ?", [req.user.id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
