# Reporte — Ola 3 · Ruteo con Valhalla

**Fecha:** 2026-12-10
**Rama:** `step/OLA-3` (fusionada en `main` localmente con `--no-ff`, sin push)
**Guía:** `docs/planes/guias/03_OLA-3_RUTEO_VALHALLA.md`
**Estado:** 🟨 implementación y verificación local completas; pendiente APK/device y comparativa de dos perfiles.

---

## 1. Bloques y commits

| Bloque | Commit | Contenido |
|---|---|---|
| OLA-3-B1 | `1dd4359` | Valhalla 3.9.3, extracto OSM, Compose dev/prod, scripts y documentación |
| OLA-3-B2 | `123c28a` | `config_generador`, `traslado`, vista, trigger, costo, respaldo y worker CLI |
| OLA-3-B3 núcleo/API | `e4c51f2` | Contratos, generador con traslados reales, migración de itinerarios y API |
| OLA-3-B3 móvil | `2fbacd5` | Modo de transporte, distancias, `estimado`, polyline y offline |
| OLA-3-B6 | cierre | Regresión, polylines de dev, documentación y merge |

---

## 2. Infraestructura

- Imagen `ghcr.io/valhalla/valhalla:3.9.3` (tag fijo; digest registrado).
- Extracto: Geofabrik México + recorte `osmium` al bbox oficial de Aguascalientes con buffer 0.05°.
  - `version_red`: `osm-2026-12-10`.
  - `aguascalientes.osm.pbf`: 5 401 938 bytes; SHA-256 `3edaca87…a550`.
  - Datos OSM hasta `2026-12-07T21:44:40Z`; licencia ODbL.
- Dev: `127.0.0.1:8002` (solo loopback, para el API del host). Prod: **sin puerto publicado**, solo red interna `http://valhalla:8002`.
- PBF y tiles fuera de git (`infra/valhalla/data/`), con scripts reproducibles y metadata en `infra/valhalla/extracto.json`.
- Healthcheck real: `GET /status`.

### Evidencia de ruta

Plaza Principal de Calvillo → Presa La Codorniz:

| Perfil | Distancia | Duración |
|---|---|---|
| `auto` | 22.1 km | 22.3 min |
| `caminando` | 20.7 km | 243.4 min |
| `bicicleta` | 21.9 km | 74.5 min |

Matriz 10×10: 90/90 pares con tiempo > 0.

---

## 3. Base de datos y worker

- `config_generador`: 8 claves (`tarifa_km_mxn=5`, `factor_duracion_ruteo=1.15`, `buffer_parada_min=10`, `hora_inicio_default_min=540`, ventanas de comida, `velocidad_estimada_kmh=40`, `factor_sinuosidad=1.35`), editable sin código.
- `traslado`: FK a `poi.ficha_id`, PK `(origen_id, destino_id, perfil)`, `CHECK origen <> destino`, perfiles `auto|caminando|bicicleta`, `ruta LineString(4326)`, `polyline`, `proveedor`, `version_red`, `obsoleto`, `calculado_en`.
- `v_traslados_faltantes` por perfil; el worker pagina por lotes.
- Trigger `poi_geo_cambio`: mover `ubicacion`/`punto_ruteo` marca obsoletos los traslados del POI.
- `traslado_costo`: auto km × tarifa; caminando/bici 0.
- `traslado_estimado_min`: haversine ×1.35 ÷ 40 km/h (respaldo).
- Worker CLI (`cli:traslados`): matriz por lotes 50×50, upsert idempotente, reintento por origen y complemento con `/route` si la matriz devuelve celdas nulas. Polylines **solo** para pares consecutivos usados por rutas/itinerarios.
- Evidencia en `trekko_test`: 270/270 pares (90 por perfil); trazó 2 pares de una ruta temporal con `LineString` 4326 y polyline precision 6.

---

## 4. Generador, API y móvil

### Generador
- `modoTransporte: auto|caminando|bicicleta` (nuevo) y `medioTransporte` legacy (`a_pie→caminando`; `publico` conserva respaldo).
- Cada tramo lee `traslado`; si falta, respaldo haversine y `estimado=true`.
- Costo: auto km × tarifa; caminando/bici 0. Duración: visitas + traslados + buffer.
- `ItinerarioPropuesta` devuelve `distanciaTotalM`; `TrasladoParada` agrega `m`, `estimado` y `polyline`.
- El generador **no** llama a Valhalla (spy en la prueba).

