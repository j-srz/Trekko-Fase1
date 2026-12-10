# Continuidad de Trekko — recomendación de ruta

**Fecha:** 2026-12-09
**Corte del repo:** `step/WEB-01` (`a29f2cb`), 19 commits adelante de `main`, árbol de trabajo sucio
**Insumos nuevos:** `01_trekko_schema.sql`, `02_catalogos.sql`, `03_ejemplos_mockups.sql`, `Trekko_Modelo_de_Datos_Fase1.md`
**Documento complementario:** [`MODELO-DATOS-FASE1-V2-ADAPTADO.md`](./MODELO-DATOS-FASE1-V2-ADAPTADO.md)

> **Actualización 2026-12-09:** el humano aprobó el prestador completo en F1, reseñas y aportes en F1, servicios/actividades/rentas, tarifas múltiples, contacto con herencia y Valhalla como motor de rutas. Ver `docs/planes/CORRECCIONES-MODELO-2026-12-09.md`; las olas de este documento se ajustan allí.

> Este documento **no implementa nada**. Propone cómo continuar y qué decisiones se necesitan antes de tocar la base de datos.

---

## 1. Resumen ejecutivo

1. Los cuatro archivos no son un ajuste: son un **modelo de datos nuevo para Fase 1** que además **amplía el alcance** del PDF (eventos, reseñas verificadas en Fase 1, favoritos y ruteo en coche con OSRM).
2. `01_trekko_schema.sql` es un esquema *greenfield*: hace `CREATE TABLE usuario`, `negocio`, `municipio`, `poi`, `ruta` e `itinerario` desde cero. **Ejecutarlo sobre `trekko_dev` o `trekko_test` falla o destruye** el modelo actual y con él auth, seeds, contratos, caché móvil y las 600+ pruebas.
3. La recomendación es **no hacer big-bang**. Adoptar primero lo que resuelve el problema más grave (datos falsos y sin contacto) con cambios aditivos, y después decidir si se adopta el supertipo `ficha`, los eventos y las reseñas.
4. **La Fase 1 se puede cerrar sin el modelo v2 completo.** Lo que no se puede es cerrarla con el catálogo actual: 509 POIs, 0 con WhatsApp/teléfono y 497 con reseñas inventadas.
5. El modelo v2 aporta cuatro ideas que conviene adoptar ya, sin esperar: `es_ejemplo`, `origen='semilla'`, `destino` separado de `municipio` y `media` como tabla. Las demás (`ficha`, eventos, reseñas, `traslado`) son olas posteriores y dependen de decisiones humanas.

---

## 2. Qué aportan los cuatro archivos

| Archivo | Qué contiene | Calidad | Riesgo principal |
|---|---|---|---|
| `01_trekko_schema.sql` | 30+ tablas, vistas y funciones: `ficha` como supertipo de `poi`/`evento`, horarios normalizados, media, reseñas, favoritos, traslados, configuración del generador | Alta: cubre los mockups y el ruteo; el propio documento dice que se probó en PostgreSQL 16 + PostGIS 3.4 | Recrea tablas existentes; no es incremental |
| `02_catalogos.sql` | Municipios INEGI, 5 destinos, 10 categorías raíz + 7 subcategorías, etiquetas, amenidades, criterios y `config_generador` | Buena: corrige la relación destino↔municipio | Cambia los slugs de categoría y duplica municipios si se corre sobre la BD actual |
| `03_ejemplos_mockups.sql` | 6 pantallas de San José de Gracia: plaza, presa, restaurante, Boca de Túnel, Feria del Maíz y tianguis | Buena como referencia visual | Inserta datos con `es_ejemplo = true`; no debe confundirse con levantamiento real |
| `Trekko_Modelo_de_Datos_Fase1.md` | Explica el porqué del supertipo, el ruteo con OSRM y los cambios de alcance | Alta: es el documento que hay que leer primero | Propone cambiar RF y cronograma; eso requiere aprobación humana |

### 2.1 Lo que el modelo resuelve bien

