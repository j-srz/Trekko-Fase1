# CAMBIOS_DISENO.md — Relevo para DeepSeek (UI-01, diseño Figma Fase 1)

**Estado:** diseño aplicado por bloques en `feat/ui-redesign` (commits `614260c` a `0c976b6`). Validado con `typecheck`, `lint`, 65 suites / 324 pruebas y `expo export` Android. Falta la revisión visual en device. Los marcadores pendientes son `// TODO: Conectar con DeepSeek - …` (16 en código de producción). Contexto y decisiones: `docs/DECISIONES.md` (UI-01-01…19) y `docs/DESIGN.md` (nota de UI-01).

Las 17 imágenes de Figma (`Downloads/Trekko-Fase1-Android`) se aplicaron con datos reales. Donde el mockup mostraba datos ficticios (★4.5 fija, «/grupo», «/noche», `@usuario`, fotos de lugares), no se copiaron.

---

**Archivos modificados y creados:**

Cada ruta indica la imagen de Figma aplicada. Todas las rutas son relativas a `apps/mobile/`.

| Archivo | Acción | Imagen de Figma aplicada |
|---|---|---|
| `app/(tabs)/_layout.tsx` | modificado | Barra de navegación: Inicio · Directorio · Itinerario en píldora y Cuenta circular (todas las pantallas) |
| `app/(tabs)/inicio.tsx` | modificado | `01 - Inicio.png` |
| `app/(tabs)/directorio.tsx` | **nuevo** | `02 - Directorio.png` |
| `app/(tabs)/itinerario.tsx` | **movido** desde `app/itinerario/index.tsx` y reescrito | `02 · Itinerario — Estado vacío.png`, `02 · Itinerario — Guardado.png` |
| `app/(tabs)/perfil.tsx` | modificado | `02 - Cuenta.png` (pestaña «Cuenta») |
| `app/(tabs)/grupos.tsx` | **eliminado** | (placeholder de Fase 2; no está en el diseño) |
| `app/mapa.tsx` | **movido** desde `app/(tabs)/mapa.tsx`; cabecera con «volver» añadida; lógica sin cambios | (no hay pantalla de mapa en Figma; se abre desde Inicio y Directorio) |
| `app/poi/[id].tsx` | modificado | `02 - Detalle POI.png` |
| `app/ruta/[id].tsx` | modificado | `02 - Detalle Ruta.png` |
| `app/itinerario/nuevo.tsx` | modificado | `02 · Itinerario — Paso 1_ Viaje`, `Paso 2_ Intereses`, `Paso 3_ Logística`, `Paso 4_ Resumen`, `Revisión del recorrido` |
| `app/itinerario/[id].tsx` | modificado | `02 · Itinerario — Detalle guardado.png` |
| `app/itinerario/editar/[id].tsx` | **nuevo** | `02 · Edición 01 — Editar paradas`, `Edición 02 — Confirmar eliminación`, `Edición 03 — Horario libre`, `Edición 04 — Sugerencias del generador`, `Edición 05 — Revisar cambios` |
| `src/features/inicio/components/RutasDestacadas.tsx` | sin cambios (se usa tal cual en Inicio) | — |
| `src/features/catalogo/components/PoiFila.tsx` | **nuevo** | Fila de `02 - Directorio.png` |
| `src/features/catalogo/components/PoiTarjeta.tsx` | sin cambios (se usa en los carruseles de Inicio) | `01 - Inicio.png` |
| `src/features/itinerarios/components/FormularioItinerario.tsx` | modificado (ahora es el asistente de 4 pasos) | `Paso 1_ Viaje` a `Paso 4_ Resumen` |
| `src/features/itinerarios/components/ResultadoItinerario.tsx` | modificado | `Revisión del recorrido.png`, `Detalle guardado.png` |
| `src/features/itinerarios/components/EditorItinerario.tsx` | **nuevo** | Edición 01–05 |
| `src/shared/ui/cabecera.tsx` | **nuevo** | Cabecera con volver circular de todas las pantallas de flujo |
| `src/shared/ui/insignia.tsx` | **nuevo** | Píldoras «Naturaleza», «4 paradas», «Día 1», contadores |
| `src/shared/ui/progreso-pasos.tsx` | **nuevo** | Barra «PASO n DE 4» del asistente |
| `src/shared/ui/index.ts` | modificado | Exporta los tres componentes nuevos |
| `src/core/i18n/es.ts` | modificado | Cadenas nuevas (pestañas, directorio, asistente, edición, cuenta, ruta) |
| `src/features/catalogo/types.ts` | modificado | `ICONOS` (ubicación, mapa, siguiente), `TONO_SIN_FOTO`, `TONO_SIN_FOTO_VERDE`, `TESTID.fichaGuardar` |
| `src/features/itinerarios/types.ts` | modificado | `PASO`, `TOTAL_PASOS`, `CAMPOS_POR_PASO`, `ICONOS.lista/editar`, `TESTID` nuevos |
| `eslint.config.mjs` | modificado | Nombres de pestaña permitidos (`directorio`, `itinerario`) |
| `test/pantallas.test.tsx`, `src/core/i18n/__tests__/es.test.ts`, `src/features/mapa/__tests__/mapa.test.tsx` | modificados | Nuevo orden de pestañas y nueva ruta del mapa |
| `src/features/inicio/__tests__/inicio.test.tsx` | reescrito | Inicio con carruseles |
| `src/features/inicio/__tests__/directorio.test.tsx` | **nuevo** | Lista del Directorio (antes en `inicio.test.tsx`) |
| `src/features/itinerarios/components/__tests__/FormularioItinerario.test.tsx` | reescrito | Pasos del asistente |
| `src/features/catalogo/components/__tests__/PoiFila.test.tsx` | **nuevo** | Fila del directorio |
| `src/shared/ui/__tests__/cabecera-insignia-pasos.test.tsx` | **nuevo** | Cabecera, insignia y progreso |