### API
- `POST /itinerarios/generar` acepta `modoTransporte`; `GET /itinerarios/:id` incluye polylines.
- `GET /rutas/:id` incluye trazo por parada cuando existe.
- Migración `ItinerariosRuteo`: columnas de modo, distancia, origen, personas, hora y parada (`traslado_m`, `traslado_polyline`, `salida`, `nota`), con backfill; `traslado_km` se conserva para Ola 4.

### Móvil
- Selector Auto/Caminando/Bicicleta; modo y distancia en resultado/detalle; metros/minutos/costo e insignia «Estimado».
- Mapa con polyline real o línea recta punteada.
- Detalle offline desde `propuesta_json` y coordenadas cacheadas; sin migración WatermelonDB.
- Comparativa de dos modos en la misma ficha: pendiente de contrato (no se inventaron tiempos).

---

## 5. Verificación

| Paquete | Resultado |
|---|---|
| API | typecheck, lint, lint:arch (314 módulos), build ✅ |
| API | **37 suites / 360 pruebas** ✅ |
| Núcleo | **5 suites / 29 pruebas** ✅ |
| Móvil | lint, typecheck ✅ · **87 suites / 431 pruebas** ✅ · `expo export` Android/iOS ✅ |
| Admin | lint, typecheck ✅ · **8 pruebas** ✅ · build ✅ |
| BD | `up/down/up` en `trekko_test` ✅ |
| Rendimiento | p95 < 3 s con 300 POIs y matriz de 89 700 filas ✅ |
| Valhalla | 0 llamadas durante `POST /itinerarios/generar` ✅ |

---

## 6. Estado de `trekko_dev`

Respaldo previo: `%TEMP%\trekko_dev_pre_ola3.dump` y `%TEMP%\trekko_dev_pre_ola3b3.dump`.

| Dato | Valor |
|---|---|
| Usuarios | 8 (6 seed + 2 creados en pruebas humanas) |
| POIs / fichas | 10 / 10 |
| Rutas | 2 |
| Media | 29 |
| Traslados | 270 (90 auto, 90 caminando, 90 bicicleta), 0 obsoletos |
| Polylines | 21 (7 pares × 3 perfiles de rutas/itinerario usados) |
| `config_generador` | 8 |
| Itinerarios | 1 (prueba humana previa) |

No se ejecutó `seed:dev`/`seed:demo` ni se hizo `down` en dev.

---

## 7. Pendientes y riesgos

1. **APK/device:** la APK actual es de Ola 2; hace falta un build nuevo para probar modo, trazos y offline en device.
2. **Comparativa de dos perfiles:** la ficha no muestra “coche vs caminando” porque el snapshot solo trae el perfil elegido; requiere contrato nuevo (dos perfiles por par) sin llamar a Valhalla en la petición.
3. **Job/cron:** matriz y polylines solo se ejecutan por CLI; no hay programación periódica.
4. **Escala:** `v_traslados_faltantes` calcula pares sobre todos los POIs; con 300 POIs conviene vigilar `LIMIT/OFFSET` o materializar en Ola 4.
5. **Valhalla:** `sources_to_targets` puede devolver celdas nulas; el worker las cubre con `/route` a costa de llamadas extra.
6. **Extracto:** `mexico-latest.osm.pbf` rota; la reproducibilidad depende del SHA-256 registrado.
7. **ODbL:** mantener la atribución visible donde se muestren rutas/distancias derivadas.

---

## 8. Cómo reproducir

```powershell
corepack pnpm db:up
docker compose -f infra/docker/docker-compose.dev.yml up -d valhalla

corepack pnpm --filter api typecheck
corepack pnpm --filter api lint
corepack pnpm --filter api lint:arch
corepack pnpm --filter api test
corepack pnpm --filter api build

corepack pnpm --filter @trekko/itinerario-core test
corepack pnpm --filter mobile lint
corepack pnpm --filter mobile typecheck
corepack pnpm --filter mobile test
corepack pnpm --filter mobile exec expo export

corepack pnpm --filter admin lint
corepack pnpm --filter admin typecheck
corepack pnpm --filter admin test
corepack pnpm --filter admin build

# Matriz y trazos (fuera de la petición)
corepack pnpm --filter api cli:traslados
corepack pnpm --filter api cli:traslados --polylines
```
