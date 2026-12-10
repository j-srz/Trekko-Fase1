# Checklist de tiendas — Fase 1 (FRONT-07)

**Fecha:** 2026-11-25 · **Rama:** `step/FRONT-07`
**Estado:** pendiente de activos de marca y cuenta de desarrollador. No se
generaron iconos, capturas ni textos legales definitivos.

## Bloqueantes para publicar

| # | Elemento | Requisito | Estado | Responsable |
|---|---|---|---|---|
| 1 | Icono de app | 1024×1024 PNG sin transparencia (iOS) y adaptive icon 432×432 (Android) | ⏳ Pendiente: no hay activo de marca aprobado | Diseño |
| 2 | Splash | Imagen y color de fondo alineados a la marca | ⏳ Pendiente | Diseño |
| 3 | Capturas | 6.7"/6.5" iPhone y Android (mín. 4 por tienda) | ⏳ Pendiente: requieren build `preview` | QA + Diseño |
| 4 | Política de privacidad | URL pública y texto validado legalmente; la app muestra un **borrador** `VERSION_AVISO_PRIVACIDAD = '2026-11-24'` | ⏳ Pendiente de legal (F0303-11) | Legal |
| 5 | Permisos justificados | Ubicación solo en uso (`NSLocationWhenInUseUsageDescription` y `ACCESS_*_LOCATION`); sin ubicación en segundo plano | ✅ Texto y manifiesto listos; revisar en la ficha de tienda | Móvil |
| 6 | Ficha de tienda | Nombre, subtítulo, descripción, categoría, palabras clave, correo de soporte | ⏳ Pendiente de contenido | Producto |
| 7 | Clasificación de edad | Cuestionario de contenido (viajes/negocios, sin contenido sensible) | ⏳ Pendiente | Producto |
| 8 | Cuenta de desarrollador | Google Play Console y Apple Developer Program | ⏳ Pendiente de alta y pago | Operación |
| 9 | Firma y builds | `eas build --profile production` + `eas submit` | ⏳ Pendiente de EAS (ver `qa/eas-checklist.md`) | Móvil |
| 10 | Data safety / App Privacy | Declarar ubicación, correo y datos de uso; no se venden datos | ⏳ Borrador en el aviso; completar formularios | Legal |

## Contenido que ya cumple

- Nombre y slug: `Trekko`, `trekko`; bundle/package `com.trekko.app`.
- Tema claro único; sin contenido generado por usuarios en F1.
- Ubicación: solo primer plano, solicitada por acción del usuario; nunca en
  segundo plano (`qa/a11y-fase1.md` y FRONT-05).
- Sin compras dentro de la app en F1 (la suscripción de anfitriones es un panel
  interno, no IAP).
- Enlaces de contacto y mapas salen a apps externas; no se recogen datos de
  terceros.

## Capturas sugeridas (cuando exista build)

1. Inicio con buscador, filtros y Trekko Originals.
2. Ficha de una fonda con horario y botones de contacto.
3. Mapa con pines por categoría y hoja de POI.
4. Generador de itinerario con presupuesto y resultado.
5. Mis itinerarios con estado «Pendiente de sincronizar».
6. Modo sin conexión (banner + caché).

## Notas

- No inventar iconos ni capturas con datos falsos que parezcan reales; usar el
  catálogo real de `seeds/pois` y no etiquetas o prefijos demo en la ficha pública.
- La política de privacidad debe describir el tratamiento real (anonimización,
  no venta de datos y borrado local al cerrar sesión).
