// API de ejemplo "Tienda SENA" v2 - Curso Despliegue de Aplicaciones en Contenedores Docker
// Si se define DB_HOST, guarda los productos en MySQL. Si no, los guarda en memoria (como la v1).
const express = require('express');
const cors = require('cors');
const os = require('os');
const mysql = require('mysql2/promise');

const app = express();
const PORT = process.env.PORT || 3000;
const TIENDA = process.env.TIENDA_NOMBRE || 'Tienda SENA';

const DB = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tienda'
};

// Catálogo propio de la tienda para una base de datos vacía.
const INICIALES = [
  ['Café del Huila 500 g', 18000],
  ['Achiras de Neiva x 12', 6500],
  ['Bizcochos de achira', 4000],
  ['Panela de La Plata 1 kg', 4500],
  ['Aguacate Hass de Cauca x 6', 9000]
];

let pool = null;            // conexión a MySQL (si se usa)
let memoria = INICIALES.map(([nombre, precio], i) => ({ id: i + 1, nombre, precio }));

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// MySQL tarda unos segundos en estar listo: reintentamos la conexión
async function conectarBD() {
  for (let intento = 1; intento <= 30; intento++) {
    try {
      pool = mysql.createPool({ ...DB, waitForConnections: true, connectionLimit: 5 });
      await pool.query('SELECT 1');
      await pool.query(`CREATE TABLE IF NOT EXISTS productos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(120) NOT NULL,
        precio INT NOT NULL
      )`);
      const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM productos');
      if (total === 0) {
        await pool.query('INSERT INTO productos (nombre, precio) VALUES ?', [INICIALES]);
      }
      console.log(`Conectado a MySQL en ${DB.host}:${DB.port}, base de datos "${DB.database}"`);
      return;
    } catch (err) {
      console.log(`Esperando a MySQL en ${DB.host} (intento ${intento}/30): ${err.code || err.message}`);
      if (pool) { await pool.end().catch(() => {}); pool = null; }
      await esperar(3000);
    }
  }
  console.error('No fue posible conectar con MySQL. Revisa DB_HOST, la red y la contraseña.');
  process.exit(1);
}

app.use(cors());
app.use(express.json());

// Estado del servicio: útil para saber en qué contenedor responde y dónde guarda los datos
app.get('/api/health', (req, res) => {
  res.json({
    estado: 'ok',
    servicio: 'api-tienda',
    version: '3.0',
    tienda: TIENDA,
    contenedor: os.hostname(),
    almacenamiento: DB.host ? `mysql (${DB.host})` : 'memoria'
  });
});

app.get('/api/productos', async (req, res) => {
  try {
    if (!pool) return res.json(memoria);
    const [filas] = await pool.query('SELECT id, nombre, precio FROM productos ORDER BY id');
    res.json(filas);
  } catch (err) {
    res.status(500).json({ error: 'Error consultando la base de datos', detalle: err.code });
  }
});

app.post('/api/productos', async (req, res) => {
  const { nombre, precio } = req.body;
  if (!nombre || precio === undefined) {
    return res.status(400).json({ error: 'nombre y precio son obligatorios' });
  }
  try {
    if (!pool) {
      const nuevo = { id: memoria.length ? Math.max(...memoria.map((p) => p.id)) + 1 : 1, nombre, precio: Number(precio) };
      memoria.push(nuevo);
      return res.status(201).json(nuevo);
    }
    const [r] = await pool.query('INSERT INTO productos (nombre, precio) VALUES (?, ?)', [nombre, Number(precio)]);
    res.status(201).json({ id: r.insertId, nombre, precio: Number(precio) });
  } catch (err) {
    res.status(500).json({ error: 'Error guardando en la base de datos', detalle: err.code });
  }
});

async function iniciar() {
  if (DB.host) {
    await conectarBD();
  } else {
    console.log('Sin DB_HOST: los productos se guardan en memoria (se pierden al eliminar el contenedor)');
  }
  app.listen(PORT, () => console.log(`${TIENDA}: API escuchando en el puerto ${PORT}`));
}

iniciar();
