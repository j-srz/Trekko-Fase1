# 04 · API REST

**Estado:** ✅ Fase 1 implementada · 🟡 endpoints admin parciales · ⬜ Fase 2

Base URL local: `http://localhost:3000`
Swagger: `http://localhost:3000/docs` (deshabilitado en producción salvo `SWAGGER_ENABLED=true`)

---

## 1. Convenciones

- JSON en `camelCase`; base de datos en `snake_case`.
- Autenticación: `Authorization: Bearer <access token>`.
- Fechas ISO 8601; fechas de calendario `YYYY-MM-DD`; horas `HH:mm`.
- Paginación: `page` (1..N) y `limit` (máx. 100; por defecto 20/50 según endpoint).
- Respuesta paginada: `{ data: [...], total, page, limit }`.
- Errores:

```json
{
  "statusCode": 409,
  "codigo": "CUPO_LLENO",
  "mensaje": "El grupo ya no tiene lugares disponibles.",
  "requestId": "…",
  "detalles": []
}
```

| HTTP | Códigos |
|---|---|
| 400 | `DATOS_INVALIDOS`, `ITINERARIO_IMPOSIBLE`, `RUTA_INVALIDA`, `SERVICIO_SIN_UBICACION`, `RUTA_DERIVADA_INVALIDA`, `RESENA_SIN_CHECKIN` |
| 401 | `NO_AUTENTICADO`, `TOKEN_EXPIRADO`, `CREDENCIALES_INVALIDAS` |
| 403 | `SIN_PERMISO`, `CUENTA_SUSPENDIDA` |
| 404 | `NO_ENCONTRADO` |
| 409 | `CORREO_EN_USO`, `CUPO_LLENO`, `OPERACION_DUPLICADA`, `TARIFA_BASE_DUPLICADA`, `ESTADO_INVALIDO` |
| 429 | `DEMASIADAS_PETICIONES` |

- Los errores no revelan si un correo existe.
- Throttler global: 100 req/min por IP; login: 5/min por IP+correo; sync: 30/min por usuario.

---

## 2. Endpoints de Fase 1

| ID | Método y ruta | Rol | Estado | Notas |
|---|---|---|---|---|
| E-01 | `POST /auth/register` | Público | ✅ | Devuelve tokens y sesión iniciada |
| E-02 | `POST /auth/login` | Público | ✅ | Tiempos y mensajes uniformes |
| E-03 | `POST /auth/refresh` | Refresh token | ✅ | Rotación con detección de reutilización |
| E-04 | `POST /auth/logout` | Autenticado | ✅ | Revoca refresh; idempotente |
| E-05 | `GET /perfil` | Autenticado | ✅ | — |
| E-06 | `PATCH /perfil` | Autenticado | ✅ | Nombre visible |
| E-07 | `POST /perfil/modo` | Autenticado | ✅ | Solo roles poseídos |
| E-08 | `GET /pois/cercanos` | Explorador | ✅ | `lat`, `lng`, `radio`, categoría, costo, `abiertoEn` |
| E-09 | `GET /pois/:id` | Explorador | ✅ | Ficha completa |
| E-10 | `GET /pois` | Explorador | ✅ | Listado y delta `actualizadoDesde` |
| E-11 | `GET /categorias`, `GET /municipios` | Explorador | ✅ | Catálogos |
| E-12 | `POST /itinerarios/generar` | Explorador | ✅ | Genera sin guardar |
| E-13 | `POST /itinerarios` | Explorador | ✅ | Guarda con `opId` idempotente |
| E-14 | `GET /itinerarios`, `GET /itinerarios/:id`, `DELETE /itinerarios/:id` | Dueño | ✅ | Borrado lógico/idempotente |
| E-15 | `GET /rutas`, `GET /rutas/:id` | Explorador | ✅ | Publicadas |
| E-16 | `POST /rutas` | Creador/Admin | ✅ | Borrador |
| E-17 | `PATCH /rutas/:id` | Dueño/Admin | ✅ | Solo borrador |
| E-18 | `POST /rutas/:id/publicar` | Dueño/Admin | ✅ | `borrador → validada → publicada` |
| E-19 | `POST /rutas/:id/copiar` | Explorador | ✅ | Crea itinerario; incrementa usos |
| E-20 | `POST /sync` | Autenticado | ✅ | 1–100 operaciones, 1 MB |
| E-21 | `PATCH /negocios/:id` | Anfitrión dueño | ✅ | Ficha del negocio |
| E-22 | `POST /pagos/webhook` | Público firmado | ✅ | HMAC `X-Pasarela-Firma` |
| E-23 | `GET /health` | Público | ✅ | Liveness |

