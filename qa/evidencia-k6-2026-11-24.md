# Evidencia de prueba de carga k6 — BACK-07

**Fecha:** 2026-11-24 · **Script:** `infra/k6/pois-cercanos.js` · **Orquestador:** `infra/scripts/prueba-carga-k6.sh`
**Entorno:** Docker Desktop 29.9.1, imagen `trekko-api:back07`, BD temporal `trekko_k6` (PostgreSQL 17 + PostGIS 3.7).

## Preparación

- La BD `trekko_k6` se creó desde cero (sin tocar `trekko_dev`).
- Migraciones + `seed:dev` + importación por la CLI real de 300 POIs `[K6]`.
- POIs totales en la BD: **312** (300 `[K6]` + 12 demo), confirmado con `SELECT count(*)`.
- La API se levantó desde la imagen de producción en `127.0.0.1:3001`; k6 corrió en Docker contra `host.docker.internal:3001`.

> El catálogo exige JWT (decisión de BACK-03). k6 hace un `setup()` con un registro/login efímero y reutiliza el access token durante los 2 minutos.

## Comando

```powershell
sh infra/scripts/prueba-carga-k6.sh
# equivalentes: K6_VUS=50 K6_DURACION=2m (valores por defecto)
```

## Resultado (50 VUs, 2 minutos)

```text
[k6] POIs en la BD temporal: 312 (300 [K6] + demo)

  █ THRESHOLDS
    http_req_duration
    ✓ 'p(95)<1000' p(95)=33.62ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%

  █ TOTAL RESULTS
    checks_total.......: 23272   192.13/s
    checks_succeeded...: 100.00%
    checks_failed......: 0.00%
    ✓ registro k6 (201)
    ✓ login k6 (200)
    ✓ HTTP 200
    ✓ respuesta paginada

    http_req_duration........: avg=15.79ms  min=5.73ms  med=10.56ms  max=525.64ms  p(90)=26ms  p(95)=33.62ms
    http_req_failed..........: 0.00%  0 out of 11637
    http_reqs................: 11637  96.07/s
    vus......................: 50 (max 50)
    iterations...............: 11635
```

- **p95 = 33.62 ms** (criterio < 1 000 ms de RNF-01): ✔ con amplio margen.
- **0 % de peticiones fallidas** y 100 % de checks correctos.
- 11 637 peticiones reales a `GET /pois/cercanos` en 2 minutos.
- El script eliminó el contenedor temporal y la BD `trekko_k6` al terminar; `trekko_dev` no se modificó.

**Resultado:** prueba de carga superada con 50 usuarios simultáneos y 312 POIs. ✔
