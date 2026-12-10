# GEN-01 — Generador de itinerarios con límites y preferencias reales

**Fase:** 1 · **Depende de:** BACK-04, FRONT-06, UI-02 · **Contrato:** E-10 y E-12 · **Autorización:** usuario, 2026-12-07

## 1. Objetivo

Conservar la interfaz del asistente y hacer efectivos sus campos de ambiente y transporte; asegurar que el generador compartido respete el presupuesto como tope y la duración como máximo total entre jornadas. Enriquecer el delta E-10 con horario y duración para que la generación offline disponga de los mismos datos que la online.

## 2. Reglas

- El presupuesto máximo incluye visitas, traslados y hospedaje. El resultado nunca puede superarlo; se omiten o sustituyen paradas y se explica el ajuste.
- `duracionHoras` es el máximo total de actividades y traslados entre todos los días, no un máximo por día.
- Al permitir dos días, se intenta repartir en partes iguales (diferencia máxima de un minuto entre límites diarios). Solo se divide si puede conservar al menos tantas paradas como la alternativa de un día; de otro modo se conserva el itinerario viable de un día.
- Las distancias siguen calculándose con las coordenadas del POI (haversine × factor de ruta existente). Los tiempos y costos de traslado son estimaciones, no navegación ni disponibilidad de rutas de transporte.
- Estimaciones iniciales: auto usa la configuración actual del API; transporte público usa 20 km/h y $12 MXN por tramo; a pie usa 4.5 km/h y costo $0.
- No existe atributo estructurado de ambiente. La clasificación es orientativa por categoría: `aventura` se clasifica al aire libre; `restaurante`, `hospedaje` y `artesania` bajo techo; `atractivo`, `guia` y categorías desconocidas son ambiguas y se admiten para cualquiera de las dos preferencias. `combinado` no filtra.
- El formulario deja de mostrar el control deshabilitado de ritmo y activa ambiente y medio de transporte. Ambos se envían a E-12 y se guardan en los parámetros de la propuesta.
- E-10 agrega horario y duración opcionales por compatibilidad. El móvil hace un pull completo único tras instalar esta versión y luego conserva el delta incremental. No se agrega migración: `horario_json` y `duracion_visita_min` ya existen.
- `Guardar` no se modifica: el itinerario ya se guarda localmente, se sincroniza y aparece en «Mis itinerarios».

## 3. Archivos permitidos

- `docs/specs/FRONT/GEN-01_Generador_Itinerarios.md`
- `docs/specs/BACK/BACK-04_Modulo_Rutas_e_Itinerarios.md`
- `docs/specs/FRONT/FRONT-06_Itinerarios_y_Modo_Offline.md`
- `docs/specs/FRONT/UI-02_Directorio_Incremental_y_Portada_POI.md`
- `docs/specs/CONTRATO_API_REST.md`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`
- `packages/contracts/src/tipos/itinerarios.ts`, `packages/contracts/src/tipos/pois.ts`
- `packages/itinerario-core/src/generar-itinerario.ts`, `packages/itinerario-core/src/tipos.ts`, `packages/itinerario-core/__tests__/generar-itinerario.spec.ts`
- `packages/itinerario-core/__fixtures__/itinerario-servidor.json`
- `apps/api/src/modules/rutas/dto/generar-itinerario.dto.ts`, `apps/api/src/modules/rutas/dto/guardar-itinerario.dto.ts`, `apps/api/src/modules/rutas/services/itinerario-generator.service.ts`, `apps/api/test/rutas.e2e-spec.ts`
- `apps/api/src/modules/catalogo/repositories/poi.repository.ts`, `apps/api/src/modules/catalogo/services/catalogo.service.ts`, `apps/api/src/modules/catalogo/dto/poi-resumen.dto.ts`, `apps/api/test/catalogo.e2e-spec.ts`
- `apps/mobile/src/core/db/repositorios/poi-local.repo.ts`, `apps/mobile/src/core/db/repositorios/__tests__/poi-local.repo.test.ts`
- `apps/mobile/src/core/sync/sync.service.ts`, `apps/mobile/src/core/sync/__tests__/sync.pull.test.ts`
- `apps/mobile/src/core/i18n/es.ts`
- `apps/mobile/src/features/itinerarios/types.ts`, `apps/mobile/src/features/itinerarios/validacion.ts`, `apps/mobile/src/features/itinerarios/components/FormularioItinerario.tsx`, `apps/mobile/src/features/itinerarios/components/__tests__/FormularioItinerario.test.tsx`, `apps/mobile/src/features/itinerarios/components/ResultadoItinerario.tsx`, `apps/mobile/src/features/itinerarios/components/__tests__/ResultadoItinerario.test.tsx`, `apps/mobile/src/features/itinerarios/services/generador-local.service.ts`, `apps/mobile/src/features/itinerarios/services/__tests__/generador-local.test.ts`

## 4. Aceptación

- Pruebas demuestran presupuesto estricto incluyendo traslados/hospedaje y duración total acotada.
- Si se generan dos días, sus límites quedan equilibrados y la suma de las duraciones no excede el valor ingresado.
- Los modos alteran el cálculo de tiempos/costos a partir de coordenadas y ambiente filtra usando solo la clasificación documentada.
- La UI muestra una aclaración de que los traslados son estimados por coordenadas.
- E-10 entrega y cachea horario/duración; el primer pull de esta versión backfillea POIs completos y los siguientes usan el cursor incremental.
- El guardado/sync de itinerarios y la navegación visual existente permanecen sin cambios.
- Pasan typecheck, lint y pruebas dirigidas de núcleo, API y móvil.

## 5. Verificación manual pendiente

La estimación de transporte público no representa una ruta real ni confirma que haya servicio disponible. Debe revisarse con datos de rutas/transporte antes de presentarse como navegación o costo definitivo.
