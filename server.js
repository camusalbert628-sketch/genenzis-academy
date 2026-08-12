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

        // Create calendar entries table
        db.run(`CREATE TABLE IF NOT EXISTS calendar_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            rubrique TEXT,
            description TEXT,
            jour TEXT,
            exemple TEXT,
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
['/rapport-stage.html', '/memoire.html', '/article-scientifique.html', '/calendrier-editorial.html', '/analyse-concurrentielle.html'].forEach(page => {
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

// Calendar API
app.get('/api/calendar', authenticateJWT, (req, res) => {
    db.all("SELECT * FROM calendar_entries WHERE user_id = ?", [req.user.id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/calendar', authenticateJWT, (req, res) => {
    const { rubrique, description, jour, exemple } = req.body;
    db.run(
        `INSERT INTO calendar_entries (user_id, rubrique, description, jour, exemple) VALUES (?, ?, ?, ?, ?)`,
        [req.user.id, rubrique, description, jour, exemple],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ id: this.lastID, user_id: req.user.id, rubrique, description, jour, exemple });
        }
    );
});

app.put('/api/calendar/:id', authenticateJWT, (req, res) => {
    const { rubrique, description, jour, exemple } = req.body;
    db.run(
        `UPDATE calendar_entries SET rubrique = ?, description = ?, jour = ?, exemple = ? WHERE id = ? AND user_id = ?`,
        [rubrique, description, jour, exemple, req.params.id, req.user.id],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            if (this.changes === 0) return res.status(404).json({ error: "Entry not found or unauthorized" });
            res.json({ id: req.params.id, user_id: req.user.id, rubrique, description, jour, exemple });
        }
    );
});

app.delete('/api/calendar/:id', authenticateJWT, (req, res) => {
    db.run(`DELETE FROM calendar_entries WHERE id = ? AND user_id = ?`, [req.params.id, req.user.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: "Entry not found or unauthorized" });
        res.json({ success: true });
    });
});

// Mock AI APIs
app.post('/api/ai/calendar-suggestions', authenticateJWT, (req, res) => {
    const { rubrique } = req.body;

    // Mock suggestions based on 'rubrique'
    const suggestions = {
        rubrique: rubrique || "Général",
        description: `Explication détaillée et optimisée pour la rubrique "${rubrique || 'Général'}". L'IA suggère d'ajouter un appel à l'action clair à la fin.`,
        exemple: `Voici un exemple de post parfait pour la rubrique "${rubrique || 'Général'}".\n\nSaviez-vous que...\n\n👇 Dites-nous ce que vous en pensez en commentaire !`,
        jourRecommande: "Mardi"
    };

    // Simulate AI delay
    setTimeout(() => {
        res.json(suggestions);
    }, 1000);
});

app.post('/api/ai/analyse-concurrentielle', authenticateJWT, (req, res) => {
    const { secteur } = req.body;

    if (!secteur) {
        return res.status(400).json({ error: "Veuillez spécifier un secteur d'activité." });
    }

    const mockData = {
        secteur: secteur,
        competitors: [
            {
                name: "Concurrent A",
                score: 85,
                facebook: { presence: true, followers: 15000, engagement: "4.2%", freq: "3/semaine" },
                instagram: { followers: 22000, engagement: "5.8%", contentTypes: ["Images", "Reels"] },
                linkedin: { followers: 8000, engagement: "2.1%", type: "B2B" },
                tiktok: { followers: 45000, avgViews: "15k" },
                youtube: { followers: 5000, views: "100k" }
            },
            {
                name: "Concurrent B",
                score: 72,
                facebook: { presence: true, followers: 8000, engagement: "2.5%", freq: "1/semaine" },
                instagram: { followers: 12000, engagement: "3.2%", contentTypes: ["Images"] },
                linkedin: { followers: 15000, engagement: "4.5%", type: "Corporate" },
                tiktok: { followers: 0, avgViews: "0" },
                youtube: { followers: 20000, views: "500k" }
            },
            {
                name: "Concurrent C",
                score: 91,
                facebook: { presence: true, followers: 50000, engagement: "6.1%", freq: "Quotidien" },
                instagram: { followers: 80000, engagement: "7.5%", contentTypes: ["Reels", "Stories"] },
                linkedin: { followers: 2000, engagement: "1.2%", type: "B2B" },
                tiktok: { followers: 120000, avgViews: "85k" },
                youtube: { followers: 2000, views: "10k" }
            }
        ],
        recommendations: [
            "Publier plus de vidéos courtes (Reels/TikTok) car elles génèrent 3x plus d'engagement dans votre secteur.",
            "Les posts LinkedIn fonctionnent mieux le mardi matin pour le B2B.",
            "Vos concurrents délaissent YouTube, il y a une opportunité à saisir sur des formats longs éducatifs.",
            "Utilisez des carrousels sur Instagram pour augmenter le temps de rétention."
        ]
    };

    // Simulate AI delay
    setTimeout(() => {
        res.json(mockData);
    }, 1500);
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