### Endpoints añadidos (2026-12-09)

| ID | Método y ruta | Rol | Estado |
|---|---|---|---|
| E-31 | `POST /resenas` | Explorador | ✅ API (B5) |
| E-47 | `POST /prestadores`, `GET/PATCH /prestadores/mio` | Autenticado / Prestador | ✅ API (B5) |
| E-48 | `POST /negocios`, `POST /negocios/:id/lugares`, `PATCH /lugares/:id` | Prestador | ✅ API (B5) |
| E-49 | `POST /servicios`, `PATCH/DELETE /servicios/:id`, `GET /servicios` | Prestador dueño / Público | ✅ API (B5) |
| E-50 | `POST /actividades`, `PATCH/DELETE /actividades/:id`, `GET /actividades` | Prestador / Público | ✅ API (B5) |
| E-51 | `GET/POST /fichas/:id/tarifas`, `PATCH/DELETE /tarifas/:id` | Público / Dueño | ✅ API (B5) |
| E-52 | `POST /aportes`, `GET /fichas/:id/aportes`, `POST/DELETE /fichas/:id/favorito` | Explorador | ✅ API (B5) |
| E-53 | `POST /rutas/:id/derivar` | Explorador | ✅ API (B5) |
| E-54 | `POST /media` | Prestador dueño | ✅ API (B5) |
| E-55 | `GET /fichas/:id/duracion` | Público | ✅ API (B5) |
| E-56 | `GET /prestadores/:id` | Público | ✅ API (B5) |
| E-57 | `GET /admin/aportes`, `POST /admin/aportes/:id/moderar` | Admin | ✅ API (B5) |

Reglas:

- Un `servicio` debe tener `lugarId` o `puntoEncuentro`; `areaCobertura` solo con modalidad `a_domicilio`/`zona`.
- La renta es un servicio con `clase='renta'` y `modalidad='en_sitio'`.
- El contacto se resuelve por precedencia `ficha → negocio → prestador` y se devuelve `contactoOrigen`.
- Las tarifas se listan por ficha; una sola `esBase` por ficha (`409 OPERACION_DUPLICADA`). El generador usa `esBase`.
- Copiar y modificar una ruta crea una ruta nueva con `rutaOrigenId` y `atribucion`; la original conserva `usos`/`guardados`.
- `GET /servicios`, `GET /actividades` y `GET /fichas/:id/aportes` son públicos, pero reconocen un Bearer opcional: el dueño/admin ve borradores y el autor ve sus aportes pendientes.
- `GET /servicios` acepta `lugarId` (servicios de un lugar, p. ej. una renta) y `prestadorId`; `GET /actividades` acepta `lugarId`.
- `GET /fichas/:id` devuelve `media` ordenada por portada y `orden`, y `GET /fichas/:id/resenas` devuelve reseñas visibles (incluidas semilla) con autor resumido.
- Los servicios y actividades creados sin `estado` nacen `publicado` (OLA2B5-10). Los lugares siguen el `activo` del POI.
- `POST /check-ins` es idempotente por `opId`: el primer envío responde 201 y el reenvío 200 con el mismo check-in. El offline seguirá por `/sync`.
- La duración (`GET /fichas/:id/duracion`) devuelve `declaracion` (ficha) y `fuentes` (`aporte`, `check_in`, …) sin exponer datos internos.

### Payloads clave

**Registro**

```json
{ "nombre": "Ana", "correo": "ana@ejemplo.mx", "password": "mínimo 8", "aceptaAviso": true }
```

**Login** devuelve `{ usuario, tokens }`, donde `tokens` contiene `accessToken`, `accessExpiraEn` y `refreshToken`.

**POI (OLA-1)** — E-08 y E-10 añaden `destinoId` y `esEjemplo`; E-09 añade además `contactoOrigen`, sin cambiar las formas existentes:

```json
{
  "id": "uuid",
  "nombre": "Plaza Principal",
  "municipioId": 4,
  "destinoId": 4,
  "esEjemplo": false,
  "puntuacionVisible": null,
  "enlaces": { "whatsapp": "https://wa.me/524491234567" }
}
```

