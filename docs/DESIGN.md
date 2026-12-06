# Trekko — Sistema de Diseño (rediseño visual, 2026-11)

> **Nota (2026-12-06):** la navegación de esta referencia (pestañas Inicio→Grupos→Mapa→Perfil, UI01-08 y §6.10) queda superada por **UI-01**: pestañas Inicio · Directorio · Itinerario + Cuenta, con Mapa accesible desde Inicio. Ver `docs/DECISIONES.md`, sección UI-01.
>
> **Referencia permanente del proyecto.** Define la dirección visual del rediseño de Fase 1,
> los tokens (color, tipografía, sombras, radios, espaciado), la anatomía de los componentes
> y las reglas de adaptación aplicadas. Cualquier pantalla nueva o ajuste visual debe partir
> de este documento.
>
> **Fuentes de este rediseño:**
> - Mockups de Google Stitch en `docs/specs/FRONT/stitch_mobile_app_visual_redesign/`
>   (5 pantallas: `inicio_descubre…`, `detalle_de_ruta…`, `detalle_de_hospedaje…`,
>   `crear_itinerario…`, `detalle_de_destino…`). Cada carpeta trae `code.html` con el CSS
>   completo del mockup; el análisis se hizo sobre ese CSS (los `screen.png` no pudieron
>   inspeccionarse en esta sesión: el modelo no recibe imágenes, igual que registró la
>   bitácora el 2026-11-25).
> - Sistema vigente: `apps/mobile/src/core/theme/tokens.ts` (FRONT-01) y `apps/mobile/src/shared/ui/`.
>
> **Principio rector:** se extrae la *esencia* de Stitch (jerarquía, elevación, tarjetas,
> chips, héroes, navegación flotante) y se adapta a las pantallas y contratos **reales** de
> Trekko. Nada de Stitch entra literal: colores fuera de marca, secciones ficticias
> (eventos, reservas, notificaciones) y elementos sin contrato (fechas de llegada/salida,
> notas de grupo, toggle de comunidad) se descartan y quedan documentados en §8.

---

## 1. Dirección visual: "exploración con profundidad"

La identidad de Trekko se mantiene (azul profundo, verde aventura, terracota, lienzo cálido)
y se enriquece con el lenguaje de Stitch:

1. **Lienzo cálido, contenido elevado.** Fondo de pantalla `#FAF8F5` (cálido) y tarjetas
   blancas "flotando" sobre él con sombra suave teñida de azul. Nada de secciones planas
   contra un fondo gris frío.
2. **Jerarquía tipográfica marcada.** Títulos grandes y densos (`700`), *eyebrows*
   (micro-etiquetas en versalitas) para categoría/estado, cuerpo relajado y precios en verde
   `600/700`.
3. **Radios generosos.** 16 en tarjetas, 24 en héroes, 12 en botones/entradas, píldoras en
   chips. El redondeo es parte de la identidad, no un detalle.
4. **Sombras suaves teñidas.** La sombra de Stitch es `rgba(11,55,91,0.07)` (azul, no
   negro). Trekko tiñe todas sus sombras con `azulProfundo`; nunca sombras negras duras.
5. **Héroes contenidos, no full-bleed.** Las imágenes van dentro del padding, con esquinas
   redondeadas (24), botón "volver" circular flotante sobre la imagen e insignias
   sobrepuestas (destacado, calificación, distancia).
6. **El verde es acción/precio; el azul es identidad; el terracota es "Destacado".**
   Stitch usa el verde también para el badge DESTACADO; Trekko reserva el terracota para eso
   y mantiene el verde para CTAs, precios y enlaces de sección.
7. **Secciones con encabezado.** Título `700` + acción opcional en verde a la derecha
   ("Ver todas", "Crear itinerario").
8. **Navegación inferior flotante tipo píldora.** Barra blanca flotante con sombra, pestaña
   activa como píldora gris y botón de Perfil circular desacoplado.
9. **Timeline vertical verde** para rutas e itinerarios: línea guía verde translúcida,
   puntos blancos con borde verde, tarjetas suaves por parada.
10. **Barras de acción inferiores.** En fichas de ruta/itinerario, una barra blanca
    semi-fija con el costo (verde, `700`) y el CTA verde a la derecha.

---

## 2. Tokens de color

### 2.1 Marca — intocables (afirmados por `tokens.test.ts` y `contraste.test.ts`)

