# Ola 2 · Prestador, servicios, tarifas y reseñas

**Rama:** `step/OLA-2`
**Duración:** 3–4 semanas
**Depende de:** Ola 1 cerrada
**Habilita:** Ola 3 y Ola 4
**Objetivo:** pasar del catálogo plano a la ontología completa: lugar, servicio, actividad, evento y tarifa; incorporar al prestador, las reseñas, los aportes y la autoría de rutas.

---

## 1. Contexto obligatorio

- `docs/planes/CORRECCIONES-MODELO-2026-12-09.md` (decisiones aprobadas)
- `docs/sistema/03_MODELO_DE_DATOS.md` (§4.2–§4.6)
- `docs/planes/MODELO-DATOS-FASE1-V2-ADAPTADO.md` (§4.2, §4.3)
- `docs/sistema/04_API_REST.md` (E-47…E-57)
- `docs/sistema/05_AUTENTICACION_Y_PERFILES.md`
- `docs/sistema/06_APP_MOVIL.md`
- `docs/sistema/08_PANEL_ADMIN.md`
- `AGENTS.md`

---

## 2. Reglas específicas de esta ola

1. **No borrar** `poi` sin migrar sus FKs (`media`, `ruta_poi`, `itinerario_parada`).
2. **No romper** las formas actuales de la API; agregar campos y endpoints.
3. **No inventar** reseñas: `origen = 'semilla'` solo para demo, y la UI debe marcarlo.
4. **Contacto:** precedencia `ficha → negocio → prestador`.
5. **Servicio:** `lugar_id` o `punto_encuentro`; `area_cobertura` solo para móviles.
6. **Renta:** `servicio.clase='renta'`, `modalidad='en_sitio'`.
7. **Tarifas:** `es_base` define el precio del generador.
8. **Rutas:** copiar/modificar crea una ruta nueva con atribución; la original no cambia.
9. **No** adelantar Valhalla ni `traslado` (Ola 3).
10. Cada bloque es un subagente distinto; no mezclar bloques en un commit.

---

## 3. Bloques

| Bloque | Tema | Depende de |
|---|---|---|
| OLA-2-B1 | Prestador y contacto heredado | Ola 1 |
| OLA-2-B2 | `ficha` + `lugar` (migración de `poi`) | B1 |
| OLA-2-B3 | Servicio, actividad, tarifa y jerarquía | B2 |
| OLA-2-B4 | Check-in, reseñas, aportes, favoritos y autoría | B2, B3 |
| OLA-2-B5 | API, móvil y admin | B1–B4 |
| OLA-2-B6 | Cierre y regresión | B1–B5 |

---

## 4. OLA-2-B1 — Prestador y contacto

### Archivos permitidos

- `apps/api/src/database/migrations/<epoch-ms>-PrestadorContacto.ts`
- `apps/api/src/modules/anfitriones/**`
- `apps/api/src/modules/auth/**` (solo si se vincula `prestador.usuario_id`)
- `apps/api/test/anfitriones.e2e-spec.ts`
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

### Migración `PrestadorContacto`

- `prestador`: `id`, `usuario_id`, `tipo`, `nombre`, `descripcion`, `telefono`, `whatsapp`, `correo_contacto`, `sitio_web`, `instagram`, `idiomas[]`, `verificado`, `estado`, timestamps.
- `negocio.prestador_id` (FK nullable).
- `ficha.contacto` se resuelve por herencia; aún no existe `ficha`, así que en este bloque:
  - `poi.telefono/whatsapp` (Ola 1) y `negocio.contacto`.
  - La herencia `prestador` se activa cuando exista `ficha` (B2).
- `prestador` puede existir sin `negocio` (guía independiente).

### Tareas

1. Crear tabla y constraints.
2. Backfill: los negocios existentes quedan con `prestador_id = NULL` hasta que se asignen.
3. Añadir `prestador_id` a `negocio`.
4. Documentar la precedencia de contacto.
5. Pruebas de creación/lectura y de herencia `negocio → poi`.

### Aceptación

- [ ] Un prestador se crea sin negocio.
- [ ] Un negocio puede apuntar a un prestador.
- [ ] El contacto de un POI sin teléfono usa el del negocio.
- [ ] `down` elimina la tabla/columna sin romper.