- `puntuacionVisible` es `null` si `numResenas = 0`; no se inventa un promedio.
- `enlaces` se construye desde las columnas `telefono`/`whatsapp`; si faltan, desde `poi.contacto` y luego desde `negocio.contacto`.
- `PoiDetalle.contacto` aplica la precedencia lugar → negocio y `contactoOrigen` indica `"lugar"`, `"negocio"` o `null`.
- `GET /admin/pois` acepta `esEjemplo=true|false` y `destinoId=<id>` además de `activo` y `q`.

**Generar itinerario**

```json
{
  "municipioId": 3,
  "fecha": "2026-12-20",
  "duracionMin": 480,
  "presupuestoMxn": 1200,
  "intereses": ["gastronomia", "naturaleza"],
  "personas": 2,
  "modoTransporte": "auto"
}
```

- `modoTransporte` (Ola 3) acepta `auto`, `caminando` o `bicicleta`. `medioTransporte` sigue aceptándose como legacy (`a_pie` → `caminando`, `publico` conserva el respaldo sin matriz); si llegan ambos, gana `modoTransporte`.
- La respuesta agrega `modoTransporte`, `distanciaTotalM` y, por parada, `traslado.m`/`traslado.estimado`/`traslado.polyline`, sin quitar `km`, `min` ni `costoMxn`.
- Los tiempos salen de `traslado` cuando existe la fila del perfil; si falta, el par se marca `estimado: true` y usa haversine × `factor_sinuosidad` ÷ velocidad. El generador no llama a Valhalla.
- `GET /itinerarios/:id` devuelve la polyline guardada; `GET /rutas/:id` incluye `polyline` por parada (perfil `auto`) o `null`.
- La duración incluye `buffer_parada_min` por parada y la holgura `factor_duracion_ruteo`; el costo de traslado solo se cobra en `auto` (km × `tarifa_km_mxn`).

**Guardar itinerario** incluye `opId`, la propuesta completa y totales.

**Sync**

```json
{
  "operaciones": [
    {
      "opId": "uuid",
      "tipo": "itinerario.guardar",
      "ocurridoEn": "2026-12-09T18:00:00Z",
      "datos": { }
    }
  ]
}
```

Respuesta por operación: `ok`, `duplicada` o `rechazada` con `motivo`.

### Contratos finales (OLA-4-B1)

- `FichaResumen` es la forma compartida de un `lugar`, `evento`, `actividad` o
  `servicio` en listados. `PoiResumen` y `PoiDetalle` quedan **deprecados** y se
  mantienen una versión más como alias compatible de un `lugar` para la app
  móvil v3.
- `Ruta` incorpora `rutaOrigenId`, `version`, `esDerivada` y `atribucion`; una
  ruta original los devuelve en `null`/`1`/`false`/`null` y una derivada
  conserva el linaje aunque se borre la original.
- La API lee el modelo final: nombre, descripción, precio, duración y contacto
  desde `ficha`; horario desde `poi_horario`/`poi_horario_excepcion`; fotos
  desde `media`. Ya no lee `poi.horario`, `poi.fotos` ni `poi.contacto`.
- `GET /pois` y `GET /pois/:id` se mantienen como alias de lectura de un
  `lugar` (equivalente a `GET /fichas?tipo=lugar`). Su deprecación formal es de
  Ola 4: los clientes nuevos deben usar `GET /fichas/:id` y el delta de
  fichas. No se retiran en B1 para no romper la app v3.
- Errores nuevos: `SERVICIO_SIN_UBICACION` (400), `TARIFA_BASE_DUPLICADA`
  (409), `RUTA_DERIVADA_INVALIDA` (400) y `RESENA_SIN_CHECKIN` (400).

### Payloads nuevos (2026-12-09)

**Prestador**

```json
{
  "tipo": "persona",
  "nombre": "María González",
  "telefono": "+524491234567",
  "whatsapp": "+524491234567",
  "idiomas": ["es"],
  "descripcion": "Guía local de San José de Gracia"
}
```

**Servicio**

```json
{
  "prestadorId": "uuid",
  "lugarId": "uuid-o-null",
  "nombre": "Recorrido guiado por el centro",
  "clase": "guia",
  "modalidad": "punto_encuentro",
  "puntoEncuentro": { "lat": 22.1467, "lng": -102.5253 },
  "duracionMin": 90,
  "precio": 250,
  "unidadPrecio": "persona",
  "capacidad": 12,
  "idiomas": ["es", "en"]
}
```

**Renta** (servicio del lugar)

