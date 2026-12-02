const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const DB_PATH = path.join(__dirname, 'data', 'database.json');

app.use(express.json());
// Esto sirve tu HTML, CSS y JS de la carpeta public
app.use(express.static(path.join(__dirname, 'public')));

// Esta es la ruta que tu app.js está llamando
app.all('/api/api.php', (req, res) => {
    const recurso = req.query.recurso;
    const id = req.query.id ? parseInt(req.query.id) : null;
    const metodo = req.method;
    
    // Leer la base de datos
    if (!fs.existsSync(DB_PATH)) return res.status(500).json({error: 'No hay base de datos'});
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    
    if (!db[recurso]) return res.status(400).json({ error: 'Recurso no válido' });
    let items = db[recurso];

    // GET (Listar o Ver uno)
    if (metodo === 'GET') {
        if (id !== null) {
            const item = items.find(i => i.id === id);
            return item ? res.json(item) : res.status(404).json({ error: 'No encontrado' });
        }
        return res.json(items);
    }

    // POST (Crear)
    if (metodo === 'POST') {
        const maxId = items.reduce((max, item) => Math.max(max, item.id), 0);
        const nuevo = { ...req.body, id: maxId + 1 };
        db[recurso].push(nuevo);
        fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
        return res.status(201).json({ mensaje: 'Creado', item: nuevo });
    }

    // PUT (Actualizar)
    if (metodo === 'PUT') {
        if (id === null) return res.status(400).json({ error: 'Falta el id' });
        const index = items.findIndex(i => i.id === id);
        if (index === -1) return res.status(404).json({ error: 'No encontrado' });
        
        db[recurso][index] = { ...items[index], ...req.body, id: id };
        fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
        return res.json({ mensaje: 'Actualizado', item: db[recurso][index] });
    }

    // DELETE (Eliminar)
    if (metodo === 'DELETE') {
        if (id === null) return res.status(400).json({ error: 'Falta el id' });
        const nuevos = items.filter(i => i.id !== id);
        if (nuevos.length === items.length) return res.status(404).json({ error: 'No encontrado' });
        
        db[recurso] = nuevos;
        fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
        return res.json({ mensaje: 'Eliminado' });
    }
});

app.listen(3000, () => {
    console.log(`Servidor corriendo en http://localhost:3000/app.html`);
});