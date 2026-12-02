const express = require('express');
const db = require('../db');

const router = express.Router();

// GET /tipos-inspeccion
router.get('/', (req, res) => {
  const tipos = db.prepare('SELECT id, nombre, descripcion FROM tipos_inspeccion ORDER BY nombre').all();
  res.json(tipos);
});

module.exports = router;