```json
{
  "prestadorId": "uuid",
  "lugarId": "uuid-de-la-presa",
  "nombre": "Renta de lancha",
  "clase": "renta",
  "modalidad": "en_sitio",
  "precio": 200,
  "unidadPrecio": "persona",
  "capacidad": 6
}
```

**Actividad**

```json
{
  "lugarId": "uuid",
  "nombre": "Sendero del cañón",
  "modo": "autoguiada",
  "dificultad": "media",
  "duracionMin": 90,
  "sendero": "LINESTRING(-102.54 22.10, -102.53 22.11)"
}
```

**Tarifa**

```json
{
  "nombre": "Adulto",
  "tipoPersona": "adulto",
  "precio": 120,
  "unidad": "persona",
  "esBase": true
}
```

**Aporte**

```json
{
  "fichaId": "uuid",
  "tipo": "duracion",
  "duracionMin": 95,
  "texto": "Conviene llegar temprano; hay sombra.",
  "visitaVerificada": true
}
```

**Derivar ruta**

```json
{ "rutaOrigenId": "uuid", "nombre": "Mi versión de la tarde en San José" }
```

> El cuerpo real de E-53 es `{ "titulo": "Mi versión de la tarde" }`; el
> `rutaOrigenId` viaja en la ruta (`POST /rutas/:id/derivar`).

**Check-in**

```json
{
  "opId": "uuid",
  "fichaId": "uuid",
  "metodo": "gps",
  "ubicacion": { "lat": 22.1467, "lng": -102.5253 },
  "duracionMin": 90
}
```

**Reseña**

```json
{
  "fichaId": "uuid",
  "checkInId": "uuid",
  "calificacion": 5,
  "origen": "verificada",
  "criterios": [{ "criterioSlug": "precio", "valor": 4 }]
}
```

- `origen='verificada'` exige un check-in propio de la misma ficha.
- `origen='semilla'` solo lo puede crear un `admin`; nunca entra en el promedio.

### Endpoints de soporte de B5 (no listados en E-47…E-57)

| Método y ruta | Rol | Uso |
|---|---|---|
| `GET /fichas/:id` | Público | Ficha genérica (lugar/servicio/actividad), contacto heredado, subtipo y `media` |
| `GET /fichas/:id/aportes` | Público (Bearer opcional) | Aprobados; el autor ve los propios |
| `GET /fichas/:id/resenas` | Público (Bearer opcional) | Reseñas visibles paginadas; incluye semilla marcada |
| `POST /fichas/:id/favorito` | Autenticado | Marca favorito (idempotente) |
| `DELETE /fichas/:id/favorito` | Autenticado | Quita favorito (idempotente) |
| `GET /fichas/:id/favorito` | Autenticado | `{ esFavorito }` para pintar el botón |
| `GET /negocios/mio` | anfitrión | Negocios del prestador con suscripción resumida (lista) |
| `GET /negocios/:id/lugares` | dueño/admin | Fichas `tipo='lugar'` del negocio |
| `GET /admin/prestadores`, `PATCH /admin/prestadores/:id` | Admin | Verificar/suspender prestadores |
| `GET /admin/fichas` | Admin | Filtrar por `tipo`, `esEjemplo`, `estado` |
| `PATCH /admin/resenas/:id` | Admin | Ocultar/mostrar reseñas |

> `POST /check-ins` y los favoritos no aparecen literalmente en E-47…E-57, pero
> son la contraparte HTTP de las tablas `check_in` y `favorito` de B4 y del
> flujo de reputación de E-31/E-52. Se registran en `DECISIONES.md` (OLA2B5-*).

---

## 3. Endpoints administrativos

| Método y ruta | Rol | Estado |
|---|---|---|
| `GET /admin/usuarios` | admin | ✅ |
| `GET /admin/pois` | admin | ✅ |
| `POST /admin/pois` | admin | ✅ |
| `PATCH /admin/pois/:id` | admin | ✅ |
| `DELETE /admin/pois/:id` | admin | ✅ |
| `POST /admin/negocios` | admin | ✅ |
| `PATCH /admin/negocios/:id` | admin | ✅ |
| `POST /admin/negocios/:id/suscripciones` | admin | ✅ |
| `POST /admin/suscripciones/:id/activar` | admin | ✅ |
| `POST /admin/suscripciones/:id/cancelar` | admin | ✅ |
| `GET /admin/itinerarios` | admin | ✅ |
| `GET /admin/prestadores` | admin | ✅ B5 (soporte) |
| `PATCH /admin/prestadores/:id` | admin | ✅ B5 (soporte) |
| `GET /admin/fichas` | admin | ✅ B5 (soporte) |
| `GET /admin/aportes` | admin | ✅ E-57 |
| `POST /admin/aportes/:id/moderar` | admin | ✅ E-57 |
| `PATCH /admin/resenas/:id` | admin | ✅ B5 (soporte) |
| `GET /admin/reportes` | admin | ⬜ BACK-11 |
| `POST /admin/reportes/:id/validar` | admin | ⬜ BACK-11 |
| `POST /admin/reportes/:id/descartar` | admin | ⬜ BACK-11 |

