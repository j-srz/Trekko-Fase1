# Guion de pruebas guiadas — Fase 1 (FRONT-07)

**Formato:** 5–8 sesiones moderadas de 25–35 min · **Build:** `preview` en
dispositivo real · **Registro:** observaciones + SUS (`qa/sus-plantilla.md`).

## Antes de empezar

1. Confirmar que el dispositivo tiene red y que el catálogo se sincronizó al
   menos una vez.
2. Preparar una cuenta de prueba y datos: una fonda abierta el domingo, un
   itinerario con presupuesto de $800 y una ruta de Trekko Originals.
3. Explicar que se prueba la app, no a la persona; pedir pensar en voz alta.
4. No dar pistas salvo que la persona quede bloqueada más de 2 minutos.

## Tareas (5–8)

### T1. Encontrar una fonda abierta el domingo (5 min)
- Escenario: «Es domingo y quieres comer algo típico. Busca una fonda que esté
  abierta ahora y revisa su horario.»
- Observar: uso del buscador, filtros de categoría y «Abierto ahora», lectura
  del estado abierto/cerrado, apertura de la ficha.
- Éxito: llega a una ficha con horario de domingo y estado «Abierto ahora».

### T2. Contactar al lugar (3 min)
- Escenario: «Quieres preguntar si tienen mesa para seis personas.»
- Observar: localización de WhatsApp/Llamar, comprensión de que abre otra app.
- Éxito: identifica el botón correcto y no se pierde al volver.

### T3. Generar un itinerario de un día con $800 (7 min)
- Escenario: «Tienes un día libre y $800. Arma un plan de 4 horas en
  Aguascalientes con lo que te interese.»
- Observar: selección de municipio, duración, presupuesto, intereses; lectura
  del total, desglose y avisos.
- Éxito: genera un itinerario dentro del presupuesto y explica por qué le sirve.

### T4. Guardar y encontrar el itinerario (3 min)
- Escenario: «Guarda el plan y vuelve a encontrarlo más tarde.»
- Observar: guardado, estado de sincronización, acceso desde «Mis itinerarios».
- Éxito: lo guarda y lo recupera desde la lista.

### T5. Usar un itinerario sin conexión (5 min)
- Escenario: «Te quedaste sin señal en el pueblo. Abre el plan que guardaste y
  consulta la siguiente parada.»
- Observar: banner offline, datos cacheados, claridad del estado pendiente.
- Éxito: consulta el itinerario sin red; entiende que se sincronizará después.

### T6. Usar una ruta de Trekko Originals (5 min)
- Escenario: «Quieres seguir una ruta curada por Trekko. Elige una y guárdala
  para el sábado.»
- Observar: descubrimiento en Inicio, detalle de paradas, fecha, guardado.
- Éxito: crea un itinerario desde la ruta con la fecha elegida.

### T7. Recuperar la confianza tras un error (3 min)
- Escenario: activar modo avión y volver a intentar una acción que requiere
  red; luego desactivarlo.
- Observar: mensaje claro, botón «Reintentar», recuperación sin reiniciar.
- Éxito: entiende qué pasó y logra continuar.

### T8. Mapa y ubicación (4 min)
- Escenario: «Mira qué hay cerca de ti y abre un lugar.»
- Observar: tarjeta de permiso, elección de municipio si se deniega, pines y
  hoja de POI.
- Éxito: usa el mapa con o sin permiso y abre una ficha.

## Registro por sesión

| Campo | Valor |
|---|---|
| Participante | P1…P8 |
| Fecha y dispositivo | |
| Tareas completadas | T1…T8 |
| Tiempo por tarea | |
| Bloqueos / errores | |
| Comentarios literales | |
| SUS (0–100) | |

## Criterios de salida

- Todas las tareas críticas (T1, T3, T4, T5) completadas sin ayuda en ≥ 80 % de
  las sesiones.
- Ningún error bloqueante repetido en más de una persona.
- SUS promedio ≥ 68 o plan de mejora documentado.
- Los hallazgos se convierten en entradas de `docs/DECISIONES.md`/backlog; no
  se corrigen «en caliente» durante la sesión.
