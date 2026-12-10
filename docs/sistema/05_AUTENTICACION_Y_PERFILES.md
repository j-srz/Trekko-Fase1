# 05 · Autenticación y perfiles

**Estado:** ✅ implementado · 🟡 perfiles semilla creados · ⬜ verificación de identidad y ARCO

---

## 1. Modelo de sesión

| Elemento | Valor |
|---|---|
| Access token | JWT HS256, 15 minutos (`JWT_ACCESS_TTL=900`) |
| Refresh token | Opaco, 30 días (`REFRESH_TTL_DAYS=30`), guardado como SHA-256 |
| Rotación | Cada refresh emite uno nuevo y marca el anterior como usado |
| Reutilización | Un refresh usado revoca toda la familia |
| Almacenamiento móvil | `expo-secure-store` + caché en memoria |
| Almacenamiento admin | Solo memoria; al recargar se vuelve a iniciar sesión |
| Logout | Revoca el refresh y purga datos locales |

El access token incluye `sub`, `roles`, `modo`, `iat` y `exp`. El guard consulta la cuenta en cada petición para reflejar suspensiones y cambios de rol de inmediato.

---

## 2. Flujos

### 2.1 Registro

1. `POST /auth/register` con nombre, correo, contraseña y aceptación del aviso.
2. Se valida el correo único y la contraseña (mínimo 8 bytes UTF-8, máximo 72).
3. Se guarda `bcrypt` con costo 12.
4. Se crea el rol `explorador` y se devuelven tokens.
5. La app inicia sesión sin pasar por login.

### 2.2 Login

1. `POST /auth/login`.
2. Se compara con un hash “señuelo” cuando el correo no existe para igualar tiempos.
3. Respuesta genérica ante credenciales inválidas.
4. Límite de 5 intentos/min por IP + correo.

### 2.3 Refresh

1. `POST /auth/refresh` con el refresh actual.
2. Si es válido, se rota; si ya se usó, se revoca la familia.
3. La app usa un mutex: un solo refresh concurrente.

### 2.4 Logout

1. `POST /auth/logout`.
2. Revoca el refresh.
3. La app purga `itinerarios`, `itinerario_paradas` y `cola_sync`; conserva catálogo, `meta_sync` y rutas.

---

## 3. Contraseñas

- Mínimo 8 bytes UTF-8; máximo 72 (bcrypt trunca).
- Se permite cualquier carácter; no se impone composición.
- Costo bcrypt 12 (mínimo de la spec: 10).
- No hay endpoint de cambio de contraseña ni recuperación por correo: ⬜ pendiente.

---

## 4. Roles y modos

### Roles técnicos (`rol_usuario`)

| Rol | Puede |
|---|---|
| `explorador` | Directorio, mapa, itinerarios, rutas publicadas |
| `creador` | Crear/editar/publicar rutas comunitarias |
| `anfitrion` | **Prestador**: perfil, negocio, servicios, actividades, tarifas, horarios y suscripción |
| `institucional` | Analítica anonimizada (Fase 2) |
| `admin` | Catálogo, cuentas, suscripciones, panel |

### Modos

- Toda cuenta nace `explorador`.
- `modo_activo` debe pertenecer a `roles`.
- `POST /perfil/modo` solo permite cambiar a un rol ya poseído.
- **En la UI, `anfitrion` se muestra como “Prestador”.** El nombre técnico no cambia para no romper JWT, enums ni migraciones.
- La promoción automática a `creador` por actividad (5 check-ins + 3 reseñas) es ⬜ Fase 2.
- La transición a `anfitrion` por reclamar negocio es ⬜ BACK-11; en F1 se activa al registrar un prestador.

---

## 5. Perfiles semilla (desarrollo)

La base de desarrollo quedó vacía y se crearon estos perfiles. **Solo para desarrollo local.**

