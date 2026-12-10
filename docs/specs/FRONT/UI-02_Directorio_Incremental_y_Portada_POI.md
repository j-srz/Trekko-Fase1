# UI-02 — Carga incremental del Directorio y portada de POI

**Fase:** 1 · **Depende de:** UI-01, FRONT-02, BACK-03 · **Spec origen:** FRONT-04 §2, §4–§5 y CONTRATO_API_REST §4.2

## 1. Objetivo

Conservar la interfaz actual y mostrar los POIs del Directorio en lotes al desplazarse. Hacer que la portada disponible en `poi.fotos` llegue en los resúmenes E-08/E-10 y se guarde en la caché móvil para que las tarjetas no dependan de haber abierto antes la ficha.

## 2. Alcance y reglas de datos

- El Directorio continúa leyendo la caché local, funcionando offline y aplicando todos los filtros y el orden actual antes de paginar la lista visible.
- Mostrar 20 filas inicialmente y agregar 20 al llegar al final. Un cambio de filtro reinicia la lista visible al primer lote. El conteo representa todos los resultados filtrados, no solo los visibles.
- Mantener `FlatList`, su configuración de virtualización, la UI, `testID`s, estados vacíos, refresh y navegación actuales.
- La paginación de pantalla no cambia el conjunto sincronizado ni la paginación REST existente. Cada página REST se aplica a la caché en una sola escritura por lote para evitar una transacción por POI.
- `imagenUrl` es la primera entrada real de `poi.fotos`; `null` representa que no hay portada. No crear fotos ni modificar seeds. E-08, E-10 y E-09 mantienen el dato opcional/null para compatibilidad.
- Al sincronizar un resumen con portada, la caché la coloca primero en el `fotos_json` ya existente y conserva las demás fotos cacheadas sin duplicar la portada. Un resumen antiguo que omita `imagenUrl` no borra fotos locales; un valor explícito `null` deja la lista sin portada.
- No se añade ni modifica esquema SQL o WatermelonDB: ambos ya almacenan `fotos`/`fotos_json`.
- Los campos faltantes del detalle de ruta y cualquier cambio de contrato para rutas quedan fuera de este paso.

## 3. Archivos permitidos

- `docs/specs/FRONT/UI-02_Directorio_Incremental_y_Portada_POI.md`
- `docs/specs/CONTRATO_API_REST.md`
- `packages/contracts/src/tipos/pois.ts`
- `apps/api/src/modules/catalogo/repositories/poi.repository.ts`
- `apps/api/src/modules/catalogo/services/catalogo.service.ts`
- `apps/api/src/modules/catalogo/dto/poi-resumen.dto.ts`
- `apps/api/test/catalogo.e2e-spec.ts`
- `apps/mobile/app/(tabs)/directorio.tsx`
- `apps/mobile/src/features/catalogo/types.ts`
- `apps/mobile/src/core/db/repositorios/poi-local.repo.ts`
- `apps/mobile/src/core/db/repositorios/__tests__/poi-local.repo.test.ts`
- `apps/mobile/src/core/sync/sync.service.ts`
- `apps/mobile/src/core/sync/__tests__/sync.pull.test.ts`
- `apps/mobile/test/helpers/fakes-sync.ts`
- `apps/mobile/src/features/inicio/__tests__/directorio.test.tsx`
- `docs/DECISIONES.md`
- `docs/PROGRESO.md`
- `MODIFICACIONES.md`

## 4. Tareas

1. Añadir `imagenUrl?: string | null` a `PoiResumen` (heredado por `PoiDelta`) y documentar su forma en el contrato REST.
2. Proyectar `p.fotos[1]` desde el repository y devolverlo como `imagenUrl` en los resúmenes de E-08/E-10 y el resumen embebido en E-09. Documentar el campo en Swagger.
3. Persistir la portada recibida en `fotos_json` sin borrar fotos de detalle cuando el campo no viene; mantener el fallback `SinFoto` existente.
4. Paginar los POIs ya filtrados en la lista del Directorio: 20 iniciales, lotes de 20 en `onEndReached`, filtros con reinicio y conteo total correcto.
5. Agregar pruebas API para portada presente/ausente y pruebas móviles de persistencia de portada, paginación, reinicio por filtro y conteo.
6. Aplicar cada página E-10 completa con una transacción WatermelonDB (`database.write` + `database.batch`), incluyendo POIs activos e inactivos; conservar el orden, cursor y paginación existentes.
7. Registrar la decisión, actualizar el avance y agregar el reporte a `MODIFICACIONES.md`.

## 5. Criterios de aceptación

- E-08, E-10 y E-09 incluyen `imagenUrl` con la primera foto almacenada o `null`; el resto de sus campos permanece compatible.
- Una foto recibida por resumen queda disponible en `PoiVista.fotos[0]`; si no hay foto, la UI conserva su fallback actual.
- El Directorio muestra inicialmente hasta 20 resultados y agrega hasta 20 por cada fin de lista, sin duplicados ni pérdida de resultados.
- Cambiar filtros vuelve al primer lote; el conteo sigue reflejando todos los resultados coincidentes.
- Cada página de deltas se aplica con una sola escritura local, no una escritura por POI; altas, cambios y bajas de la página quedan agrupados.
- Los datos previamente sincronizados siguen visibles sin conexión y no cambia el formato visual de la pantalla.
- Pasan typecheck, lint y las pruebas dirigidas de API y móvil.

## 6. Fuera de alcance

- Añadir campos al modelo de ruta, migraciones de base de datos, fotos nuevas, cambios de seeds, endpoints o parámetros nuevos de listado.
- Cambiar filtros, orden, diseño, textos, navegación, contrato o comportamiento offline.
- Afirmar una mejora cuantificada de frames sin validación en dispositivo.

## 7. Ajuste autorizado durante la validación

El humano aprobó agrupar la persistencia del sync por página para conservar el modo offline-first sin ejecutar cientos de transacciones individuales. Este ajuste no cambia las respuestas REST, la paginación del servidor ni el cursor delta.

## 8. Ajuste autorizado GEN-01 (2026-12-07)

E-10 extiende cada delta con horario y duración opcionales para habilitar la generación offline sin abrir individualmente cada ficha. La caché actualiza esos campos solo cuando vienen en la respuesta, preservando los detalles locales ante respuestas de servidores anteriores. El móvil ejecuta un pull completo de respaldo una sola vez por versión de caché y luego vuelve a usar `pois_actualizado_desde`; no hay cambios de esquema ni de la lista del Directorio.
