# Rendimiento de Fase 1 — FRONT-07

**Fecha:** 2026-11-25 · **Rama:** `step/FRONT-07`
**Objetivo (§3.12):** lista de 300+ POIs fluida, arranque en frío < 3 s en gama
media y sin fugas de suscripciones de WatermelonDB.

## Cambios aplicados

- `FlatList` de Inicio con render por lotes: `initialNumToRender` 12,
  `maxToRenderPerBatch` 12, `windowSize` 7, `updateCellsBatchingPeriod` 50 ms y
  `removeClippedSubviews` solo en Android.
- `PoiTarjeta` sigue memorizada (`memo`) y las claves son el `id` estable del
  POI; el render de fila es un `useCallback` que no cambia entre renders.
- La lista se calcula en memoria desde la caché local; los filtros no hacen
  peticiones y están cubiertos por una prueba con 300 POIs.
- Las suscripciones de WatermelonDB se cancelan en el `cleanup` de cada hook
  (`usePois`, `usePoisCercanos`, `useItinerarios`, `useItinerarioDetalle`,
  `useRutasDestacadas`); las pruebas de hooks montan/desmontan y verifican la
  cancelación.

## Evidencia local

| Prueba | Resultado |
|---|---|
| `filtrarPois` con 300 POIs y filtros combinados | ✅ 300/300 y subconjunto correcto (`filtros.test.ts`) |
| `FlatList` con 300 POIs renderiza sin error y respeta el lote inicial | ✅ `inicio.test.tsx` |
| Suscripciones canceladas al desmontar | ✅ pruebas de hooks con dobles |
| Bundle de producción Android/iOS | ✅ `expo export` (ver `PROGRESO.md`) |

No se reportan milisegundos de arranque en frío: no hay dispositivo de gama
media disponible (F0101-19). Medir con el build `preview` no es un requisito
que se pueda cumplir en esta máquina.

## Protocolo de medición en dispositivo

1. Instalar el build `preview` en un Android de gama media (p. ej. 4 GB RAM) y
   un iPhone de referencia.
2. Con la app cerrada y el catálogo ya sincronizado, medir 5 arranques en frío
   con `adb shell am start -W com.trekko.app` (Android) o Instruments (iOS).
   Anotar `TotalTime`/`Launch Time`; mediana < 3 000 ms.
3. Abrir Inicio con 300+ POIs y desplazar rápido hasta el final. Verificar que
   no hay saltos > 16 ms perceptibles ni celdas en blanco; usar el profiler de
   React Native DevTools si hay dudas.
4. Con el profiler de memoria, abrir y cerrar Inicio, Mapa y Mis itinerarios 10
   veces. La memoria no debe crecer de forma monotónica; comprobar que no
   quedan observadores tras desmontar.
5. Repetir con fuente al 200 % (puede reducir el número de tarjetas visibles,
   no debe romper el scroll).
6. Registrar resultados en `qa/evidencia-rendimiento-<fecha>.md`.

## Riesgos

- El catálogo F1 tiene 12 POIs demo; la prueba de 300+ usa fixtures. El
  rendimiento real con 5 000 POIs solo está medido en el API (BACK-03), no en
  la app.
- `removeClippedSubviews` puede recortar sombras o contenido absoluto en
  Android; se activa solo allí y se valida en dispositivo.
- El arranque incluye la restauración de sesión y el primer sync en segundo
  plano; el sync no bloquea la UI, pero sí consume CPU tras el primer frame.