| Token | Valor | Uso |
|---|---|---|
| `colores.azulProfundo` | `#0A3641` | Ancla de identidad: títulos, chip activo, contenedores CTA, fondo de pines de mapa |
| `colores.verdeAventura` | `#00A86B` | Verde de marca. Solo texto grande o gráficos (≥ 3:1); **nunca** texto normal sobre claro |
| `colores.terracota` | `#F4A261` | Acento cálido. Decorativo/gráficos; texto siempre con su variante |
| `colores.blancoHueso` | `#F8F9FA` | Blanco de marca (contrato FRONT-01); se conserva intacto |
| `colores.verdeAventuraTexto` | `#00754A` | Texto/acción verde accesible: CTAs primarios, precios, enlaces de sección |
| `colores.terracotaTexto` | `#9A4F0F` | Texto terracota accesible: insignia "Destacado" |
| `colores.superficie` | `#FFFFFF` | Tarjetas, barras, píldoras |
| `colores.textoPrimario` | `#0A3641` | Títulos y datos |
| `colores.textoSecundario` | `#4A5A5F` | Descripciones, metadatos |
| `colores.textoInverso` | `#FFFFFF` | Sobre azules/verdes oscuros |
| `colores.borde` | `#D5DBDE` | Hairline de tarjetas y controles |
| `colores.error*` / `colores.aviso*` | `#8C1D18/#FDECEA` · `#7A4E00/#FFF4E5` | Estados (siempre con texto/icono) |

### 2.2 Traducción Stitch → Trekko

Stitch trae **cinco azules distintos entre archivos** (`#0b375b`, `#043658`, `#09365c`,
`#124d7d`, `#1e486b`) y ningún terracota: es un "navy" frío generado por la herramienta.
Trekko **no adopta ninguno**: todos se sustituyen por `azulProfundo #0A3641` (azul-teal
profundo, la identidad real de la app).

| Rol en Stitch | Valor Stitch | Token Trekko | Nota |
|---|---|---|---|
| Navy (títulos, contenedores) | `#0b375b` y variantes | `azulProfundo` `#0A3641` | Descartadas las variantes frías de Stitch |
| Green (acción) | `#00a86b` | `verdeAventura` `#00A86B` | **Idéntico** en ambas fuentes |
| GreenDark (hover/pressed) | `#008f5a`…`#00965f` | `verdeAventuraTexto` `#00754A` | Variante accesible ya aprobada (F0101-02) |
| GreenLight (badges suaves) | `#e6f7f0` | **nuevo** `verdeSuave` `#E6F7F0` | Insignias suaves y fondos de acento |
| grayBg (fondo) | `#f8fafc` | **nuevo** `fondo` `#FAF8F5` | Lienzo cálido de marca (ver §2.4) |
| subtext | `#50677c`/`#64748b` | `textoSecundario` `#4A5A5F` | Ya cumple AA |
| Bordes slate | `#e2e8f0`/`#e5e7eb` | `borde` `#D5DBDE` | Ya cumple 3:1 en iconos |
| — (no existe en Stitch) | — | `terracota` / `terracotaTexto` | "Destacado" sigue siendo terracota |

### 2.3 Tokens nuevos (aditivos; los existentes no cambian)

| Token | Valor | Uso |
|---|---|---|
| `colores.fondo` | `#FAF8F5` | **Lienzo de pantalla** (`Pantalla`, layout raíz, estados de carga). Cálido, de marca |
| `colores.verdeSuave` | `#E6F7F0` | Insignias suaves ("Gratuita", duración, estado abierto), botón "agregar parada", paneles de acento |
| `colores.superficieSuave` | `#F0EDE6` | Paneles incrustados y campos de formulario sobre tarjeta blanca (patrón `bg-slate-50` de Stitch, calentado) |

Combinaciones nuevas y contraste (calculado con `core/a11y/contraste.ts`; se añadirán a la
matriz de `contraste.test.ts` como exige FRONT-01):

| Texto | Fondo | Razón ≈ | AA |
|---|---|---|---|
| `textoPrimario` | `fondo` `#FAF8F5` | 12.2:1 | ✔ |
| `textoSecundario` | `fondo` | 6.8:1 | ✔ |
| `verdeAventuraTexto` | `fondo` | 5.4:1 | ✔ |
| `terracotaTexto` | `fondo` | 5.7:1 | ✔ |
| `verdeAventuraTexto` | `verdeSuave` | 5.2:1 | ✔ |
| `textoPrimario` | `verdeSuave` | 11.7:1 | ✔ |
| `textoPrimario` | `superficieSuave` | 11.0:1 | ✔ |
| `textoSecundario` | `superficieSuave` | 6.0:1 | ✔ |

