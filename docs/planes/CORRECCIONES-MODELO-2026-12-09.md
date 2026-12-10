# Correcciones al modelo y al alcance — 2026-12-09

**Estado:** propuesta para aprobación
**Aplica a:** `docs/sistema/01`, `03`, `04`, `05`, `06`, `13` y `docs/planes/MODELO-DATOS-FASE1-V2-ADAPTADO.md`
**Origen:** correcciones del humano sobre el documento y el modelo de datos

---

## 0. Resumen de las correcciones

| # | Corrección | Cambio principal |
|---|---|---|
| C1 | ¿Distancias en coche o a pie? | `traslado` por perfil (`auto`, `caminando`, `bicicleta`) y motor de rutas |
| C2 | El alcance no define qué es un POI | Ontología: lugar, servicio, actividad, evento, ruta, sendero |
| C3 | “Anfitrión” no encaja para un restaurantero o guía | Etiqueta visible **Prestador**; `anfitrion` queda como rol técnico |
| C4 | “Ruta” no es lo mismo que senderismo | `ruta` = plan de visitas; `sendero` = actividad con trazo |
| C5 | Reglas de Trekko Originals y autoría | Original solo del equipo; copiar/modificar crea ruta propia con atribución |
| C6 | Lugares con actividades y aportes | `actividad` y `aporte` dentro de un lugar; reseñas por ficha |
| C7 | El anfitrión/prestador entra a Fase 1 | Alta de prestador, negocio, lugar, servicios, horarios, fotos y suscripción |
| C8 | Duraciones “en base a la gente” | `duracion_observada` + declaración del prestador + categoría |

### Decisiones aprobadas (2026-12-09)

| # | Decisión | Resultado |
|---|---|---|
| D1 | Contacto | En cada ficha, con herencia del prestador/negocio |
| D2 | Ubicación de servicios | Lugar o punto de encuentro; área solo para servicios móviles |
| D3 | Renta | Servicio del lugar |
| D4 | Boletos | Tabla de tarifas por lugar/evento |
| D5 | Motor de rutas | Valhalla autoalojado |
| D6 | Reseñas y aportes | Sí, en Fase 1, con moderación |

---

## 1. Ontología: qué es cada cosa

```text
Ficha (contenido publicable)
├─ Lugar            pin físico: restaurante, presa, plaza, hotel, museo, mirador
│  ├─ puede contener otros lugares (plaza → kiosco; parque → mirador)
│  ├─ tiene horario, precio, contacto y fotos
│  └─ alberga Eventos y Actividades
├─ Evento           ocurre en un Lugar y tiene vigencia/frecuencia
├─ Actividad        “qué hacer”
│  ├─ Autoguiada    recomendación: pescar, caminar, ver el atardecer
│  ├─ Con prestador tour, taller, lancha, guía
│  └─ Sendero       actividad con trazo (LineString) y dificultad
└─ Servicio         oferta de un Prestador, no siempre con un pin fijo
   ├─ modalidad: en_sitio | punto_encuentro | a_domicilio | zona
   ├─ area_cobertura: polígono o lista de destinos
   └─ punto_encuentro: opcional
```

### Definiciones operativas

| Término | Definición | ¿Tiene pin? |
|---|---|---|
| **Lugar (POI)** | Sitio físico visitable | Sí, obligatorio |
| **Evento** | Ocurrencia con fecha en un lugar | Hereda el del lugar |
| **Actividad** | Experiencia que se hace en un lugar, un sendero o una zona | Depende: lugar o trazo |
| **Servicio** | Oferta de un prestador (guía, tour, renta, transporte) | No siempre; área o punto de encuentro |
| **Ruta** | Plan curado de paradas con transporte | No; es una secuencia |
| **Sendero** | Actividad con trazo y dificultad | Sí, LineString |
| **Itinerario** | Instancia personal de una ruta o generada | No se publica |
| **Trekko Original** | Ruta curada y publicada por el equipo Trekko | No |
| **Ruta comunitaria** | Ruta publicada por un usuario | No |
| **Ruta derivada** | Ruta creada a partir de otra, con atribución | No |

### Reglas

