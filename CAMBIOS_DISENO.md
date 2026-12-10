# CAMBIOS_DISENO.md — Relevo para DeepSeek (UI-01, diseño Figma Fase 1)

**Estado:** diseño aplicado por bloques en `feat/ui-redesign` (commits `614260c` a `0c976b6`), cierre de pendientes visuales el 2026-12-06 (UI-01-17/20…25) y **catálogo ampliado CAT-01…05**: 100 lugares por municipio (500 en total), sin etiquetas demo y con fotos públicas. Inicio y Directorio ya no duplican accesos a Itinerario ni al mapa. Validado con `typecheck`, `lint`, 66 suites / 330 pruebas del móvil, 261 pruebas del API + 18 del núcleo y `expo export` Android. Falta la revisión visual en device. Contexto y decisiones: `docs/DECISIONES.md` (UI-01-01…25 y CAT-01…05) y `docs/DESIGN.md` (nota de UI-01).

Las 17 imágenes de Figma (`Downloads/Trekko-Fase1-Android`) se aplicaron con datos reales. Donde el mockup mostraba datos ficticios (★4.5 fija, «/grupo», «/noche», `@usuario`, fotos de lugares), no se copiaron.

---

**Archivos modificados y creados:**

Cada ruta indica la imagen de Figma aplicada. Todas las rutas son relativas a `apps/mobile/`.

| Archivo | Acción | Imagen de Figma aplicada |
|---|---|---|
| `app/(tabs)/_layout.tsx` | modificado | Barra de navegación: Inicio · Directorio · Itinerario en píldora y Cuenta circular (todas las pantallas) |
| `app/(tabs)/inicio.tsx` | modificado | `01 - Inicio.png` |
| `app/(tabs)/directorio.tsx` | **nuevo** | `02 - Directorio.png` |
| `app/(tabs)/itinerario.tsx` | **movido** desde `app/itinerario/index.tsx` y reescrito | `02 · Itinerario — Estado vacío.png`, `02 · Itinerario — Guardado.png` (+ banner de guardado) |
| `app/(tabs)/perfil.tsx` | modificado | `02 - Cuenta.png` (pestaña «Cuenta»; menú activo y edición del nombre) |
| `app/(tabs)/grupos.tsx` | **eliminado** | (placeholder de Fase 2; no está en el diseño) |
| `app/mapa.tsx` | **movido** desde `app/(tabs)/mapa.tsx`; cabecera con «volver» añadida; lógica sin cambios | (no hay pantalla de mapa en Figma; se abre desde Inicio y Directorio) |
| `app/poi/[id].tsx` | modificado | `02 - Detalle POI.png` |
| `app/ruta/[id].tsx` | modificado | `02 - Detalle Ruta.png` |
| `app/itinerario/nuevo.tsx` | modificado | `02 · Itinerario — Paso 1_ Viaje`, `Paso 2_ Intereses`, `Paso 3_ Logística`, `Paso 4_ Resumen`, `Revisión del recorrido` |
| `app/itinerario/[id].tsx` | modificado | `02 · Itinerario — Detalle guardado.png` |
| `app/itinerario/editar/[id].tsx` | **nuevo** | `02 · Edición 01 — Editar paradas`, `Edición 02 — Confirmar eliminación`, `Edición 03 — Horario libre`, `Edición 04 — Sugerencias del generador`, `Edición 05 — Revisar cambios` (sugerencias reales del catálogo) |
| `src/features/inicio/components/RutasDestacadas.tsx` | sin cambios (se usa tal cual en Inicio) | — |
| `src/features/catalogo/components/PoiFila.tsx` | **nuevo** | Fila de `02 - Directorio.png` |
| `src/features/catalogo/components/PoiTarjeta.tsx` | sin cambios (se usa en los carruseles de Inicio) | `01 - Inicio.png` |
| `src/features/itinerarios/components/FormularioItinerario.tsx` | modificado (ahora es el asistente de 4 pasos) | `Paso 1_ Viaje` a `Paso 4_ Resumen` |
| `src/features/itinerarios/components/ResultadoItinerario.tsx` | modificado | `Revisión del recorrido.png`, `Detalle guardado.png` |
| `src/features/itinerarios/components/EditorItinerario.tsx` | **nuevo** | Edición 01–05 (botón «Quitar» en variante `danger`) |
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

**Lo que no se tocó (importante):** `packages/*`, `core/db`, `core/sync`, `core/api`, `core/auth` (salvo el helper de sesión para `PATCH /perfil`), servicios de datos, repositorios, hooks de datos (`useInicio`, `useItinerarios`, `useRutas`, `usePoi`, `useGenerarItinerario`, `useGuardarItinerario`), `itinerario-core`, y los `testID` existentes.

---

**Cierre de pendientes (2026-12-06):**