### 2.4 Decisión de fondo (registrada en `docs/DECISIONES.md`)

La tabla de FRONT-01 define `blancoHueso (fondo) = #F8F9FA`. La dirección de marca de este
rediseño pide **fondo cálido `#FAF8F5`**. Resolución: **no se sustituye** `blancoHueso`
(permanece exacto, con su test) — se añade `colores.fondo #FAF8F5` y `Pantalla`/layouts lo
usan como lienzo. Cero impacto en pruebas existentes; el cambio queda sujeto a ratificación
humana en la revisión de esta rama.

### 2.5 Reglas de uso de color

- El verde de texto/enlace es siempre `verdeAventuraTexto`; `verdeAventura` solo en
  gráficos/texto grande (regla existente).
- **Chip sobrepuesto a imagen:** fondo **sólido** `azulProfundo` con texto `textoInverso`
  (≈ 11.6:1). El `backdrop-blur` translúcido de Stitch no se replica: RN core no tiene blur y
  un velo translúcido sobre foto desconocida no garantiza contraste determinista.
- Estados (abierto/cerrado, error, aviso, sync) se comunican **siempre** con texto y/o
  icono, nunca solo con color (regla existente, se mantiene).
- "Destacado" usa terracota (`avisoFondo` + `terracotaTexto` + icono estrella), no el verde
  de Stitch, para no confundirlo con las acciones.

---

## 3. Escala tipográfica