1. Un **guía** no es un lugar: es un `prestador` con uno o más `servicios`. Puede no tener dirección fija; se ubica por `area_cobertura` y `punto_encuentro`.
2. Un **restaurante** es un `lugar` con `negocio`; puede además ofrecer `servicios` (catering, taller).
3. Un **sendero** no es una `ruta`: es una `actividad` con `trazo` que puede incluirse como parada de una ruta.
4. Un **evento** siempre ocurre en un lugar; no tiene coordenadas propias.
5. Un **lugar puede contener otro lugar**; el generador evita duplicar la visita y permite “lugar + actividad”.
6. Un **servicio** puede aparecer en el directorio sin pin: se muestra como área o punto de encuentro.
7. Una **ruta** no es un itinerario: la ruta se publica; el itinerario es la copia personal.

---

## 2. C1 — Distancias en coche o a pie

### Decisión de producto

Se soportan **tres modos**: `auto`, `caminando`, `bicicleta`. El usuario elige el modo al generar el itinerario y puede alternar en la ficha.

**Aprobado (2026-12-09): Valhalla autoalojado.** Corre en el VPS con el extracto OSM de Aguascalientes y resuelve los tres perfiles.

### Modelo

`traslado` deja de ser solo “auto”:

```sql
traslado (
  origen_id, destino_id, perfil,     -- 'auto' | 'caminando' | 'bicicleta'
  distancia_m, duracion_s,
  ruta geometry(LineString,4326), polyline,
  proveedor, version_red, obsoleto, calculado_en,
  PK (origen_id, destino_id, perfil)
)
```

### Motor recomendado

| Opción | Ventaja | Costo | Recomendación |
|---|---|---|---|
| **Valhalla** autoalojado | Auto, peatón y bici en un solo servicio | $0 de licencia | **Recomendado** |
| OSRM autoalojado | Muy rápido; perfiles car/foot/bike requieren configuración | $0 | Alternativa si solo hay coche |
| Google Routes | Simple, buena cobertura | Por consulta | Respaldo o arranque rápido |

### Cómo se calcula

1. Extracto OSM de Aguascalientes.
2. Contenedor Valhalla (o dos OSRM con perfiles).
3. Worker que lee `v_traslados_faltantes` por perfil y consulta la matriz por lotes.
4. Escribe `traslado` con distancia, duración, trazo y `polyline`.
5. Un trigger marca `obsoleto` cuando cambia `ubicacion` o `punto_ruteo`.
6. El generador **solo lee `traslado`**; nunca llama al motor en la petición.

### Respaldo sin motor

| Modo | Fórmula | Velocidad |
|---|---|---|
| Auto | haversine × 1.35 | 40 km/h |
| Caminando | haversine × 1.25 | 4.5 km/h |
| Bicicleta | haversine × 1.30 | 15 km/h |

Se suma `minutos_extra_acceso` (terracería, estacionamiento, camino peatonal).

### Dónde se muestra

- Ficha: “A 15 min en coche · 1 h 05 min caminando”, con selector de modo.
- Mapa: la ruta del modo activo.
- Itinerario: el modo elegido define tiempos y costo de traslado.
- Si no hay fila para el modo, se muestra “estimado” y se usa el respaldo.

### Costo

- `traslado_costo(distancia_m)` = km × `tarifa_km_mxn`.
- La tarifa del PDF es $5/km; el modelo propone $3/km. **Decidir** (D5).
- Caminar y bicicleta no cobran tarifa vehicular, pero pueden sumar desgaste si se decide.

---

## 3. C2 — Qué cuenta como POI y qué no

### Problema actual

El documento trata todo como “POI”, pero:

- Un restaurante tiene dirección y pin.
- Un guía no tiene dirección fija.
- Una actividad (pescar) ocurre en un lugar, pero no es el lugar.
- Un evento ocurre en un lugar, pero no es el lugar.
- Un sendero tiene trazo, no un pin.

### Solución

`ficha.tipo` ∈ `lugar`, `evento`, `actividad`, `servicio`.

#### `lugar` (antes `poi`)

- Dirección, ubicación, horario, precio, contacto, fotos.
- Puede tener `lugar_padre_id` (jerarquía).
- Alberga eventos y actividades.

#### `servicio`

