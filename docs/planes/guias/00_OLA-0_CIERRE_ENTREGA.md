# Ola 0 · Cierre de entrega

**Rama:** `step/OLA-0`
**Duración:** 3–5 días
**Depende de:** nada
**Bloquea a:** Olas 1–4
**Tipo:** operativo (git, CI, build, documentación); no cambia producto

---

## 1. Objetivo

Dejar `main` con el estado real del proyecto, la CI ejecutándose y un build instalable. Sin esto, cualquier ola posterior se construye sobre una base que no refleja el trabajo.

---

## 2. Estado de partida (verificar antes de tocar)

- `main` está en `4c0dfe6` (cierre de FRONT-07).
- La rama actual (`step/WEB-01`) está ~19 commits adelante.
- Hay cambios sin commit (GEN-01, admin, docs).
- No hay remoto.
- La CI nunca se ha ejecutado.
- No hay build en tiendas ni EAS configurado.

Comandos de verificación:

```powershell
git log --oneline main -3
git rev-list --left-right --count main...HEAD
git status --short
git remote -v
```

---

## 3. Reglas

1. **No borrar** ramas ni cambios sin respaldo.
2. **No reescribir** historia ya publicada.
3. **No mezclar** GEN-01 con WEB-01 en un mismo commit.
4. **No ejecutar** migraciones ni seeds en este bloque.
5. Si falta acceso al remoto o a EAS, **detenerse** y pedir credenciales al humano.

---

## 4. Tareas

### B0.1 — Inventario y respaldo

- [ ] Listar ramas locales y su relación con `main`.
- [ ] Identificar los archivos sin commit y a qué paso pertenecen.
- [ ] Crear un respaldo del worktree:

```powershell
git diff > ..\respaldo-worktree-ola0.patch
git status --short > ..\respaldo-status-ola0.txt
```

**Commit:** no aplica (solo respaldo).

### B0.2 — Commit de GEN-01 en su rama

- [ ] Cambiar a `step/UI-02` (o la rama que corresponda a GEN-01).
- [ ] Commitear el generador y sus pruebas como `feat(itinerarios): …`.
- [ ] Verificar que no se arrastran archivos de admin ni de UI-01.

```powershell
git switch step/UI-02
git add packages/itinerario-core apps/api/src/modules/rutas apps/mobile/src/features/itinerarios ...
git commit -m "feat(itinerarios): cierra GEN-01 con presupuesto estricto y paridad"
```

**Commit:** uno, acotado.

### B0.3 — Merge ordenado a `main`

Orden sugerido:

1. `step/UI-01` (rediseño) → `main`
2. `step/UI-02` (directorio incremental + GEN-01)
3. `step/SEC-01` (remediación)
4. `step/WEB-01` (panel admin parcial)

- [ ] Resolver conflictos uno por uno.
- [ ] Ejecutar la verificación después de cada merge.
- [ ] Marcar en `docs/PROGRESO.md` el estado real.

**Commits:** uno por merge (merge commit o fast-forward).

### B0.4 — Remoto y CI

- [ ] Crear el repositorio remoto (GitHub/GitLab) con el humano.
- [ ] `git remote add origin …`
- [ ] `git push -u origin main`
- [ ] Abrir PR de la rama de la ola 0 si aplica.
- [ ] Ejecutar CI y corregir lo que falle.
- [ ] Verificar los 4 jobs: `api`, `mobile`, `admin`, `docker`.

**Commit:** no aplica; evidencia en el PR.

### B0.5 — Build `preview`

- [ ] Configurar cuenta EAS y `eas.json` (ya existe).
- [ ] Definir `EXPO_PUBLIC_API_URL` y `GOOGLE_MAPS_API_KEY` como secretos.
- [ ] `eas build --profile preview --platform android`.
- [ ] Instalar el APK en un dispositivo y verificar login + arranque.

**Commit:** solo si se ajusta `eas.json` o la configuración.

### B0.6 — Documentación

