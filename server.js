const express = require('express');
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3000;

// Créer le dossier images s'il n'existe pas
if (!fs.existsSync('./public/images')) {
    fs.mkdirSync('./public/images', { recursive: true });
}

// Configuration upload photos
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, './public/images/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Base de données locale
const adapter = new FileSync('db.json');
const db = low(adapter);
db.defaults({ produits: [], commandes: [] }).write();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// ROUTES PRODUITS
app.get('/api/produits', (req, res) => {
    const produits = db.get('produits').value();
    res.json(produits);
});

app.post('/api/produits', upload.single('photo'), (req, res) => {
    const produit = {
        id: Date.now().toString(),
        nom: req.body.nom,
        description: req.body.description,
        prix: req.body.prix,
        categorie: req.body.categorie,
        emoji: req.body.emoji,
        photo: req.file ? '/images/' + req.file.filename : null,
        disponible: true
    };
    db.get('produits').push(produit).write();
    res.json(produit);
});

app.delete('/api/produits/:id', (req, res) => {
    const produit = db.get('produits').find({ id: req.params.id }).value();
    if (produit && produit.photo) {
        const fichier = './public' + produit.photo;
        if (fs.existsSync(fichier)) fs.unlinkSync(fichier);
    }
    db.get('produits').remove({ id: req.params.id }).write();
    res.json({ message: 'Produit supprimé' });
});

// ROUTES COMMANDES
app.post('/api/commandes', (req, res) => {
    const commande = {
        id: Date.now().toString(),
        ...req.body,
        date: new Date().toISOString()
    };
    db.get('commandes').push(commande).write();
    res.json(commande);
});

app.get('/api/commandes', (req, res) => {
    const commandes = db.get('commandes').value();
    res.json(commandes);
});

app.listen(port, () => {
    console.log(`✅ DST Shop tourne sur http://localhost:${port}`);
});