- `prestador_id`, `nombre`, `tipo` (guía, tour, taller, renta, transporte, fotografía).
- `modalidad`: `en_sitio`, `punto_encuentro`, `a_domicilio`, `zona`.
- `lugar_id` opcional; `area_cobertura` (polígono o destinos); `punto_encuentro` opcional.
- `duracion_min/max`, `precio`, `unidad_precio`, `capacidad`, `idiomas`, `incluye`, `requiere_reserva` (solo contacto).
- `horario` y `temporada`.
- Aparece en el directorio como servicio; en el mapa como área o punto de encuentro.

**Aprobado (2026-12-09):** todo servicio ocurre en un `lugar` o tiene `punto_encuentro`. `area_cobertura` se usa solo para servicios móviles (guía, transporte, a domicilio). La **renta** (lancha, kayak, equipo) es un `servicio` del lugar, con horario, precio, capacidad y contacto; no es una ficha aparte.

#### `actividad`

- `lugar_id` o `zona`; `sendero` (LineString) si aplica.
- `tipo`: `autoguiada` o `con_prestador`.
- `prestador_id` opcional.
- `duracion_min/max`, `dificultad`, `temporada`, `requiere_equipo`, `edad_min`, `costo`.
- `es_recomendacion` para aportes de la comunidad.

#### `evento`

- `lugar_id`, vigencia, frecuencia, programa.
- Sin geometría propia.

### Impacto en el generador

- Candidatos: lugares, eventos, actividades y servicios.
- Un servicio con `punto_encuentro` se inserta como parada con traslado al punto.
- Un servicio de zona se planifica dentro de la zona.
- Un sendero consume tiempo según longitud/dificultad, no solo un valor fijo.
- Un lugar con hijos no se duplica: se elige el padre o el hijo, no ambos salvo que aporten valor distinto.

---

## 4. C3 — “Anfitrión” vs “Prestador”

### Problema

“Anfitrión” suena a hospitalidad (hotel, casa), no a un restaurantero o un guía.

### Decisión propuesta

- **UI y documentación:** usar **“Prestador”** o **“Prestador de servicios”**.
- **Código y base:** conservar `anfitrion` como rol técnico para no romper JWT, enums, endpoints ni migraciones.
- **Etiqueta comercial:** “Anfitrión” solo si se usa como marca; no como categoría funcional.
- `negocio` = establecimiento; `prestador` = persona/empresa; `servicio` = lo que ofrece.

Migrar el enum a `prestador` sería un cambio mayor; no se recomienda ahora.

---

## 5. C4 — Rutas, senderos y actividades

### Ejemplo del humano

> Llegar al centro de San José, pasar un rato en el centro, pasar un rato en la presa, ir a un restaurante, después ir a Boca de Túnel; ahí puede haber senderos, pero no son lo mismo.

Se modela así:

| Elemento | Tipo | Ejemplo |
|---|---|---|
| Centro de San José | `lugar` | Plaza |
| Presa | `lugar` | Presa |
| Restaurante | `lugar` | Restaurante |
| Boca de Túnel | `lugar` | Parque ecoturístico |
| Caminata por el cañón | `actividad` + `sendero` | Trazo LineString |
| Tirolesa | `actividad` con prestador | Servicio |
| Recorrido centro → presa → restaurante → Boca | `ruta` | Paradas + transporte |

Reglas:

1. Una ruta es una **secuencia de paradas** con tiempos y transporte; no es un sendero.
2. Un sendero es una **actividad** con geometría; puede ser parada de una ruta.
3. Una ruta puede mezclar lugares, actividades, eventos y servicios.
4. El itinerario es la instancia personal; la ruta es la plantilla publicable.

---

## 6. C5 — Trekko Originals y autoría

### Reglas propuestas

| Acción | Resultado |
|---|---|
| El equipo Trekko crea y publica | `ruta.tipo = 'original'`, `autor_id = equipo` |
| Un usuario crea desde cero y publica | `tipo = 'comunitaria'`, `autor_id = usuario` |
| Un usuario usa una ruta sin cambios | Se crea un `itinerario` con `origen_ruta_id`; **no** se crea ruta |
| Un usuario copia y modifica | Nueva `ruta` `tipo='comunitaria'`, `autor_id=usuario`, `ruta_origen_id=origen`, `atribucion` |
| Un usuario modifica una ruta comunitaria | Igual: nueva ruta derivada con atribución al autor anterior |
| El generador crea un itinerario | `itinerario` personal; **no** es Original |
| El equipo cura un itinerario generado | Puede publicarlo como Original |

