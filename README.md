# Trabajo práctico 09

CRUD completo de reservas de salas con MongoDB y Mongoose.

## Punto de partida

Copia funcional del TP 08 (`tp-08-salas-http-mongodb`). Se agregan los métodos PUT, PATCH y DELETE a la API JSON para completar las operaciones CRUD sobre reservas.

### Qué se agrega respecto al TP 08

- **PUT** `/api/reservas/:id` — reemplazo total del recurso (7 campos obligatorios).
- **PATCH** `/api/reservas/:id` — modificación parcial (solo `personas` y `estado`).
- **DELETE** `/api/reservas/:id` — eliminación física del recurso.
- Validación de campos desconocidos, operadores `$` y `_id` en PUT y PATCH.
- `runValidators: true` y `upsert: false` en las actualizaciones.
- Personas aceptado como número o texto numérico.

## Versiones utilizadas

- Node.js v22.x
- Express 5.x
- Mongoose 8.x
- MongoDB Atlas Free (M0), base `reservas_salas_u9`, colección `reservas`

## Instalación y ejecución

```bash
npm install
cp .env.example .env
```

Editar `.env` con los datos reales del clúster Atlas (usuario, contraseña, host). La base de datos es `reservas_salas_u9`.

### Iniciar el servidor

```bash
node --env-file=.env src/index.js
```

O con el script:

```bash
npm run start:local
```

El arranque espera la conexión a MongoDB antes de abrir el puerto. Si la URI falta o la conexión falla, el servidor no se inicia. Incluye cierre ordenado ante SIGINT y SIGTERM.

### Scripts de terminal (TP 07)

```bash
npm run conexion    # Comprobar conexión
npm run crear       # Crear una reserva de prueba
npm run listar      # Listar reservas desde la base
```

## Diagnóstico DNS

Se configuran resolutores DNS de Google (`8.8.8.8`) y Cloudflare (`1.1.1.1`) en `src/config/base-datos.js` mediante `dns.setServers()` antes de conectar. Solo afecta la resolución DNS dentro del proceso de Node.js.

## Estructura

```
tp-09-salas-crud-mongodb/
  src/
    config/
      entorno.js              Puerto, entorno y URI de MongoDB
      base-datos.js           Conexión/desconexión con DNS corregido
    modelos/
      reserva.js              Esquema con estado (default pendiente)
    servicios/
      reservas.js             Servicio async: listar, buscar, contar, crear, reemplazar, modificar, eliminar
    controladores/
      reservas.js             Controlador HTML (vistas EJS)
      api.js                  Controlador API (JSON) con CRUD completo
    rutas/
      reservas.js             Router HTML /reservas
      api.js                  Router API /api/reservas (GET, POST, PUT, PATCH, DELETE)
    middleware/
      solicitudes.js          ID de solicitud y medición de duración
      reservas.js             Sección y validación del formulario
    app.js                    Express: pipeline, rutas HTML y API, errores
    index.js                  Conexión, arranque y cierre ordenado
  scripts/                    Programas de terminal del TP 07
  datos/reservas.json         Referencia del TP anterior (no se carga al iniciar)
  views/                      Plantillas EJS
  public/css/estilos.css      Hoja de estilos
  .env.example                Plantilla sin secretos
```

## Endpoints de la API

| Método | Ruta                            | Resultado                                    |
|--------|---------------------------------|----------------------------------------------|
| GET    | `/api/reservas`                 | 200 y arreglo de reservas                    |
| GET    | `/api/reservas?sala=Sala+Norte` | 200 y coincidencias exactas                  |
| GET    | `/api/reservas/:id`             | 200 y recurso                                |
| POST   | `/api/reservas`                 | 201, recurso con estado pendiente y Location |
| PUT    | `/api/reservas/:id`             | 200, recurso reemplazado completamente       |
| PATCH  | `/api/reservas/:id`             | 200, recurso con campos modificados          |
| DELETE | `/api/reservas/:id`             | 204, sin cuerpo                              |

### Ejemplo de creación (Postman)

**POST** `http://localhost:3000/api/reservas`

Headers: `Content-Type: application/json`

Body (raw JSON):
```json
{
  "estudiante": "Ana Ejemplo",
  "email": "ana@example.com",
  "sala": "Sala Norte",
  "fecha": "2026-10-21",
  "turno": "Mañana",
  "personas": 2
}
```

Respuesta esperada: **201 Created**
```json
{
  "id": "...",
  "estudiante": "Ana Ejemplo",
  "email": "ana@example.com",
  "sala": "Sala Norte",
  "fecha": "2026-10-21",
  "turno": "Mañana",
  "personas": 2,
  "estado": "pendiente"
}
```

