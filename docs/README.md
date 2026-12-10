# Documentación de Trekko

**Documentación canónica:** [`docs/sistema/`](./sistema/README.md)

| Carpeta / archivo | Uso |
|---|---|
| [`sistema/`](./sistema/README.md) | Documentación completa y vigente del sistema (14 documentos) |
| [`planes/`](./planes/) | Estrategia de continuidad, adaptación del modelo v2 y correcciones del 2026-12-09 |
| [`planes/guias/`](./planes/guias/README.md) | Guías ejecutables por ola para subagentes (contexto, bloques, criterios y reporte) |
| `specs/` | Historial de pasos (DB/BACK/FRONT/QA/WEB/SEC); se conserva como referencia de implementación |
| `PROGRESO.md` | Tablero de avance por paso |
| `DECISIONES.md` | Decisiones registradas con su justificación |
| `DESIGN.md` | Sistema de diseño del rediseño visual |

## Estado de la base de datos

La base de desarrollo está **vacía** por decisión del equipo: solo contiene perfiles de usuario. Ver [`sistema/10_DATOS_SEEDS_OPERACION.md`](./sistema/10_DATOS_SEEDS_OPERACION.md).

## Regla

Si esta documentación y `docs/specs/` discrepan, manda `docs/sistema/` y, por encima, el PDF de especificaciones y las decisiones registradas.