### Campos

- `ruta.autor_id`
- `ruta.tipo` (`original`/`comunitaria`)
- `ruta.ruta_origen_id` (nullable)
- `ruta.version`
- `ruta.es_derivada`
- `ruta.atribucion` (texto visible: “Basada en la ruta de …”)
- `ruta.publicada_en`
- `ruta.usos`, `ruta.guardados`

### Reglas de edición

- Solo el autor edita su ruta.
- Copiar no modifica la original.
- Una ruta derivada no hereda estadísticas de la original; empieza en cero.
- La original conserva sus usos/guardados.
- Si el autor original elimina su ruta, las derivadas siguen existiendo con atribución.

### “Original” no significa “generada automáticamente”

- Generar un itinerario no crea una ruta pública.
- Publicar como Original exige curaduría del equipo.
- Cualquier ruta creada por un usuario es comunitaria, aunque use el generador.

---

## 7. C6 — Lugares con actividades y aportes

### Modelo

- `actividad` cuelga de un `lugar` (o zona/sendero).
- `aporte` es una contribución de usuario a un lugar/actividad: texto, fotos, duración, costo, mejor hora, temporada.
- `resena` se liga a cualquier `ficha` (lugar, evento, actividad, servicio).
- `check_in` valida la visita; `resena` verificada exige check-in; `origen='semilla'` para datos de demostración.
- `favorito` guarda cualquier ficha.

### Flujo de aporte

1. El usuario visita un lugar.
2. Al finalizar, puede:
   - Dejar una recomendación (“ve temprano”, “lleva efectivo”).
   - Reportar duración real (“estuvimos 90 min”).
   - Reseñar con criterios.
3. El aporte se modera y se agrega al lugar.
4. La duración observada alimenta el generador.

### Jerarquía

- `lugar_padre_id` o `ficha_relacion.tipo = 'contiene'`.
- Ejemplo: parque → mirador; presa → restaurante; plaza → kiosco.
- El generador evita duplicar: si visita el padre, no repite el hijo salvo que la actividad sea distinta.

---

## 8. C7 — Prestador en Fase 1

**Aprobado (2026-12-09):** el prestador entra completo a Fase 1.

### Alcance nuevo

El prestador debe poder:

1. Registrarse y completar su perfil.
2. Registrar su negocio.
3. Asociarlo a un lugar (reclamar existente o crear uno).
4. Declarar qué ofrece: servicios, actividades, horarios, precios, duración, capacidad, fotos.
5. Elegir plan gratuito o Premium y pagar.
6. Ver el estado de verificación.

### Entidades

| Entidad | Contenido |
|---|---|
| `prestador` | Persona/empresa: nombre, tipo, contacto, bio, foto, idiomas, área |
| `negocio` | Establecimiento: nombre, categoría, propietario, verificado |
| `lugar` | POI físico: dirección, ubicación, horario, fotos |
| `servicio` | Oferta: tipo, modalidad, duración, precio, capacidad, punto de encuentro |
| `actividad` | Experiencia: autoguiada o con prestador |
| `media` | Fotos |
| `horario` | Semanal + excepciones |
| `suscripcion` | Gratis/Premium, vigencia, enlace de pago |
| `verificacion` | Documentos y estado |

### Pantallas móviles

1. “Soy prestador” (registro/activación del modo).
2. Perfil del prestador.
3. Mi negocio (datos, categoría, ubicación).
4. Mis servicios (qué ofrece, duración, precio, capacidad).
5. Horarios.
6. Fotos.
7. Suscripción.
8. Verificación.
9. Estadísticas (Fase 2).

### Endpoints

| Método | Ruta | Rol |
|---|---|---|
| `POST /prestadores` | Alta de prestador | Autenticado |
| `GET/PATCH /prestadores/mio` | Perfil | Prestador |
| `POST /negocios` | Alta | Prestador |
| `PATCH /negocios/:id` | Edición | Dueño |
| `POST /negocios/:id/lugares` | Lugar | Dueño |
| `PATCH /lugares/:id` | Edición | Dueño |
| `POST /servicios` | Alta | Dueño |
| `PATCH/DELETE /servicios/:id` | Edición | Dueño |
| `POST /media` | Fotos | Dueño |
| `POST /suscripciones` | Plan | Dueño |
| `GET /prestadores/:id` | Público | Público |