- **Honestidad del dato:** `ficha.es_ejemplo` y `resena.origen = 'semilla'` permiten mostrar algo en la demo sin mentir sobre su origen. Hoy el repo no tiene ese concepto.
- **Contacto directo:** `telefono`, `whatsapp`, `sitio_web` viven en la ficha. Hoy el seed deja `contacto = {}` y la app oculta los botones.
- **Destino vs municipio:** Pabellón de Hidalgo y Real de Asientos son destinos, no municipios. El modelo lo separa; el repo hoy usa el nombre del destino como `clave` de municipio. **Ojo:** el `02_catalogos.sql` asigna Pabellón de Hidalgo a `01006` (Pabellón de Arteaga), pero pertenece a **Rincón de Romos** (`01007`); hay que corregirlo al sembrar.
- **Horarios:** `poi_horario` + excepciones resuelven horario partido y cierre después de medianoche sin JSON opaco.
- **Ruteo:** `traslado` precalculado con OSRM mantiene el generador por debajo de 3 s y funciona sin conexión.
- **Reputación:** la fórmula ponderada del PDF §5.3 por fin tiene tablas y función (`recalcular_calificacion`).

### 2.2 Lo que el modelo **no** puede reemplazar del repo

- `usuario` real: `roles[]`, `modo_activo`, `estado`, `acepto_aviso_en`, `proveedor_auth`, `refresh_token`. El del modelo es un usuario de juguete de 7 columnas.
- `negocio` + `suscripcion` reales: el modelo mete `plan` en `negocio` y pierde vigencias, pasarela, webhook y evento de suscripción.
- Auth, sync idempotente (`sync_operacion`), seeds, contratos y el esquema local de WatermelonDB.

**Conclusión:** el modelo se adopta **por partes**, no se copia.

---

## 3. Choque con el estado actual (mapa de conflictos)

| Objeto del modelo | En el repo hoy | Conflicto | Decisión sugerida |
|---|---|---|---|
| `usuario` (7 columnas) | 17 columnas + `refresh_token` | Recrearía auth | **Descartar**; conservar el actual |
| `negocio.plan` | `negocio` + `suscripcion` + webhook | Pierde el ciclo Premium | **Descartar**; conservar el actual |
| `municipio.clave_inegi` | `municipio.clave` = slug del destino | No hay código INEGI | **Aditivo**: agregar `clave_inegi` y `estado` con backfill manual |
| `destino` | No existe; el municipio hace de destino | Pabellón/Asientos mal modelados y la clave INEGI del insumo está mal (`01006` en vez de `01007`) | **Adoptar** con claves INEGI verificadas |
| `categoria` jerárquica (10+7) | 6 categorías planas | Rompe filtros, seeds, caché y pruebas | **Adoptar con mapa** y período de compatibilidad |
| `ficha` + `poi` subtipo | `poi` plano | Rompe todas las consultas y DTOs | **Ola 2**, no ahora |
| `poi_horario` | `poi.horario` jsonb | Doble fuente de verdad | **Ola 1b** con migración y respaldo |
| `media` | `poi.fotos[]` | Sin FK ni metadatos | **Ola 1b** |
| `evento` | No existe | Nuevo alcance | **Ola 2**; requiere aprobación |
| `resena` en Fase 1 | Fase 2 en el PDF (RF-15) | Cambio de alcance | **Decisión humana** |
| `favorito` | No existe | Nuevo alcance | **Ola 2** |
| `ruta_poi` | `ruta_poi` | Renombre a `ruta_parada` | **Ola 2** o no hacerlo |
| `itinerario` normalizado | `parametros` jsonb | Cambia contrato E-12/E-13 | **Ola 3**, aditivo primero |
| `traslado` + OSRM | Haversine en `itinerario-core` | Nueva infraestructura | **Ola 3**; decisión OSRM vs Google |
| Vistas y funciones SQL | Lógica en TypeScript | Duplicaría reglas | **Un solo dueño**: TS para generación; SQL solo para geo |

---

## 4. Rutas posibles

