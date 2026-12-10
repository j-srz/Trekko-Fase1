# QA-01 — Pruebas de seguridad y aceptación (cortes H2, H3 y H4)

**Fase:** 1 · **Depende de:** los pasos de cada corte · **Spec origen:** §3.7.1 (Tabla 20), §3.10 (Tabla 28), §1.4, §6.5 (Tabla 53), RNF-01…RNF-10

Este paso se ejecuta **tres veces**, una por hito. Cada corte produce un reporte en `qa/reportes/QA-01_<corte>_<fecha>.md` con evidencia (comando, salida, captura). **Un corte no se aprueba con hallazgos críticos o altos abiertos.** La aprobación la da un humano.

## Protocolo común
- El agente QA **no corrige código**: reporta archivo, línea, severidad (crítica/alta/media/baja) y pasos para reproducir.
- Toda prueba debe ser **reproducible** (script en `apps/api/test/` o `qa/scripts/`, o procedimiento manual numerado).
- Formato del reporte: tabla `ID | Prueba | Resultado (✔/✘) | Evidencia | Severidad si ✘`.

---

## Corte H2 — Producción v0.1 (Mes 3)
**Pasos cubiertos:** DB-02/03, BACK-02/03/05/07, FRONT-02…05.

### H2.1 OWASP Top 10 (Tabla 20)
| ID | Categoría | Prueba mínima obligatoria |
|---|---|---|
| A01 | Control de acceso | Explorador llama a cada `/admin/*` → 403. Usuario A pide recursos de B (`/perfil` ajeno, `PATCH /negocios/:id` ajeno) → 403/404. Ningún endpoint sin guard salvo los `@Publico()` listados |
| A02 | Fallas criptográficas | Contraseñas con bcrypt costo ≥ 10 (inspeccionar un hash). Refresh guardado como sha256. TLS ≥ 1.2 (`testssl`/`sslscan`). Ningún secreto en repo (`gitleaks`) |
| A03 | Inyección | Payloads SQL en `categoria`, `q`, `lat`, `lng`, `orden` → 400 o sin efecto; verificar que todo SQL esté parametrizado (revisión + `grep` de concatenaciones) |
| A04 | Diseño inseguro | Rate limit de login (6.º intento → 429); validación de coordenadas y radio; límites de paginación |
| A05 | Configuración incorrecta | Swagger deshabilitado en prod; cabeceras helmet presentes; CORS no `*`; puerto 5432 cerrado desde fuera; errores sin stack |
| A06 | Componentes vulnerables | `npm audit --omit=dev` sin *high/critical*; dependencias fijadas |
| A07 | Fallas de autenticación | Enumeración de usuarios: mismo mensaje y tiempos similares; refresh reutilizado revoca la familia; access expirado → 401 |
| A08 | Integridad | Webhook con firma inválida no activa nada; imágenes de build firmadas por CI; migraciones versionadas |
| A09 | Registro y monitoreo | Intentos fallidos de login y acciones admin quedan en log con `requestId`; sin contraseñas/tokens en logs (buscar en una sesión de prueba) |
| A10 | SSRF | Ninguna petición saliente usa URL dada por el usuario; hosts de pasarela fijos |

### H2.2 Funcional y desempeño
- [ ] Registro → login → refresh → logout (E-01…E-04) en el API real.
- [ ] `GET /pois/cercanos` p95 < 1 s con 50 usuarios simultáneos (k6) y con ≥ 300 POIs.
- [ ] Alta de negocio/POI y activación de Premium → el POI queda `destacado` (por evento) y vuelve a normal al vencer.
- [ ] CLI de importación: CSV de 300 filas, y CSV con filas inválidas reporta líneas.
- [ ] App móvil: lista, filtros, ficha, WhatsApp/Llamar, mapa con pines; abre en modo avión con datos previos.
- [ ] Respaldo cifrado **restaurado con éxito** (evidencia).
- [ ] Puertos abiertos: solo 22/80/443.

**Criterio de salida H2:** A01–A10 sin hallazgos críticos/altos; v0.1 instalable desde tiendas (o TestFlight/pruebas internas); ≥ 1 negocio afiliado en producción.

---