- [ ] Actualizar `AGENTS.md` con el estado real, conteos de pruebas y ramas.
- [ ] Actualizar `docs/PROGRESO.md`.
- [ ] Anotar en `MODIFICACIONES.md` cualquier cambio de infraestructura.

**Commit:** `docs(ola-0): actualiza estado y entrega`.

---

## 5. Criterios de aceptación

- [ ] `main` contiene UI-01, UI-02, GEN-01, SEC-01 y WEB-01 parcial.
- [ ] `git status` en `main` está limpio.
- [ ] Existe remoto y CI verde en `main`.
- [ ] Existe un APK `preview` instalable.
- [ ] Login funciona en dispositivo.
- [ ] `AGENTS.md` y `docs/PROGRESO.md` reflejan la realidad.
- [ ] No se borró ninguna rama ni cambio sin respaldo.

---

## 6. Verificación

```powershell
corepack pnpm --filter api typecheck
corepack pnpm --filter api lint
corepack pnpm --filter api lint:arch
corepack pnpm --filter api test
corepack pnpm --filter api build

corepack pnpm --filter mobile typecheck
corepack pnpm --filter mobile lint
corepack pnpm --filter mobile test

corepack pnpm --filter admin typecheck
corepack pnpm --filter admin test
corepack pnpm --filter admin build
```

La CI debe ejecutar lo mismo más `docker` y `gitleaks`.

---

## 7. Fuera de alcance

- Cambios de producto o de esquema.
- Datos reales.
- Olas 1–4.
- Reescritura de historia.

---

## 8. Bloqueos posibles

| Bloqueo | Acción |
|---|---|
| No hay acceso al remoto | Detenerse y pedir credenciales |
| No hay cuenta EAS | Detenerse y pedirla; dejar el resto cerrado |
| Conflicto de merge no trivial | Detenerse y reportar archivos |
| CI falla por entorno | Corregir configuración, no código de producto |
| Cambios sin dueño claro | Preguntar antes de commitear |

---

## 9. Reporte

Usar el formato de `README.md` §6. Adjuntar:

- Salida de `git log --oneline -10`.
- Enlace al PR y a la ejecución de CI.
- Enlace/ID del build EAS.
- Conteos de pruebas.

---

## 10. Estado de ejecución local (2026-12-09)

### Hecho

- [x] Respaldo del worktree en `%TEMP%\opencode\ola0-backup`.
- [x] Rama `step/OLA-0` creada.
- [x] Commits de consolidación:
  1. `chore(deps)` — admin + override `cross-spawn`.
  2. `feat(itinerarios)` — GEN-01.
  3. `feat(catalogo)` — UI-02.
  4. `feat(admin)` — WEB-01 parcial.
  5. `docs(ola-0)` — documentación, guías y evidencia.
  6. `docs(ola-0)` — estado de entrega.
- [x] `main` actualizado con merge `--no-ff`.
- [x] Verificación completa en verde:
  API typecheck/lint/arch/test/build; móvil typecheck/lint/test; admin typecheck/lint/test/build.
- [x] `AGENTS.md`, `docs/PROGRESO.md` y el índice de guías actualizados.

### Pendiente (requiere humano)

- [ ] Crear remoto y subir:

```powershell
git remote add origin <url-del-repositorio>
git push -u origin main
git push origin step/OLA-0
```

- [ ] Ejecutar CI y revisar los 4 jobs (`api`, `mobile`, `admin`, `docker`).
- [ ] Configurar EAS:

```powershell
eas login
eas build --profile preview --platform android
```

- [ ] Instalar el APK y validar login + arranque.
- [ ] Aprobar la ola y actualizar el estado a 🟩.

### Notas

- No hay remoto configurado (`git remote -v` vacío).
- La CI nunca se ha ejecutado.
- No hay cuenta EAS ni build en tiendas.
- `main` local está limpio y contiene 24 commits nuevos respecto de `4c0dfe6`.
