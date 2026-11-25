# Robustez de Fase 1 — auditoría y correcciones (FRONT-07)

**Fecha:** 2026-11-25 · **Rama:** `step/FRONT-07`
**Criterio (§3.12):** botones deshabilitados durante peticiones, sin doble
envío, errores claros con «Reintentar», estados vacío/cargando/error en todas
las listas, red intermitente y app que no se rompe con datos nulos.

## Matriz de flujos

| Flujo | Petición bloquea UI | Doble envío | Error con «Reintentar» | Vacío | Cargando | Sin red | Datos nulos |
|---|---|---|---|---|---|---|---|
| Login | ✅ `Boton cargando` | ✅ `useRef` (ya existía) | ✅ solo si es reintentable | n/a | ✅ | ✅ mensaje específico | ✅ |
| Registro | ✅ | ✅ `useRef` (ya existía) | ✅ | n/a | ✅ | ✅ | ✅ |
| Inicio / directorio | ✅ refresco | ✅ `useRef` en `recargar` | ✅ banner | ✅ con filtros vs sin datos | ✅ | ✅ banner + caché | ✅ horario/contacto/fotos ausentes |
| Ficha de POI | ✅ refresco | ✅ `useRef` en `actualizar` | ✅ banner + enlace | ✅ no encontrada | ✅ | ✅ copia local | ✅ `''`, `null`, arrays vacíos |
| Mapa | ✅ refresco con secuencia | ✅ solicitud de ubicación con `useRef` | ✅ banner | ✅ «sin lugares» | ✅ | ✅ pines cacheados + banner | ✅ sin municipios → centro de respaldo |
| Generar itinerario | ✅ | ✅ **nuevo** `useRef` | ✅ banner (catálogos, generación o guardado) | ✅ catálogos vacíos | ✅ | ✅ generador local | ✅ sin candidatos → `SIN_CANDIDATOS` |
| Guardar itinerario | ✅ | ✅ **nuevo** `useRef` | ✅ banner | n/a | ✅ texto del botón | ✅ cola offline | ✅ título opcional |
| Mis itinerarios | ✅ | ✅ **nuevo** `useRef`; demás borrados deshabilitados | ✅ banner | ✅ | ✅ **nuevo** `Cargando` | ✅ lista local | ✅ motivo/título nulos |
| Detalle de itinerario | ✅ borrado | ✅ **nuevo** `useRef` | ✅ **nuevo** «Reintentar» | ✅ no encontrado | ✅ **nuevo** mensaje | ✅ local | ✅ |
| Ruta Originals | ✅ | ✅ **nuevo** `useRef` en «Usar esta ruta» | ✅ **nuevo** «Reintentar» | ✅ sin paradas | ✅ **nuevo** mensaje | ✅ aviso + caché | ✅ autor/descripción vacíos |
| Cerrar sesión | ✅ | ✅ **nuevo** `useRef` | best-effort | n/a | ✅ | ✅ cierra igual | ✅ |

## Hallazgos y correcciones

1. **Doble envío en acciones que crean datos**: `useGenerarItinerario`,
   `useGuardarItinerario`, `useRuta.usar`, `useItinerarios.eliminar`,
   `useItinerarioDetalle.eliminar` y el cierre de sesión dependían del estado de
   React, que se actualiza en el siguiente render. Se añadieron guardas
   `useRef` para que dos toques en el mismo frame no dupliquen la operación.
2. **Reintento ausente**: el detalle de itinerario y el de ruta mostraban el
   error sin acción. Ahora usan `recargar` (re-suscripción / relectura).
3. **Cargando vs vacío**: `RutasDestacadas` decía «no hay rutas» durante la
   primera lectura; ahora distingue cargando, error, vacío con red y vacío sin
   red. La lista de itinerarios muestra `Cargando` antes del estado vacío.
4. **Borrado concurrente**: mientras un itinerario se elimina, los demás
   botones de borrado quedan deshabilitados (no solo el de la fila pulsada).
5. **Ubicación denegada permanentemente**: se muestra el detalle específico y
   «Abrir ajustes» (`Linking.openSettings`) en lugar de repetir un diálogo que
   el sistema ya no mostrará.
6. **Errores anunciados**: ver `qa/a11y-fase1.md` (anuncio iOS + `liveRegion`).
7. **Datos nulos**: se revisaron ficha, ruta, itinerario y mapa; no hay accesos
   sin comprobación a `horario`, `contacto`, `fotos`, `autor`, `paradas`,
   `politica`, `motivoRechazo` ni `negocio`.

## Pruebas añadidas

- `src/core/a11y/__tests__/anuncios.test.ts` y `use-anuncio.test.tsx`.
- `src/features/itinerarios/hooks/__tests__/hooks-robustez.test.tsx`
  (generar, guardar, usar ruta y eliminar con doble toque).
- `src/features/mapa/hooks/__tests__/useUbicacion.test.tsx`: doble solicitud y
  apertura de ajustes.
- `src/features/itinerarios/services/__tests__/flujo-fase1.test.ts`: flujo
  completo con fallo de red y recuperación.

## Pendiente de dispositivo

- Probar red intermitente real (pérdida de paquetes, cambio Wi-Fi/datos) con el
  build `preview`; el motor de sync ya tiene candado y backoff (FRONT-02).
- Verificar que los diálogos nativos (confirmación de borrado y permiso de
  ubicación) se comportan igual en Android e iOS.
- Repetir el flujo E2E de `qa/e2e/03-offline-android.yaml` en un dispositivo.
