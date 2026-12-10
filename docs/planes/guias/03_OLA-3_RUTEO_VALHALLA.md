# Ola 3 · Ruteo con Valhalla

**Rama:** `step/OLA-3`
**Duración:** 1–2 semanas
**Depende de:** Ola 2 cerrada (`traslado` referencia `poi.ficha_id`)
**Habilita:** Ola 4
**Objetivo:** calcular distancias y tiempos reales por carretera, a pie y en bicicleta, sin llamar al motor durante la petición del usuario.

---

## 1. Contexto obligatorio

- `docs/planes/CORRECCIONES-MODELO-2026-12-09.md` (C1 y C-D1)
- `docs/sistema/03_MODELO_DE_DATOS.md` (§4.5)
- `docs/sistema/07_OFFLINE_SYNC.md`
- `docs/sistema/11_DESPLIEGUE.md`
- `AGENTS.md`

---

## 2. Decisiones de partida

- Motor: **Valhalla autoalojado**.
- Perfiles: `auto`, `caminando`, `bicicleta`.
- El generador **solo lee** `traslado`; no consulta Valhalla.
- Tarifa: **$5.00/km** del PDF, configurable en `config_generador` (si el humano decide $3, cambiar solo el valor).
- Respaldo sin matriz: línea recta × factor ÷ velocidad.

---

## 3. Bloques

| Bloque | Tema | Depende de |
|---|---|---|
| OLA-3-B1 | Infraestructura Valhalla y extracto OSM | Ola 2 |
| OLA-3-B2 | `config_generador`, `traslado`, worker y trigger | B1 |
| OLA-3-B3 | Generador, API, móvil y pruebas | B2 |

---

## 4. OLA-3-B1 — Infraestructura

### Archivos permitidos

- `infra/docker/docker-compose.dev.yml`
- `infra/docker/docker-compose.prod.yml`
- `infra/valhalla/**` (nuevo)
- `infra/README.md`
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

### Tareas

1. Agregar servicio `valhalla` a Compose dev/prod:
   - Imagen oficial de Valhalla.
   - Volumen para tiles y configuración.
   - Red interna; **no** publicar el puerto al exterior.
   - Healthcheck.
2. Descargar el extracto OSM de Aguascalientes (Geofabrik o BBBike).
3. Generar tiles con `valhalla_build_tiles` y la configuración de perfiles:
   - `auto`
   - `pedestrian`
   - `bicycle`
4. Documentar:
   - Cómo regenerar tiles.
   - Versión del extracto (`version_red`).
   - Tamaño y requisitos de RAM/disco.
5. Probar una ruta y una matriz con `curl`.

### Aceptación

- [ ] `valhalla` levanta y responde health.
- [ ] Una ruta auto/peatón/bici devuelve distancia y tiempo.
- [ ] El extracto está versionado y documentado.
- [ ] No se expone el puerto fuera de la red interna.

### Commit

`chore(infra): agrega Valhalla y extracto de Aguascalientes`

---

## 5. OLA-3-B2 — Base, worker y trigger

### Migración `TrasladosYGenerador`

1. `config_generador`:
   - `clave` PK, `valor numeric`, `descripcion`.
   - Claves: `tarifa_km_mxn=5.00`, `factor_duracion_ruteo=1.15`, `buffer_parada_min=10`, `hora_inicio_default_min=540`, `comida_ventana_ini_min=780`, `comida_ventana_fin_min=900`, `velocidad_estimada_kmh=40`, `factor_sinuosidad=1.35`.
2. `traslado`:
   - `origen_id`, `destino_id` → `poi.ficha_id`.
   - `perfil` (`auto`, `caminando`, `bicicleta`).
   - `distancia_m`, `duracion_s`, `ruta geometry(LineString)`, `polyline`, `proveedor`, `version_red`, `obsoleto`, `calculado_en`.
   - PK `(origen_id, destino_id, perfil)`.
   - CHECK origen ≠ destino.
3. Vista `v_traslados_faltantes` por perfil.
4. Trigger `poi_geo_cambio`:
   - Si cambia `ubicacion` o `punto_ruteo`, marca `obsoleto` los traslados del POI.
5. Worker `TrasladosService`:
   - Lee faltantes por lotes.
   - Llama a la matriz de Valhalla.
   - Escribe `distancia_m`, `duracion_s`; `polyline` queda `NULL`.
   - Idempotente y reanudable.
   - No corre en la petición del usuario.