| Opción | Qué implica | Duración estimada | Riesgo |
|---|---|---|---|
| **A. Cerrar Fase 1 sin modelo v2** | Solo arreglar datos (contacto, `es_ejemplo`, reseñas en 0), entrega y QA | 3–4 semanas | Bajo; no adopta eventos ni ruteo fino |
| **B. Adoptar el modelo v2 completo antes de cerrar** | Reescribir DB, contratos, API, móvil, admin, seeds y pruebas | 7–9 semanas | Alto; retrasa H2/H3 y rompe lo aprobado |
| **C. Cerrar Fase 1 con la Ola 1 y adoptar el modelo por olas (recomendada)** | Verdad y contacto ya; `ficha`/eventos/reseñas después de una decisión explícita | 4 semanas a H2 + olas posteriores | Medio y controlado |

**Recomendación: opción C.** Entrega valor inmediato, no tira trabajo aprobado y deja el modelo v2 como evolución planificada, no como requisito sorpresa.

---

## 5. Ruta recomendada por olas

### Ola 0 — Cerrar la entrega (3–5 días)

Objetivo: que el estado real esté en `main` y sea reproducible.

- Commitear GEN-01 en su rama (hoy está suelto en `step/WEB-01`).
- Fusionar UI-01, UI-02, GEN-01, SEC-01 y WEB-01 parcial a `main` con revisión.
- Crear remoto, subir y ejecutar CI por primera vez (api, móvil, admin, docker).
- Generar build `preview` en EAS y actualizar `AGENTS.md`.
- Respaldar `trekko_dev` antes de cualquier migración.

**Salida:** `main` = estado real; CI verde; APK instalable; `AGENTS.md` vigente.

### Ola 1 — Verdad y contacto (7–10 días)

Objetivo: que la app no mienta y que la propuesta de valor se pueda demostrar. **No requiere `ficha`.**

Base de datos (aditivo, reversible):

- `municipio`: agregar `clave_inegi` y `estado`; backfill de las 5 filas.
- `destino` (nueva) + `poi.destino_id` nullable; backfill.
- `poi`: agregar `es_ejemplo`, `telefono`, `whatsapp`, `punto_ruteo`, `tipo_acceso`, `minutos_extra_acceso`.
- `media` (nueva) con `poi_id` temporal; migrar `fotos[]`.
- `poi_horario` + `poi_horario_excepcion`; migrar el JSON y mantener `poi.horario` como respaldo de lectura durante una versión.
- **Reset de honestidad:** `num_resenas = 0`, `calificacion_promedio = NULL`, `puntuacion_visible = NULL` en todo lo generado; `es_ejemplo = true` para las 500 filas sintéticas.

Datos:

- 30–50 POIs reales de San José de Gracia y Calvillo con teléfono/WhatsApp, foto real y `es_ejemplo = false`.
- Sustituir `picsum.photos` por fotos reales o por “sin foto”.
- Completar `destino` y `clave_inegi`.

Producto:

- Badge “Datos de ejemplo” cuando `esEjemplo = true`.
- La tarjeta ya oculta la calificación si `puntuacionVisible` es `null`: el reset arregla la contradicción “4.5” + “Sin reseñas” sin cambiar UI.
- Los botones de WhatsApp/Llamar aparecen en cuanto haya contacto.

**Salida:** 0 reseñas falsas; 100 % de filas marcadas como ejemplo o verificadas; ≥ 30 POIs contactables; pruebas verdes.

### Ola 2 — `ficha`, eventos, reseñas y favoritos (10–15 días) — **solo si se aprueba**

Esta ola cambia el alcance del PDF. Antes de empezar hay que aprobar:

- Eventos como contenido de Fase 1.
- Reseñas verificadas en Fase 1 (con `check_in` y semilla marcada).
- Favoritos.
- Renombre `ruta_poi` → `ruta_parada`.

Si se aprueba: introducir `ficha` con `poi` subtipo, migrar `media` y calificaciones, adaptar contratos y esquema local, y usar el `03_ejemplos_mockups.sql` como semilla de demostración (no como dato real).

**Salida:** ficha de evento y POI con galería, horarios, amenidades, reseñas y “guardar”, marcadas como ejemplo cuando corresponda.

### Ola 3 — Ruteo real y snapshot de itinerario (7–10 días)