### Commit

`chore(db): agrega prestador y contacto heredado`

---

## 5. OLA-2-B2 — `ficha` y `lugar`

### Archivos permitidos

- `apps/api/src/database/migrations/<epoch-ms>-FichaYLugar.ts`
- `apps/api/src/modules/catalogo/**`
- `apps/api/src/modules/rutas/**` (solo repunte de FKs)
- `apps/api/test/db-esquema-f1.e2e-spec.ts`
- `apps/api/test/catalogo.e2e-spec.ts`
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

### Migración `FichaYLugar`

Estrategia (ver `MODELO-DATOS-FASE1-V2-ADAPTADO.md` §4.2):

1. Crear `ficha` con `UNIQUE (id, tipo)`.
2. Crear `poi_nuevo` con `ficha_id` PK y columnas de dirección/ruteo.
3. Copiar cada `poi` a `ficha` (`tipo='lugar'`, mismo UUID) y a `poi_nuevo`.
4. Renombrar `poi` → `poi_legacy`, `poi_nuevo` → `poi`.
5. Repuntar:
   - `media.poi_id` → `media.ficha_id`.
   - `ruta_poi` → `ruta_parada` (`poi_id` → `ficha_id`).
   - `itinerario_parada.poi_id` → `ficha_id`.
6. Crear vista `v_poi_api` con la forma antigua para lecturas de transición.
7. Adaptar repositorios y DTOs en B5; la vista es temporal.

> Si la base está vacía, la migración puede ser estructural, pero **escribe el backfill** para no depender del estado.

### Tareas

1. `ficha`: nombre, descripción, categoría, destino, publicador, precios, duración, contacto, calificación, estado, `es_ejemplo`, `eliminado_en`.
2. `poi` subtipo: dirección estructurada, ubicación, ruteo, `lugar_padre_id`, `verificado_en_campo`, `punto_seguro`, `destacado`.
3. `media.ficha_id` y CHECK.
4. `ruta_parada` con `ficha_id` y orden diferible.
5. `itinerario_parada.ficha_id`.
6. `v_poi_api` para compatibilidad.
7. Pruebas de integridad referencial y de la vista.

### Aceptación

- [ ] Cada `poi` tiene su `ficha` (`tipo='lugar'`).
- [ ] `media`, `ruta_parada` e `itinerario_parada` apuntan a `ficha`.
- [ ] La vista devuelve la forma antigua.
- [ ] `up → down → up` limpio.
- [ ] No se pierde ningún UUID.

### Commit

`chore(db): migra poi a ficha y lugar`

---

## 6. OLA-2-B3 — Servicio, actividad, tarifa y jerarquía

### Archivos permitidos

- `apps/api/src/database/migrations/<epoch-ms>-ServiciosActividadesTarifas.ts`
- `apps/api/src/modules/catalogo/**`
- `apps/api/src/modules/anfitriones/**`
- `apps/api/test/catalogo.e2e-spec.ts`
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

### Migración `ServiciosActividadesTarifas`

1. `servicio`:
   - `ficha_id` PK, `prestador_id`, `lugar_id`, `nombre`, `clase`, `modalidad`, `punto_encuentro`, `area_cobertura`, `duracion_min/max`, `precio`, `unidad_precio`, `capacidad`, `idiomas[]`, `incluye[]`, `requiere_reserva`, `horario`, `temporada`, `estado`, `es_ejemplo`.
   - CHECK: `lugar_id IS NOT NULL OR punto_encuentro IS NOT NULL OR area_cobertura IS NOT NULL`.
2. `actividad`:
   - `ficha_id` PK, `lugar_id`, `servicio_id`, `nombre`, `modo`, `sendero`, `dificultad`, `duracion_min/max`, `temporada`, `requiere_equipo`, `edad_min`, `costo`, `es_recomendacion`, `estado`.
3. `tarifa`:
   - `id`, `ficha_id`, `nombre`, `tipo_persona`, `precio`, `moneda`, `unidad`, `condiciones`, `vigencia_inicio/fin`, `es_base`.
