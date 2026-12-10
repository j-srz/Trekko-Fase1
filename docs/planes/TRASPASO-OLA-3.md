# Traspaso a Ola 3 — Ruteo con Valhalla

**Fecha:** 2026-12-10
**Estado:** Ola 2 mergeada y empujada a `main` (`499355d`); APK de Ola 2 generada; CI en curso.
**Uso:** abrir un **chat nuevo** para coordinar Ola 3 y pegar el prompt del §6.

---

## 1. Qué quedó de Ola 2

- `main` en `499355d` con Ola 2 integrada.
- Ola 2 incluye:
  - prestador y contacto heredado;
  - `ficha` + `lugar` (migración aditiva);
  - servicios, actividades, rentas y tarifas;
  - reseñas, aportes, favoritos y autoría de rutas;
  - API, móvil y admin.
- APK de Ola 2:
  - `https://expo.dev/artifacts/eas/jTG6cN4HhiDzhDYyO72rkcLYxsonwVA7OARwhQpfKyQ.apk`
  - Build: `https://expo.dev/accounts/suar/projects/trekko/builds/2c31b27e-c18f-485f-9ec3-35bb5adbbff4`
- CI corriendo sobre `499355d`.

### Pendiente de Olas 1–2

- 30 POIs reales con contacto autorizado.
- Validación en device: a11y, offline, migraciones WatermelonDB.
- Cierre de Fase 1 (QA H2/H3/H4, SUS, tiendas).
- El diseño nuevo queda para después de Ola 4.

---

## 2. Estado de la base

- `trekko_dev` migrada forward con `ficha` aditiva; respaldo previo en `%TEMP%\trekko_dev_pre_ola2.dump`.
- 10 POIs, 10 fichas, 29 media, 2 rutas, 6 perfiles.
- No ejecutar `seed:dev`.
- No revertir migraciones en dev.
- `trekko_test` es el único destino de `up/down/up`.

---

## 3. Qué debe hacer Ola 3

Guía principal:

`docs/planes/guias/03_OLA-3_RUTEO_VALHALLA.md`

Bloques:

| Bloque | Tema |
|---|---|
| OLA-3-B1 | Infraestructura Valhalla y extracto OSM |
| OLA-3-B2 | `config_generador`, `traslado`, worker y trigger |
| OLA-3-B3 | Generador, API, móvil y pruebas |

Notas:

- `traslado` debe referenciar `poi.ficha_id` (la columna que dejó Ola 2), no `poi.id` ni `ficha.id` directamente.
- El generador **solo lee** `traslado`; no llama a Valhalla en la petición.
- Tarifa: `$5.00/km` del PDF, configurable en `config_generador`.
- Perfiles: `auto`, `caminando`, `bicicleta`.
- Respaldo: línea recta × 1.35 ÷ velocidad.
- Polylines solo para pares usados por rutas/itinerarios, no para los 90 000 pares.

---

## 4. Reglas para el chat nuevo

- Rama `step/OLA-3` desde `main` (`499355d` o HEAD actual).
- No editar migraciones aplicadas.
- No ejecutar `seed:dev` ni borrar `trekko_dev`.
- Usar `trekko_test` para `up/down/up`.
- Un commit por bloque.
- No push hasta revisar; el coordinador mergea al final.
- No adelantar Ola 4.
- Si falta un dato o hay contradicción, detenerse y preguntar.

---

## 5. Prompt para el chat nuevo (coordinador)

```text
Eres el coordinador de la Ola 3 de Trekko.

Repo: C:\Users\iosoi\Desktop\Universidad\DesEmprendedores\Trekko - copia
Lee primero: docs/planes/TRASPASO-OLA-3.md
Guía principal: docs/planes/guias/03_OLA-3_RUTEO_VALHALLA.md

Estado: Ola 2 está mergeada en main (499355d) y empujada. La base trekko_dev tiene ficha aditiva, 10 POIs, 2 rutas y 6 perfiles; no borrar.
Tu trabajo: lanzar subagentes por bloque (B1 → B3), revisar cada reporte, correr verificación y mergear a main al final.

Reglas: no ejecutar seed:dev, no editar migraciones aplicadas, usar trekko_test para up/down/up, no tocar fotos locales, no adelantar Ola 4.
Empieza lanzando el subagente de OLA-3-B1 con el prompt del §6.
```

---

## 6. Prompt para el subagente de OLA-3-B1

```text
Eres un subagente de implementación de Trekko. Trabaja solo en OLA-3-B1.

Repo: C:\Users\iosoi\Desktop\Universidad\DesEmprendedores\Trekko - copia
Rama: crea step/OLA-3 desde main (debe incluir Ola 2, commit 499355d o posterior).

Lee en orden:
1. AGENTS.md
2. docs/planes/guias/README.md
3. docs/planes/guias/03_OLA-3_RUTEO_VALHALLA.md
4. docs/sistema/03_MODELO_DE_DATOS.md
5. docs/planes/TRASPASO-OLA-3.md

Ejecuta solo OLA-3-B1: infraestructura Valhalla y extracto OSM.
Archivos permitidos: infra/docker/docker-compose.dev.yml, infra/docker/docker-compose.prod.yml, infra/valhalla/**, infra/README.md, docs/DECISIONES.md, MODIFICACIONES.md.

Reglas: no edites migraciones aplicadas; no ejecutes seed:dev; no borres trekko_dev; no toques API/móvil; no inventes coordenadas ni tiempos; no adelantes Ola 4.
Verifica que Valhalla responda health, que una ruta auto/peatón/bici devuelva distancia y tiempo, y que el puerto no se exponga fuera de la red interna.

Al terminar entrega el reporte del §9 de la guía: rama, commit, versión de Valhalla, extracto, comandos, pruebas, criterios, pendientes y riesgos.
```

---

## 7. Después de Ola 3

- Ola 4: convergencia, contratos finales, WatermelonDB v4, retirada de `v_poi_api` y columnas legacy, regresión.
- Después: requerimientos nuevos de diseño.
- Después: cierre de Fase 1 (datos reales, device, QA H2/H3/H4, SUS, tiendas).
- Después: Fase 2.