6. Worker de polylines:
   - Calcula `polyline` solo para pares usados por rutas/itinerarios.
   - Evita calcular 90 000 trazos completos.
7. Respaldo:
   - Si no hay fila, `traslado_estimado_min` usa haversine × 1.35 ÷ 40 km/h.
8. Tarifa:
   - `traslado_costo(distancia_m)` = km × `tarifa_km_mxn`.
   - Caminar/bici no cobran tarifa vehicular.

### Aceptación

- [ ] Matriz completa para los 3 perfiles (o cobertura documentada).
- [ ] Worker reanudable y sin duplicados.
- [ ] Trigger marca obsoletos al mover un POI.
- [ ] `config_generador` editable sin código.
- [ ] `down` limpia tablas y columnas.

### Commit

`feat(rutas): agrega matriz de traslados y configuración`

---

## 6. OLA-3-B3 — Generador, API, móvil y pruebas

### Generador

1. `ItinerarioPropuesta` acepta `modoTransporte`.
2. Cada tramo usa `traslado` del perfil; si falta, respaldo.
3. Costo de traslado = km × tarifa (solo auto).
4. Duración = visitas + traslados + buffer.
5. `itinerario_parada` guarda:
   - `traslado_m`, `traslado_min`, `traslado_costo`, `traslado_polyline`, `salida`, `nota`.
6. `itinerario` guarda:
   - `destino_id`, `personas`, `hora_inicio`, `modo_transporte`, `origen`, `distancia_total_m`, `num_dias`, `generado_por`.
7. Paridad servidor/cliente con el fixture.

### API

- `POST /itinerarios/generar` acepta `modoTransporte`.
- Respuesta incluye `modoTransporte`, `distanciaTotalM`, `traslados[]`.
- `GET /itinerarios/:id` incluye la polyline si existe.
- `GET /rutas/:id` incluye el trazo por parada si existe.
- No se llama a Valhalla en la petición.

### Móvil

- Selector de modo en el formulario.
- Ficha: “12 min en coche · 45 min caminando”.
- Itinerario: mapa con el trazo si hay polyline; si no, línea recta.
- Offline: usa `traslado` guardado en el snapshot.
- Si no hay datos, muestra “estimado”.

### Pruebas

- Matriz: distancia/tiempo > 0.
- Auto vs caminando: el segundo tarda más.
- Fallback cuando falta el par.
- Costo = km × tarifa.
- Polyline se guarda en la parada.
- Generador p95 < 3 s con 300 POIs.
- Offline con snapshot.

### Aceptación

- [ ] El mismo origen/destino da tiempos distintos por modo.
- [ ] El costo usa la tarifa configurada.
- [ ] El itinerario guardado se dibuja sin red.
- [ ] El generador no llama a Valhalla.
- [ ] p95 < 3 s.

### Commit

`feat(itinerarios): usa traslados reales y modo de transporte`

---

## 7. Verificación

```powershell
corepack pnpm --filter api typecheck
corepack pnpm --filter api lint
corepack pnpm --filter api lint:arch
corepack pnpm --filter api test
corepack pnpm --filter api build

corepack pnpm --filter @trekko/itinerario-core test
corepack pnpm --filter mobile typecheck
corepack pnpm --filter mobile lint
corepack pnpm --filter mobile test

corepack pnpm --filter api exec jest --runInBand test/rutas.e2e-spec.ts
```

Prueba manual:

```bash
curl "http://valhalla:8002/route?json={...}"
```

---

## 8. Bloqueos y reglas de parada

- Valhalla no genera tiles por RAM/espacio → documentar y pedir recursos.
- El extracto no cubre un POI → usar respaldo y registrar.
- La matriz excede el tiempo del worker → lotes más pequeños.
- La polyline no se puede calcular para todos los pares → limitar a usados.
- Cambiar la tarifa → actualizar `config_generador`, no el código.

No inventar coordenadas ni tiempos.

---

## 9. Reporte

Incluir:

- Versión de Valhalla y del extracto.
- Cobertura de la matriz (pares calculados / esperados).
- Ejemplo auto vs caminando.
- p95 del generador.
- Evidencia de polyline y offline.
