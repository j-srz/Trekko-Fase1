# PROGRESO — Tablero de avance

Estados: ⬜ pendiente · 🟨 en curso · 🟩 hecho y revisado · 🟥 bloqueado

| Paso | Estado | Rama | PR / commit | Revisado por | Fecha | Notas / decisiones |
|---|---|---|---|---|---|---|
| DB-01 | 🟩 | step/DB-01 | 9 commits locales | Humano | 2026-11-24 | Aprobado tal cual; typecheck + 7 tests verdes; BD dev/test saludables |
| BACK-01 | 🟩 | step/BACK-01 | 11 commits locales | Humano | 2026-11-24 | Aprobado tal cual; NestJS 11 (conflicto ESM/Jest, B0101-01); typecheck + lint + lint:arch + 41 tests + build verdes; arranque validado en :3000; fail-fast de config probado; CI sin remote GitHub (primera ejecución pendiente de publicar el repo) |
| FRONT-01 | 🟨 | step/FRONT-01 | 11 commits locales | | 2026-11-24 | Pendiente de revisión humana. Expo SDK 58/RN 0.88.1 fijados; estructura, tema accesible, 8 componentes base, i18n, fronteras con `no-restricted-imports`, 61 pruebas y job de CI móvil. `prebuild` + `expo export` validados; el APK no se generó por limitaciones del entorno Windows (F0101-19). Riesgo registrado: WatermelonDB 0.28.0 sin validar contra RN 0.88 (F0101-01) |
| DB-02 | ⬜ | step/DB-02 | | | | |
| DB-03 | ⬜ | step/DB-03 | | | | Falta CSV de municipios |
| BACK-02 | ⬜ | step/BACK-02 | | | | |
| BACK-03 | ⬜ | step/BACK-03 | | | | |
| BACK-05 | ⬜ | step/BACK-05 | | | | |
| BACK-07 | ⬜ | step/BACK-07 | | | | |
| FRONT-02 | ⬜ | step/FRONT-02 | | | | |
| FRONT-03 | ⬜ | step/FRONT-03 | | | | |
| FRONT-04 | ⬜ | step/FRONT-04 | | | | |
| FRONT-05 | ⬜ | step/FRONT-05 | | | | |
| QA-01 (H2) | ⬜ | | | | | OWASP básico · archivo de spec no incluido |
| DB-04 | ⬜ | step/DB-04 | | | | |
| BACK-04 | ⬜ | step/BACK-04 | | | | |
| BACK-06 | ⬜ | step/BACK-06 | | | | |
| FRONT-06 | ⬜ | step/FRONT-06 | | | | |
| QA-01 (H3) | ⬜ | | | | | SUS ≥ 68 · archivo de spec no incluido |
| FRONT-07 | ⬜ | step/FRONT-07 | | | | |
| QA-01 (H4) | ⬜ | | | | | Piloto · archivo de spec no incluido |
| DB-05 | ⬜ | step/DB-05 | | | | Fase 2 |
| DB-06 | ⬜ | step/DB-06 | | | | |
| DB-07 | ⬜ | step/DB-07 | | | | |
| BACK-08 | ⬜ | step/BACK-08 | | | | |
| BACK-09 | ⬜ | step/BACK-09 | | | | |
| BACK-10 | ⬜ | step/BACK-10 | | | | |
| BACK-11 | ⬜ | step/BACK-11 | | | | |
| FRONT-08 | ⬜ | step/FRONT-08 | | | | |
| FRONT-09 | ⬜ | step/FRONT-09 | | | | |
| FRONT-10 | ⬜ | step/FRONT-10 | | | | Archivo de spec no incluido |
| FRONT-11 | ⬜ | step/FRONT-11 | | | | Archivo de spec no incluido |