> El panel admin consume usuarios, POIs, itinerarios, prestadores, fichas,
> tarifas, reseñas y aportes. La búsqueda de `GET /admin/fichas` es local a la
> página porque el endpoint no acepta `q` ni `destinoId` (OLA-2-B5).

---

## 4. Endpoints de Fase 2 (objetivo)

| ID | Ruta | Módulo |
|---|---|---|
| E-30 | `POST /checkins` | gamificacion |
| E-32 | `GET /mapa-personal`, `GET /insignias/mias`, `GET /ranking` | gamificacion |
| E-33 | `GET /recompensas`, `POST /canjes`, `POST /canjes/validar` | gamificacion |
| E-34 | `POST /grupos` | social |
| E-35 | `GET /grupos`, `GET /grupos/:id`, `GET /grupos/mios` | social |
| E-36 | `POST /grupos/:id/unirse` | social |
| E-37 | `POST /grupos/:id/salir`, `DELETE /grupos/:id` | social |
| E-38 | `GET /grupos/:id/secreto` | social |
| E-39 | `POST /viajes/:id/iniciar` | social |
| E-40 | `GET /viajes/:id`, `POST /viajes/:id/cancelar`, `POST /viajes/:id/eventos/:eventoId/completar` | social |
| E-41 | `POST /viajes/:id/calificaciones`, `GET /usuarios/:id/karma` | social |
| E-42 | `POST /dispositivos` | social |
| E-43 | `POST /reportes` | auth |
| E-44 | `POST /verificacion`, `GET /verificacion/estado` | auth |
| E-45 | `POST /negocios/:id/reclamar`, `POST /negocios/:id/reclamar/confirmar`, `GET /negocios/mios` | anfitriones |
| E-46 | `GET/POST/PATCH/DELETE /negocios/:id/promociones` | anfitriones |

---

## 5. Reglas de autorización

- `JwtAuthGuard` global: toda ruta es privada salvo `@Publico()`.
- `RolesGuard`: roles declarados por endpoint.
- Propiedad: solo el dueño edita su negocio, ruta o itinerario; ajenos → 404.
- Admin: puede operar catálogo y cuentas, pero no cambia contraseñas ni datos de otro usuario.
- Sync: el `opId` de otro usuario → `DATOS_INVALIDOS`.

---

## 6. Idempotencia

| Operación | Clave | Comportamiento |
|---|---|---|
| Guardar itinerario | `(usuario_id, op_id)` | Repetir devuelve el mismo id |
| Sync | `sync_operacion.op_id` | `duplicada` con el resultado original |
| Eliminar itinerario | `opId` | 204 idempotente |
| Copiar ruta | `opId` | Una sola vez por usuario/ruta |
| Unirse a grupo (F2) | `(grupo_id, usuario_id)` | Sin duplicado |

---

## 7. Compatibilidad y versionado

- No hay `/v1`; la compatibilidad se mantiene agregando campos y evitando romper formas.
- `packages/contracts` es la referencia de tipos; se compila a `dist`.
- Cambios de esquema que afecten la respuesta deben reflejarse en contratos y en la app en el mismo paso.
- Swagger se genera desde DTOs; mantener `@ApiProperty` al día.

---

## 8. Ejemplos de errores de negocio

| Situación | HTTP | Código |
|---|---|---|
| Presupuesto insuficiente para cualquier parada | 400 | `ITINERARIO_IMPOSIBLE` |
| Ruta sin paradas o con POI cerrado | 400 | `RUTA_INVALIDA` |
| Publicar una ruta ya publicada | 409 | `ESTADO_INVALIDO` |
| Reenviar una operación ya aplicada | 200 | `duplicada` |
| Token vencido | 401 | `TOKEN_EXPIRADO` |
| Login desde cuenta suspendida | 403 | `CUENTA_SUSPENDIDA` |
