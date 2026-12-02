const express = require('express');
const db = require('../db');
const { CARNE } = require('../config');

const router = express.Router();

function perfilPublico(u) {
  return {
    id: u.id,
    email: u.email,
    nombreCompleto: u.nombre_completo,
    telefono: u.telefono || '',
    cargo: u.cargo || '',
    zonaAsignada: u.zona_asignada || '',
    carne: CARNE,
  };
}

// GET /perfil
router.get('/', (req, res) => {
  const usuario = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(req.usuario.id);
  res.json(perfilPublico(usuario));
});

// PUT /perfil
router.put('/', (req, res) => {
  const { nombreCompleto, telefono, cargo, zonaAsignada } = req.body || {};
  const errores = {};

  const nombre = String(nombreCompleto ?? '').trim();
  const tel = String(telefono ?? '').trim();
  const car = String(cargo ?? '').trim();
  const zona = String(zonaAsignada ?? '').trim();

  if (nombre.length < 3 || nombre.length > 80) errores.nombreCompleto = 'Debe tener entre 3 y 80 caracteres';
  if (!/^[0-9]{4}-?[0-9]{4}$/.test(tel)) errores.telefono = 'Debe tener 8 dígitos (ej. 5555-1234)';
  if (car.length < 3) errores.cargo = 'El cargo es obligatorio';
  if (zona.length < 2) errores.zonaAsignada = 'La zona asignada es obligatoria';

  if (Object.keys(errores).length) {
    return res.status(422).json({ mensaje: 'Datos de perfil inválidos', errores });
  }

  db.prepare(
    'UPDATE usuarios SET nombre_completo = ?, telefono = ?, cargo = ?, zona_asignada = ? WHERE id = ?'
  ).run(nombre, tel, car, zona, req.usuario.id);

  const usuario = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(req.usuario.id);
  res.json(perfilPublico(usuario));
});

module.exports = router;
module.exports.perfilPublico = perfilPublico;