4. `ficha.tipo` admite `lugar`, `evento`, `actividad`, `servicio`.
5. `lugar_padre_id` en `poi` y CHECK contra ciclos.
6. `media.ficha_id` ya existe; `resena`/`favorito` se crean en B4.
7. Pruebas:
   - Servicio sin ubicación falla.
   - Renta válida.
   - Tarifa base única por ficha.
   - Jerarquía sin ciclos.

### Aceptación

- [ ] Un guía se crea como servicio con punto de encuentro.
- [ ] Una renta se crea como servicio del lugar.
- [ ] Un lugar puede tener 3 tarifas.
- [ ] Un lugar puede tener hijos, sin ciclos.
- [ ] El generador puede leer tarifa base (sin implementarlo aún).

### Commit

`feat(db): agrega servicios, actividades, tarifas y jerarquía`

---

## 7. OLA-2-B4 — Reputación, aportes y autoría

### Archivos permitidos

- `apps/api/src/database/migrations/<epoch-ms>-ReputacionYAportes.ts`
- `apps/api/src/modules/gamificacion/**` (nuevo contenido)
- `apps/api/src/modules/rutas/**`
- `apps/api/src/modules/auth/**` (solo lectura de usuario)
- `apps/api/test/**` (nuevas suites)
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

### Migración `ReputacionYAportes`

1. `check_in`: `id`, `usuario_id`, `ficha_id`, `ubicacion`, `precision_m`, `distancia_m`, `metodo`, `op_id` único, `fecha`, `sincronizado`.
2. `resena`: `id`, `usuario_id`, `ficha_id`, `check_in_id` único, `calificacion`, `texto`, `origen`, `oculta`, `creado_en`; CHECK `origen='semilla' OR check_in_id IS NOT NULL`.
3. `resena_criterio`, `criterio`, `categoria_criterio`, `ficha_criterio_resumen`.
4. `favorito` (`usuario_id`, `ficha_id`).
5. `duracion_observada`: `ficha_id`, `fuente`, `p50_min`, `p90_min`, `n`, `actualizado_en`.
6. `aporte`: `id`, `ficha_id`, `usuario_id`, `tipo`, `texto`, `duracion_min`, `fotos`, `estado`, `creado_en`.
7. `ruta.ruta_origen_id`, `version`, `es_derivada`, `atribucion`.
8. Función `recalcular_calificacion(ficha)` con `(v·R + m·C)/(v+m)`, `m=10`.
9. Reglas:
   - Sin check-in no hay reseña verificada.
   - Semilla solo con `origen='semilla'` y visible como ejemplo.
   - Copiar ruta crea una nueva; la original no cambia.
   - `duracion_observada` se recalcula desde check-ins y aportes.
10. Pruebas de fórmula, origen, idempotencia y fork.

### Aceptación

- [ ] Una reseña sin check-in ni semilla falla.
- [ ] La fórmula reproduce el ejemplo del PDF §5.3.
- [ ] Copiar una ruta crea otra con `ruta_origen_id`.
- [ ] La original conserva usos/guardados.
- [ ] `duracion_observada` cambia con aportes.

### Commit

`feat(db): agrega reseñas, aportes y autoría de rutas`

---

## 8. OLA-2-B5 — API, móvil y admin

### Archivos permitidos

- `apps/api/src/modules/**` (endpoints y DTOs)
- `packages/contracts/src/**`
- `apps/api/test/**`
- `apps/mobile/src/**` y `apps/mobile/app/**`
- `apps/mobile/test/**`
- `apps/admin/src/**`
- `docs/sistema/04_API_REST.md`, `05`, `06`, `08`
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

> Si los bloques B1–B4 se ejecutan en paralelo, usar **worktrees y ramas separadas** (`step/OLA-2-B1`, etc.) y fusionar en `step/OLA-2`. No compartir el mismo worktree entre subagentes.

### API

Endpoints nuevos (E-47…E-57):

