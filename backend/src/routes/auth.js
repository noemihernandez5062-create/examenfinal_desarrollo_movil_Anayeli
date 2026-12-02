const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');
const { perfilPublico } = require('./perfil');

const router = express.Router();

// POST /auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(422).json({ mensaje: 'Correo y contraseña son obligatorios' });
  }

  const usuario = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(String(email).trim().toLowerCase());
  if (!usuario || !bcrypt.compareSync(String(password), usuario.password_hash)) {
    return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos' });
  }

  res.json(respuestaSesion(usuario));
});

// POST /auth/registro: crea un inspector nuevo y devuelve su sesión
router.post('/registro', (req, res) => {
  const b = req.body || {};
  const email = String(b.email ?? '').trim().toLowerCase();
  const password = String(b.password ?? '');
  const nombre = String(b.nombreCompleto ?? '').trim();
  const telefono = String(b.telefono ?? '').trim();
  const cargo = String(b.cargo ?? '').trim();
  const zona = String(b.zonaAsignada ?? '').trim();

  const errores = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errores.email = 'Correo inválido';
  if (password.length < 6) errores.password = 'La contraseña debe tener al menos 6 caracteres';
  if (nombre.length < 3 || nombre.length > 80) errores.nombreCompleto = 'Debe tener entre 3 y 80 caracteres';
  if (!/^[0-9]{4}-?[0-9]{4}$/.test(telefono)) errores.telefono = 'Debe tener 8 dígitos (ej. 5555-1234)';
  if (cargo.length < 3) errores.cargo = 'El cargo es obligatorio';
  if (zona.length < 2) errores.zonaAsignada = 'La zona asignada es obligatoria';

  if (Object.keys(errores).length) {
    return res.status(422).json({ mensaje: 'Datos de registro inválidos', errores });
  }
  if (db.prepare('SELECT 1 FROM usuarios WHERE email = ?').get(email)) {
    return res.status(409).json({ mensaje: 'Ya existe un inspector registrado con ese correo' });
  }

  const r = db.prepare(
    `INSERT INTO usuarios (email, password_hash, nombre_completo, telefono, cargo, zona_asignada)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(email, bcrypt.hashSync(password, 10), nombre, telefono, cargo, zona);

  const usuario = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(Number(r.lastInsertRowid));
  res.status(201).json(respuestaSesion(usuario));
});

function respuestaSesion(usuario) {
  const token = jwt.sign({ sub: usuario.id, email: usuario.email }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  return { token, usuario: perfilPublico(usuario) };
}

module.exports = router;