Header de respuesta: `Location: /api/reservas/<id>`

### Ejemplo de reemplazo (PUT)

**PUT** `http://localhost:3000/api/reservas/<id>`

Body (raw JSON — los 7 campos son obligatorios):
```json
{
  "estudiante": "Ana Ejemplo",
  "email": "ana@example.com",
  "sala": "Sala Sur",
  "fecha": "2026-10-22",
  "turno": "Tarde",
  "personas": 4,
  "estado": "confirmada"
}
```

Respuesta esperada: **200 OK** con el recurso actualizado.

### Ejemplo de modificación parcial (PATCH)

**PATCH** `http://localhost:3000/api/reservas/<id>`

Body (solo campos permitidos, al menos uno):
```json
{
  "personas": 3,
  "estado": "confirmada"
}
```

Respuesta esperada: **200 OK** con el recurso modificado. Solo se pueden cambiar `personas` y `estado`.

### Ejemplo de eliminación (DELETE)

**DELETE** `http://localhost:3000/api/reservas/<id>`

Respuesta esperada: **204 No Content** (sin cuerpo).

Un segundo DELETE al mismo ID devuelve **404**.

### Representación

La respuesta contiene `id` textual derivado del ObjectId. No se expone `_id` ni `__v`.

### Errores

| Caso                              | Respuesta                       |
|-----------------------------------|---------------------------------|
| ID mal formado (ej: `1`)          | 400 JSON                       |
| ID válido inexistente             | 404 JSON                       |
| Creación inválida                 | 400 JSON con detalles           |
| JSON mal formado                  | 400 JSON                       |
| POST sin cuerpo                   | 400 JSON                       |
| Campos extra (en POST)            | Se ignoran, crea con pendiente  |
| PUT con campos faltantes          | 400 JSON                       |
| PUT/PATCH con campos desconocidos | 400 JSON                       |
| PUT/PATCH con _id o $set          | 400 JSON                       |
| PATCH sin personas ni estado      | 400 JSON                       |
| PATCH con campos no modificables  | 400 JSON                       |
| Sala repetida como parámetro      | 400 JSON                       |
| Fallo inesperado                  | 500 JSON sin traza ni secreto   |
| Ruta API inexistente              | 404 JSON                       |

## Continuidad HTML

| Ruta                   | Estado  | Resultado                        |
|------------------------|---------|----------------------------------|
| GET `/`                | 200     | Página de inicio                 |
| GET `/estado`          | 200     | JSON con conteo desde MongoDB    |
| GET `/reservas`        | 200     | Listado desde la base            |
| GET `/reservas/:id`    | 200/404 | Detalle o no encontrado          |
| POST `/reservas`       | 302/400 | Redirige o muestra errores       |
| GET `/css/estilos.css` | 200     | Hoja de estilos                  |
| Ruta inexistente       | 404     | Vista HTML                       |

## Campos y reglas del modelo

| Campo      | Tipo   | Regla                                                     |
|------------|--------|-----------------------------------------------------------|
| estudiante | String | Obligatorio, trim                                         |
| email      | String | Obligatorio, trim, match `/@/`                            |
| sala       | String | Obligatorio, enum: Sala Norte, Sala Sur, Sala Multimedia  |
| fecha      | String | Obligatorio, trim, no vacío                               |
| turno      | String | Obligatorio, enum: Mañana, Tarde, Noche                   |
| personas   | Number | Obligatorio, entero, min 1, max 6                         |
| estado     | String | Default "pendiente", enum: pendiente, confirmada          |

El cliente no asigna `estado` ni `_id` al crear (POST). En PUT se envían los 7 campos. En PATCH solo `personas` y `estado`.

### Criterio de borrado

DELETE elimina físicamente el documento de la colección en MongoDB. El recurso deja de existir: cualquier GET o DELETE posterior al mismo ID devuelve 404 y el listado tiene una reserva menos.

Cambiar `estado` a `confirmada` mediante PATCH no elimina el documento. La reserva sigue existiendo con todos sus campos y aparece normalmente en el listado y en el detalle individual. La diferencia es:

| Acción                        | Resultado                                       |
|-------------------------------|-------------------------------------------------|
| DELETE `/api/reservas/:id`    | Documento eliminado de la base, 204 sin cuerpo  |
| PATCH `{"estado":"confirmada"}` | Documento conservado con estado actualizado, 200 |

