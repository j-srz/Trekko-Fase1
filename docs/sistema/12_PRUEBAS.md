# 12 · Pruebas y calidad

**Estado:** ✅ suites locales verdes · 🔴 CI nunca ejecutada · 🟡 device pendiente

---

## 1. Pirámide

| Nivel | Herramienta | Qué cubre |
|---|---|---|
| Unitarias | Jest | Reglas de negocio, validaciones, cálculo |
| Integración | Jest + Supertest | Controladores, guards, DTOs, SQL |
| E2E API | Jest + PostGIS real | Flujos completos contra `trekko_test` |
| Móvil | Jest + RNTL | Pantallas, hooks, servicios, sync |
| Web admin | Vitest + Testing Library | Login, tablas, polling |
| Carga | k6 | POIs cercanos con 50 VUs |
| Seguridad | Jest + OWASP | A01–A10 |
| Device | Maestro / manual | Flujos reales |

---

## 2. Comandos

```powershell
corepack pnpm --filter api typecheck
corepack pnpm --filter api lint
corepack pnpm --filter api lint:arch
corepack pnpm --filter api test
corepack pnpm --filter api build

corepack pnpm --filter @trekko/itinerario-core test
corepack pnpm --filter @trekko/itinerario-core lint

corepack pnpm --filter mobile typecheck
corepack pnpm --filter mobile lint
corepack pnpm --filter mobile test
corepack pnpm --filter mobile exec expo export

corepack pnpm --filter admin typecheck
corepack pnpm --filter admin test
corepack pnpm --filter admin build
```

La secuencia válida es `typecheck → lint → lint:arch → test → build`.

---

## 3. Suites y conteos (último corte)

| Paquete | Suites | Pruebas |
|---|---|---|
| API | 29 | 273 |
| Núcleo de itinerarios | 3 | 19 |
| Móvil | 69 | 345 |
| Admin | 2 | 4 |

> Corte tras Ola 1 (2026-12-09). Los conteos pueden variar al agregar pruebas. Lo importante es que la suite completa pase.

---

## 4. Qué cubre cada bloque

### API

- Auth: registro, login, refresh, rotación, reutilización, logout, suspensiones.
- Catálogo: filtros, delta, 5 000 POIs, inyección, horarios, `abiertoEn`.
- Rutas: generación, guardado idempotente, ciclo de publicación, copiar, usos.
- Sync: lote, idempotencia, rechazos, concurrencia, throttle, 1 MB.
- Anfitriones: negocios, suscripciones, webhook, CSV de 300 filas.
- Prestador: perfil, servicios, actividades, rentas, tarifas y contacto heredado.
- Rutas: autoría, copia, derivadas y atribución.
- Reseñas y aportes: moderación, origen y duración observada.
- Seguridad: OWASP A01–A10.
- Admin: permisos, paginación, activar/ocultar.
- Migraciones: `up → down → up` en `trekko_test`.

### Núcleo

- Tabla 27 del PDF ($650 / 330 min).
- Presupuesto estricto, duración, división en dos días, hospedaje.
- Determinismo y paridad con el servidor.

### Móvil

- Login/registro/aviso, guardia de sesión.
- Inicio, directorio, filtros, ficha, mapa, clustering.
- Itinerarios, rutas, offline, sync, purga.
- Prestador: alta de negocio, servicios, tarifas y horarios.
- Aportes/reseñas al finalizar y fork de ruta.
- A11y y estados de error.
- `lint-fronteras` ejecuta el CLI de ESLint.

### Admin

- Login y rol.
- Carga, error y acciones confirmadas.
- Polling de contadores.

---

## 5. Pruebas de carga y seguridad

- k6: 50 VUs, 312 POIs, p95 33.62 ms, 0 % fallos.
- OWASP: 26 pruebas e2e, 0 críticos/altos.
- `pnpm audit --prod --audit-level high`: 0 altas/críticas (SEC-01).
- `gitleaks`: pendiente de ejecución real en CI.

---

## 6. Dobles y fixtures

| Archivo | Uso |
|---|---|
| `test/configurar-pruebas.ts` (móvil) | Sustituye WatermelonDB y módulos nativos |
| `test/helpers/fakes-catalogo.ts` | POIs y categorías |
| `test/helpers/fakes-sync.ts` | Cliente y cola |
| `packages/itinerario-core/__fixtures__/itinerario-servidor.json` | Paridad |
| `apps/api/test/crear-app.ts` | App Nest para e2e |

Los dobles de mapas y ubicación conservan `testID`, etiquetas y `onPress`; no sustituir por mocks vacíos.

---

## 7. Compuertas QA (QA-01)

### H2 — Producción v0.1

- OWASP A01–A10 sin críticos/altos.
- Registro → login → refresh → logout en API real.
- k6 p95 < 1 s con 300+ POIs.
- Alta de negocio y Premium → `destacado`.
- CSV de 300 filas y filas inválidas.
- App: lista, filtros, ficha, WhatsApp/Llamar, mapa y modo avión.
- Respaldo restaurado.
- Puertos 22/80/443.
- **v0.1 instalable y ≥ 1 afiliado en producción.**

**Estado:** 🔴 No aprobado. 11/18 criterios con evidencia; faltan secretos, producción, distribución y dispositivo.

### H3 — Beta offline

- SUS con 5–8 usuarios, promedio ≥ 68.
- Offline-First demostrado.

**Estado:** ⬜ Sin ejecutar.

### H4 — v1.0 y piloto

- Regresión completa, accesibilidad, métricas de la Tabla 2, QA aprobado.
- Habilita Fase 2.

**Estado:** ⬜ Sin ejecutar.

---

## 8. Limitaciones conocidas

- Jest no tiene el puente nativo de WatermelonDB: la migración real se valida en device.
- El build Android local falla en esta máquina por rutas/AGP; usar EAS.
- La CI no se ha ejecutado.
- Las pruebas de mapas usan dobles; el mapa real requiere clave y device.
- No hay pruebas de carga del WebSocket (Fase 2).
- El panel admin no tiene pruebas de accesibilidad.

---

## 9. Cómo agregar una prueba

1. Ubicarla junto al código (`__tests__`) o en `apps/api/test` si es e2e.
2. Usar un nombre descriptivo en español.
3. No depender de datos globales: crear y limpiar en `beforeAll`/`afterAll`.
4. Para e2e de BD, usar `trekko_test`, nunca `trekko_dev`.
5. Si toca fronteras, actualizar `lint:arch`.
6. Si cambia un contrato, actualizar `packages/contracts` y sus consumidores.