Los cinco roles de FRONT-01 se conservan exactos; se añade un sexto rol para las
micro-etiquetas que Stitch usa como firma visual ("PUEBLO MÁGICO", "RUTA GUIADA", "PUNTO 1
· 09:30"):

| Rol | Tamaño/línea | Peso | Uso |
|---|---|---|---|
| `titulo` | 24/32 | 700 | Título de pantalla, título de hero |
| `subtitulo` | 18/26 | 600 | Título de sección, nombre en tarjetas, precios grandes |
| `cuerpo` | 16/24 | 400 | Descripciones, etiquetas de campo |
| `secundario` | 14/20 | 400 | Metadatos, categorías, ayuda |
| `pie` | 12/16 | 400 | Notas, texto de barra |
| **nuevo** `etiqueta` | 11/16 | 700, `letterSpacing: 0.5`, `textTransform: 'uppercase'` (visual) | *Eyebrows*: categoría en tarjeta, "TREKKO ORIGINALS", "PUNTO N · HH:MM", badge DESTACADO |

Reglas:
- `allowFontScaling` en **todo** texto (obligatorio, FRONT-01; se mantiene al 200 %).
- La versalita es solo visual (`textTransform`); las cadenas viven en i18n en caja normal.
- Títulos "densos": `lineHeight` ajustado (ya presente en la escala) — no añadir
  `letterSpacing` negativo (falsifica el conteo de accesibilidad con fuente escalada).

---

## 4. Elevaciones y sombras

Dos niveles, ambos **teñidos con `azulProfundo`** (iOS `shadowColor`/`shadowOpacity`/`shadowRadius`/
`shadowOffset`; Android `elevation`). El hairline (`borde`) se conserva además en tarjetas
para legibilidad en gamas bajas donde `elevation` apenas se percibe.

| Token | iOS (shadow*) | Android | Uso |
|---|---|---|---|
| `elevacion.tarjeta` | color `#0A3641`, offset `{0,4}`, opacity `0.08`, radius `9` | `elevation: 2` | Tarjetas de directorio, tarjetas de sección, hero con imagen |
| `elevacion.flotante` | color `#0A3641`, offset `{0,8}`, opacity `0.14`, radius `16` | `elevation: 6` | Barra de navegación flotante, barras de acción fijas, hoja del mapa |

Referencia de Stitch: `0 4px 18px rgba(11,55,91,0.07)` (tarjetas) y
`0 8px 30px rgba(0,0,0,0.12)` (elementos flotantes). Los valores RN anteriores son la
traducción práctica; la intención (sombra amplia, difusa y azulada) es lo que importa.
**No** usar `elevation > 8` ni sombras negras puras.

---

## 5. Radios y espaciado

| Token | Valor | Uso |
|---|---|---|
| `radio.tarjeta` | 16 | Tarjetas, banners, hoja inferior (existente) |
| **nuevo** `radio.imagen` | 24 | Héroes con foto y contenedores destacados (rounded-3xl de Stitch) |
| `radio.boton` | 12 | Botones y entradas de formulario (existente) |
| `radio.chip` | 999 | Chips, insignias, barra flotante (existente) |

Espaciado (sin cambios): `xs 4 · sm 8 · md 16 · lg 24 · xl 32`, `margenLateral 24`.
Convenciones de Stitch adoptadas: secciones separadas por `espacio.lg` (24), padding interno
de tarjeta `espacio.md` (16), listas con `espacio.sm`…`md` entre elementos.

---

## 6. Anatomía de componentes

### 6.1 Tarjeta (directorio / sección)
Fondo `superficie`, radio 16, hairline `borde`, **sombra `elevacion.tarjeta`**, padding 16.
Contenido: título (`subtitulo`, `textoPrimario`), *eyebrow* de categoría (`etiqueta`,
`verdeAventuraTexto`), fila de metadatos (`secundario`), pie con precio (`700`,
`verdeAventuraTexto`) + acción a la derecha. Separadores internos hairline si hay pie.

### 6.2 Tarjeta con medios (hero)
Imagen dentro del padding de pantalla, radio 24, `elevacion.tarjeta`, **nunca full-bleed**.
Sobre la imagen: botón "volver" circular (44/48, blanco, `elevacion.tarjeta`) arriba-izquierda;
insignia "Destacado" (terracota, §2.5) arriba-izquierda en tarjetas; abajo, chips sólidos de
calificación (`★ 4.5 · 12 reseñas`) y distancia (`~ 1.7 km`) con fondo `azulProfundo` y texto
inverso. Sin foto → placeholder de §6.7.

### 6.3 Botón
Tres variantes existentes, sin cambios de contrato: `primario` (fondo `verdeAventuraTexto`,
texto inverso), `secundario` (blanco, borde `azulProfundo` 1.5), `texto` (verde sobre claro).
Altura mínima `tactil.minimo`, radio 12, `cargando` deshabilita y anuncia `busy`.
Ajuste visual: estado presionado mantiene opacidad `0.85`; los CTAs dentro de barras de
acción y banners pueden usar `paddingHorizontal` menor, pero **nunca** por debajo del área
táctil mínima.

### 6.4 Chip / insignia
- **Chip de filtro** (categorías, filtros de mapa): píldora, inactivo blanco con hairline,
  activo fondo `azulProfundo` + icono check + texto inverso (patrón actual, coincide con
  Stitch). Altura mínima táctil.
- **Insignia suave** (nueva): fondo `verdeSuave`, texto `verdeAventuraTexto` o
  `textoPrimario`, radio píldora, tamaño `etiqueta`/`pie`. Para "Gratuita", duraciones,
  "2 días / 1 noche", estado "Abierto ahora" en listas compactas.
- **Insignia sobre imagen**: sólida `azulProfundo` (§2.5).

### 6.5 Banner (offline / error)
Anatomía actual intacta (mensaje `alert` + botón fuera del grupo accesible). Ajuste visual:
radio 16, hairline + `elevacion.tarjeta`, icono y textos con los tokens de estado vigentes.

### 6.6 Campo de formulario
Etiqueta (`secundario`, `600`, `textoPrimario`) + caja radio 12, **fondo `superficieSuave`
sin borde** (patrón `bg-slate-50` de Stitch); foco/acción verde intactos; error con borde
`errorTexto` + texto de error (regla actual). Altura mínima táctil y acción "mostrar
contraseña" sin cambios.

### 6.7 Placeholder elegante sin foto (regla dura del rediseño)
Cuando un POI/ruta no tiene foto, **nunca** se deja un hueco roto o vacío. Se muestra:
contenedor del mismo tamaño que ocuparía la foto (radio 24 en hero, 16 en miniatura), fondo
`verdeSuave` (o `superficieSuave` alternando por categoría), icono de la categoría centrado
(`PRESENTACION_CATEGORIA`/`ICONOS` ya existentes: restaurant, bed, color-palette, camera,
walk, people) en `azulProfundo`, y debajo la etiqueta de la categoría en rol `etiqueta`.
Todo determinista y accesible (el icono es decorativo y oculto; la categoría ya está en la
etiqueta accesible del contenedor).

### 6.8 Encabezado de sección
Título (`subtitulo`/`titulo`, `700`, `textoPrimario`) + subtítulo opcional (`pie`,
`textoSecundario`) + acción a la derecha en `verdeAventuraTexto` `600` ("Ver todas",
"Crear itinerario", "Calendario" → solo las acciones reales de Trekko).

### 6.9 Barra de acción inferior (ficha de ruta / resultado de itinerario)
Contenedor blanco fijo abajo, padding horizontal 24, hairline superior + `elevacion.flotante`.
Izquierda: etiqueta pequeña (`etiqueta` o `pie`, `textoSecundario`: "Costo aprox." /
"Presupuesto est.") y el importe (`subtitulo`, `700`, `verdeAventuraTexto`). Derecha: CTA
verde (`Boton primario`): "Usar esta ruta" / "Guardar itinerario". Área táctil intacta.

### 6.10 Barra de navegación flotante (pestañas)
Objetivo: píldora blanca flotante (radio 999, `elevacion.flotante`, margen lateral 20 y
margen inferior sobre área segura) con Inicio, Grupos y Mapa; la pestaña activa se marca con
una sub-píldora de fondo `superficieSuave` + texto/ícono `azulProfundo` `700`; inactivos en
`textoSecundario`. **Perfil queda desacoplado** como botón circular blanco (48/44,
`elevacion.flotante`) a la derecha — exactamente el patrón Stitch y el orden obligatorio de
FRONT-01 (Inicio → Grupos → Mapa → Perfil).
- `PESTANAS` (export usado por las pruebas) **no cambia**; etiquetas y orden intactos.
- Cada elemento conserva su etiqueta accesible y su estado (`selected`) — la forma no puede
  sacrificar la semántica de pestaña.
- Fallback documentado: si el `tabBar` personalizado presentara fricción con el router, se
  aplica la misma píldora con las 4 pestañas dentro (sin Perfil desacoplado).

### 6.11 Timeline de paradas (rutas e itinerarios)
Columna izquierda: línea vertical `verdeAventura` al 40 % de opacidad, puntos blancos con
borde verde (inicio/fin con relleno). Cada parada: tarjeta `superficieSuave` radio 12 con
*eyebrow* `PUNTO N · HH:MM` (`etiqueta`, `verdeAventuraTexto`), nombre (`secundario` `700`,
`textoPrimario`), detalle (`pie`, `textoSecundario`). El conteo ("5 destinos") y el desglose
usan los datos reales del contrato (`RutaParada`, `ItinerarioParada`).

---

## 7. Reglas de adaptación por pantalla

| Pantalla Trekko | Qué se adopta de Stitch | Qué NO se adopta |
|---|---|---|
| **Login / Registro / Aviso** | Lienzo cálido; marca/título grande `azulProfundo`; formulario en tarjeta blanca elevada con campos de fondo suave; CTA verde a lo ancho; insignia de versión en `pie` | Stitch no trae auth: se deriva del lenguaje (sin ficción que descartar) |
| **Inicio** | Buscador de fondo suave con icono; chips de categoría tipo píldora (activos = azul); sección "Trekko Originals" como tarjetas hero; encabezados de sección con acción verde; tarjetas de POI elevadas con *eyebrow* de categoría y pie con precio/acción | Localizador "Pueblo Mágico" + campana de notificaciones; secciones de eventos y de hospedajes con "Reservar"; precios ficticios |
| **Ficha de POI** (`poi/[id]`) | Hero con la primera foto (radio 24, botón volver circular, insignias de calificación); título + rating real (`puntuacionVisible`); negocio/anfitrión como fila de avatar circular; secciones con encabezado; botones de contacto como acción inferior | "Ver fechas disponibles"/reservas (no existe en F1); mapa esquemático SVG decorativo; "@handles" |
| **Mapa** | Controles como chips/píldoras flotantes; hoja inferior con radio superior 24 + `elevacion.flotante`; tarjeta de permiso y banner con la misma anatomía | — (Stitch no trae mapa) |
| **Trekko Originals** (`ruta/[id]`) | Hero + título + datos del contrato (costo, duración, paradas); **timeline verde** de paradas; barra de acción inferior con costo + "Usar esta ruta" | "Comenzar ruta" instantáneo, calificación ficticia "4.9/5.0", autor "@trekko" → el autor real es Trekko (sistema) con la etiqueta "Trekko Originals" |
| **Itinerarios** (`index/nuevo/[id]`) | Formulario en tarjetas seccionadas con encabezados de icono + versalitas; campo de presupuesto con prefijo; resultado con timeline + desglose + barra de acción con total; estados de sync como insignias suaves | Selector de fechas llegada/salida, contador de integrantes, notas al grupo, toggle "compartir en comunidad", botón "Ordenar" (el orden lo fija el generador/la ruta) |
| **Perfil** | Tarjeta de perfil con avatar circular, nombre y modo como insignias; acciones en tarjetas/listas con hairline; cierre de sesión como botón secundario | — |

`grupos` sigue siendo placeholder de F2: solo hereda el lienzo y la tipografía.

---

## 8. Descartes explícitos (ficción de Stitch que NO entra)

1. **Notificaciones** (campana con punto): no existen en Fase 1.
2. **Eventos / fiestas** ("Feria Regional del Maíz" como sección y "Próximos eventos"): no
   hay entidad de eventos en el contrato de F1.
3. **Reservas de hospedaje** ("Reservar", "Ver fechas disponibles", "$1,200/noche",
   "Hasta 8 personas"): Trekko no reserva; el hospedaje es una categoría de POI con costo
   promedio.
4. **Formulario de viaje ficticio** (fechas llegada/salida, integrantes, notas, toggle de
   comunidad): el contrato E-12 real es municipio, fecha, duración, presupuesto, intereses,
   hospedaje y dividir días.
5. **Colores fuera de marca**: los cinco navy fríos de Stitch y sus degradados
   (`#124d7d`, `#1e486b`…). Todos → `azulProfundo`.
6. **`backdrop-blur`** sobre imágenes: sin equivalente estable en RN core → chips sólidos.
7. **Rating/precios ficticios** ("4.9/5.0 (99+)", "$200"): solo datos reales del contrato
   (`puntuacionVisible`, `numResenas`, `formatearCosto`).
8. **Mapa esquemático decorativo** en detalle de ruta: el mapa real vive en la pestaña Mapa.
9. **Pestaña "Rutas"** del mockup de itinerario: las pestañas de Trekko son fijas
   (Inicio → Grupos → Mapa → Perfil, FRONT-01 §6).
10. **Degradados**: quedan **aplazados** (requerirían `expo-linear-gradient`, dependencia
    nueva no aprobada). Los contenedores CTA van en `azulProfundo` sólido.

---

## 9. Invariantes (no negociables durante la implementación)

- **Intocables:** `@trekko/contracts`, `core/db`, `core/sync`, `core/api`, `services/`,
  repositorios y hooks; `testID`s y etiquetas de accesibilidad existentes.
- Los **4 colores de marca y variantes** permanecen exactos (tests de tokens).
- **Contraste AA** verificado para cada combinación nueva antes de usarse; las combinaciones
  nuevas se añaden a la matriz de `contraste.test.ts` (criterio FRONT-01).
- **Área táctil mínima** 44 pt / 48 dp en todo control; `allowFontScaling` en todo texto.
- **Cero literales en JSX**: todo texto nuevo vive en `core/i18n/es.ts`.
- Estado **nunca** solo con color (texto/icono siempre).
- El **snapshot de `PoiTarjeta`** se regenerará deliberadamente (cambio visual aprobado en
  esta rama); se registra en `MODIFICACIONES.md`.
- Suite objetivo: **298 pruebas en verde** (`typecheck` → `lint` → `test`), más las filas
  nuevas de contraste que exija este rediseño (se reporta el recuento exacto).
- Validación con el workaround MSVC de F0101-08 (`PATH` con `jbr\bin`) para `lint`/`test`.

## 10. Plan de aplicación (Etapa 2, por bloques)

| Bloque | Alcance |
|---|---|
| **A. Núcleo** | `core/theme/tokens.ts` (tokens aditivos + `tema`), `shared/ui` (Pantalla fondo cálido, Tarjeta sombra, Campo fondo suave, Boton/Chip/Banner ajustes, posible componente de placeholder), i18n de textos nuevos |
| **B. Navegación + Auth** | `(tabs)/_layout` barra flotante, `login`, `registro`, `aviso-privacidad` |
| **C. Inicio + Ficha** | `Buscador`, `FiltrosPoi`, `RutasDestacadas` (hero Originals), `PoiTarjeta`, `EstadoAbierto`, `poi/[id]` |
| **D. Mapa + Itinerarios** | controles y hoja del mapa, `itinerario/{nuevo,index,[id]}`, `ruta/[id]` (timeline + barra de acción), `perfil` |

Cada bloque se valida con `typecheck` + `lint` + `test` y se registra en `MODIFICACIONES.md`;
la rama de trabajo es `feat/ui-redesign` (creada desde `main`, sin tocar `step/*`).
