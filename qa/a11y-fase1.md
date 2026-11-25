# Auditoría de accesibilidad — Fase 1 (FRONT-07)

**Corte:** H4 · **Fecha:** 2026-11-25 · **Rama:** `step/FRONT-07`
**Alcance:** todas las pantallas de `apps/mobile` y los componentes compartidos.
**Criterio:** WCAG 2.1 AA (4.5:1 texto normal, 3:1 texto grande), áreas táctiles
≥ 44 pt / 48 dp, fuente del sistema al 200 %, nada comunicado solo por color.

## Cómo leer esta tabla

- ✅ **Auto** = verificado por prueba automatizada o por el código del componente.
- ⏳ **Device** = requiere VoiceOver/TalkBack, fuente del sistema al 200 % o
  inspección táctil en un dispositivo real. Pendiente por F0101-19 (sin build
  nativo en esta máquina); el procedimiento está al final.
- Un `⏳` no se reporta como cumplido: la checklist global no está cerrada al
  100 % hasta ejecutar la validación manual.

## Checklist por pantalla

| Pantalla | Orden de lectura VO/TB | Labels/roles/estados | Imágenes con alt | Contraste | Área táctil | 200 % | No solo color | Errores anunciados | Evidencia |
|---|---|---|---|---|---|---|---|---|---|
| Arranque / guardia (`app/_layout`, `app/index`) | ⏳ Device | ✅ Auto: `Cargando` con `progressbar` y etiqueta; redirección sin contenido mudo | n/a | ✅ Auto: tokens | n/a | ✅ Auto: `Cargando` sin alturas fijas | n/a | n/a | `useSesion.test.tsx`, `pantallas.test.tsx` |
| Login (`(auth)/login`) | ⏳ Device | ✅ Auto: campos con etiqueta/pista, botón con `busy`/`disabled`, mostrar contraseña con `selected` | n/a | ✅ Auto | ✅ Auto: `Campo`/`Boton` con `tactil.minimo` | ✅ Auto: textos con `allowFontScaling`; layout en columna | ✅ Auto: errores con texto | ✅ Auto: `Campo` anuncia en iOS + `liveRegion` | `FormularioLogin.test.tsx`, `campo.test.tsx` |
| Registro (`(auth)/registro`) | ⏳ Device | ✅ Auto: checkbox con rol/estado, enlace de aviso, botón con `busy` | n/a | ✅ Auto | ✅ Auto | ✅ Auto | ✅ Auto: error de aviso con texto | ✅ Auto | `FormularioRegistro.test.tsx`, `CasillaAviso` |
| Aviso de privacidad (`(auth)/aviso-privacidad`) | ⏳ Device | ✅ Auto: encabezados por sección; enlaces con rol de enlace | n/a | ✅ Auto | ✅ Auto | ✅ Auto: párrafos fluidos | n/a | n/a | `pantallas.test.tsx` |
| Inicio (`(tabs)/inicio`) | ⏳ Device | ✅ Auto: tarjeta = un solo botón con etiqueta completa; pista «Ver la ficha»; banner `alert` separado del botón | Fotos no aplican en la lista | ✅ Auto | ✅ Auto: tarjeta completa + `Boton`/`Chip` | ✅ Auto: `flat` con `flexShrink`, sin alturas fijas | ✅ Auto: estado abierto/cerrado con icono + texto; destacado con texto | ✅ Auto: `Banner` anuncia; filtros vacíos explican y ofrecen limpiar | `inicio.test.tsx`, `PoiTarjeta.test.tsx` |
| Grupos (`(tabs)/grupos`) | ⏳ Device | ✅ Auto: `EstadoVacio` con rol `summary` y etiqueta | Icono decorativo oculto | ✅ Auto | n/a | ✅ Auto | n/a | n/a | `pantallas.test.tsx` |
| Mapa (`(tabs)/mapa`) | ⏳ Device | ✅ Auto: pines y grupos con etiqueta/pista; hoja modal con `accessibilityViewIsModal`; botones con estado | n/a (mapa base no es contenido informativo) | ✅ Auto | ✅ Auto: pin 48 dp, grupos 52 dp, `Boton`/`Chip` | ⏳ Device: etiquetas de pin a 2 líneas | ✅ Auto: categoría por icono + forma + etiqueta; abierto/cerrado con texto | ✅ Auto: banner y tarjeta de ubicación anuncian; `Banner` separa el reintento | `mapa.test.tsx`, `MapaPois.test.tsx`, `HojaPoi.test.tsx` |
| Perfil (`(tabs)/perfil`) | ⏳ Device | ✅ Auto: encabezado, texto de sesión y botón `busy`/`disabled` | n/a | ✅ Auto | ✅ Auto | ✅ Auto | n/a | n/a (cierre best-effort) | `perfil.test.tsx` |
| Ficha de POI (`poi/[id]`) | ⏳ Device | ✅ Auto: encabezados de sección, fotos con «Foto de …», botones de contacto con etiqueta | ✅ Auto: `accessibilityLabel` por foto | ✅ Auto | ✅ Auto | ✅ Auto: filas con `flexShrink`, fotos con desplazamiento | ✅ Auto: abierto/cerrado y punto seguro con texto/icono | ✅ Auto: `Banner` + error de enlace anunciado | `ficha.test.tsx`, `BotonesContacto.test.tsx` |
| Mis itinerarios (`itinerario/index`) | ⏳ Device | ✅ Auto: tarjeta con etiqueta resumen + pista; borrado con `busy` y bloqueo del resto | n/a | ✅ Auto | ✅ Auto | ✅ Auto | ✅ Auto: estado de sync con icono + texto | ✅ Auto: `Banner` con reintento | `useItinerarios` (nuevas guardas), `Banner` |
| Nuevo itinerario (`itinerario/nuevo`) | ⏳ Device | ✅ Auto: formulario con etiquetas/pistas; resultado con encabezados y resumen accesible | n/a | ✅ Auto | ✅ Auto | ✅ Auto | ✅ Auto: presupuesto con texto e icono | ✅ Auto: `Campo` + `Banner` con reintento contextual | `FormularioItinerario.test.tsx`, `ResultadoItinerario.test.tsx`, `hooks-robustez.test.tsx` |
| Detalle de itinerario (`itinerario/[id]`) | ⏳ Device | ✅ Auto: encabezados, estado de sync textual, borrado con confirmación nativa | n/a | ✅ Auto | ✅ Auto | ✅ Auto | ✅ Auto | ✅ Auto: `Banner` con reintento | `hooks-robustez.test.tsx` |
| Ruta Originals (`ruta/[id]`) | ⏳ Device | ✅ Auto: encabezados, paradas con texto, campo de fecha con error, botón `busy` | n/a | ✅ Auto | ✅ Auto | ✅ Auto | ✅ Auto | ✅ Auto: `Campo` + `Banner` con reintento | `pantallas` de rutas, `useUbicacion`/`Banner` |
| Pestañas (`(tabs)/_layout`) | ⏳ Device | ✅ Auto: `tabBarAccessibilityLabel` por pestaña; iconos decorativos ocultos | n/a | ✅ Auto | ✅ Auto (tab bar nativa) | ✅ Auto | ✅ Auto: etiqueta siempre visible | n/a | `pantallas.test.tsx` |
| Componentes base (`src/shared/ui`) | n/a | ✅ Auto: `Boton`/`Chip`/`Campo`/`Banner`/`EstadoVacio`/`Cargando` con roles/estados/labels | ✅ Auto: `Icono` oculto al lector | ✅ Auto: matriz de pares en `tokens.test.ts` | ✅ Auto: `tactil.minimo` | ✅ Auto: `allowFontScaling` y sin alturas fijas de texto | ✅ Auto | ✅ Auto: `useAnuncioAccesible` + `liveRegion` | `src/shared/ui/__tests__`, `anuncios.test.ts` |

