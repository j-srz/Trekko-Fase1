# Plantilla SUS — Fase 1 (FRONT-07)

**Objetivo:** promedio ≥ 68 sobre 100 con 5–8 usuarios del piloto.
**Versión:** 2026-11-25 · **Idioma:** español (México).

## Instrucciones para moderar

1. Probar con 5–8 personas que no hayan participado en el diseño.
2. Cada persona usa el build `preview` en un dispositivo real, sin ayuda del
   moderador salvo para desbloquear una tarea.
3. Al terminar las tareas, aplicar el cuestionario SUS (10 afirmaciones).
4. Escala de 1 (muy en desacuerdo) a 5 (muy de acuerdo). No hay respuesta
   correcta; se evalúa la app, no a la persona.
5. No inducir respuestas ni explicar lo que «debería» hacer la app.

## Cuestionario SUS (10 afirmaciones)

| # | Afirmación | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| 1 | Creo que me gustaría usar esta app con frecuencia. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 2 | Encontré la app innecesariamente compleja. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 3 | Pensé que la app era fácil de usar. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 4 | Creo que necesitaría apoyo técnico para poder usar esta app. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 5 | Encontré las funciones de la app bien integradas. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 6 | Pensé que había demasiada inconsistencia en la app. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 7 | Imagino que la mayoría de la gente aprendería a usar esta app muy rápido. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 8 | Encontré la app muy difícil de usar. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 9 | Me sentí muy seguro al usar la app. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 10 | Necesité aprender muchas cosas antes de poder usar la app. | ☐ | ☐ | ☐ | ☐ | ☐ |

## Cálculo (0–100)

Para cada participante:

- Ítems **positivos** (1, 3, 5, 7, 9): aporte = respuesta − 1.
- Ítems **negativos** (2, 4, 6, 8, 10): aporte = 5 − respuesta.
- Suma de los 10 aportes (0–40) × 2.5 = puntuación SUS (0–100).

Ejemplo: respuestas 4,2,4,2,4,2,4,2,4,2 → suma 30 → **75**.

## Interpretación

| Rango | Lectura |
|---|---|
| ≥ 80 | Excelente |
| 68–79 | Bueno (objetivo de Fase 1) |
| 50–67 | Aceptable con mejoras; documentar plan |
| < 50 | Requiere rediseño antes del piloto |

Si el promedio es < 68, la aceptación permite un **plan de mejora
documentado**: listar los 3 problemas con mayor impacto, la corrección
propuesta y la fecha de re-medición. No se debe bajar el estándar ni cambiar
las respuestas.

## Plan de mejora (si aplica)

| Problema observado | Evidencia (tarea/persona) | Corrección propuesta | Responsable | Re-medición |
|---|---|---|---|---|
| | | | | |

## Registro

Usar `qa/sus-resultados.md` para consolidar las respuestas y el promedio. No
incluir nombres ni correos de participantes; usar `P1…P8`.
