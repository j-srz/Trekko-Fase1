# Guías de ejecución por ola

**Propósito:** que un subagente con contexto nuevo pueda ejecutar una ola (o un bloque de una ola) sin improvisar.
**Fecha:** 2026-12-09
**Documentación base:** `docs/sistema/` y `docs/planes/CORRECCIONES-MODELO-2026-12-09.md`

---

## 1. Orden y dependencias

```text
Ola 0 · Cierre de entrega
   │
   ▼
Ola 1 · Verdad y contacto
   │
   ▼
Ola 2 · Prestador, servicios, tarifas y reseñas
   │
   ▼
Ola 3 · Ruteo con Valhalla
   │
   ▼
Ola 4 · Convergencia y limpieza
```

- **No iniciar una ola si la anterior no está cerrada** y aprobada por el humano.
- La Ola 3 puede adelantarse solo si se decide crear `traslado` contra `poi.id` y migrarlo después; no es lo recomendado.
- La Ola 4 no agrega producto: cierra contratos, caché, admin y deuda.

---

## 2. Guías

| Ola | Guía | Bloques asignables | Esfuerzo |
|---|---|---|---|
| 0 | [`00_OLA-0_CIERRE_ENTREGA.md`](./00_OLA-0_CIERRE_ENTREGA.md) | 1 bloque operativo | 3–5 días |
| 1 | [`01_OLA-1_VERDAD_Y_CONTACTO.md`](./01_OLA-1_VERDAD_Y_CONTACTO.md) | 4 bloques | 7–10 días |
| 2 | [`02_OLA-2_PRESTADOR_SERVICIOS_TARIFAS_RESENAS.md`](./02_OLA-2_PRESTADOR_SERVICIOS_TARIFAS_RESENAS.md) | 5 bloques | 3–4 semanas |
| 3 | [`03_OLA-3_RUTEO_VALHALLA.md`](./03_OLA-3_RUTEO_VALHALLA.md) | 3 bloques | 1–2 semanas |
| 4 | [`04_OLA-4_CONVERGENCIA.md`](./04_OLA-4_CONVERGENCIA.md) | 3 bloques | 1 semana |

---

## 3. Cómo asignar un bloque a un subagente

Pasarle **solo** esto:

1. La ruta de la guía de la ola.
2. El **ID del bloque** (por ejemplo, `OLA-1-B2`).
3. La ruta del repo y la rama base.
4. La instrucción: “Lee la guía completa y ejecuta solo tu bloque. No toques archivos fuera de los permitidos.”
5. El formato de reporte de la sección 6.

El subagente debe leer también:

- `AGENTS.md`
- `docs/sistema/README.md`
- `docs/sistema/03_MODELO_DE_DATOS.md`
- `docs/planes/CORRECCIONES-MODELO-2026-12-09.md`
- La guía de su ola

---

## 3.1 Prompt listo para copiar

```text
Eres un subagente de implementación de Trekko.

Repo: C:\Users\iosoi\Desktop\Universidad\DesEmprendedores\Trekko - copia
Rama base: main (o la rama que indique la guía)
Tu bloque: OLA-X-BY

Lee, en este orden:
1. AGENTS.md
2. docs/planes/guias/README.md
3. docs/planes/guias/<guía de tu ola>.md
4. docs/sistema/03_MODELO_DE_DATOS.md y docs/planes/CORRECCIONES-MODELO-2026-12-09.md

Ejecuta solo el bloque OLA-X-BY. No toques archivos fuera de los permitidos.
No edites migraciones aplicadas. No ejecutes seed:dev.
No inventes datos, endpoints ni columnas.
Si algo contradice la guía o falta un dato, detente y pregunta.

Al terminar, entrega el reporte de la sección 6 del README de guías.
```

---

## 4. Reglas globales (obligatorias para todos)

1. **Una rama por ola:** `step/OLA-0`, `step/OLA-1`, etc. Los bloques de una misma ola comparten rama salvo que la guía diga lo contrario.
2. **Un commit por tarea**, Conventional Commits:
   - `feat(catalogo): …`
   - `chore(db): …`
   - `test(api): …`
   - `docs(ola-1): …`
3. **No editar migraciones ya aplicadas.** Crear una nueva con `<epoch-ms>-PascalCase.ts`.
4. **No inventar** endpoints, columnas, reglas ni datos. Si falta un dato, detenerse y preguntar.
5. **No ejecutar `seed:dev`** mientras siga sembrando POIs de ejemplo. La base debe quedar sin datos sintéticos.
6. **No borrar** trabajo existente ni archivos de otras ramas.
7. **No usar `picsum.photos`** ni datos inventados como reales.
8. **Marcar `es_ejemplo = true`** en cualquier dato de demostración.
9. **No tocar** `usuario`, `refresh_token`, `negocio` ni `suscripcion` salvo que la guía lo indique.
10. **Verificar siempre** con la secuencia:
    `typecheck → lint → lint:arch → test → build`.
11. **Registrar** decisiones nuevas en `docs/DECISIONES.md` y cambios en `MODIFICACIONES.md`.
12. **Si algo contradice la guía o la spec, detenerse** y devolver la pregunta; no improvisar.
13. **Paralelismo:** si dos bloques se ejecutan a la vez, usar `git worktree` y ramas `step/OLA-X-BY`; nunca compartir el mismo directorio de trabajo. Fusionar en la rama de la ola al terminar.
14. **Cada bloque debe dejar la rama compilable.** No se acepta “queda roto para el siguiente”.

---

## 5. Definición de “bloque terminado”

Un bloque se considera terminado cuando:

- [ ] Compila y pasa lint/arch.
- [ ] Las pruebas nuevas y las existentes pasan.
- [ ] Los criterios de aceptación del bloque están marcados.
- [ ] La documentación afectada está actualizada.
- [ ] El reporte final está completo.
- [ ] No hay archivos fuera de los permitidos sin justificar.

---

## 6. Formato de reporte del subagente

```markdown
## Reporte — OLA-X-BY

**Rama:**
**Commits:**
**Migraciones:**
**Archivos tocados:**
**Pruebas ejecutadas y resultado:**
**Criterios de aceptación:**
- [x] …
- [ ] …

**Decisiones tomadas:**
**Pendientes / bloqueos:**
**Riesgos detectados:**
**Siguiente bloque sugerido:**
```

---

## 7. Estado de las olas

| Ola | Estado | Nota |
|---|---|---|
| 0 | 🟨 Local | Consolidación y commits listos; pendiente remoto, CI, EAS y aprobación |
| 1 | 🟨 Local | Bloques B1–B6 implementados; pendiente validación humana y device |
| 2 | 🟨 Local | B1–B6 implementados y verificados en local; pendiente validación en device, 30 POIs reales y aprobación humana |
| 3 | 🟨 Local | B1–B3 implementados y verificados en local; pendiente APK/device, comparativa de dos perfiles y job del worker |
| 4 | 🟨 Código en main | B1–B3 mergeados en 33e980; APK 4c2ee10 instalada y migración v3→v4 OK. Pendiente: device real, UI de negocios/suscripciones, delta de ofertas, UX municipio y aprobación humana |

> Actualizar esta tabla al cerrar cada ola.