| Archivo | Acción | Qué resuelve |
|---|---|---|
| `src/shared/ui/boton.tsx` | variante `danger` | Botón «Quitar» rojo de la Edición 01–02 |
| `src/shared/ui/banner.tsx` | `etiquetaCerrar`/`onCerrar` | Avisos informativos cerrables |
| `app/(tabs)/itinerario.tsx` | banner + `?guardado=1` | Banner «Itinerario guardado» (UI-01-17) |
| `app/(tabs)/perfil.tsx` | router + menú activo | Editar perfil, Guardados, Ayuda, Cuenta e información, Acerca de |
| `app/perfil/editar.tsx` | **nuevo** | Edición del nombre visible con `PATCH /perfil` (E-06) |
| `app/informacion.tsx` | **nuevo** | Cuenta real (correo, roles, modo, verificación), ayuda, acerca y guardados |
| `src/features/auth/services/auth.service.ts` | `actualizarPerfil` | `PATCH /perfil` y refresco de la sesión |
| `src/core/auth/sesion.store.ts` | `actualizarUsuarioSesion` | Persiste el usuario actualizado en SecureStore/Zustand |
| `src/features/auth/hooks/useActualizarPerfil.ts` | **nuevo** | Validación 2–80, doble envío y errores de E-06 |
| `src/features/itinerarios/hooks/useSugerenciasParada.ts` | **nuevo** | Alternativas reales para un horario libre desde el catálogo local |
| `app/itinerario/editar/[id].tsx` | usa el hook | Sustituye las sugerencias de ejemplo por datos locales |
| `expo-env.d.ts` | restaurado | Se conserva versionado para `tsc --noEmit` en CI |
| `apps/api/src/database/seeds/pois/**` | **nuevo** | 100 lugares por municipio con fotos, sin demo (CAT-01…05) |
| `app/(tabs)/inicio.tsx` y `directorio.tsx` | limpieza | Sin accesos duplicados a Itinerario ni al mapa (UI-01-25) |
| `src/features/inicio/components/RutasDestacadas.tsx` | limpieza | Solo muestra rutas; sin CTAs de itinerario |
| `src/features/itinerarios/services/generador-local.service.ts` | corrección | Filtra POIs por municipio antes de generar (CAT-05) |

---

**Lo que se agregó:**

- **Navegación:** pestaña **Directorio** (lista completa), pestaña **Itinerario** (estado vacío + tarjetas) y pestaña **Cuenta** (menú). Inicio no duplica accesos a Itinerario y no hay botón de mapa: la creación/gestión vive solo en Itinerario (UI-01-25); el mapa queda como ruta profunda.
- **Inicio:** buscador, chips de categoría (`Todos` + categorías reales), carrusel **«Lugares para descubrir»** con «Ver todos», bloque **Trekko Originals** (`RutasDestacadas`, solo lectura) y carrusel **«Dónde hospedarte»** (solo si hay hospedajes). Sin botones de «Mis itinerarios», «Crear itinerario» ni «Ver en el mapa».
- **Directorio:** subtítulo, conteo «N opciones para explorar», filas con miniatura de categoría, nombre, costo, estado abierto y puntuación real (`PoiFila`).
- **Ficha de POI:** insignia de categoría con icono, dirección bajo el título, tarjeta «Ubicación en el mapa» (lleva a «Cómo llegar»), barra inferior con **Guardar** (deshabilitado) y WhatsApp/Llamar.
- **Detalle de ruta:** insignia de tipo (Trekko Originals / Ruta comunitaria), placeholder de foto, bloque de estadísticas (destinos, duración, costo), tarjeta «Mapa de la ruta» en espera, barra con **Usar esta ruta** (fecha conservada), **Guardar** e **Iniciar ruta** deshabilitados.
- **Itinerario (lista):** estado vacío con «Ningún itinerario aún» y «Crear mi primer itinerario»; contador de itinerarios; tarjetas con fecha de creación, paradas y «Ver mi itinerario»; «+ Agregar itinerario». Al volver de guardar se muestra el banner **«Itinerario guardado»** con cierre (UI-01-17).
- **Asistente de 4 pasos:** progreso «PASO n DE 4» con nombres de paso; paso 1 Viaje, paso 2 Intereses (con entorno deshabilitado), paso 3 Logística (con movilidad deshabilitada, presupuesto, hospedaje y dividir días), paso 4 Resumen con «Editar» por sección y «Generar itinerario».
- **Revisión:** estadísticas de días y destinos además de costo y duración; «Guardar mi itinerario» con nota «Se guardará en tu sección de Itinerario».
- **Detalle guardado:** cabecera con volver, insignia «N paradas», estado de sincronización, **Editar paradas** y eliminar.
- **Edición de paradas (5 pantallas):** lista con «Quitar» en variante `danger` (rojo), confirmación, horario libre, sugerencias de lugares reales del catálogo local (hasta 3, sin repetir paradas) y revisión; «Guardar cambios» deshabilitado.
- **Cuenta:** avatar con iniciales del nombre real, **Editar perfil** funcional (`PATCH /perfil`), menú **Guardados / Ayuda / Cuenta e información / Acerca de la app** con pantallas locales, y **Cerrar sesión** (funcional).

