require('dotenv').config();

module.exports = {
  PORT: Number(process.env.PORT) || 3000,
  JWT_SECRET: process.env.JWT_SECRET || 'inspecta-secreto-desarrollo',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
  // Últimos 4 dígitos del carné del estudiante: se usan en el código INS-XXXX-NNN
  // y se envían a la app para mostrarlos en la barra superior.
  CARNE: process.env.CARNE || '3508',
  DB_FILE: process.env.DB_FILE || 'data/inspecta.db',
  UPLOADS_DIR: process.env.UPLOADS_DIR || 'uploads',
};
