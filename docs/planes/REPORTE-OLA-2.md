# Reporte — Ola 2 · Prestador, servicios, tarifas y reseñas

**Fecha:** 2026-12-10
**Rama:** `step/OLA-2` (fusionada en `main` localmente con `--no-ff`, sin push)
**Guía:** `docs/planes/guias/02_OLA-2_PRESTADOR_SERVICIOS_TARIFAS_RESENAS.md`
**Estado:** 🟨 implementación y verificación local completas; pendiente validación en device y aprobación humana.

---

## 1. Bloques y commits

| Bloque | Commit | Contenido |
|---|---|---|
| Addendum | `c20521c` | Reglas de la ola: `trekko_test` para `up/down/up`, `trekko_dev` forward, no worktrees compartidos |
| OLA-2-B1 | `16e14c8` | `prestador`, `negocio.prestador_id`, contacto heredado `negocio → poi` |
| OLA-2-B2 | `477e620` | `ficha`, `poi.ficha_id`, dirección, jerarquía, `ficha_id` en media/ruta_poi/itinerario_parada, `v_poi_api`, triggers |
| OLA-2-B3 | `8d64210` | `servicio`, `actividad`, `tarifa`, jerarquía sin ciclos |
| OLA-2-B4 | `9f45094` | `check_in`, `resena`, criterios, favoritos, `duracion_observada`, `aporte`, autoría de rutas |
| OLA-2-B5 API | `ad3edbf` | E-31, E-47…E-57 y soporte admin |
| OLA-2-B5 móvil A | `284b26a` | Panel del prestador |
| OLA-2-B5 móvil B | `4f3e1f3` | Explorador: detalle, reseñas, favoritos, experiencia, derivar ruta |
| OLA-2-B5 admin | `aa6dc98` | Prestadores, ofertas, moderación |
| OLA-2-B6 | cierre | Regresión, documentación, migración de `trekko_dev` y merge |

---

## 2. Migraciones

Orden aplicado (todas en `trekko_test` y, al cierre, forward en `trekko_dev`):

1. `1796878184507-PrestadorContacto`
2. `1796880177477-FichaYLugar`
3. `1796881300000-ServiciosActividadesTarifas`
4. `1796882000000-ReputacionYAportes`

### Estrategia no destructiva de `ficha`

La guía §5 prescribía renombrar `poi → poi_legacy`, crear un `poi` nuevo y repuntar FKs. Eso habría roto seeds, nueve suites e2e y repositorios fuera del alcance de B2. Se aprobó una variante **aditiva**:

- `poi` conserva su PK y todas sus columnas.
- `ficha` se crea como supertipo con una fila por POI (`tipo='lugar'`, mismo UUID).
- `poi.ficha_id`, `media.ficha_id`, `ruta_poi.ficha_id` e `itinerario_parada.ficha_id` quedan con backfill (nullable en las tablas puente).
- `v_poi_api` expone la forma antigua para lecturas de transición.
- Triggers `poi → ficha` evitan deriva mientras `poi` sea la fuente canónica de lugares.
- El rename/repoint destructivo, la retirada de la vista y de las columnas legacy quedan para Ola 4.

### Diagrama simplificado

```text
ficha (id, tipo, nombre, contacto, reputación…)
  ├─ 1:1 poi (ficha_id único) ── lugar_padre_id (jerarquía)
  ├─ 1:0..1 servicio (prestador_id, lugar_id | punto | área)
  ├─ 1:0..1 actividad (lugar_id | servicio_id | sendero)
  ├─ 1:* tarifa (es_base único por ficha)
  ├─ 1:* media
  ├─ 1:* check_in → 1:0..1 resena
  ├─ 1:* favorito, aporte, duracion_observada
  └─ 1:* ficha_criterio_resumen

prestador 1─* negocio 1─* poi
ruta.ruta_origen_id → ruta (derivadas con atribución)
```

---

## 3. Evidencia de aceptación

| Criterio | Evidencia |
|---|---|
| `ficha` con 4 tipos y subtipos íntegros | `ficha.tipo` CHECK; FK compuesta `(ficha_id, tipo)` en servicio/actividad; 10/10 POIs con ficha en `trekko_dev` |
| Servicio siempre ubicado | `ck_servicio_ubicacion`; `servicio sin ubicación → 400` (e2e) |
| Renta como servicio del lugar | `ck_servicio_renta`; `renta` válida y modalidad distinta rechazada |
| Varias tarifas por ficha | 3 tarifas; `uq_tarifa_base_ficha` impide dos bases |
| Contacto con herencia | `resolverContactoHeredado` + `contactoOrigen`; POI hereda del negocio/prestador |
| Reseñas verificadas o semilla | `ck_resena_origen_checkin`; semilla solo admin; semilla visible como «Ejemplo» |
| Rutas derivadas con atribución | `POST /rutas/:id/derivar`; original conserva `usos`/`guardados` |
| Duración observada | triggers en `aporte`/`check_in`; `p50/p90/n` cambian con aportes |
| API/móvil/admin verdes | conteos abajo |