| Correo | Contraseña | Roles | Modo | Uso |
|---|---|---|---|---|
| `admin@trekko.local` | `TrekkoDev2026!` | explorador, admin | admin | Panel administrativo |
| `explorador@trekko.local` | `TrekkoDev2026!` | explorador | explorador | App móvil |
| `creador@trekko.local` | `TrekkoDev2026!` | explorador, creador | creador | Rutas comunitarias |
| `anfitrion@trekko.local` | `TrekkoDev2026!` | explorador, anfitrion | anfitrion | Negocio/suscripción |
| `institucional@trekko.local` | `TrekkoDev2026!` | explorador, institucional | institucional | Analítica (F2) |
| `sistema@trekko.local` | — (aleatoria, sin login) | explorador | explorador | Autor de Trekko Originals |

### Reglas

- Cambiar estas contraseñas antes de cualquier entorno compartido.
- No crear cuentas con contraseñas conocidas en producción.
- `sistema@trekko.local` no debe poder iniciar sesión: su hash corresponde a un secreto aleatorio descartado.
- El seed de estos perfiles está documentado en `10_DATOS_SEEDS_OPERACION.md`.

---

## 6. Matriz de capacidades

| Acción | Explorador | Creador | Anfitrión | Admin |
|---|---|---|---|---|
| Ver directorio y mapa | ✅ | ✅ | ✅ | ✅ |
| Generar/guardar itinerarios | ✅ | ✅ | ✅ | ✅ |
| Crear ruta comunitaria | ⬜ | ✅ | — | ✅ |
| Publicar ruta | — | ✅ (dueño) | — | ✅ |
| Editar negocio | — | — | ✅ (dueño) | ✅ |
| Gestionar servicios, actividades y rentas | — | — | ✅ (dueño) | ✅ |
| Gestionar tarifas | — | — | ✅ (dueño) | ✅ |
| Aportar y reseñar | ✅ | ✅ | ✅ | ✅ |
| Derivar una ruta | ✅ | ✅ | ✅ | ✅ |
| Crear POIs | — | — | — | ✅ |
| Gestionar suscripciones | — | — | Ver | ✅ |
| Panel web | — | — | — | ✅ |
| Analítica | — | — | — | ⬜ |

---

## 7. Estados de cuenta

| Estado | Efecto |
|---|---|
| `activa` | Acceso normal |
| `suspendida` | 403 `CUENTA_SUSPENDIDA`; puede iniciar sesión para ver el aviso |
| `bloqueada` | Sin acceso a recursos; requiere revisión |

Las sanciones progresivas y los reportes son Fase 2 (BACK-11).

---

## 8. Consentimiento y privacidad

- El registro exige aceptar el aviso y guarda `acepto_aviso_en`.
- La versión del aviso es `2026-11-24` (borrador).
- La ubicación se pide solo en primer plano y solo al usar “Usar mi ubicación”.
- No se rastrea en segundo plano.
- Derechos ARCO y borrado de cuenta: ⬜ pendientes.

---

## 9. Auth social

- `proveedor_auth` admite `google` y `apple` en el esquema.
- Google Sign-In se omitió con autorización humana (B0102-01).
- Implementarlo requiere `google-auth-library` y `GOOGLE_CLIENT_ID`, verificar el ID token en servidor y vincular la cuenta sin aceptar URLs del cliente.

---

## 10. Errores típicos

| Caso | Respuesta |
|---|---|
| Correo ya registrado | 409 `CORREO_EN_USO` (mensaje genérico) |
| Contraseña corta | 400 `DATOS_INVALIDOS` |
| Credenciales incorrectas | 401 `CREDENCIALES_INVALIDAS` |
| Token expirado | 401 `TOKEN_EXPIRADO` |
| Sin token | 401 `NO_AUTENTICADO` |
| Modo no poseído | 403 `SIN_PERMISO` |
| Muchos intentos | 429 `DEMASIADAS_PETICIONES` |