### Esfuerzo

- Backend: 1.5–2 semanas.
- Móvil: 1.5–2 semanas.
- Admin: 3–5 días.
- Total: ~3–4 semanas si se hace completo en F1.

---

## 9. C8 — Duraciones basadas en la gente

**Aprobado (2026-12-09):** reseñas y aportes entran a Fase 1.

### Problema

Hoy la duración es un número fijo por categoría o por POI. El humano pide que se construya con la gente.

### Modelo

- `ficha.duracion_visita_min` / `duracion_visita_max`: declaración del prestador o del equipo.
- `categoria.duracion_visita_sugerida_min`: valor por defecto.
- `duracion_observada`: agregado por ficha.
  - `ficha_id`
  - `fuente` (`proveedor`, `categoria`, `check_in`, `aporte`, `modelo`)
  - `p50_min`, `p90_min`
  - `n`
  - `actualizado_en`
- `check_in` con `entrada_en`/`salida_en` o `duracion_min`.
- `aporte` con `duracion_min`.

### Regla de cálculo

| Evidencia | Duración usada |
|---|---|
| n = 0 | Declaración del prestador o categoría |
| 1 ≤ n < 5 | Promedio ponderado con la declaración |
| 5 ≤ n < 20 | Mediana observada, suavizada con la declaración |
| n ≥ 20 | p50 observado; p90 para buffer |

- Se aplica decaimiento por antigüedad.
- Se descartan outliers (por ejemplo, > 3× la mediana).
- La UI muestra un rango (“1–2 h”), no una falsa precisión.
- El generador usa p50 para planear y p90 para holgura.

### Qué se muestra vs qué se guarda

| Visible al usuario | Interno para el generador |
|---|---|
| “1–2 h”, “Abierto ahora”, “Gratis” | p50/p90, buffers, traslados, capacidad, temporada |
| Fotos, reseñas, amenidades | Dificultad, accesibilidad, edad mínima, equipo |
| Contacto | Punto de encuentro, área de cobertura, modalidad |
| Precio | Unidad (persona/vehículo/grupo), costo de traslado |

El generador necesita más datos que los que se muestran; el modelo debe capturarlos aunque la UI no los exhiba.

---

## 10. C9 — Contacto con herencia

### Regla aprobada

El contacto vive en la ficha y puede heredarse del prestador/negocio.

```text
prestador.contacto            (teléfono, WhatsApp, sitio, Instagram)
  └─ negocio.contacto         (opcional: recepción, reservas)
       └─ ficha.contacto      (opcional: WhatsApp directo del lugar/servicio)
```

Precedencia:

1. `ficha.contacto` si existe.
2. `negocio.contacto` si la ficha pertenece a un negocio.
3. `prestador.contacto` como último recurso.

- Un restaurante puede tener su WhatsApp de reservas.
- Un hotel puede tener teléfono de recepción y WhatsApp de reservas.
- Un guía puede tener su contacto personal en el `servicio`.
- Si una ficha no define contacto, la app muestra el del negocio/prestador.
- La UI indica de dónde viene: “Contacto del lugar” o “Contacto del prestador”.

### Campos

| Nivel | Campos |
|---|---|
| `prestador` | `telefono`, `whatsapp`, `correo_contacto`, `sitio_web`, `instagram` |
| `negocio` | `telefono`, `whatsapp`, `correo_contacto`, `sitio_web`, `instagram` |
| `ficha` | `telefono`, `whatsapp`, `sitio_web`, `instagram` |

No se guardan números inventados. Sin contacto, no se muestran botones.

---

## 11. C10 — Tarifas y tipos de boleto

### Regla aprobada

Un lugar o evento puede tener **varias tarifas**:

| Campo | Ejemplo |
|---|---|
| `nombre` | Adulto, Niño, Estudiante, INAPAM, Extranjero |
| `tipo_persona` | `adulto`, `nino`, `estudiante`, `inapam`, `general` |
| `precio` | 150.00 |
| `moneda` | MXN |
| `unidad` | `persona`, `vehiculo`, `grupo` |
| `condiciones` | “Con credencial vigente” |
| `vigencia_inicio`/`fin` | Temporada |
| `es_base` | La que usa el generador para estimar |