## Pares de contraste verificados (AA 4.5:1)

| Texto | Fondo | Razón |
|---|---|---|
| `textoPrimario` #0A3641 | `superficie` / `blancoHueso` | 12.99 / 12.32 |
| `textoSecundario` #4A5A5F | `superficie` / `blancoHueso` | 7.19 / 6.83 |
| `verdeAventuraTexto` #00754A | `superficie` / `errorFondo` / `avisoFondo` | 5.76 / 5.04 / 5.30 |
| `terracotaTexto` #9A4F0F | `avisoFondo` / `superficie` | 5.52 / 6.00 |
| `avisoTexto` #7A4E00 | `avisoFondo` | 6.62 |
| `errorTexto` #8C1D18 | `errorFondo` / `superficie` | 7.97 / 9.11 |
| `textoInverso` #FFFFFF | `verdeAventuraTexto` / `azulProfundo` / `terracotaTexto` | 5.76 / 12.99 / 6.00 |

Los estados deshabilitados usan opacidad 0.5; son controles inactivos y no
transmiten información necesaria para completar la tarea (siempre hay texto y
un estado accesible `disabled`).

## Correcciones aplicadas en FRONT-07

1. **Banner**: el contenedor ya no es `accessible` completo; el mensaje es un
   nodo `alert` y el botón «Reintentar» queda fuera, enfocable por TalkBack.