DELETE es irreversible a nivel de API: no hay forma de recuperar una reserva eliminada. PATCH solo modifica el valor del campo y el documento se mantiene completo.

### Límites no controlados

No se valida formato completo de email, fechas reales o futuras, solapamientos, cupos compartidos ni duplicados. Las vistas HTML no tienen PUT, PATCH ni DELETE.

## Matriz de pruebas

| Caso                                      | Resultado esperado                              |
|-------------------------------------------|-------------------------------------------------|
| Listado vacío si la base es nueva         | 200, `[]`                                       |
| Creación válida (POST)                    | 201 y Location                                  |
| Consulta por ID creado                    | 200, mismo recurso con estado pendiente         |
| Consulta tras reiniciar                   | 200, mismo ID                                   |
| ID "1"                                    | 400                                             |
| ID válido inexistente                     | 404                                             |
| Estudiante vacío o email sin @            | 400, cantidad sin aumento                       |
| Sala o turno no permitido                 | 400, cantidad sin aumento                       |
| Fecha vacía                               | 400                                             |
| Personas 0, 7, 2.5 o "abc"               | 400                                             |
| Personas true, arreglo u objeto           | 400                                             |
| Personas como texto numérico ("3")        | Acepta y convierte (PUT/PATCH)                  |
| POST sin cuerpo o JSON mal formado        | 400 JSON                                        |
| PUT con los 7 campos válidos              | 200, recurso reemplazado                        |
| PUT sin un campo obligatorio              | 400                                             |
| PUT con campo extra (ej: color)           | 400                                             |
| PUT con _id en el cuerpo                  | 400                                             |
| PUT con $set en el cuerpo                 | 400                                             |
| PUT a ID inexistente                      | 404                                             |
| PATCH con solo personas                   | 200, personas actualizada                       |
| PATCH con solo estado                     | 200, estado actualizado                         |
| PATCH con personas y estado               | 200, ambos actualizados                         |
| PATCH sin personas ni estado              | 400                                             |
| PATCH con campo no permitido (ej: sala)   | 400                                             |
| PATCH con _id o $set                      | 400                                             |
| PATCH a ID inexistente                    | 404                                             |
| DELETE a ID existente                     | 204, sin cuerpo                                 |
| Segundo DELETE al mismo ID                | 404                                             |
| GET después de DELETE                     | 404                                             |
| DELETE a ID inexistente                   | 404                                             |
| DELETE a ID mal formado                   | 400                                             |
| Filtro exacto por sala                    | Solo coincidencias; sin coincidencias `[]`       |
| Sala repetida como parámetro              | 400                                             |
| Listar dos veces                          | Cantidad estable                                |
| Formulario válido / inválido              | 302 / 400                                       |
| Estado y sitio                            | Conteo persistente y vistas correctas            |
| Fallo de arranque con URI ausente         | No abre el puerto                               |

## Evidencia de CRUD completo

1. POST una reserva → 201, guardar ID.
2. GET por ID → 200, estado pendiente.
3. PUT con los 7 campos (cambiar sala y estado) → 200, verificar cambios.
4. PATCH solo estado a confirmada → 200, verificar que solo cambió estado.
5. DELETE por ID → 204, sin cuerpo.
6. GET por ese ID → 404.
7. DELETE por ese ID → 404.

## Comparación con TP 08

| Aspecto             | TP 08                        | TP 09                             |
|---------------------|------------------------------|-----------------------------------|
| API                 | GET, POST                    | GET, POST, PUT, PATCH, DELETE     |
| Servicio            | listar, buscar, contar, crear| + reemplazar, modificar, eliminar |
| PUT                 | No                           | Reemplazo total (7 campos)        |
| PATCH               | No                           | Parcial (personas, estado)        |
| DELETE              | No                           | Eliminación física, 204           |
| Validación extra    | Tipos básicos                | Campos desconocidos, $, _id       |
| Personas texto      | No convertía                 | Acepta "3" como 3                 |
| Base                | reservas_salas_u8            | reservas_salas_u9                 |

## Calidad

```bash
npm run format       # Prettier sobre src/ y scripts/
npm run format:check # Verifica formato
npm run lint         # ESLint sobre src/ y scripts/
npm run check        # format:check + lint
```

## Seguridad

- `.env` no se versiona.
- `.env.example` tiene marcadores sin secretos.
- No se publican `node_modules`, credenciales ni datos personales.
- Los mensajes de error no imprimen la URI ni trazas.
- PUT y PATCH rechazan operadores `$` y el campo `_id`.