- Decidir OSRM autoalojado vs Google Routes.
- `config_generador` y `traslado` con worker por lotes y vista de faltantes.
- `itinerario_parada` con `traslado_m`, `traslado_min`, `traslado_polyline`.
- Respaldo por línea recta × 1.35 mientras no haya matriz.
- El generador sigue leyendo datos locales: no llama a OSRM en la petición del usuario.

**Salida:** costo y duración por carretera, itinerario dibujable sin conexión, p95 < 3 s.

### Ola 4 — Convergencia (5–7 días)

- Contratos v2, WatermelonDB v3, `/sync` delta de fichas, panel admin y pruebas.
- Migración de datos existentes y limpieza de columnas legadas.

---

## 6. Decisiones que necesito del humano

| # | Decisión | Opciones | Recomendación |
|---|---|---|---|
| D1 | ¿Eventos en Fase 1? | Sí / No | **No** para cerrar F1; sí en Ola 2 |
| D2 | ¿Reseñas verificadas en Fase 1? | Sí / No | **No** ahora; resetear a 0 y activarlas en Ola 2 |
| D3 | ¿Favoritos en Fase 1? | Sí / No | Ola 2 |
| D4 | ¿Se adopta `ficha` supertipo? | Ahora / Después | **Después**, cuando D1/D2 estén aprobadas |
| D5 | Motor de rutas | OSRM / Google | **OSRM** por costo y offline; Google como respaldo |
| D6 | ¿Renombrar `ruta_poi` y `itinerario.parametros`? | Sí / No | Sí, pero en Ola 2/3 con migración |
| D7 | ¿Cambiar slugs de categoría? | Sí / No | Sí, con tabla de equivalencias y una versión de compatibilidad |
| D8 | ¿Mantener `usuario`/`negocio` actuales? | Sí / No | **Sí**; el modelo propuesto los simplifica de más |
| D9 | Fotos | Almacén propio / URLs | URLs reales primero; almacén en Ola 2 |

---

## 7. Riesgos y mitigaciones

| Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|
| Ejecutar el SQL nuevo sobre la BD actual | Media | Crítico | Prohibido; solo migraciones incrementales |
| Perder trabajo sin commit | Media | Alto | Ola 0 primero |
| Cambiar slugs rompe filtros y caché | Alta | Medio | Tabla de equivalencias + doble slug temporal |
| Dos fuentes de horario (JSON y tabla) | Alta | Medio | Una sola lectura durante la transición y prueba de paridad |
| Duplicar lógica SQL/TS | Alta | Medio | TS dueño del generador; SQL solo geo |
| Adoptar eventos/reseñas sin aprobar | Media | Alto | Gate humano antes de Ola 2 |
| Retrasar H2 por el modelo v2 | Alta | Alto | Ola 1 y cierre primero; v2 después |

---

## 8. Primeros pasos concretos (48 h)

1. `git stash` o commit de GEN-01 en su rama; verificar que las pruebas siguen verdes.
2. Crear remoto y correr CI.
3. Aprobar o rechazar D1–D9 con una frase cada una.
4. Respaldar `trekko_dev` (`pg_dump`).
5. Abrir el paso de la Ola 1 con la lista de archivos permitidos del documento complementario.
6. Cargar los primeros 10 POIs reales con contacto para validar el flujo completo.

---

## 9. Criterio de éxito

La Fase 1 se puede declarar cerrada cuando:

- No hay ninguna calificación o reseña sin origen declarado.
- Al menos 30 POIs tienen contacto directo y foto real.
- `main` contiene todo el trabajo y la CI está verde.
- Existe un build instalable y QA-01 H2 está aprobado.
- El modelo v2 tiene un paso aprobado, con olas y presupuesto, sin haber roto lo anterior.

---

## 10. Anexo: evidencia del estado actual

- `docs/PROGRESO.md` — pasos aprobados y pendientes.
- `docs/DECISIONES.md` — CAT-01…05, UI-01, SEC-01, WEB-01.
- Consulta a `trekko_dev` (2026-12-09): 509 POIs, 0 con contacto, 497 con reseñas, 0 verificados en campo, 509 con fotos Picsum, 0 negocios, 0 suscripciones.
- Verificación: API typecheck/lint/arch/test, móvil typecheck/lint/test y admin typecheck/test/build en verde.