---

**Lo que se rompió o desconectó temporalmente:**

1. **Pestañas:** `PESTANAS` ahora es Inicio · Directorio · Itinerario · Perfil (antes Inicio · Grupos · Mapa · Perfil). Las pruebas de FRONT-01 se actualizaron por la decisión UI-01-02.
2. **Mapa:** ya no es pestaña y **tampoco tiene botón en Inicio ni Directorio** (UI-01-25). La ruta `/mapa` sigue existiendo para deep links, pero la navegación principal no la expone.
3. **Botón «Volver» de la pestaña Itinerario:** se eliminó (la pestaña es raíz).
4. **«Cómo llegar»:** ya no es un botón; es la tarjeta de ubicación (misma acción `abrirMapa`, mismo `testID` `poi-ficha-como-llegar`).
5. **Botones de contacto del POI:** se movieron a la barra inferior (mismo componente `BotonesContacto`).
6. **Asistente:** el botón «Generar» ya no está en el primer paso. Si un campo de un paso anterior tiene error, se muestra en el paso 4 bajo su sección; no se salta automáticamente al paso con error.
7. **Datos de la revisión:** «Tu itinerario» pasó a «Revisa tu itinerario» (cadena) y «Guardar itinerario» a «Guardar mi itinerario».
8. **Cadenas eliminadas:** `cadenas.grupos`, `cadenas.perfil.mensaje`, `pestanas.grupos`, `pestanas.mapa` (solo `mapa` queda para el título de `app/mapa.tsx`).
9. **Edición de paradas:** los cambios son de sesión de la pantalla. Salir sin guardar los descarta, y no hay forma de persistirlos (sigue faltando `PATCH /itinerarios/:id`).
10. **Banner «Itinerario guardado»:** resuelto con el parámetro `?guardado=1` y cierre manual.
11. **Acciones sin función en Fase 1, deshabilitadas (no rotas):** Guardar POI, Guardar ruta, Iniciar ruta, Mapa de la ruta, Guardados (favoritos), Ritmo, Entorno, Medio de transporte y Guardar/Guardar cambios en la edición. Editar perfil, Ayuda, Cuenta e información y Acerca de ya navegan.
12. **Presupuesto:** se mantiene el campo numérico en MXN (dato real). El mockup mostraba «Económico / Moderado / Flexible», que no existe en el contrato.
13. **Catálogo:** los 12 POIs `[DEMO]` se sustituyen por 100 lugares por municipio (500) con fotos públicas. En bases ya sembradas, los 12 registros viejos se renombran/sanean; no se borran para no romper rutas o itinerarios existentes.

---

**Catálogo ampliado (CAT-01…05):**

- **500 lugares** (100 por municipio: Aguascalientes, Calvillo, Real de Asientos, San José de Gracia y Pabellón de Hidalgo), sin etiquetas `[DEMO]`.
- **Dónde vive:** `apps/api/src/database/seeds/pois/` (`perfiles.ts` con datos locales curados, `generador.ts` determinista e `index.ts` que inserta). El seed `seed:dev` los carga en Postgres; la app los recibe por el pull de E-10 y los cachea en WatermelonDB (`pois`).
- **Contenido por lugar:** nombre real o verosímil, municipio, categoría, descripción, coordenadas aproximadas (espiral ≤0.03° del centroide), costo, duración, horario, puntuación/reseñas y **dos fotos públicas de Picsum** (`https://picsum.photos/seed/trekko-<clave>-<n>/800/600`).
- **Idempotencia:** por `(nombre, municipio_id)`. Los 12 `[DEMO]` de bases existentes se sanean (prefijo, contacto falso y descripción ficticia) sin borrar filas referenciadas.
- **Rutas Originals** usan ahora nombres del catálogo real (Catedral, Mercado Terán, Jardín de San Marcos; Parroquia de Calvillo, Museo de la Guayaba, Presa de Malpaso).

---

**Nuevos datos / Backend necesario:**

Ordenado por prioridad para que los elementos del diseño funcionen con datos reales.

