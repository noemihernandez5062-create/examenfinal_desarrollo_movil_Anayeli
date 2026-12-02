const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const { DB_FILE } = require('./config');

const dbPath = path.resolve(__dirname, '..', DB_FILE);
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS usuarios (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    email           TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    nombre_completo TEXT NOT NULL,
    telefono        TEXT,
    cargo           TEXT,
    zona_asignada   TEXT,
    correlativo     INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS tipos_inspeccion (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre      TEXT NOT NULL UNIQUE,
    descripcion TEXT
  );

  CREATE TABLE IF NOT EXISTS inspecciones (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id           INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    tipo_id              INTEGER NOT NULL REFERENCES tipos_inspeccion(id),
    codigo               TEXT NOT NULL UNIQUE,
    sitio                TEXT NOT NULL,
    fecha                TEXT NOT NULL,
    estado               TEXT NOT NULL CHECK (estado IN ('CONFORME', 'NO_CONFORME')),
    severidad            TEXT CHECK (severidad IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA')),
    observaciones        TEXT,
    requiere_seguimiento INTEGER NOT NULL DEFAULT 0,
    fecha_seguimiento    TEXT,
    creado_en            TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS fotografias (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    inspeccion_id  INTEGER NOT NULL REFERENCES inspecciones(id) ON DELETE CASCADE,
    archivo        TEXT NOT NULL,
    orden          INTEGER NOT NULL DEFAULT 0
  );
`);

// Datos iniciales: catálogo de tipos y dos usuarios de prueba
// (el segundo sirve para demostrar que un usuario no ve inspecciones de otro).
const totalTipos = db.prepare('SELECT COUNT(*) AS n FROM tipos_inspeccion').get().n;
if (totalTipos === 0) {
  const insertarTipo = db.prepare('INSERT INTO tipos_inspeccion (nombre, descripcion) VALUES (?, ?)');
  [
    ['Extintores', 'Revisión de carga, presión, señalización y vigencia de extintores'],
    ['Instalaciones eléctricas', 'Tableros, cableado, tomacorrientes y puesta a tierra'],
    ['Bodegas', 'Orden, almacenamiento seguro y rutas de evacuación'],
    ['Maquinaria', 'Guardas de seguridad, mantenimiento y paro de emergencia'],
    ['Salidas de emergencia', 'Señalización, iluminación y vías libres de obstáculos'],
  ].forEach(([nombre, descripcion]) => insertarTipo.run(nombre, descripcion));
}

const totalUsuarios = db.prepare('SELECT COUNT(*) AS n FROM usuarios').get().n;
if (totalUsuarios === 0) {
  const insertarUsuario = db.prepare(
    `INSERT INTO usuarios (email, password_hash, nombre_completo, telefono, cargo, zona_asignada)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  insertarUsuario.run('inspector@inspecta.com', bcrypt.hashSync('Inspector123', 10),
    'Anayeli Hernández', '5555-1234', 'Inspectora de campo', 'Zona 10');
  insertarUsuario.run('otro@inspecta.com', bcrypt.hashSync('Inspector123', 10),
    'Usuario de Prueba', '5555-9876', 'Inspector', 'Zona 1');
}

module.exports = db;