### Tabla propuesta

```sql
tarifa (
  id uuid PK,
  ficha_id uuid NOT NULL REFERENCES ficha(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  tipo_persona text NOT NULL,
  precio numeric(10,2) NOT NULL CHECK (precio >= 0),
  moneda char(3) NOT NULL DEFAULT 'MXN',
  unidad text NOT NULL DEFAULT 'persona',
  condiciones text,
  vigencia_inicio date,
  vigencia_fin date,
  es_base boolean NOT NULL DEFAULT false
)
```

- `ficha.precio_min`/`precio_max` se mantienen como resumen para filtros y ordenamiento.
- La UI muestra la lista de tarifas; el generador usa `es_base` o la más barata aplicable a `personas`.
- Si no hay tarifas, se usa `ficha.costo_estimado` o `categoria.costo_default`.
- Un evento puede tener tarifas por día o por tipo de acceso.
- “Gratis” = `es_gratis = true` y sin tarifas, o una tarifa con precio 0.

### Ejemplo

| Lugar | Tarifa | Precio |
|---|---|---|
| Boca de Túnel | Adulto | $120 |
| Boca de Túnel | Niño | $60 |
| Boca de Túnel | Estudiante | $90 |
| Feria del Maíz | Entrada general | $0 |

---

## 12. Impacto en el proyecto

| Cambio | Base de datos | API | Móvil | Admin | Generador |
|---|---|---|---|---|---|
| Perfiles de traslado | `traslado.perfil` | `modoTransporte` | Selector | — | Lee perfil |
| Lugares/servicios/actividades | `ficha.tipo`, `servicio`, `actividad` | `/servicios`, `/actividades` | Directorio y ficha | CRUD | Candidatos |
| Contacto | `prestador/negocio/ficha.telefono`, `whatsapp` | `enlaces` con herencia | Botones | Editar | — |
| Tarifas | `tarifa` | `GET/POST /fichas/:id/tarifas` | Lista de boletos | Editar | Tarifa base |
| Renta | `servicio.clase='renta'` | `/servicios` | Ficha del lugar | CRUD | Candidato |
| Jerarquía de lugares | `lugar_padre_id` | `GET /lugares/:id/hijos` | Ficha | — | Evita duplicados |
| Autoría y derivadas | `ruta_origen_id`, `version`, `atribucion` | `POST /rutas/:id/derivar` | “Usar como base” | Ver | — |
| Prestador en F1 | `prestador`, `negocio`, `servicio` | CRUD | Onboarding | Aprobar | Datos |
| Duraciones | `duracion_observada` | `GET /fichas/:id/duracion` | Rango | — | p50/p90 |
| Aportes/reseñas | `aporte`, `resena` | `POST /aportes`, `/resenas` | Al finalizar | Moderar | Feedback |

---

## 13. Plan de aplicación por olas

### Ola 1 — Definiciones y verdad (1 semana)

- Documento de definiciones (este).
- Renombrar en UI “Anfitrión” → “Prestador”.
- Decisión **Valhalla** registrada; `traslado.perfil` se implementa en la Ola 3.
- Contacto heredado: prestador → negocio → ficha.
- `es_ejemplo`, `destino`, reset de reseñas.
- No tocar aún `ficha` ni servicios.

### Ola 2 — Ontología y prestador (3–4 semanas)

- `ficha` con tipos `lugar`, `evento`, `actividad`, `servicio`.
- `prestador`, `servicio`, `actividad`, `lugar_padre_id`.
- `tarifa` (tipos de boleto) y contacto por ficha.
- `duracion_observada`, `aporte`.
- Onboarding de prestador (backend + móvil).
- Rutas derivadas (`ruta_origen_id`, `atribucion`).

### Ola 3 — Ruteo (1–2 semanas)

- Valhalla/OSRM y worker.
- `traslado` por perfil.
- `itinerario_parada` con polyline.
- Selector de modo en la app.

### Ola 4 — Reseñas y aportes (1–2 semanas, **aprobado en F1**)

- Check-in, reseñas, criterios, favoritos.
- Moderación y aportes.
- Agregados de duración.
- Reseñas verificadas o marcadas como semilla; nunca inventadas.

> El orden puede cambiar: si el prestador es prioritario, la Ola 2 va antes que el ruteo.

