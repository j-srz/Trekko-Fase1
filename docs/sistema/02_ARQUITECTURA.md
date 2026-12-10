# 02 · Arquitectura

**Estado:** ✅ implementada en Fase 1 · 🟡 módulos de Fase 2 vacíos

---

## 1. Estilo arquitectónico

Monolito modular cliente-servidor:

- **Cliente móvil** Expo/React Native para iOS y Android.
- **API REST** NestJS sobre HTTPS.
- **PostgreSQL + PostGIS** como fuente de verdad.
- **WatermelonDB** como caché local y cola de sincronización.
- **Panel admin** React/Vite separado, solo para operación interna.
- **WebSocket** para Viaje Activo: ⬜ Fase 2, no implementado.

Se eligió monolito modular por equipo pequeño y despliegue único; los módulos tienen fronteras verificadas y podrían extraerse si el tiempo real crece.

---

## 2. Monorepo

```text
Trekko/
├─ apps/
│  ├─ api/                 NestJS 11 + TypeORM + PostgreSQL/PostGIS
│  ├─ mobile/              Expo SDK 58 + expo-router + WatermelonDB
│  └─ admin/               React + Vite + TypeScript (panel interno)
├─ packages/
│  ├─ contracts/           Tipos compartidos API/cliente (se consume compilado)
│  └─ itinerario-core/     Generador puro, sin Node/React/Expo
├─ infra/
│  ├─ docker/              Compose dev/prod, Dockerfile, initdb
│  ├─ nginx/               Plantillas TLS y proxy
│  ├─ scripts/             Respaldo, restauración, despliegue, k6
│  └─ k6/                  Prueba de carga
├─ docs/                   Especificaciones, decisiones y esta documentación
├─ qa/                     Evidencia, reportes, guion SUS y E2E
└─ .github/workflows/      CI y CD
```

### Versiones fijadas

| Componente | Versión | Motivo |
|---|---|---|
| Node | 24.22.0 | `.nvmrc` |
| pnpm | 10.34.9 | `packageManager` |
| NestJS | 11.2.11 | Nest 12 es ESM puro y Jest 29 no lo carga |
| TypeORM | 0.3.31 | Fijada |
| TypeScript | 5.9.3 | Fijada |
| Jest (API) | 29.7 | Fijada por la spec |
| Expo SDK | 58 | RN 0.88.1, React 19.3.0 |
| WatermelonDB | 0.28.0 | Parcheada para RN 0.88 |
| react-native-maps | 1.29.11 | Versión del SDK |
| expo-location | 58.0.22 | Versión del SDK |
| PostgreSQL/PostGIS | 17 / 3.7 | Contenedor `postgis/postgis:17-3.7` |

---

## 3. Módulos del API

| Módulo | Responsabilidad | Estado |
|---|---|---|
| `auth` | Registro, login, refresh, perfiles, roles, modos, admin de usuarios | ✅ |
| `catalogo` | POIs, categorías, municipios, búsqueda geoespacial, admin de POIs | ✅ |
| `rutas` | Generador, itinerarios, rutas originals/comunitarias, admin de itinerarios | ✅ |
| `anfitriones` | Negocios, suscripciones, pasarela, webhook, admin de negocios | ✅ |
| `social` | Grupos, Viaje Activo, votos, asistencia | ⬜ vacío |
| `gamificacion` | Check-in, reseñas, insignias, canjes, ranking | ⬜ vacío |
| `analitica` | Indicadores anonimizados | ⬜ vacío |

### Fronteras

- Un módulo solo importa de otro por `modules/<otro>/index.ts`.
- SQL solo vive en `repositories/`.
- `services/` no importa TypeORM.
- `apps/mobile`: `Screen → hook → service`.
- `packages/itinerario-core`: sin Node, Nest, React ni Expo.
- `lint:arch` (dependency-cruiser) verifica todo lo anterior; hoy cruza 227 módulos y 794 dependencias sin violaciones.

---

## 4. Flujo de una petición

```text
App móvil / Admin
   │ HTTPS + Bearer JWT
   ▼
Nginx (TLS, headers)
   ▼
NestJS
   ├─ Throttler global (IP)
   ├─ JwtAuthGuard global (salvo @Publico)
   ├─ RolesGuard
   ├─ DTO + ValidationPipe
   ├─ Controller
   ├─ Service (regla de negocio)
   └─ Repository (SQL parametrizado)
   ▼
PostgreSQL + PostGIS
```

- Los errores salen con `requestId` y sin stack en producción.
- El cuerpo crudo del webhook se conserva para verificar HMAC.
- Swagger se publica en `/docs` salvo en producción (o con `SWAGGER_ENABLED=true`).

---

## 5. Flujos clave

### 5.1 Autenticación

```text
Registro/Login → access 15 min + refresh opaco 30 días
Refresh → rota el refresh; reutilizar uno usado revoca la familia
Logout → revoca el refresh y purga datos locales en el móvil
```

### 5.2 Catálogo y caché

```text
Abrir app → leer WatermelonDB → pintar de inmediato
Si hay red → GET /pois (delta) y /pois/cercanos → actualizar caché
Ficha → GET /pois/:id → guardar detalle completo
```

### 5.3 Itinerario

```text
Formulario → POST /itinerarios/generar (o generador local si no hay red)
Servidor: CatalogoService.obtenerCandidatosItinerario → generarItinerario (núcleo)
Respuesta: paradas, costo, duración, advertencias
Guardar → POST /itinerarios (opId idempotente) + cola local
```

### 5.4 Sincronización

```text
POST /sync { operaciones: [...] }
Por operación: transacción + reclamo idempotente por opId
Respuesta: ok / duplicada / rechazada con motivo
```

### 5.5 Suscripción

```text
Admin crea negocio y suscripción → enlace de pago
Pasarela → POST /pagos/webhook firmado
Suscripción activa → evento interno → catálogo marca el POI como destacado
Vencimiento → evento → deja de estar destacado
```

---

## 6. Dependencias externas

| Servicio | Uso | Estado |
|---|---|---|
| Google Maps SDK | Mapa base y pines | 🟡 Requiere `GOOGLE_MAPS_API_KEY`; sin clave Android no pinta teselas |
| Expo EAS | Build y distribución | ⬜ Sin cuenta ni build |
| Pasarela (Mercado Pago) | Cobro de suscripción | 🟡 Adaptador + stub; sin credenciales reales |
| OSRM | Ruteo en coche | ⬜ Propuesto para el modelo v2 |
| Almacén de objetos | Fotos | ⬜ Fase 2; hoy URLs |

---

## 7. Decisiones arquitectónicas registradas

- NestJS 11, no 12, por Jest 29 (B0101-01).
- WatermelonDB parcheada para RN 0.88 y `jsi: false` (F0202-01).
- `packages/contracts` se consume compilado (`dist`).
- `itinerario-core` puro y compartido para paridad servidor/cliente.
- SQL crudo solo en migraciones y repositorios.
- El panel admin es interno y no consume la app móvil (WEB-01).
- Los datos de ejemplo se marcan; no se presentan como reales.

---

## 8. Riesgos arquitectónicos

| Riesgo | Mitigación |
|---|---|
| Acoplar el móvil a la forma de la BD | Contratos + repositorios |
| Duplicar el generador en SQL y TS | Un solo dueño: `itinerario-core` |
| Cambiar el esquema y romper la caché | Migraciones locales versionadas y sync tolerante |
| Depender de Google Maps sin clave | Fallback y aviso explícito |
| Crecimiento del tiempo real | Extraer el gateway a un servicio aparte |
