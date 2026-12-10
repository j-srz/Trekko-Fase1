# Ola 4 · Convergencia y limpieza

**Rama:** `step/OLA-4`
**Duración:** 1 semana
**Depende de:** Ola 3 cerrada
**Habilita:** cierre de Fase 1 y paso a Fase 2
**Objetivo:** alinear contratos, caché móvil, panel admin y base de datos con el modelo final; retirar la compatibilidad temporal y dejar la regresión completa.

---

## 1. Contexto obligatorio

- `docs/sistema/` completo
- `docs/planes/CORRECCIONES-MODELO-2026-12-09.md`
- `docs/planes/MODELO-DATOS-FASE1-V2-ADAPTADO.md`
- `docs/sistema/12_PRUEBAS.md`
- `AGENTS.md`

---

## 2. Alcance

### Incluye

- Contratos finales (`ficha`, `lugar`, `servicio`, `actividad`, `tarifa`, `aporte`, `resena`, `prestador`).
- API sin `v_poi_api` ni columnas legadas.
- WatermelonDB **v4** con fichas, servicios, actividades y tarifas.
- `/sync` delta de todas las fichas y colas de reseñas/aportes.
- Admin completo para el alcance aprobado.
- Limpieza de `poi_legacy`, `poi.horario`, `poi.fotos` y `contacto` JSON.
- Regresión completa y documentación.

### No incluye

- Fase 2 (grupos, Viaje Activo, gamificación, analítica).
- Cambios de producto nuevos.
- Nuevas fuentes de datos.

---

## 3. Bloques

| Bloque | Tema | Depende de |
|---|---|---|
| OLA-4-B1 | Contratos y API finales | Ola 3 |
| OLA-4-B2 | Móvil v4 y sync | B1 |
| OLA-4-B3 | Admin, limpieza y regresión | B1, B2 |

---

## 4. OLA-4-B1 — Contratos y API

### Archivos permitidos

- `packages/contracts/src/**`
- `apps/api/src/**` (módulos, DTOs, repositorios)
- `apps/api/test/**`
- `docs/sistema/04_API_REST.md`
- `docs/sistema/03_MODELO_DE_DATOS.md`
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

### Tareas

1. Contratos:
   - `FichaResumen`, `FichaDetalle`, `Lugar`, `Servicio`, `Actividad`, `Tarifa`, `Prestador`, `Aporte`, `Resena`.
   - Mantener alias de `PoiResumen`/`PoiDetalle` si el móvil aún los usa; deprecarlos.
   - `Ruta` con `rutaOrigenId`, `version`, `esDerivada`, `atribucion`.
2. API:
   - Retirar `v_poi_api` y las lecturas de `poi.horario`/`poi.fotos`.
   - `GET /pois` se mantiene como alias de `GET /fichas?tipo=lugar` o se documenta su deprecación.
   - Endpoints E-47…E-57 completos y documentados.
   - Swagger con ejemplos finales.
3. Errores:
   - `SERVICIO_SIN_UBICACION`.
   - `TARIFA_BASE_DUPLICADA`.
   - `RUTA_DERIVADA_INVALIDA`.
   - `RESENA_SIN_CHECKIN`.
4. Compatibilidad:
   - Una versión de transición; luego retirar alias.
5. Pruebas de contrato y e2e.

### Aceptación

- [ ] No queda ninguna lectura de columnas legadas.
- [ ] Swagger refleja el modelo final.
- [ ] Los alias siguen funcionando una versión.
- [ ] Los errores nuevos están probados.

### Commit

`refactor(api): cierra contratos del modelo final`

---

## 5. OLA-4-B2 — Móvil v4 y sync

### Archivos permitidos

- `apps/mobile/src/core/db/**`
- `apps/mobile/src/core/sync/**`
- `apps/mobile/src/features/**`
- `apps/mobile/app/**`
- `apps/mobile/test/**`
- `docs/sistema/06_APP_MOVIL.md`
- `docs/sistema/07_OFFLINE_SYNC.md`
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

### Tareas

1. Esquema **v4**:
   - `fichas` (tipo, categoría, destino, contacto, tarifas, duración, ejemplo).
   - `lugares`, `servicios`, `actividades`, `tarifas`.
   - `prestadores` (resumen).
   - `media`, `horarios` (si se decide).
   - `aportes`, `resenas` (pendientes de sincronizar).
   - `itinerarios` con `modo_transporte`, `distancia_total_m`.
2. Migración v3→v4 aditiva y probada.
3. Sync:
   - Delta de fichas por `actualizado_en`/`eliminado_en`.
   - Pull de servicios, actividades y tarifas.
   - Push de reseñas/aportes con `opId`.
   - Resolución de conflictos.
4. UI:
   - Directorio con filtros por tipo (lugar/servicio/actividad).
   - Ficha con tarifas, contacto con origen, actividades y aportes.
   - Prestador: flujo completo.
   - Ruta: “Usar como base”.
   - Reseñas: verificación/semilla.
5. Pruebas:
   - Migración v3→v4.
   - Sync de cada tipo.
   - Offline con fichas/servicios/tarifas.
   - Cola de reseñas.

### Aceptación

- [ ] v3→v4 sin pérdida.
- [ ] El directorio muestra los cuatro tipos.
- [ ] Una tarifa se ve y el generador la usa.
- [ ] Una reseña offline se sincroniza una sola vez.
- [ ] El itinerario guardado se dibuja sin red.

### Commit

`feat(movil): adopta el modelo final y sync v4`

---

## 6. OLA-4-B3 — Admin, limpieza y regresión

### Tareas

1. Admin:
   - Prestadores: listar, verificar, suspender.
   - Servicios/actividades/tarifas: consultar.
   - Aportes y reseñas: moderar.
   - Negocios y suscripciones: alta/activación/cancelación.
   - Filtros por tipo, destino y `esEjemplo`.
2. Limpieza:
   - Eliminar `poi_legacy`.
   - Eliminar `poi.horario` y `poi.fotos` tras la paridad.
   - Eliminar `contacto` JSON si ya no se usa.
   - Eliminar `v_poi_api`.
3. Seeds:
   - Solo perfiles y catálogos; demo separado.
   - Importador real estable.
4. Regresión:
   - API, móvil, admin.
   - Migraciones `up/down/up`.
   - Rendimiento y a11y.
5. Documentación:
   - Actualizar `docs/sistema` y `docs/PROGRESO.md`.
   - Registrar decisiones finales.

### Aceptación

- [ ] No quedan columnas/tablas legadas.
- [ ] Admin cubre el alcance aprobado.
- [ ] Seeds no repueblan demo por defecto.
- [ ] Regresión completa verde.
- [ ] Documentación actualizada.

### Commit

`chore(cierre): limpia legado y cierra Fase 1`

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
corepack pnpm --filter mobile exec expo export

corepack pnpm --filter admin typecheck
corepack pnpm --filter admin test
corepack pnpm --filter admin build
```

Pruebas de migración:

```powershell
corepack pnpm --filter api db:migrate:test
corepack pnpm --filter api test:db
```

---

## 8. Bloqueos y reglas de parada

- Si un cliente antiguo aún usa una columna legada, no eliminarla; posponer.
- Si la paridad de horarios falla, no borrar el JSON.
- Si la migración v4 no es reversible, detenerse y pedir respaldo.
- Si el admin necesita BACK-11 y no existe, dejar la sección deshabilitada y documentarlo.

---

## 9. Reporte

Incluir:

- Contratos finales.
- Migraciones y `up/down/up`.
- Evidencia de sync v4.
- Evidencia de admin.
- Conteos de pruebas.
- Deuda restante para Fase 2.
