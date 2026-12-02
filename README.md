# InspectaApp: Sistema de Inspecciones con Evidencia Fotográfica

Proyecto de la Evaluación Parcial II de **Desarrollo de Aplicaciones Móviles** (Universidad Da Vinci de Guatemala).

Es una app móvil híbrida para inspectores de campo. El inspector inicia sesión, actualiza su perfil, registra inspecciones (Conforme / No conforme) con fotos tomadas con la cámara del teléfono, consulta y filtra su listado, revisa el detalle de cada inspección y la elimina.

| Carpeta | Contenido |
|---|---|
| [`app/`](app) | App Ionic 9 + Angular 22 (Standalone Components) + Capacitor 9, con la plataforma Android en `app/android/` |
| [`backend/`](backend) | API REST en Node.js + Express + SQLite (`node:sqlite`), con JWT y fotos guardadas en disco |

---

## 1. Requisitos

- Node.js 22.13 o superior (se desarrolló con Node 24)
- Ionic CLI: `npm i -g @ionic/cli`
- Android Studio con el SDK de Android, para generar el APK
- El teléfono y la PC conectados a la **misma red Wi-Fi**

## 2. Backend

```bash
cd backend
npm install
cp .env.example .env      # en Windows: copy .env.example .env
npm start
```

Al iniciar, la consola muestra la URL que debe usar el teléfono, por ejemplo:

```
API InspectaApp escuchando en el puerto 3000
  -> desde el teléfono: http://192.168.0.8:3000
```

La base de datos (`backend/data/inspecta.db`) se crea sola la primera vez, con el catálogo de tipos y dos usuarios de prueba:

| Correo | Contraseña | Uso |
|---|---|---|
| `inspector@inspecta.com` | `Inspector123` | Usuario principal |
| `otro@inspecta.com` | `Inspector123` | Para comprobar que un usuario no ve las inspecciones de otro |

### Variables de entorno (`backend/.env`)

| Variable | Descripción |
|---|---|
| `PORT` | Puerto de la API (por defecto 3000) |
| `JWT_SECRET` | Clave para firmar los tokens |
| `JWT_EXPIRES_IN` | Duración del token (por defecto `8h`) |
| `CARNE` | **Últimos 4 dígitos del carné.** Se usan en el código `INS-XXXX-NNN` y en la barra superior de la app |

> Si Windows pregunta al iniciar el backend, permite el acceso de Node.js en redes privadas. Sin ese permiso el teléfono no llega a la PC.

### Endpoints

Todos, salvo el login, exigen `Authorization: Bearer <token>`.

| Método | Ruta | Descripción | Códigos |
|---|---|---|---|
| POST | `/auth/login` | Valida credenciales y devuelve `{ token, usuario }` | 200, 401, 422 |
| POST | `/auth/registro` | Crea un inspector nuevo (botón "Crear inspector nuevo" del login) y devuelve `{ token, usuario }` | 201, 409, 422 |
| GET | `/perfil` | Perfil del usuario autenticado | 200, 401 |
| PUT | `/perfil` | Actualiza nombre completo, teléfono, cargo y zona asignada | 200, 401, 422 |
| GET | `/tipos-inspeccion` | Catálogo de tipos de inspección (5 registros) | 200, 401 |
| POST | `/inspecciones` | Crea la inspección con sus fotos (`multipart/form-data`) y genera el código | 201, 401, 422 |
| GET | `/inspecciones?estado=` | Inspecciones del usuario; `estado` opcional: `CONFORME` o `NO_CONFORME` | 200, 401, 422 |
| GET | `/inspecciones/:id` | Detalle, solo si pertenece al usuario | 200, 401, 403, 404 |
| DELETE | `/inspecciones/:id` | Elimina la inspección y sus fotos, solo si pertenece al usuario | 204, 401, 403, 404 |

- **401**: no hay token, o es inválido o expiró.
- **403**: la inspección existe pero pertenece a otro usuario.
- **404**: la inspección no existe.
- **422**: los datos no pasan las validaciones (sitio de 5 a 60 caracteres, fecha no futura, severidad y observaciones de 20 caracteres o más si es No conforme, seguimiento posterior a la fecha, de 1 a 3 fotos y como mínimo 2 si la severidad es Crítica).

### Base de datos

```
usuarios (id, email, password_hash, nombre_completo, telefono, cargo, zona_asignada, correlativo)
tipos_inspeccion (id, nombre, descripcion)
inspecciones (id, usuario_id → usuarios, tipo_id → tipos_inspeccion, codigo, sitio, fecha, estado,
              severidad, observaciones, requiere_seguimiento, fecha_seguimiento, creado_en)
fotografias (id, inspeccion_id → inspecciones ON DELETE CASCADE, archivo, orden)
```

**Código de inspección.** Se genera en el servidor con el formato `INS-<CARNE>-<NNN>`. `NNN` sale de `usuarios.correlativo`, que se incrementa dentro de una transacción. Así cada usuario tiene su propio correlativo, y un número no se reutiliza aunque se elimine una inspección.

**Fotografías.** Se guardan en `backend/uploads/` y se sirven en `http://<host>/uploads/<archivo>`.

### Despliegue en AWS (el que usa el APK entregado)

La API está publicada en una instancia **EC2** (Amazon Linux 2023, `t3.micro`, región `us-east-2`) con IP elástica fija:

**`http://3.149.98.99`**

