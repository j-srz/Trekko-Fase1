# 06 · App móvil

**Estado:** ✅ Fase 1 en código · 🟡 pendiente validación en dispositivo y datos reales

---

## 1. Stack

| Elemento | Versión / decisión |
|---|---|
| Expo SDK | 58 |
| React Native | 0.88.1 |
| React | 19.3.0 |
| Router | `expo-router` (file-based) |
| Estado global | Zustand 5 |
| Base local | WatermelonDB 0.28.0 (parcheada, `jsi: false`) |
| Mapas | `react-native-maps` 1.29.11 |
| Ubicación | `expo-location` 58.0.22 (solo primer plano) |
| Seguridad | `expo-secure-store` |
| Conectividad | `@react-native-community/netinfo` |
| Tipografía | Fuente del sistema, escalable |

---

## 2. Estructura

```text
apps/mobile/
├─ app/                      Rutas de expo-router
│  ├─ _layout.tsx            Guardia de sesión e hidratación
│  ├─ index.tsx              Redirección inicial
│  ├─ (auth)/                login, registro, aviso
│  ├─ (tabs)/                inicio, directorio, itinerario, perfil
│  ├─ mapa.tsx               Mapa (ruta profunda)
│  ├─ poi/[id].tsx           Ficha de POI
│  ├─ ruta/[id].tsx          Detalle de ruta
│  ├─ itinerario/            nuevo, [id], editar/[id]
│  └─ perfil/editar.tsx      Edición de nombre
├─ src/
│  ├─ core/                  api, db, sync, tema, i18n, a11y
│  ├─ features/              auth, catalogo, inicio, itinerarios, mapa
│  └─ shared/ui/             componentes base
└─ test/                     helpers, dobles, configuración
```

Regla: `Screen → hook → service`. Las pantallas no llaman al API ni a la base directamente.

---

## 3. Navegación

### Pestañas actuales

1. **Inicio**
2. **Directorio**
3. **Itinerario**
4. **Cuenta** (botón circular separado)

El **Mapa** ya no es pestaña: se abre desde Inicio y Directorio como ruta profunda. Esto difiere de la Figura 17 del PDF (Inicio · Grupos · Mapa · Perfil) y es una decisión de UI-01.

### Pantallas

| Pantalla | Contenido | Estado |
|---|---|---|
| Login | Correo, contraseña, mostrar contraseña | ✅ |
| Registro | Nombre, correo, contraseña, aviso | ✅ |
| Aviso de privacidad | Texto y aceptación | 🟡 Borrador |
| Inicio | Rutas destacadas, buscador, accesos | ✅ |
| Directorio | Filas, filtros y carga incremental | ✅ |
| Mapa | Pines, clustering, filtros, hoja de POI | 🟡 Sin clave Android no pinta teselas |
| Ficha de POI | Fotos, horario, costo, contacto, “Cómo llegar” | ✅ Contacto con origen y badge de datos de ejemplo; sin reseñas inventadas |
| Itinerario | Generador y listado | ✅ |
| Detalle de itinerario | Paradas, tiempos, costos, mapa | ✅ |
| Editar itinerario | Ajustes manuales | ✅ |
| Detalle de ruta | Paradas, estadísticas, “Usar esta ruta” | ✅ |
| Cuenta | Nombre, correo, roles, logout | ✅ |
| Editar perfil | Nombre visible | ✅ |
| Prestador: panel | Estado del perfil, accesos y CTA de alta | ✅ OLA-2 (online) |
| Prestador: perfil | Datos de persona/empresa, contacto, idiomas | ✅ OLA-2 (online) |
| Prestador: mi negocio | Datos, suscripción de solo lectura y lugares | ✅ OLA-2 (online) |
| Prestador: lugar | Dirección, ubicación, contacto y horario semanal | ✅ OLA-2 (online) |
| Prestador: servicios | Servicios, actividades y rentas | ✅ OLA-2 (online) |
| Prestador: tarifas | Adulto, niño, estudiante, etc.; base única | ✅ OLA-2 (online) |
| Prestador: fotos | Alta por URL y portada | ✅ OLA-2 (sin subida) |
| Prestador: suscripción | Plan, estado y vigencia de solo lectura | ✅ OLA-2 (alta con el equipo) |
| Detalle de ficha | Servicio/actividad, tarifas, duración, media y contacto con origen | ✅ OLA-2 (online) |
| Prestador público | Perfil verificado, idiomas, contacto y servicios | ✅ OLA-2 |
| Aportes y reseñas | Check-in → reseña → aporte; semilla marcada | ✅ OLA-2 (online) |
| Usar ruta como base | Copiar y modificar con atribución | ✅ OLA-2 |
| Grupos | — | ⬜ Fase 2 |
| Viaje Activo | — | ⬜ Fase 2 |