---

## 14. Decisiones

### Resueltas (2026-12-09)

| # | Decisión | Resultado |
|---|---|---|
| C-D1 | Motor de rutas | **Valhalla autoalojado** |
| C-D2 | Prestador completo en F1 | **Sí**, con perfil, negocio, servicios, horarios, fotos y suscripción |
| C-D3 | Reseñas y aportes en F1 | **Sí**, con moderación |
| C-D4 | Nombre visible | **Prestador** en UI; `anfitrion` interno |
| C-D6 | Servicios en el mapa | **Lugar o punto de encuentro**; área solo para móviles |
| C-D7 | Copiar ruta | **Crea ruta nueva** con atribución |
| C-D8 | Generador y Originals | **No**; solo el equipo cura |
| C-D9 | Jerarquía de lugares | **Sí**, con `lugar_padre_id` |
| C-D10 | Duraciones observadas | **Sí**, declaradas + aportes |
| C-D11 | Contacto | **En cada ficha con herencia** del prestador/negocio |
| C-D12 | Renta | **Servicio del lugar** |
| C-D13 | Boletos | **Tabla de tarifas** por lugar/evento |

### Pendientes

| # | Decisión | Opciones | Recomendación |
|---|---|---|---|
| C-D5 | Tarifa por km | $5 (PDF) / $3 (modelo) | Mantener $5 del PDF y hacerla configurable |
| C-D14 | ¿Reseñas anónimas? | Sí / No | No; siempre con cuenta, aunque se muestre el alias |
| C-D15 | ¿Aportes sin visita? | Sí / No | No; exige check-in o marcar como sugerencia no verificada |
| C-D16 | ¿Servicios de guía con varias zonas? | Una / Varias | Varias, con `area_cobertura` multipolígono |

---

## 15. Ejemplo completo: San José de Gracia

```text
Ruta “Tarde en San José” (comunitaria)
├─ Parada 1: Plaza Principal (lugar) — 30 min
├─ Parada 2: Presa (lugar) — 45 min
│  └─ Actividad: pescar (autoguiada) — 60 min
├─ Parada 3: Restaurante El Mirador (lugar) — 90 min
└─ Parada 4: Boca de Túnel (lugar) — 120 min
   ├─ Actividad: sendero del cañón (sendero, 2.5 km, dificultad media) — 90 min
   └─ Servicio: tirolesa (prestador Cooperativa) — 30 min

Traslados:
- Plaza → Presa: 8 min auto / 35 min caminando
- Presa → Restaurante: 5 min auto / 20 min caminando
- Restaurante → Boca: 12 min auto / 50 min caminando
```

- Si el usuario usa la ruta sin cambios, se guarda un `itinerario` con `origen_ruta_id`.
- Si cambia una parada y la publica, se crea una nueva `ruta` con `autor_id = usuario` y `ruta_origen_id = ruta original`.
- La ruta original conserva sus usos y su autor.
- El sendero no es la ruta: es una actividad dentro de Boca de Túnel.

---

## 16. Documentos actualizados

| Documento | Cambio |
|---|---|
| `docs/sistema/01_PRODUCTO_Y_ALCANCE.md` | Prestador, servicios, tarifas, reseñas y RF-22…RF-26 en F1 |
| `docs/sistema/03_MODELO_DE_DATOS.md` | `prestador`, `servicio`, `actividad`, `tarifa`, contacto, duraciones y autoría |
| `docs/sistema/04_API_REST.md` | E-31 en F1, E-47…E-57 y payloads nuevos |
| `docs/sistema/05_AUTENTICACION_Y_PERFILES.md` | “Prestador” visible y capacidades |
| `docs/sistema/06_APP_MOVIL.md` | Pantallas de prestador, servicios, tarifas y aportes |
| `docs/sistema/07_OFFLINE_SYNC.md` | Sync de servicios, tarifas y aportes |
| `docs/sistema/08_PANEL_ADMIN.md` | Moderación y gestión de prestadores |
| `docs/sistema/12_PRUEBAS.md` | Pruebas nuevas |
| `docs/sistema/13_ROADMAP.md` | Olas y decisiones resueltas |
| `docs/planes/MODELO-DATOS-FASE1-V2-ADAPTADO.md` | Tablas y reglas nuevas |
