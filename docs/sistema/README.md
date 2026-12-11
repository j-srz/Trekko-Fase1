# Documentación del sistema Trekko

**Versión:** 2.0 (2026-12-09)
**Estado:** documentación canónica del sistema; reemplaza como referencia de lectura a `docs/specs/`, que se conserva como historial de pasos.
**Base de datos de desarrollo:** piloto cargado (6 perfiles, 10 POIs y 2 rutas); ver `10_DATOS_SEEDS_OPERACION.md`.

---

## Cómo leer esta documentación

| Símbolo | Significado |
|---|---|
| ✅ | Implementado y verificado en el repositorio |
| 🟡 | Implementado parcialmente o pendiente de validación en dispositivo |
| ⬜ | Objetivo / planificado, no implementado |
| 🔴 | Bloqueado o con un problema conocido |

Cada documento indica su estado al inicio. Si algo está marcado ⬜, describe el comportamiento **objetivo**, no el actual.

---

## Índice

| # | Documento | Contenido |
|---|---|---|
| 01 | [Producto y alcance](./01_PRODUCTO_Y_ALCANCE.md) | Problema, propuesta de valor, usuarios, RF/RNF, métricas, alcance F1/F2 |
| 02 | [Arquitectura](./02_ARQUITECTURA.md) | Monorepo, stack, módulos, fronteras, flujos y decisiones técnicas |
| 03 | [Modelo de datos](./03_MODELO_DE_DATOS.md) | Esquema actual, modelo objetivo v2, diccionario, vistas, funciones y migraciones |
| 04 | [API REST](./04_API_REST.md) | Endpoints, contratos, errores, paginación, roles y Swagger |
| 05 | [Autenticación y perfiles](./05_AUTENTICACION_Y_PERFILES.md) | Registro, login, tokens, roles, modos, perfiles semilla y credenciales |
| 06 | [App móvil](./06_APP_MOVIL.md) | Pantallas, navegación, diseño, mapas, accesibilidad y estados |
| 07 | [Offline y sincronización](./07_OFFLINE_SYNC.md) | WatermelonDB, pull/push, cola, idempotencia y generación local |
| 08 | [Panel administrativo](./08_PANEL_ADMIN.md) | Alcance, secciones, autenticación y polling |
| 09 | [Seguridad y privacidad](./09_SEGURIDAD_PRIVACIDAD.md) | OWASP, sesiones, secretos, TLS, roles de BD, datos personales y ARCO |
| 10 | [Datos, seeds y operación](./10_DATOS_SEEDS_OPERACION.md) | Política de datos vacía, perfiles, catálogos, importación real y respaldos |
| 11 | [Despliegue](./11_DESPLIEGUE.md) | Docker, Nginx, TLS, entornos, CI/CD, respaldos y monitoreo |
| 12 | [Pruebas y calidad](./12_PRUEBAS.md) | Pirámide, suites, comandos, conteos y compuertas QA |
| 13 | [Roadmap y riesgos](./13_ROADMAP.md) | Olas, decisiones abiertas, riesgos y próximos pasos |
| 14 | [Esquema actual generado](./ESQUEMA_ACTUAL.md) | Columnas, tipos, PK/FK, checks e índices de las 32 tablas de `trekko_dev` (Ola 4) |

---

## Fuentes de verdad

1. **Producto:** `Trekko_EspecificacionesCompletas_Fin.docx.pdf` (63 pp.).
2. **Modelo de datos objetivo:** `01_trekko_schema.sql`, `02_catalogos.sql`, `03_ejemplos_mockups.sql` y `Trekko_Modelo_de_Datos_Fase1.md`, adaptados en `docs/planes/MODELO-DATOS-FASE1-V2-ADAPTADO.md`.
3. **Correcciones vigentes (2026-12-09):** `docs/planes/CORRECCIONES-MODELO-2026-12-09.md` — ontología lugar/servicio/actividad/evento, ruteo multi-modo, autoría de rutas, prestador en F1 y duraciones observadas.
4. **Decisiones:** `docs/DECISIONES.md` y `MODIFICACIONES.md`.
5. **Historial de pasos:** `docs/PROGRESO.md` y `docs/specs/`.

Si hay contradicción, mandan el PDF y este conjunto; después las decisiones registradas. Las correcciones del 2026-12-09 prevalecen sobre la descripción anterior de `ficha` como solo `poi`/`evento`.

---

## Estado general (2026-12-09)

| Área | Estado |
|---|---|
| Backend Fase 1 | 🟡 Completo en código; se amplía con prestador, servicios, tarifas y reseñas |
| App móvil Fase 1 | 🟡 Funcional; pendiente onboarding de prestador y device |
| Panel admin | 🟡 Tramo parcial (sin reportes ni afiliados) |
| Base de datos | ✅ Esquema migrado + Ola 1 |
| Fase 2 | ⬜ No iniciada (eventos siguen en F2) |
| Entrega (git/CI/build) | 🔴 `main` atrasado, sin remoto y sin build en tiendas |

> Alcance F1 actualizado el 2026-12-09: prestador, servicios/actividades/rentas, tarifas, contacto con herencia, reseñas/aportes y Valhalla. Ver `docs/planes/CORRECCIONES-MODELO-2026-12-09.md`.

---

## Reglas para mantener esta documentación

- Todo cambio de esquema, endpoint, pantalla o decisión se refleja aquí **en el mismo commit** que lo implementa.
- No se documenta como hecho lo que no esté probado.
- Los datos de ejemplo no se documentan como reales: se marcan `es_ejemplo = true`.
- Las credenciales de desarrollo solo viven en `10_DATOS_SEEDS_OPERACION.md` y nunca se usan en producción.