**Lo que no se tocó (importante):** `packages/*`, `core/db`, `core/sync`, `core/api`, `core/auth`, servicios, repositorios, hooks de datos (`useInicio`, `useItinerarios`, `useRutas`, `usePoi`, `useGenerarItinerario`, `useGuardarItinerario`), `itinerario-core`, y los `testID` existentes.

---

**Lo que se agregó:**

- **Navegación:** pestaña **Directorio** (lista completa), pestaña **Itinerario** (estado vacío + tarjetas), pestaña **Cuenta** (menú). El **Mapa** sale de la barra y se abre con «Ver en el mapa» desde Inicio y Directorio.
- **Inicio:** buscador, chips de categoría (`Todos` + categorías reales), carrusel **«Lugares para descubrir»** con «Ver todos», bloque **Trekko Originals** (`RutasDestacadas`), carrusel **«Dónde hospedarte»** (solo si hay hospedajes).
- **Directorio:** subtítulo, conteo «N opciones para explorar», filas con miniatura de categoría, nombre, costo, estado abierto y puntuación real (`PoiFila`).
- **Ficha de POI:** insignia de categoría con icono, dirección bajo el título, tarjeta «Ubicación en el mapa» (lleva a «Cómo llegar»), barra inferior con **Guardar** (deshabilitado) y WhatsApp/Llamar.
- **Detalle de ruta:** insignia de tipo (Trekko Originals / Ruta comunitaria), placeholder de foto, bloque de estadísticas (destinos, duración, costo), tarjeta «Mapa de la ruta» en espera, barra con **Usar esta ruta** (fecha conservada), **Guardar** e **Iniciar ruta** deshabilitados.
- **Itinerario (lista):** estado vacío con «Ningún itinerario aún» y «Crear mi primer itinerario»; contador de itinerarios; tarjetas con fecha de creación, paradas y «Ver mi itinerario»; «+ Agregar itinerario».
- **Asistente de 4 pasos:** progreso «PASO n DE 4» con nombres de paso; paso 1 Viaje, paso 2 Intereses (con entorno deshabilitado), paso 3 Logística (con movilidad deshabilitada, presupuesto, hospedaje y dividir días), paso 4 Resumen con «Editar» por sección y «Generar itinerario».
- **Revisión:** estadísticas de días y destinos además de costo y duración; «Guardar mi itinerario» con nota «Se guardará en tu sección de Itinerario».
- **Detalle guardado:** cabecera con volver, insignia «N paradas», estado de sincronización, **Editar paradas** y eliminar.
- **Edición de paradas (5 pantallas):** lista con «Quitar», confirmación, horario libre, sugerencias de ejemplo y revisión; «Guardar cambios» deshabilitado.
- **Cuenta:** avatar con iniciales del nombre real, **Editar perfil** (deshabilitado), menú **Guardados / Ayuda / Cuenta e información / Acerca de la app** (deshabilitados) y **Cerrar sesión** (funcional).