## Corte H3 — Beta con Offline-First
**Pasos cubiertos:** DB-04, BACK-04, BACK-06, FRONT-06 (+ repetir H2.1 sobre endpoints nuevos).

### H3.1 Seguridad de endpoints nuevos
- [ ] `POST /itinerarios/generar` con valores extremos (`presupuestoMxn` negativo/enorme, `duracionHoras` 0/99, fecha pasada, `intereses` con 1 000 elementos) → 400 sin degradar el servidor.
- [ ] Itinerario ajeno (`GET/DELETE /itinerarios/:id`) → 404.
- [ ] `POST /sync`: 101 operaciones → 400; cuerpo > 1 MB → 413/400; `opId` de otro usuario → rechazada; tipo desconocido → rechazada; reenvío del lote → `duplicada`.
- [ ] Editar una ruta publicada → 409; publicar ruta ajena → 404.

### H3.2 Funcional y desempeño
- [ ] **Caso Tabla 27:** costo total $650 y duración 5 h 30 min en núcleo, servidor y app.
- [ ] Generación ≤ 3 s con ≥ 500 POIs (servidor).
- [ ] Paridad núcleo local vs. servidor con el fixture compartido.
- [ ] Escenario offline completo: modo avión → generar → guardar → cerrar la app → reabrir → ver itinerario → recuperar red → aparece **una sola vez** en el servidor.
- [ ] Reenvío tras corte de red durante el push no duplica.

### H3.3 Usabilidad
- [ ] SUS con 5–8 usuarios; **promedio ≥ 68**. Si no se alcanza: plan de mejora documentado y nueva ronda.

**Criterio de salida H3:** todo lo anterior ✔; beta en circulación; Offline-First demostrado.

---

## Corte H4 — v1.0 y piloto (San José de Gracia)
**Pasos cubiertos:** FRONT-07 + regresión total de Fase 1.

### H4.1 Regresión y seguridad final
- [ ] Repetir **A01–A10** completos sobre el sistema final.
- [ ] `npm audit`, `gitleaks` y revisión de permisos de la app (solo ubicación en uso).
- [ ] Prueba de recuperación: restauración del respaldo más reciente en BD limpia y verificación de conteos.
- [ ] Revisión de privacidad: aviso visible, ubicación nunca en segundo plano, ningún dato personal en logs ni en analítica.

### H4.2 Accesibilidad (§3.11, RNF-05/06)
- [ ] `qa/a11y-fase1.md` 100 % completo en iOS (VoiceOver) y Android (TalkBack): orden de foco, etiquetas, contraste ≥ 4.5:1, objetivos táctiles, fuente al 200 %, nada solo por color.

### H4.3 Aceptación de producto (Tabla 2)
| Objetivo | Verificación |
|---|---|
| Directorio ≥ 300 POIs | Conteo en BD de producción (`activo=true`) |
| Itinerario con presupuesto en ≤ 3 s | Medición en servidor y en app |
| Offline-First | Escenario H3.2 repetido en dispositivo real de gama media |
| Contacto directo | WhatsApp y llamada abren el destino correcto en iOS y Android |
| Disponibilidad | Monitor de uptime ≥ 99 % durante la semana previa |
| Piloto | Despliegue en San José de Gracia con prestadores afiliados |

### H4.4 Compatibilidad
- [ ] Android gama baja/media y iOS vigente−1; tablets con la misma interfaz escalable.

**Criterio de salida H4:** regresión completa ✔, accesibilidad ✔, métricas de Tabla 2 de Fase 1 cumplidas, **QA-01 aprobado por un humano** → habilita el inicio de la Fase 2 (DB-05…).

---

## Plantilla de reporte (`qa/reportes/QA-01_<corte>_<fecha>.md`)

```text
CORTE: H2|H3|H4   FECHA:   VERSIÓN/COMMIT:
RESUMEN: N pruebas, N ✔, N ✘  | Críticos: 0  Altos: 0  Medios: N  Bajos: N
TABLA DE RESULTADOS: ID | Prueba | ✔/✘ | Evidencia | Severidad
HALLAZGOS ABIERTOS: archivo:línea, descripción, reproducción, recomendación
DECISIÓN: APROBADO / NO APROBADO (firma humana)
```
