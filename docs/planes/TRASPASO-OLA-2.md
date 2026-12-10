# Traspaso a Ola 2 — Prestador, servicios, tarifas y reseñas

**Fecha:** 2026-12-09
**Estado:** Ola 1 integrada en `main` (`d6dada5`), verificada y empujada a GitHub.
**Uso:** abrir un **chat nuevo** para coordinar Ola 2 y pegar el prompt de la sección 6.

---

## 1. Qué quedó de Ola 1

- Rama `step/OLA-1` mergeada a `main` con `--no-ff`.
- 6 commits:
  - destinos, contacto y honestidad
  - horarios normalizados y media
  - contratos/API/admin
  - móvil v3 con badge y contacto
  - seeds separados (perfiles/catálogos/demo)
  - cierre y documentación
- Migraciones aplicadas en `trekko_dev` y `trekko_test`:
  - `DestinosContactoYHonestidad`
  - `HorariosYMedia`
- Verificación independiente en verde:
  - API 29 suites / 273 pruebas + núcleo 3/19.
  - Móvil 69 suites / 345 pruebas + `expo export`.
  - Admin 4 pruebas + build.
- Pendiente de Ola 1:
  - **30 POIs reales con contacto autorizado** (hoy hay 10 y ninguno con teléfono/WhatsApp).
  - Validación en device de la migración WatermelonDB v2→v3, badge y contacto.
  - La APK actual es anterior a Ola 1; hace falta un build nuevo para probar el móvil v3.

---

## 2. Estado de la base de desarrollo

No borrar:

| Dato | Cantidad |
|---|---|
| Perfiles | 6 |
| Municipios | 5 con `clave_inegi` |
| Destinos | 5 |
| Categorías | 6 |
| POIs | 10 (`es_ejemplo = false`) |
| Rutas | 2 |
| `poi_horario` | 70 filas |
| `media` | 29 filas |

- Fotos del piloto servidas desde `http://192.168.3.7:8080` (carpeta `docs/datos/piloto/fotos`, no versionada).
- API local en `http://192.168.3.7:3000`.
- No ejecutar `seed:dev`, `seed:demo` ni borrar el piloto.

---

## 3. Qué debe hacer Ola 2

Guía principal:

`docs/planes/guias/02_OLA-2_PRESTADOR_SERVICIOS_TARIFAS_RESENAS.md`

Bloques:

| Bloque | Tema |
|---|---|
| OLA-2-B1 | Prestador y contacto heredado |
| OLA-2-B2 | `ficha` + `lugar` (migración de `poi`) |
| OLA-2-B3 | Servicio, actividad, tarifa y jerarquía |
| OLA-2-B4 | Check-in, reseñas, aportes, favoritos y autoría |
| OLA-2-B5 | API, móvil y admin |
| OLA-2-B6 | Cierre y regresión |

Recomendación: **un subagente por bloque**, en orden. B1 primero; B2–B4 no se paralelizan porque comparten `ficha` y migraciones.

---

## 4. Reglas para el chat nuevo

- Rama `step/OLA-2` desde `main` (`d6dada5` o el HEAD actual).
- No editar migraciones aplicadas.
- No ejecutar `seed:dev` ni borrar `trekko_dev`.
- Usar `trekko_test` para `up/down/up`.
- Un commit por bloque.
- No push hasta revisar; el coordinador mergea al final.
- Si falta un dato o hay contradicción, detenerse y preguntar.
- No adelantar Ola 3 ni Ola 4.

---

## 5. Prompt para el chat nuevo (coordinador)

```text
Eres el coordinador de la Ola 2 de Trekko.

Repo: C:\Users\iosoi\Desktop\Universidad\DesEmprendedores\Trekko - copia
Lee primero: docs/planes/TRASPASO-OLA-2.md
Guía principal: docs/planes/guias/02_OLA-2_PRESTADOR_SERVICIOS_TARIFAS_RESENAS.md

Estado: Ola 1 está mergeada en main (d6dada5) y verificada. La base trekko_dev tiene 6 perfiles, 5 destinos, 6 categorías, 10 POIs y 2 rutas de piloto; no borrar.
Tu trabajo: lanzar subagentes por bloque (B1 → B6), revisar cada reporte, correr verificación y mergear a main al final.

Reglas: no ejecutar seed:dev, no editar migraciones aplicadas, usar trekko_test para up/down/up, no tocar fotos locales, no adelantar Ola 3/4.

Empieza lanzando el subagente de OLA-2-B1 con el prompt del §6. No implementes todo tú mismo.
```

---

## 6. Prompt para el subagente de OLA-2-B1

```text
Eres un subagente de implementación de Trekko. Trabaja solo en OLA-2-B1.

Repo: C:\Users\iosoi\Desktop\Universidad\DesEmprendedores\Trekko - copia
Rama: crea step/OLA-2 desde main (main debe incluir Ola 1, commit d6dada5 o posterior).

Lee en orden:
1. AGENTS.md
2. docs/planes/guias/README.md
3. docs/planes/guias/02_OLA-2_PRESTADOR_SERVICIOS_TARIFAS_RESENAS.md
4. docs/sistema/03_MODELO_DE_DATOS.md
5. docs/planes/CORRECCIONES-MODELO-2026-12-09.md
6. docs/planes/TRASPASO-OLA-2.md

Ejecuta solo OLA-2-B1: prestador y contacto heredado.
Archivos permitidos: migración nueva PrestadorContacto, apps/api/src/modules/anfitriones/**, apps/api/test/anfitriones.e2e-spec.ts, docs/DECISIONES.md, MODIFICACIONES.md.

Reglas: no edites migraciones aplicadas; no ejecutes seed:dev; no borres trekko_dev; usa trekko_test para up/down/up; no inventes datos; no toques Ola 3/4.
Verifica typecheck, lint, lint:arch, test y build del API.
Commit: chore(db): agrega prestador y contacto heredado.

Al terminar entrega el reporte del §12 de la guía: rama, commits, migración, archivos, pruebas, criterios, decisiones, pendientes y riesgos.
```

---

## 7. Después de Ola 2

- Ola 3: Valhalla y traslados.
- Ola 4: convergencia y limpieza.

Los requisitos de diseño nuevos se posponen hasta cerrar las olas, como acordamos.

---

## 8. Addendum del coordinador (2026-12-09)

Precisiones operativas para toda la ola:

- **APK:** la vigente es de Ola 0. Quedará incompatible cuando el esquema migre a `ficha` (B2); no hay validación en device hasta que exista un build nuevo contra el API nuevo. No usar device/EAS como criterio de cierre de B1–B4.
- **`trekko_test`:** es el único destino para `up → down → up`. Ahí se revierte y reaplica sin restricción.
- **`trekko_dev`:** las migraciones aditivas (p. ej. `PrestadorContacto` de B1) pueden aplicarse hacia adelante. La migración a `ficha` (B2) **solo** se aplica a `trekko_dev` cuando el API nuevo (B5) esté listo, porque el API viejo puede romperse. Nunca se hace `down` en `trekko_dev`.
- **Piloto:** no borrar 6 perfiles, 5 destinos, 6 categorías, 10 POIs ni 2 rutas.
- **Ola 1:** sigue en 🟨. Faltan 30 POIs reales con contacto autorizado y la validación en device; no marcarla cerrada.
- **Paralelismo:** nunca dos subagentes en el mismo worktree. Los bloques van en secuencia sobre `step/OLA-2`; si se paraleliza, usar worktrees y ramas separadas (`step/OLA-2-Bn`) y fusionar en `step/OLA-2`.