2. **Anuncios iOS**: `core/a11y/anuncios.ts` + `useAnuncioAccesible` anuncian
   errores con `AccessibilityInfo.announceForAccessibility` (Android conserva
   `accessibilityLiveRegion`, sin doble locución).
3. **Iconos decorativos**: nuevo `shared/ui/icono.tsx` con
   `accessibilityElementsHidden`/`importantForAccessibility` para que los
   glifos no se anuncien como elementos mudos.
4. **Áreas táctiles**: pin del mapa a 48 dp; `Chip` con padding vertical;
   acción de `Campo`, `Boton`, `CasillaAviso` y tarjetas ya cumplían.
5. **200 %**: se eliminaron dependencias de altura fija en textos; la etiqueta
   del pin admite 2 líneas; `Chip` reduce texto en lugar de recortarlo.
6. **No solo color**: se mantiene icono + texto en abierto/cerrado, destacado,
   sync, offline, presupuesto y pestañas.
7. **Errores anunciados**: formularios (`Campo`, `CasillaAviso`), contacto,
   ficha, banners y tarjeta de ubicación.

## Validación manual pendiente (procedimiento)

Para cada pantalla, con build `development` en Android e iOS:

1. Activar TalkBack / VoiceOver y recorrer la pantalla de arriba a abajo.
   Comprobar que el orden sigue el contenido visual y que no hay nodos sin
   etiqueta ni tarjetas duplicadas.
2. Con el lector activo, provocar un error de red (modo avión) y confirmar que
   el mensaje se anuncia y que «Reintentar» es enfocable y accionable.
3. Ajustes del sistema → tamaño de fuente al 200 %. Recorrer de nuevo: sin
   recortes, solapes ni texto cortado en pines, chips, botones y tarjetas.
4. Medir áreas táctiles con el inspector de accesibilidad (≥ 44 pt / 48 dp).
5. Confirmar que abierto/cerrado, destacado, offline, pendiente y «fuera de
   presupuesto» se distinguen sin color (texto e icono).
6. Registrar el resultado en la columna «Device» de esta tabla y adjuntar
   captura o grabación en `qa/evidencia-a11y-<fecha>/`.

## Riesgos residuales

- El mapa base y los pines nativos dependen del SDK de Google/Apple; la
  auditoría de VoiceOver sobre pines requiere dispositivo (F0101-19).
- La fuente al 200 % en iOS con nombres de municipio largos puede requerir
  ajustes finos de `maxWidth` en los pines; se valida en el paso 3.
- Los tests automatizados no simulan el orden real de VoiceOver/TalkBack; solo
  comprueban etiquetas, roles, estados y separación de nodos.
