const os = require('os');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { PORT, UPLOADS_DIR } = require('./config');
require('./db');

const autenticar = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json());

// Fotografías accesibles por URL
app.use('/uploads', express.static(path.resolve(__dirname, '..', UPLOADS_DIR)));

app.get('/', (req, res) => res.json({ api: 'InspectaApp', estado: 'ok' }));

// Ruta pública
app.use('/auth', require('./routes/auth'));

// Rutas protegidas con token
app.use('/perfil', autenticar, require('./routes/perfil'));
app.use('/tipos-inspeccion', autenticar, require('./routes/tipos'));
app.use('/inspecciones', autenticar, require('./routes/inspecciones'));

app.use((req, res) => res.status(404).json({ mensaje: 'Ruta no encontrada' }));

app.use((err, req, res, next) => {
  console.error(err);
  if (err.type === 'entity.parse.failed') {
    return res.status(422).json({ mensaje: 'JSON inválido' });
  }
  res.status(500).json({ mensaje: 'Error interno del servidor' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API InspectaApp escuchando en el puerto ${PORT}`);
  for (const lista of Object.values(os.networkInterfaces())) {
    for (const red of lista || []) {
      if (red.family === 'IPv4' && !red.internal) {
        console.log(`  -> desde el teléfono: http://${red.address}:${PORT}`);
      }
    }
  }
});