1. **Editar un itinerario guardado (Edición 01–05).** Hace falta un endpoint `PATCH /itinerarios/:id` (o un reemplazo de paradas) que valide la propuesta. Hoy E-14 solo tiene `GET`, `POST` y `DELETE`. Las **sugerencias para un horario libre** ya salen del catálogo local (`useSugerenciasParada`), sin endpoint nuevo; la pantalla de edición sigue siendo de sesión.
2. **Preferencias del asistente (E-12 e `itinerario-core`):** campos `ritmo` (equilibrado, etc.), `entorno` (combinado / al aire libre / bajo techo) y `medioTransporte` (auto / transporte público / a pie). Hoy el generador no los recibe. Si se añaden, cambiar `ValoresFormulario` y el paso 1/2/3 de `FormularioItinerario` (marcados con nota de contrato pendiente).
3. **Coordenadas por parada en `GET /rutas/:id` (E-15)** para el mapa de la ruta. Y, para el mapa de la ficha de POI, o un snapshot estático o tiles.
4. **Día y hora por parada en `RutaParada`** para mostrar «Día 1 · 09:00» en el detalle de ruta. Hoy solo hay `orden` y `duracionVisitaMin`. Con eso se podría calcular «N días» (hoy no se muestra).
5. **Autor del lugar (E-09/E-10)** para «Agregado por» en la ficha. El contrato no expone el autor del POI (no se muestra).
6. **Guardar lugares («Guardados»)**: endpoint y tabla para favoritos de POI y de rutas. Fase 2 (ver FRONT-08).
7. **Viaje activo («Iniciar ruta»)**: FRONT-10 (Fase 2).
8. **Perfil:** el nombre ya se edita con `PATCH /perfil` (E-06) desde `app/perfil/editar.tsx`; el `@usuario` del mockup no existe en el modelo (no se muestra). Correo, roles y modo se consultan en «Cuenta e información» con datos reales.
9. **Contenido de Ayuda / Cuenta e información / Acerca de la app:** las pantallas ya existen (`app/informacion.tsx`) con contenido local; el aviso de privacidad sigue en borrador y el soporte/legal debe revisar los textos.
10. **Puntuación:** ya se usa `puntuacionVisible` y `numResenas` reales. Nada que hacer.

---

**Estado de pendientes (2026-12-06):**

Los 16 `TODO: Conectar con DeepSeek` están resueltos. Lo que sigue es revisión visual en device o contrato de backend, no código pendiente de conectar.

- [x] **Inicio:** sin «Mis itinerarios», «Crear itinerario» ni «Ver en el mapa»; solo la pestaña Itinerario gestiona la creación (UI-01-25).
- [x] **Catálogo:** 100 lugares por municipio (500), sin `[DEMO]`, con fotos públicas y seed en `apps/api/src/database/seeds/pois/`.
- [x] **Generador:** filtro por municipio corregido en `generarLocal` y prueba con 100 candidatos sin duplicar paradas.
- [x] **Boton `danger`:** variante roja usada en «Quitar» y «Quitar parada» de la Edición 01–02.
- [x] **Banner «Itinerario guardado» (UI-01-17):** `app/itinerario/nuevo.tsx` navega a `/itinerario?guardado=1`; la lista lo muestra con botón «Cerrar» y limpia el parámetro.
- [x] **Cuenta:** «Editar perfil» abre `app/perfil/editar.tsx` y guarda con `PATCH /perfil`; Guardados, Ayuda, Cuenta e información y Acerca de abren `app/informacion.tsx`.
- [x] **Cuenta e información:** correo, roles, modo activo y verificación salen del usuario real de la sesión.
- [x] **Sugerencias de la edición:** `useSugerenciasParada` usa los POIs de la caché local del municipio, ordena destacados/puntuación y excluye las paradas existentes. Sin resultados muestra un mensaje y deja el horario libre.
- [x] **PATCH de itinerarios (E-14):** no existe; «Guardar cambios» sigue deshabilitado y la edición es de sesión (UI-01-06). Comentario limpio, sin TODO.
- [x] **Ritmo / Entorno / Medio de transporte:** no están en E-12 ni en `itinerario-core`; siguen deshabilitados con nota de contrato (UI-01-07).
- [x] **Agregado por / mapa estático / favoritos:** el contrato no expone autor, no hay tiles/snapshot para la ficha y Guardados es Fase 2 (FRONT-08). Se documenta y no se inventa el dato.
- [x] **Mapa de ruta:** E-15 no devuelve coordenadas por parada; la vista previa es decorativa.
- [x] **`expo-env.d.ts`:** restaurado con la nota de que se versiona a propósito.
- [ ] **Device:** revisar en un development build (F0101-19) la barra con 4 pestañas, tamaños de carrusel, contraste de estados deshabilitados, 200 % de fuente, teclado y mapa nativo. Los tests de componentes no sustituyen la vista real.
- [ ] **Accesibilidad:** validar con TalkBack/VoiceOver el banner nuevo (mensaje + botón «Cerrar»), el avatar de Cuenta y los botones rojos.
- [ ] **Backend Fase 2:** `PATCH /itinerarios/:id`, autor del POI, coordenadas por parada en E-15, favoritos y viaje activo (FRONT-10).