---

## 4. Sistema de diseño

### Paleta

| Token | Valor |
|---|---|
| Azul profundo | `#0A3641` |
| Verde aventura | `#00A86B` |
| Terracota | `#F4A261` |
| Blanco hueso | `#F8F9FA` |
| Fondo | `#FAF8F5` |
| Superficie | `#FFFFFF` |
| Texto secundario | `#4A5A5F` |
| Error | `#8C1D18` |

### Reglas

- Esquinas: tarjetas 16 px, botones 12 px, píldoras para tabs/chips.
- Margen lateral 24 px.
- Barra inferior flotante tipo píldora.
- Iconos decorativos con `shared/ui/icono.tsx` y `accessibilityElementsHidden`.
- Nunca transmitir estado solo por color: siempre texto o icono.

---

## 5. Datos y estado

- La UI lee primero de WatermelonDB.
- `usePois`, `usePoi`, `useItinerarios`, `useRutasDestacadas` se suscriben a observables.
- El `SyncService` corre al autenticar y al recuperar señal.
- `meta_sync.ultima_sincronizacion` alimenta el banner offline.
- Los filtros son locales; no golpean el API.
- El detalle de POI se cachea al abrirlo; offline funciona para lo ya abierto.
- El esquema local v3 guarda `es_ejemplo`, `destino_id` y `contacto_origen`.
- La tarjeta y la ficha muestran «Datos de ejemplo» cuando `esEjemplo = true`.
- La ficha indica si el contacto viene del lugar o del negocio; sin contacto no se muestran botones.

---

### 5.1 Modo prestador (Fase 1)

Flujo:

1. La cuenta activa “Soy prestador” y acepta términos.
2. Completa perfil: persona/empresa, contacto, idiomas, foto.
3. Registra su negocio o reclama uno existente.
4. Asocia un lugar (pin) o define punto de encuentro.
5. Declara servicios, actividades y rentas: qué ofrece, duración, precio, capacidad, horario, fotos.
6. Define tarifas (adulto, niño, estudiante…).
7. Elige plan gratuito o Premium y paga.
8. El admin verifica; el prestador ve el estado.

Reglas de UI:

- El contacto se muestra con su origen: “Contacto del lugar”, del negocio o del prestador.
- Un servicio sin lugar fijo se muestra con punto de encuentro o área, no con un pin inventado.
- La renta aparece como servicio del lugar.
- El prestador no puede editar datos de otro negocio.

**Implementación OLA-2 (2026-12-10):**

- El panel vive en `app/prestador/**` y se abre desde Cuenta («Soy prestador»). Es **online-only**: sin red muestra error con reintento real y no cachea estas entidades.
- El alta crea el prestador y otorga el rol `anfitrion`; `GET /prestadores/mio` 403/404 se muestran como «sin perfil» con CTA.
- «Mi negocio» administra el primer negocio devuelto por `GET /negocios/mio` y anuncia si hay más; la suscripción es de **solo lectura** (A-03 sigue en el panel admin).
- Lugares: dirección estructurada, ubicación manual o GPS en primer plano y editor de horario semanal (sin excepciones en móvil todavía).
- Servicios/actividades/rentas y tarifas usan los endpoints E-49…E-51; la tarifa base única y los errores 400/409 se muestran con el mensaje del API.
- Fotos: solo por URL (`POST /media`), sin cámara ni subida.
- El explorador tiene `app/ficha/[id]` (servicio/actividad), `app/prestador-publico/[id]`, reseñas con semilla marcada, favoritos, «Ya estuve aquí» (check-in → reseña → aporte, `opId` idempotente) y «Usar como base» en rutas.
- **OLA-4-B2:** el directorio filtra por **Lugar / Actividad / Servicio** sobre la caché v4; las tarjetas de servicios y actividades abren `app/ficha/[id]`.
- **OLA-4-B2:** si la reseña o el aporte fallan por red, se guardan en `resenas`/`aportes` y en `cola_sync`; al recuperar señal se envían con su `opId` y el servidor no los duplica. El check-in sigue siendo online (requiere visita).

### 5.2 Ruteo y modo de transporte (Ola 3)

