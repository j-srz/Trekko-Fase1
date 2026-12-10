# 13 · Roadmap y riesgos

**Estado:** ✅ base vacía con perfiles · 🟡 Fase 1 por cerrar · ⬜ modelo v2 y Fase 2

---

## 1. Punto de partida (2026-12-09)

| Hecho | Estado |
|---|---|
| Backend Fase 1 | Completo en código |
| App móvil Fase 1 | Completa en código; device pendiente |
| Panel admin | Tramo parcial |
| Base de datos | Vacía + 6 perfiles |
| `main` | 19 commits atrás del trabajo real |
| CI | Nunca ejecutada |
| Build distribuible | No existe |
| QA H2 | No aprobado |
| Fase 2 | No iniciada |

---

## 2. Olas

### Ola 0 — Cerrar la entrega (3–5 días)

- Commit de GEN-01 en su rama.
- Merge de UI-01, UI-02, GEN-01, SEC-01 y WEB-01 parcial a `main`.
- Remoto + primera ejecución de CI.
- Build `preview` en EAS.
- Actualizar `AGENTS.md`.

**Salida:** `main` real, CI verde, APK instalable.

### Ola 1 — Verdad y contacto (7–10 días)

- `municipio.clave_inegi`, `destino`, `poi` con contacto/`es_ejemplo`/ruteo.
- `media` y `poi_horario`.
- 30–50 POIs reales con WhatsApp/foto.
- Reset de reseñas y calificaciones inventadas.
- Badge “Datos de ejemplo” y botones de contacto.

**Salida:** 0 reseñas falsas; ≥ 30 POIs contactables; catálogo honesto.

### Ola 2 — Prestador, servicios, tarifas y reseñas (3–4 semanas)

Aprobado (2026-12-09):

- `ficha` como supertipo: lugar, evento, actividad, servicio.
- `prestador`, `servicio`, `actividad`, `lugar_padre_id`.
- `tarifa` (varios boletos) y contacto con herencia.
- `duracion_observada`, `aporte`.
- Onboarding de prestador (backend + móvil).
- `check_in`, `resena`, criterios, favoritos y moderación.
- Rutas derivadas (`ruta_origen_id`, `atribucion`).
- `ruta_poi` → `ruta_parada`.

**Salida:** prestador operando, fichas de servicio/actividad, tarifas, reseñas y aportes.

### Ola 3 — Ruteo real (1–2 semanas)

- **Valhalla aprobado** (auto, peatón y bici).
- `config_generador`, `traslado` por perfil, worker y trigger de obsolescencia.
- `itinerario_parada` con polyline.
- Respaldo por línea recta.

**Salida:** costo/duración por carretera y mapa offline del itinerario.

### Ola 4 — Convergencia (5–7 días)

- Contratos v2, WatermelonDB v3, `/sync` de fichas, admin y limpieza.

---

## 3. Decisiones

### Resueltas (2026-12-09)

| # | Decisión | Resultado |
|---|---|---|
| D1 | Eventos en Fase 1 | No; Ola 2 |
| D2 | Reseñas verificadas en Fase 1 | **Sí**, con moderación |
| D3 | Favoritos en Fase 1 | Sí, junto con reseñas |
| D4 | `ficha` ahora o después | En Ola 2 |
| D5 | Motor de rutas | **Valhalla** |
| D6 | Renombrar `ruta_poi` y `parametros` | Sí, Ola 2/3 |
| D7 | Cambiar slugs de categoría | Sí, con equivalencias |
| D8 | Mantener `usuario`/`negocio` | Sí |
| D9 | Fotos | URLs reales primero; almacén después |
| D10 | Prestador en F1 | **Sí**, completo |
| D11 | Contacto | En cada ficha con herencia |
| D12 | Renta | Servicio del lugar |
| D13 | Boletos | Tabla de tarifas |

---

## 4. Riesgos

| Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|
| Datos sintéticos presentados como reales | Alta | Alto | `es_ejemplo`, reset de reseñas, contacto real |
| Perder trabajo sin commit | Media | Alto | Ola 0 |
| Cambiar slugs rompe filtros/caché | Alta | Medio | Equivalencias y doble lectura |
| Dos fuentes de horario | Alta | Medio | Paridad y retiro del JSON |
| Duplicar lógica SQL/TS | Alta | Medio | Un dueño: `itinerario-core` |
| Adoptar eventos/favoritos sin aprobar | Media | Alto | Gate humano |
| Retrasar H2 por el modelo v2 | Alta | Alto | Ola 1 y cierre primero |
| Sin build ni tiendas | Alta | Alto | EAS preview |
| Sin monitoreo | Media | Medio | Uptime + cron de respaldos |
| Privacidad incompleta | Media | Alto | Aviso, términos y ARCO |

---

## 5. Próximos 48 horas

1. Commit/stash de GEN-01 y verificación de pruebas.
2. Crear remoto y ejecutar CI.
3. Confirmar D1–D9.
4. Respaldar `trekko_dev` (ya existe el del vaciado).
5. Abrir el paso de la Ola 1.
6. Cargar 10 POIs reales para validar el flujo.

---

## 6. Definición de “Fase 1 cerrada”

- [ ] `main` con todo el trabajo y CI verde.
- [ ] Build instalable (`preview` o tienda).
- [ ] QA-01 H2 aprobado.
- [ ] 0 reseñas/calificaciones sin origen.
- [ ] ≥ 30 POIs reales con contacto y foto.
- [ ] SUS con 5–8 usuarios (H3).
- [ ] Accesibilidad validada en device.
- [ ] Aviso de privacidad definitivo.
- [ ] Respaldo y restauración automatizados.

---

## 7. Documentos relacionados

- `docs/planes/CONTINUIDAD-TREKKO-2026-12-09.md` — estrategia y decisiones.
- `docs/planes/MODELO-DATOS-FASE1-V2-ADAPTADO.md` — migración del modelo.
- `docs/planes/CORRECCIONES-MODELO-2026-12-09.md` — ontología lugar/servicio/actividad, ruteo multi-modo, autoría y prestador en F1.
- `docs/planes/guias/` — guías ejecutables por ola para subagentes.
- `docs/PROGRESO.md` — historial de pasos.
- `docs/DECISIONES.md` — decisiones registradas.
- `qa/reportes/QA-01_H2_2026-12-07_revalidacion_SEC-01.md` — estado de H2.
