const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const db = require('../db');
const { CARNE, UPLOADS_DIR } = require('../config');

const router = express.Router();

const ESTADOS = ['CONFORME', 'NO_CONFORME'];
const SEVERIDADES = ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'];
const MIN_FOTOS = 1;
const MAX_FOTOS = 3;

const uploadsPath = path.resolve(__dirname, '..', '..', UPLOADS_DIR);
fs.mkdirSync(uploadsPath, { recursive: true });

// Fotografías recibidas como multipart/form-data y guardadas en disco.
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsPath,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
      cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: MAX_FOTOS },
  fileFilter: (req, file, cb) => cb(null, /^image\//.test(file.mimetype)),
});

/* ---------- utilidades ---------- */

function hoyLocal() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function esFecha(valor) {
  return /^\d{4}-\d{2}-\d{2}$/.test(valor) && !Number.isNaN(Date.parse(valor));
}

function urlFoto(req, archivo) {
  return `${req.protocol}://${req.get('host')}/uploads/${archivo}`;
}

function borrarArchivos(archivos) {
  for (const archivo of archivos) {
    fs.rm(path.join(uploadsPath, archivo), { force: true }, () => {});
  }
}

function aRespuesta(req, fila, fotos) {
  return {
    id: fila.id,
    codigo: fila.codigo,
    sitio: fila.sitio,
    tipoId: fila.tipo_id,
    tipoNombre: fila.tipo_nombre,
    fecha: fila.fecha,
    estado: fila.estado,
    severidad: fila.severidad,
    observaciones: fila.observaciones,
    requiereSeguimiento: !!fila.requiere_seguimiento,
    fechaSeguimiento: fila.fecha_seguimiento,
    creadoEn: fila.creado_en,
    fotos: fotos.map((f) => ({ id: f.id, url: urlFoto(req, f.archivo) })),
  };
}

const SELECT_BASE = `
  SELECT i.*, t.nombre AS tipo_nombre
  FROM inspecciones i
  JOIN tipos_inspeccion t ON t.id = i.tipo_id
`;

/** Busca la inspección y verifica que pertenezca al usuario (404 si no existe, 403 si es de otro). */
function obtenerPropia(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(404).json({ mensaje: 'Inspección no encontrada' });
    return null;
  }
  const fila = db.prepare(`${SELECT_BASE} WHERE i.id = ?`).get(id);
  if (!fila) {
    res.status(404).json({ mensaje: 'Inspección no encontrada' });
    return null;
  }
  if (fila.usuario_id !== req.usuario.id) {
    res.status(403).json({ mensaje: 'No tienes permiso para acceder a esta inspección' });
    return null;
  }
  return fila;
}

/* ---------- GET /inspecciones?estado= ---------- */
router.get('/', (req, res) => {
  const { estado } = req.query;
  const params = [req.usuario.id];
  let sql = `${SELECT_BASE} WHERE i.usuario_id = ?`;

  if (estado !== undefined && estado !== '') {
    if (!ESTADOS.includes(estado)) {
      return res.status(422).json({ mensaje: `El estado debe ser uno de: ${ESTADOS.join(', ')}` });
    }
    sql += ' AND i.estado = ?';
    params.push(estado);
  }
  sql += ' ORDER BY i.fecha DESC, i.id DESC';

  const filas = db.prepare(sql).all(...params);
  const fotosDe = db.prepare('SELECT id, archivo FROM fotografias WHERE inspeccion_id = ? ORDER BY orden');
  res.json(filas.map((f) => aRespuesta(req, f, fotosDe.all(f.id))));
});

/* ---------- GET /inspecciones/:id ---------- */
router.get('/:id', (req, res) => {
  const fila = obtenerPropia(req, res);
  if (!fila) return;
  const fotos = db.prepare('SELECT id, archivo FROM fotografias WHERE inspeccion_id = ? ORDER BY orden').all(fila.id);
  res.json(aRespuesta(req, fila, fotos));
});