---

**Lo que se rompió o desconectó temporalmente:**

1. **Pestañas:** `PESTANAS` ahora es Inicio · Directorio · Itinerario · Perfil (antes Inicio · Grupos · Mapa · Perfil). Las pruebas de FRONT-01 se actualizaron por la decisión UI-01-02.
2. **Mapa:** ya no es pestaña. Se abre con `router.push('/mapa')`. El componente y su lógica no cambiaron.
3. **Botón «Volver» de la pestaña Itinerario:** se eliminó (la pestaña es raíz).
4. **«Cómo llegar»:** ya no es un botón; es la tarjeta de ubicación (misma acción `abrirMapa`, mismo `testID` `poi-ficha-como-llegar`).
5. **Botones de contacto del POI:** se movieron a la barra inferior (mismo componente `BotonesContacto`).
6. **Asistente:** el botón «Generar» ya no está en el primer paso. Si un campo de un paso anterior tiene error, se muestra en el paso 4 bajo su sección; no se salta automáticamente al paso con error.
7. **Datos de la revisión:** «Tu itinerario» pasó a «Revisa tu itinerario» (cadena) y «Guardar itinerario» a «Guardar mi itinerario».
8. **Cadenas eliminadas:** `cadenas.grupos`, `cadenas.perfil.mensaje`, `pestanas.grupos`, `pestanas.mapa` (solo `mapa` queda para el título de `app/mapa.tsx`).
9. **Edición de paradas:** los cambios son de sesión de la pantalla. Salir sin guardar los descarta, y no hay forma de persistirlos.
10. **Banner «Itinerario guardado»** de la lista no se muestra (UI-01-17).
11. **Acciones sin función en Fase 1, deshabilitadas (no rotas):** Guardar POI, Guardar ruta, Iniciar ruta, Mapa de la ruta, Editar perfil, Guardados, Ayuda, Cuenta e información, Acerca de la app, Ritmo, Entorno, Medio de transporte y Guardar/Guardar cambios en la edición.
12. **Presupuesto:** se mantiene el campo numérico en MXN (dato real). El mockup mostraba «Económico / Moderado / Flexible», que no existe en el contrato.

---

**Nuevos datos / Backend necesario:**

Ordenado por prioridad para que los elementos del diseño funcionen con datos reales.

1. **Editar un itinerario guardado (Edición 01–05).** Hace falta un endpoint `PATCH /itinerarios/:id` (o un reemplazo de paradas) que valide la propuesta, y el generador de **sugerencias para un horario libre** (una parada, no el itinerario completo) en `packages/itinerario-core`. Hoy E-14 solo tiene `GET`, `POST` y `DELETE`. Mientras tanto la pantalla es maqueta.
2. **Preferencias del asistente (E-12 e `itinerario-core`):** campos `ritmo` (equilibrado, etc.), `entorno` (combinado / al aire libre / bajo techo) y `medioTransporte` (auto / transporte público / a pie). Hoy el generador no los recibe. Si se añaden, cambiar `ValoresFormulario` y el paso 1/2/3 de `FormularioItinerario` (marcados con TODO).
3. **Coordenadas por parada en `GET /rutas/:id` (E-15)** para el mapa de la ruta. Y, para el mapa de la ficha de POI, o un snapshot estático o tiles.
4. **Día y hora por parada en `RutaParada`** para mostrar «Día 1 · 09:00» en el detalle de ruta. Hoy solo hay `orden` y `duracionVisitaMin`. Con eso se podría calcular «N días» (hoy no se muestra).
5. **Autor del lugar (E-09/E-10)** para «Agregado por» en la ficha. El contrato no expone el autor del POI (no se muestra).
6. **Guardar lugares («Guardados»)**: endpoint y tabla para favoritos de POI y de rutas. Fase 2 (ver FRONT-08).
7. **Viaje activo («Iniciar ruta»)**: FRONT-10 (Fase 2).
8. **Perfil:** el nombre se edita con `PATCH /perfil` (ya existe en el contrato); el `@usuario` del mockup no existe en el modelo (no se muestra).
9. **Contenido de Ayuda / Cuenta e información / Acerca de la app**: pantallas y textos legales (el aviso de privacidad sigue en borrador).
10. **Puntuación:** ya se usa `puntuacionVisible` y `numResenas` reales. Nada que hacer.

