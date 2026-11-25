# PROGRESO — Tablero de avance

Estados: ⬜ pendiente · 🟨 en curso · 🟩 hecho y revisado · 🟥 bloqueado

| Paso | Estado | Rama | PR / commit | Revisado por | Fecha | Notas / decisiones |
|---|---|---|---|---|---|---|
| DB-01 | 🟩 | step/DB-01 | 9 commits locales | Humano | 2026-11-24 | Aprobado tal cual; typecheck + 7 tests verdes; BD dev/test saludables |
| BACK-01 | 🟩 | step/BACK-01 | 11 commits locales | Humano | 2026-11-24 | Aprobado tal cual; NestJS 11 (conflicto ESM/Jest, B0101-01); typecheck + lint + lint:arch + 41 tests + build verdes; arranque validado en :3000; fail-fast de config probado; CI sin remote GitHub (primera ejecución pendiente de publicar el repo) |
| FRONT-01 | 🟩 | step/FRONT-01 | 11 commits locales | Humano | 2026-11-24 | Aprobado tal cual. Expo SDK 58/RN 0.88.1; paleta accesible y tema claro; 8 componentes base; i18n tipado; fronteras con `no-restricted-imports`; 61 pruebas; job de CI móvil. `prebuild` + `expo export` validados; APK pendiente de un entorno Windows con ruta corta sin espacios (F0101-19). Riesgo abierto: WatermelonDB 0.28.0 vs RN 0.88 (F0101-01) |
| DB-02 | 🟩 | step/DB-02 | 3 commits locales | Humano | 2026-11-24 | Aprobado tal cual. 7 tablas F1 con DDL exacto; checks/índices/triggers verificados por nombre; `up/down/up` limpio en dev y test; índice geográfico usado con 1 000 filas; 54 pruebas del api verdes |
| DB-03 | 🟩 | step/DB-03 | 4 commits locales | Humano | 2026-11-24 | Aprobado tal cual. Centroides de las 5 localidades desde el Catálogo Único de Claves Geoestadísticas de INEGI (DB03-01/02); seeds idempotentes de municipios, categorías, admin, sistema y 12 POIs `[DEMO]`; `seed:dev` bloqueado en `NODE_ENV=production`; typecheck + lint + lint:arch + 61 pruebas + build verdes; seed ejecutado dos veces sobre `trekko_dev`. Siguiente: BACK-02 |
| BACK-02 | 🟩 | step/BACK-02 | 5 commits locales | Humano | 2026-11-24 | Aprobado tal cual, destacando la seguridad de tokens, la igualdad de tiempos de login y las pruebas e2e. E-01…E-07 con JWT real (access 15 min, refresh opaco rotatorio con detección de reutilización y revocación de familia), bcrypt 12, throttle login IP+correo, perfiles y `otorgar/retirarRol` sin admin; Google (D-10) omitido por autorización humana; Swagger E-01…E-07; typecheck + lint + lint:arch + 90 pruebas + build verdes; arranque y tiempos de login verificados (±2.3 %). `main` actualizado por fast-forward; siguiente: BACK-03 |
| BACK-03 | 🟩 | step/BACK-03 | 10 commits locales | Humano | 2026-11-24 | Aprobado tal cual. E-08…E-11 con `PoiDelta`/`PoiCatalogo`, `HorarioService` en `America/Mexico_City`, filtros y delta estables, listener de suscripción (única vía de `destacado`) y `LEFT JOIN negocio` solo para el resumen. 29 e2e (incl. inyección, 5 000 POIs con p95 < 1 s y `idx_poi_ubicacion_geog`); 17 suites/133 pruebas. typecheck + lint + lint:arch + test + build verdes; arranque y Swagger verificados. Se corrigió el `$1` de dependency-cruiser (B0103-11). Siguiente: BACK-05 |
| BACK-05 | 🟩 | step/BACK-05 | 16 commits locales | Humano | 2026-11-24 | Aprobado tal cual, destacando el bounding box oficial de INEGI, el importador CSV transaccional, el webhook HMAC y la corrección de TypeORM (`UPDATE … RETURNING`). A-01…A-04, E-21, E-22, job diario y eventos con `{ negocioId }`; `propietarioId` opcional y rol anfitrion automático; cuerpo crudo para verificar firma; 22 suites/177 pruebas; typecheck + lint + lint:arch + build verdes; arranque, Swagger y CLI verificados. `main` actualizado por fast-forward y `step/BACK-07` creada desde `main`. Decisiones B0105-01…16. Siguiente: BACK-07 |
| BACK-07 | 🟩 | step/BACK-07 | 13 commits locales | Humano | 2026-11-24 | Aprobado tal cual, destacando las pruebas de carga k6, los respaldos cifrados, el endurecimiento de Docker/Nginx y la auditoría OWASP. Dockerfile multi-etapa no-root; compose prod con Nginx/Certbot, TLS y roles `trekko_owner`/`trekko_app`; CI con audit+gitleaks+build Docker y CD con GHCR/cosign/rollback (sin ejecutar: no hay remoto/VPS); respaldos cifrados con restauración verificada; auditoría de login/admin y logger TypeORM sin parámetros; 26 e2e OWASP (0 críticos/altos); k6 50 VUs con p95 33.62 ms y 312 POIs. typecheck + lint + lint:arch + 203 pruebas + build verdes. `main` actualizado por fast-forward y `step/FRONT-02` creada desde `main`. Siguiente: FRONT-02 |
| FRONT-02 | 🟩 | step/FRONT-02 | 9 commits locales | Humano | 2026-11-24 | Aprobado tal cual, destacando el parche nativo de WatermelonDB para RN 0.88, el mutex de refresh y las 73 pruebas. Capa de datos offline-first: cliente `fetch` con refresh concurrente (mutex) y `ErrorApi`, sesión en SecureStore + Zustand, WatermelonDB 0.28.0 con parche nativo + `jsi: false`, esquema de 9 tablas + 5 repos locales, `useConectividad()` y motor de sync (pull delta de `/pois` + reemplazo de catálogos + push de `cola_sync` con `opId` UUID v4, candado y backoff); 73 pruebas / 18 suites. `expo export` (iOS+Android) y `expo prebuild` ✔; dev build físico en iPhone pendiente (Mac/EAS). typecheck + lint + test verdes. Decisiones F0202-01…12. `main` actualizado por fast-forward y `step/FRONT-03` creada desde `main`. Siguiente: FRONT-03 |
| FRONT-03 | 🟩 | step/FRONT-03 | 7 commits locales | Humano | 2026-11-24 | Aprobado tal cual, destacando la guardia de sesión, la purga local del logout y las 116 pruebas. Login/registro/aviso de privacidad con validación local (≥ 8 y ≤ 72 bytes UTF-8), `Campo` con teclado y "mostrar contraseña", `CasillaAviso` accesible, guardia imperativa con hidratación (`Cargando`), logout best-effort E-04 + purga de `itinerarios`/`itinerario_paradas`/`cola_sync`, cableado F0202-10 (sync al autenticar y al recuperar señal) y sesión automática tras E-01. 26 suites / 116 pruebas; typecheck + lint verdes; `expo export` Android OK. Decisiones F0303-01…12. `main` actualizado y `step/FRONT-04` creada desde `main`. Siguiente: FRONT-04 |
| FRONT-04 | 🟨 | step/FRONT-04 | 8 commits locales | | 2026-11-24 | En curso, pendiente de revisión humana. Inicio con buscador, filtros (categoría multi, costo, municipio, tiempo), banner offline con fecha del último sync, lista local con `FlatList` y destacados; ficha con horario por día, fotos, costo, dirección, reseñas con transparencia, WhatsApp/Llamar y "Cómo llegar". `horario.ts` replica `HorarioService`; `PoiLocalRepo` gana observables y caché de detalle; `SyncService` guarda `ultima_sincronizacion`. 37 suites / 172 pruebas; typecheck + lint + `expo export` Android verdes. Decisiones F0404-01…12. Pendiente de backend: `duracionVisitaMin` en E-10. Siguiente: FRONT-05 (no iniciado) |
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