/* ---------- POST /inspecciones (multipart/form-data, campo "fotos") ---------- */
router.post('/', (req, res) => {
  upload.array('fotos', MAX_FOTOS)(req, res, (errSubida) => {
    const archivos = (req.files || []).map((f) => f.filename);

    if (errSubida) {
      borrarArchivos(archivos);
      const mensaje = errSubida.code === 'LIMIT_FILE_COUNT' || errSubida.code === 'LIMIT_UNEXPECTED_FILE'
        ? `Se permiten como máximo ${MAX_FOTOS} fotografías`
        : errSubida.code === 'LIMIT_FILE_SIZE'
          ? 'Cada fotografía debe pesar menos de 5 MB'
          : 'No se pudieron procesar las fotografías';
      return res.status(422).json({ mensaje });
    }

    const b = req.body || {};
    const sitio = String(b.sitio ?? '').trim();
    const tipoId = Number(b.tipoId);
    const fecha = String(b.fecha ?? '').slice(0, 10);
    const estado = String(b.estado ?? '');
    const severidad = b.severidad ? String(b.severidad) : null;
    const observaciones = String(b.observaciones ?? '').trim();
    const requiereSeguimiento = b.requiereSeguimiento === 'true' || b.requiereSeguimiento === true;
    const fechaSeguimiento = b.fechaSeguimiento ? String(b.fechaSeguimiento).slice(0, 10) : null;

    const errores = {};
    if (sitio.length < 5 || sitio.length > 60) errores.sitio = 'Debe tener entre 5 y 60 caracteres';
    if (!db.prepare('SELECT 1 FROM tipos_inspeccion WHERE id = ?').get(tipoId)) errores.tipoId = 'Tipo de inspección inválido';
    if (!esFecha(fecha)) errores.fecha = 'Fecha inválida (YYYY-MM-DD)';
    else if (fecha > hoyLocal()) errores.fecha = 'La fecha no puede ser futura';
    if (!ESTADOS.includes(estado)) errores.estado = 'Estado inválido';

    if (estado === 'NO_CONFORME') {
      if (!SEVERIDADES.includes(severidad)) errores.severidad = 'La severidad es obligatoria si es No conforme';
      if (observaciones.length < 20) errores.observaciones = 'Mínimo 20 caracteres si es No conforme';
    }

    if (requiereSeguimiento) {
      if (!fechaSeguimiento || !esFecha(fechaSeguimiento)) errores.fechaSeguimiento = 'La fecha de seguimiento es obligatoria';
      else if (esFecha(fecha) && fechaSeguimiento <= fecha) errores.fechaSeguimiento = 'Debe ser posterior a la fecha de inspección';
    }

    const minimo = estado === 'NO_CONFORME' && severidad === 'CRITICA' ? 2 : MIN_FOTOS;
    if (archivos.length < minimo) errores.fotos = `Se requieren al menos ${minimo} fotografía(s)`;

    if (Object.keys(errores).length) {
      borrarArchivos(archivos);
      return res.status(422).json({ mensaje: 'Datos de inspección inválidos', errores });
    }

    // Correlativo único por usuario: se incrementa dentro de una transacción
    // y nunca se reutiliza, aunque se eliminen inspecciones.
    let nuevaId;
    try {
      db.exec('BEGIN IMMEDIATE');
      db.prepare('UPDATE usuarios SET correlativo = correlativo + 1 WHERE id = ?').run(req.usuario.id);
      const { correlativo } = db.prepare('SELECT correlativo FROM usuarios WHERE id = ?').get(req.usuario.id);
      const codigo = `INS-${CARNE}-${String(correlativo).padStart(3, '0')}`;

      const r = db.prepare(
        `INSERT INTO inspecciones
          (usuario_id, tipo_id, codigo, sitio, fecha, estado, severidad, observaciones, requiere_seguimiento, fecha_seguimiento)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        req.usuario.id, tipoId, codigo, sitio, fecha, estado,
        estado === 'NO_CONFORME' ? severidad : null,
        observaciones || null,
        requiereSeguimiento ? 1 : 0,
        requiereSeguimiento ? fechaSeguimiento : null
      );
      nuevaId = Number(r.lastInsertRowid);

      const insertarFoto = db.prepare('INSERT INTO fotografias (inspeccion_id, archivo, orden) VALUES (?, ?, ?)');
      archivos.forEach((archivo, i) => insertarFoto.run(nuevaId, archivo, i));
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      borrarArchivos(archivos);
      console.error(e);
      return res.status(500).json({ mensaje: 'No se pudo guardar la inspección' });
    }

    const fila = db.prepare(`${SELECT_BASE} WHERE i.id = ?`).get(nuevaId);
    const fotos = db.prepare('SELECT id, archivo FROM fotografias WHERE inspeccion_id = ? ORDER BY orden').all(nuevaId);
    res.status(201).json(aRespuesta(req, fila, fotos));
  });
});

/* ---------- DELETE /inspecciones/:id ---------- */
router.delete('/:id', (req, res) => {
  const fila = obtenerPropia(req, res);
  if (!fila) return;
  const archivos = db.prepare('SELECT archivo FROM fotografias WHERE inspeccion_id = ?').all(fila.id).map((f) => f.archivo);
  db.prepare('DELETE FROM inspecciones WHERE id = ?').run(fila.id);
  borrarArchivos(archivos);
  res.status(204).end();
});

module.exports = router;