- El formulario de itinerario ofrece **Auto**, **Caminando** y **Bicicleta** y envía `modoTransporte`; los itinerarios antiguos con `medioTransporte` se leen igual (`a_pie → caminando`).
- El resultado y el detalle muestran el modo, la distancia total y, por parada, metros/minutos/costo y la insignia **«Estimado»** cuando no hubo matriz real.
- El mapa dibuja la polyline de Valhalla si existe; si no, una línea recta punteada entre paradas.
- El detalle de un itinerario guardado se dibuja **sin red** desde `propuesta_json` y las coordenadas cacheadas de los POIs; no hay migración WatermelonDB nueva.
- El detalle de ruta pide `GET /rutas/:id` solo con conexión para obtener polylines; sin red usa la copia local y la línea recta.
- Comparar dos modos en la misma ficha (p. ej. coche vs caminando) queda pendiente de un contrato que devuelva ambos perfiles por par.

## 6. Mapa y ubicación

- Provider Google en Android; Apple Maps en iOS si no hay clave.
- `GOOGLE_MAPS_API_KEY` vive en `app.config.ts` y en EAS; nunca en git.
- Sin clave, Android muestra un aviso en lugar del mapa (no debe crashear).
- Clustering propio por rejilla 8×8; no se usa librería externa.
- El permiso de ubicación se pide solo al pulsar “Usar mi ubicación”.
- Nunca se solicita permiso en segundo plano ni `watchPositionAsync`.
- La distancia se recalcula en cliente (haversine) y solo se muestra si el origen es la ubicación real.
- El mapa base sin conexión depende del caché del SDK; no se promete cobertura total (D-14).

---

## 7. Offline

- Banner “Sin conexión” con fecha del último sync.
- Catálogo, ficha cacheada, itinerarios y rutas guardadas funcionan sin red.
- Generación local con `@trekko/itinerario-core` y paridad con el servidor.
- Cola `cola_sync` con reintentos y backoff.
- Errores locales (`ErrorApi.statusCode === 0`) se marcan reintentables.

Detalle completo en `07_OFFLINE_SYNC.md`.

---

## 8. Accesibilidad

- Etiquetas en todos los controles; roles `button`, `tab`, `header`, `alert`.
- `accessibilityState` para seleccionado/deshabilitado.
- Contraste mínimo 4.5:1 en texto.
- Áreas táctiles 44 pt iOS / 48 dp Android.
- Fuente escalable (`allowFontScaling`).
- Anuncios de error: iOS con `core/a11y/anuncios.ts`; Android con `accessibilityLiveRegion`.
- `Banner` expone el mensaje como `alert` y deja el botón “Reintentar” fuera del grupo `accessible`.
- Validación en VoiceOver/TalkBack y fuente al 200 %: 🟡 pendiente en dispositivo.

---

## 9. i18n

- Textos en `core/i18n/es.ts` con claves tipadas.
- `react/jsx-no-literals` obliga a no escribir texto suelto en JSX.
- Fechas y moneda con `Intl` en `es-MX`.
- No hay otros idiomas todavía.

---

## 10. Estados de pantalla

Toda pantalla con datos debe cubrir:

- Cargando.
- Vacío con acción.
- Error con reintento real.
- Sin conexión.
- Contenido.

Las mutaciones (generar, guardar, usar ruta, eliminar, logout, ubicación) tienen guarda `useRef` contra doble envío.

---

## 11. Build y distribución

- `eas.json` con perfiles `development`, `preview` (APK) y `production` (AAB).
- `appVersionSource: "remote"`.
- `EXPO_PUBLIC_API_URL` y `GOOGLE_MAPS_API_KEY` son variables/secretos de EAS.
- `expo export` pasa para Android/iOS.
- ⬜ No se ha ejecutado `eas build` ni instalado en tiendas.
- El development build local en Windows falló por rutas largas/AGP; usar EAS o una ruta corta sin espacios.

---

## 12. Pendientes

1. Datos reales con contacto y fotos (30 POIs, Ola 1).
2. `GOOGLE_MAPS_API_KEY` configurada.
3. Validación en device: a11y, offline, arranque en frío y flujos nuevos de Ola 2.
4. Grupos y Viaje Activo (Fase 2).
5. Offline de check-in y de las entidades del prestador (hoy online-only); reseñas/aportes ya se encolan con `opId` (OLA-4-B2).
6. Subida/borrado real de fotos y editor de área de cobertura GeoJSON.
7. Build `preview` y tiendas; la APK vigente es anterior a Ola 2 y no soporta `ficha`.