### Fórmula de reputación

`(v·R + m·C)/(v+m)`, `m=10`; probada contra BACK-08 Tabla 43 con `C=4.0`:
A (R=5.0, v=2) → **4.17**; B (R=4.5, v=40) → **4.40**; C (R=2.0, v=3) → **3.54**.

---

## 4. Verificación

| Paquete | Comando | Resultado |
|---|---|---|
| API | typecheck / lint / lint:arch | ✅ (298 módulos, 1 175 dependencias) |
| API | test | ✅ **32 suites / 326 pruebas** |
| Núcleo | test | ✅ **3 suites / 19 pruebas** |
| API | build | ✅ |
| Móvil | lint / typecheck | ✅ |
| Móvil | test | ✅ **85 suites / 417 pruebas** |
| Móvil | `expo export` | ✅ Android + iOS |
| Admin | lint / typecheck | ✅ |
| Admin | test / build | ✅ **8 pruebas**, bundle 264.65 kB |

`up/down/up` de todas las migraciones se ejercita en `db-base.e2e-spec.ts` sobre `trekko_test`.

---

## 5. Estado de la base

### `trekko_test`

Todas las migraciones aplicadas; suites e2e con datos efímeros y limpieza.

### `trekko_dev` (migrada forward en el cierre)

Respaldo previo: `%TEMP%\trekko_dev_pre_ola2.dump`.

| Dato | Antes | Después |
|---|---|---|
| Perfiles | 6 | 6 |
| Destinos | 5 | 5 |
| Categorías | 6 | 6 |
| POIs | 10 | 10 |
| Fichas | 0 | 10 |
| Rutas | 2 | 2 |
| Media | 29 | 29 (con `ficha_id`) |
| `poi_horario` | 70 | 70 |
| Prestadores | 0 | 0 |

Comprobaciones: 0 POIs sin ficha, 0 fichas de lugar sin POI, 0 UUIDs distintos entre `poi.id` y `ficha.id`, 0 media ni `ruta_poi` sin `ficha_id`.

No se ejecutó `seed:dev` ni `seed:demo`.

---

## 6. Decisiones destacadas

- **B2 aditivo** (`OLA2B2-01`) y **fuente canónica `poi`** con triggers (`OLA2B2-02`).
- **Renta** como servicio en sitio; **base única** por ficha; **jerarquía sin ciclos** (`OLA2B3-*`).
- **Semilla solo admin**; reseña verificada exige check-in propio; fórmula única (`OLA2B4-*`).
- **Contacto heredado** por nivel y con origen visible (`OLA2B5-03`).
- **Check-in idempotente** con `opId` generado en cliente antes de la petición.
- **Móvil online-only** para prestador y experiencia; offline de esas entidades queda pendiente.
- **Admin soporte**: listados de prestadores/fichas y moderación de reseñas además de E-57.

---

## 7. Pendientes y riesgos

1. **Validación en device**: la APK vigente es anterior a Ola 2 y no soporta `ficha`; hace falta build nuevo (EAS o local) y probar a11y, offline y flujos nuevos.
2. **Datos reales**: siguen pendientes los 30 POIs con contacto autorizado de Ola 1.
3. **Offline**: check-in/reseñas/aportes y entidades del prestador son online-only; requieren handlers de `cola_sync` y decisión de Ola 3/4.
4. **Fotos**: solo URL; sin subida ni borrado.
5. **Admin**: `GET /admin/fichas` sin búsqueda server-side (`q`/`destinoId`) y sin listado de reseñas ocultas.
6. **Legacy**: `poi` conserva columnas antiguas y `v_poi_api`; la limpieza destructiva es de Ola 4.
7. **Reputación**: un UPDATE de `poi` puede sobrescribir `ficha.calificacion*` mientras dure la transición.
8. **Sin remoto**: CI, EAS y despliegue siguen sin ejecutarse.

---

## 8. Cómo reproducir la verificación

```powershell
corepack pnpm db:up
corepack pnpm --filter api typecheck
corepack pnpm --filter api lint
corepack pnpm --filter api lint:arch
corepack pnpm --filter api test
corepack pnpm --filter api build

corepack pnpm --filter mobile lint
corepack pnpm --filter mobile typecheck
corepack pnpm --filter mobile test
corepack pnpm --filter mobile exec expo export

corepack pnpm --filter admin lint
corepack pnpm --filter admin typecheck
corepack pnpm --filter admin test
corepack pnpm --filter admin build
```
