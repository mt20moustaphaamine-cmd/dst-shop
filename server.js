const express = require('express');
const { Pool } = require('pg');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 3000;

// Connexion Supabase
const pool = new Pool({
    connectionString: 'postgresql://postgres:Dstshop2025@db.nkvkyvfgfwroqtqohihz.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
});

// Créer les tables si elles n'existent pas
async function initDB() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS produits (
            id SERIAL PRIMARY KEY,
            nom TEXT NOT NULL,
            description TEXT,
            prix INTEGER,
            categorie TEXT,
            emoji TEXT,
            photo TEXT,
            disponible BOOLEAN DEFAULT true,
            created_at TIMESTAMP DEFAULT NOW()
        )
    `);
    await pool.query(`
        CREATE TABLE IF NOT EXISTS commandes (
            id SERIAL PRIMARY KEY,
            produits JSONB,
            nom_client TEXT,
            telephone TEXT,
            adresse TEXT,
            total INTEGER,
            created_at TIMESTAMP DEFAULT NOW()
        )
    `);
    console.log('✅ Base de données prête !');
}

// Créer dossier images
if (!fs.existsSync('./public/images')) {
    fs.mkdirSync('./public/images', { recursive: true });
}

// Upload photos
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, './public/images/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// ROUTES PRODUITS
app.get('/api/produits', async (req, res) => {
    const result = await pool.query('SELECT * FROM produits WHERE disponible = true ORDER BY created_at DESC');
    res.json(result.rows);
});

app.post('/api/produits', upload.single('photo'), async (req, res) => {
    const { nom, description, prix, categorie, emoji } = req.body;
    const photo = req.file ? '/images/' + req.file.filename : null;
    const result = await pool.query(
        'INSERT INTO produits (nom, description, prix, categorie, emoji, photo) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
        [nom, description, prix, categorie, emoji, photo]
    );
    res.json(result.rows[0]);
});

app.delete('/api/produits/:id', async (req, res) => {
    const result = await pool.query('SELECT photo FROM produits WHERE id = $1', [req.params.id]);
    if (result.rows[0] && result.rows[0].photo) {
        const fichier = './public' + result.rows[0].photo;
        if (fs.existsSync(fichier)) fs.unlinkSync(fichier);
    }
    await pool.query('DELETE FROM produits WHERE id = $1', [req.params.id]);
    res.json({ message: 'Produit supprimé' });
});

// ROUTES COMMANDES
app.post('/api/commandes', async (req, res) => {
    const { produits, nomClient, telephone, adresse, total } = req.body;
    const result = await pool.query(
        'INSERT INTO commandes (produits, nom_client, telephone, adresse, total) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [JSON.stringify(produits), nomClient, telephone, adresse, total]
    );
    res.json(result.rows[0]);
});

app.get('/api/commandes', async (req, res) => {
    const result = await pool.query('SELECT * FROM commandes ORDER BY created_at DESC');
    res.json(result.rows);
});

// Démarrage
initDB().then(() => {
    app.listen(port, () => {
        console.log(`✅ DST Shop tourne sur http://localhost:${port}`);
    });
});