---

**Pendientes por archivo:**

Lista de verificación rápida para DeepSeek. Cada punto es un `TODO: Conectar con DeepSeek` o una decisión abierta.

- [ ] **`app/(tabs)/_layout.tsx`:** revisar que la barra se vea bien con las 4 pestañas en device (ancho de etiquetas «Directorio» e «Itinerario»). Confirmar con el humano el orden final de pestañas (UI-01-02).
- [ ] **`app/(tabs)/inicio.tsx`:** revisar el tamaño de los carruseles y que «Ver todos» lleve a `/directorio`. Conectar, si se quiere, un botón de búsqueda que lleve a Directorio con el texto.
- [ ] **`app/(tabs)/directorio.tsx`:** revisar que los filtros (`FiltrosPoi`) estén visibles o plegados como en el diseño; hoy se conservan tal cual.
- [ ] **`app/(tabs)/itinerario.tsx`:** TODO de banner «Itinerario guardado» (UI-01-17): pasar un parámetro desde `app/itinerario/nuevo.tsx`. Revisar el texto del botón «Crear mi primer itinerario» en device.
- [ ] **`app/(tabs)/perfil.tsx`:** 5 TODO: Editar perfil (`PATCH /perfil`), Guardados, Ayuda, Cuenta e información, Acerca de la app. Hoy todos deshabilitados.
- [ ] **`app/mapa.tsx`:** se añadió una cabecera con «volver» (antes la pantalla era pestaña y no lo necesitaba). La lógica del mapa no cambió. Revisar que «Ver en el mapa» de Inicio y Directorio lleve aquí y que el botón volver regrese a la pestaña de origen.
- [ ] **`app/poi/[id].tsx`:** 3 TODO: «Agregado por» (contrato), mapa estático de la ficha, Guardar POI. Revisar la barra inferior con textos largos (WhatsApp / Llamar) en pantallas pequeñas.
- [ ] **`app/ruta/[id].tsx`:** 3 TODO: mapa real de la ruta (coordenadas en E-15), Guardar ruta, Iniciar ruta (FRONT-10). Revisar el campo de fecha (conservado) y que la barra no tape el último campo.
- [ ] **`app/itinerario/nuevo.tsx`:** revisar el paso «Revisión» (`ProgresoPasos` con 2 pasos) y que el botón «atrás» en revisión llame a `generar.editar`.
- [ ] **`src/features/itinerarios/components/FormularioItinerario.tsx`:** 3 TODO: ritmo, entorno y medio de transporte. Cuando haya contrato, pasar los valores a `ValoresFormulario` y a `generar`.
- [ ] **`src/features/itinerarios/components/ResultadoItinerario.tsx`:** revisar la forma de la barra de estadísticas (4 bloques) en pantallas estrechas; el botón «Editar parámetros» sigue en la revisión.
- [ ] **`app/itinerario/[id].tsx`:** revisar que «Editar paradas» abra `app/itinerario/editar/[id].tsx` con el itinerario correcto; eliminar sigue pidiendo confirmación.
- [ ] **`app/itinerario/editar/[id].tsx`** y **`src/features/itinerarios/components/EditorItinerario.tsx`:** 2 TODO (sugerencias reales y «Guardar cambios» con endpoint). Las sugerencias son ejemplos del mockup. Revisar si «Quitar» debe verse rojo como en Figma (hoy es un botón secundario, porque `Boton` no tiene variante de peligro).
- [ ] **Tokens y componentes:** `shared/ui/insignia.tsx`, `progreso-pasos.tsx` y `cabecera.tsx` usan `tipografia.etiqueta` (versalitas). Revisar contraste de «Ruta comunitaria» y de los estados deshabilitados (opacidad 0.5).
- [ ] **Accesibilidad:** las acciones deshabilitadas se anuncian con `disabled`. Revisar con TalkBack que el texto de «Pendiente» sea claro; hoy no hay sufijo explicativo.
- [ ] **Device:** validar en un build de desarrollo (F0101-19): fuentes, tamaños en 200 %, gestos y el mapa nativo. Los tests son de componentes con dobles; no sustituyen a la vista real.
