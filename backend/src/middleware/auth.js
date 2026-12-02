const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');
const db = require('../db');

/** Valida el token Bearer y deja el usuario en req.usuario. Responde 401 si falta o es inválido. */
module.exports = function autenticar(req, res, next) {
  const header = req.headers.authorization || '';
  const [esquema, token] = header.split(' ');

  if (esquema !== 'Bearer' || !token) {
    return res.status(401).json({ mensaje: 'Token de autenticación requerido' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const usuario = db.prepare('SELECT id, email FROM usuarios WHERE id = ?').get(payload.sub);
    if (!usuario) {
      return res.status(401).json({ mensaje: 'El usuario del token ya no existe' });
    }
    req.usuario = usuario;
    next();
  } catch {
    return res.status(401).json({ mensaje: 'Token inválido o expirado' });
  }
};