- El script [`backend/deploy/ec2-user-data.sh`](backend/deploy/ec2-user-data.sh) se ejecuta al crear la instancia. Instala Node.js 24, clona este repositorio, genera el `.env` con un `JWT_SECRET` aleatorio y deja la API como servicio de systemd (`inspecta.service`) en el puerto 80. El servicio se reinicia solo si falla o si se reinicia la instancia.
- El grupo de seguridad abre el puerto 80 a internet y limita SSH (22) a la IP del administrador.
- La base de datos SQLite y las fotografías se guardan en el disco EBS de la instancia (`/opt/inspecta/backend/data` y `/opt/inspecta/backend/uploads`), así que persisten entre reinicios.

Para revisar el servicio:

```bash
ssh -i inspecta-key.pem ec2-user@3.149.98.99
sudo systemctl status inspecta
sudo journalctl -u inspecta -f
```

## 3. App móvil

1. La URL del backend está en [`app/src/environments/environment.ts`](app/src/environments/environment.ts) y en `environment.prod.ts`. Apunta al servidor de AWS:
   ```ts
   apiUrl: 'http://3.149.98.99',
   ```
   Para desarrollo local se puede cambiar por la IP de la PC en la red, por ejemplo `http://192.168.0.8:3000`.
2. Instala dependencias y prueba en el navegador:
   ```bash
   cd app
   npm install
   ionic serve
   ```
3. Genera el APK de depuración:
   ```bash
   ionic build
   npx cap sync android
   npx cap open android   # en Android Studio: Build > Build App Bundle(s) / APK(s) > Build APK(s)
   ```
   También puedes generarlo desde la terminal con `cd android && ./gradlew assembleDebug`. El APK queda en `app/android/app/build/outputs/apk/debug/app-debug.apk`.

### Cómo cumple cada requisito

| Requisito | Dónde está |
|---|---|
| Standalone Components, sin NgModules | `bootstrapApplication` en [`main.ts`](app/src/main.ts); rutas con `loadComponent` en [`app.routes.ts`](app/src/app/app.routes.ts) |
| Login template-driven (`ngModel`, `#campo="ngModel"`, `ngForm`) | [`pages/login`](app/src/app/pages/login) |
| Token persistente con Capacitor Preferences | [`auth.service.ts`](app/src/app/core/services/auth.service.ts) |
| HttpInterceptor con `Authorization` | [`auth.interceptor.ts`](app/src/app/core/interceptors/auth.interceptor.ts) (además cierra la sesión si el backend responde 401) |
| Functional guard | [`auth.guard.ts`](app/src/app/core/guards/auth.guard.ts) |
| Perfil template-driven que carga y actualiza desde el backend, y cierre de sesión | [`pages/perfil`](app/src/app/pages/perfil) |
| ion-loading, ion-toast, ion-alert | [`ui.service.ts`](app/src/app/core/services/ui.service.ts) |
| Typed Reactive Forms con FormBuilder | [`inspeccion-form.page.ts`](app/src/app/pages/inspeccion-form/inspeccion-form.page.ts) |
| Validadores personalizados: de control (fecha no futura) y de grupo (seguimiento posterior) | [`inspeccion.validators.ts`](app/src/app/core/validators/inspeccion.validators.ts) |
| Validación dinámica con `valueChanges` + `updateValueAndValidity()` | `configurarValidacionDinamica()` en el formulario |
| Cámara (`takePhoto`) o galería (`chooseFromGallery`, selección múltiple), permisos, de 1 a 3 fotos, vista previa, eliminar, `quality`/`targetWidth`/`targetHeight` | [`camara.service.ts`](app/src/app/core/services/camara.service.ts) y el formulario |
| Listado con ion-card, chips, ion-segment, ion-searchbar, ion-refresher, carga y estado vacío | [`pages/inspecciones`](app/src/app/pages/inspecciones) |
| Detalle por `:id`, galería con ion-grid, ion-modal, eliminar con ion-alert, id inexistente | [`pages/inspeccion-detalle`](app/src/app/pages/inspeccion-detalle) |
| Color primario propio (teal `#00796b`) | [`theme/variables.scss`](app/src/theme/variables.scss) |
| Nombre del inspector y carné en la barra superior | Encabezado de [`inspecciones.page.html`](app/src/app/pages/inspecciones/inspecciones.page.html) |
| Tipos de inspección obtenidos del backend | `GET /tipos-inspeccion` en el formulario |

### Envío de fotografías: ¿por qué `multipart/form-data` y no base64?

Se eligió **multipart/form-data** por estas razones:

1. **Menos datos.** Base64 aumenta el tamaño en un 33 % aproximadamente. Con 3 fotos por inspección y datos móviles, esa diferencia importa.
2. **Menos memoria.** La cámara devuelve un `webPath` y la app lo convierte en `Blob` con `fetch`. No hace falta tener en memoria cadenas base64 enormes en el WebView ni en el servidor.
3. **Estándar HTTP.** `multer` guarda cada archivo directo en disco y valida el tipo (`image/*`), el tamaño (5 MB máximo) y la cantidad (3 como máximo). El servidor solo guarda el nombre del archivo y expone una URL.
4. **Un solo request.** Los campos del formulario y las fotos viajan juntos, así que la inspección se crea de forma atómica en una transacción.

Además, antes de enviar se reduce cada foto en la cámara (`quality: 60`, `targetWidth/targetHeight: 1024`).

### Notas de Android

- `capacitor.config.ts` usa `androidScheme: 'http'` y `cleartext: true` para que el WebView pueda llamar al backend por HTTP en la red local.
- `AndroidManifest.xml` declara el permiso `CAMERA`. Si el usuario lo deniega, la app muestra un `ion-alert` que explica cómo habilitarlo.