- Prestador: `POST /prestadores`, `GET/PATCH /prestadores/mio`, `GET /prestadores/:id`.
- Negocio/lugar: `POST /negocios`, `POST /negocios/:id/lugares`, `PATCH /lugares/:id`.
- Servicios: `POST /servicios`, `PATCH/DELETE /servicios/:id`, `GET /servicios`.
- Actividades: `POST /actividades`, `PATCH/DELETE /actividades/:id`, `GET /actividades`.
- Tarifas: `GET/POST /fichas/:id/tarifas`, `PATCH/DELETE /tarifas/:id`.
- Reseñas/aportes: `POST /resenas`, `POST /aportes`, `GET /fichas/:id/aportes`.
- Rutas: `POST /rutas/:id/derivar`.
- Media: `POST /media`.
- Duración: `GET /fichas/:id/duracion`.
- Admin: `GET /admin/aportes`, `POST /admin/aportes/:id/moderar`.

Reglas:

- Autorización por rol y propiedad.
- Contacto resuelto por herencia.
- Un servicio sin ubicación → 400.
- Una tarifa base por ficha.
- Copiar ruta no modifica la original.

### Móvil

Pantallas:

- “Soy prestador” y perfil.
- Mi negocio.
- Servicios/actividades/rentas.
- Horarios.
- Tarifas.
- Fotos.
- Suscripción.
- Detalle de servicio/actividad.
- Aportes/reseñas al finalizar.
- “Usar como base” para derivar una ruta.

Reglas:

- Contacto con origen visible.
- Servicio sin lugar se muestra con punto de encuentro/área.
- Tarifas en lista; `esBase` para el cálculo.
- Reseñas semilla marcadas.
- Fork con atribución.

### Admin

- Listar y verificar prestadores.
- Ver servicios/tarifas.
- Moderar aportes y reseñas.
- Filtros por tipo y `es_ejemplo`.

### Aceptación

- [ ] El prestador completa el flujo y aparece en el directorio.
- [ ] Un guía sin local se muestra con punto de encuentro.
- [ ] Una renta aparece dentro del lugar.
- [ ] Un lugar muestra sus tarifas.
- [ ] Una ruta se deriva con atribución.
- [ ] Una reseña semilla se marca como ejemplo.
- [ ] El admin modera un aporte.

### Commit

`feat(api,movil,admin): prestador, servicios, tarifas y reseñas`

---

## 9. OLA-2-B6 — Cierre

- [ ] Regresión completa.
- [ ] Migraciones `up/down/up` en test.
- [ ] Contratos actualizados.
- [ ] Documentación y decisiones.
- [ ] Reporte.

### Criterios de aceptación de la ola

- [ ] `ficha` con 4 tipos y subtipos íntegros.
- [ ] Servicio siempre ubicado (lugar/punto/área móvil).
- [ ] Renta como servicio del lugar.
- [ ] Varias tarifas por ficha.
- [ ] Contacto con herencia.
- [ ] Reseñas verificadas o semilla; nunca inventadas.
- [ ] Rutas derivadas con atribución.
- [ ] Duración observada alimentada por aportes.
- [ ] API/móvil/admin verdes.

---

## 10. Verificación

```powershell
corepack pnpm --filter api typecheck
corepack pnpm --filter api lint
corepack pnpm --filter api lint:arch
corepack pnpm --filter api test
corepack pnpm --filter api build

corepack pnpm --filter mobile typecheck
corepack pnpm --filter mobile lint
corepack pnpm --filter mobile test
corepack pnpm --filter mobile exec expo export

corepack pnpm --filter admin typecheck
corepack pnpm --filter admin test
corepack pnpm --filter admin build
```

---

## 11. Bloqueos y reglas de parada

Detenerse si:

- La migración de `poi` a `ficha` pierde FKs o UUIDs.
- Un servicio no se puede ubicar.
- Una reseña no tiene check-in ni semilla.
- Copiar una ruta modifica la original.
- Se necesita un dato real que no existe.
- Un archivo fuera de los permitidos es imprescindible.

No inventar negocios, guías, precios, horarios ni reseñas.

---

## 12. Reporte

Usar `README.md` §6 e incluir:

- Diagrama de tablas nuevas.
- Migraciones y orden.
- Evidencia de herencia de contacto.
- Evidencia de tarifas y renta.
- Evidencia de fork y atribución.
- Conteos de pruebas.
