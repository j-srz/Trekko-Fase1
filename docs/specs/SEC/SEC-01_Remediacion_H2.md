# SEC-01 — Remediación acotada de bloqueos QA H2 (Fase 1)

**Fase:** 1 · **Depende de:** aprobación humana de GEN-01 y reporte QA-01 H2 · **Rama de implementación:** `step/SEC-01`  
**Spec origen:** `qa/reportes/QA-01_H2_2026-12-07.md`, advisory reportado por `pnpm audit` y `docs/specs/FRONT/GEN-01_Generador_Itinerarios.md`.

## 1. Objetivo

Corregir únicamente los dos hallazgos de código reproducibles registrados en QA-01 H2: la dependencia transitiva `cross-spawn@7.0.6` vulnerable en producción y la expectativa obsoleta de un test móvil de parámetros E-12.

## 2. Alcance y reglas

- El reporte H2 indica que `cross-spawn@7.0.6`, en la cadena `typeorm > glob > foreground-child`, recibe avisos críticos/altos. El audit reporta como corregidas las versiones `>= 7.1.1`.
- Aplicar un override de pnpm en la raíz fijado exactamente a `7.1.1`, salvo que la verificación de compatibilidad demuestre que no es válida; cualquier alternativa debe detenerse y consultarse antes de cambiarla.
- No actualizar TypeORM, NestJS ni otros paquetes, no cambiar rangos/majors y no debilitar el gate de auditoría.
- `apps/mobile/src/features/itinerarios/validacion.ts` ya incluye `ambiente` y `medioTransporte` en el payload. Tras la aprobación de GEN-01, actualizar solo la expectativa de `validacion.test.ts` para reflejar los valores E-12 aprobados (`combinado` y `auto` por defecto).
- No cambiar la implementación del generador ni alterar valores de negocio para hacer pasar el test.
- Este paso no modifica hallazgos de infraestructura ni pruebas manuales de QA. Aunque sus tareas pasen, H2 sigue sin aprobarse hasta satisfacer y volver a verificar todos los criterios del reporte QA-01 H2.

## 3. Archivos permitidos

- `docs/specs/SEC/SEC-01_Remediacion_H2.md`
- `docs/specs/00_LEEME_INDICE_Y_PROTOCOLO.md`
- `package.json`
- `pnpm-lock.yaml`
- `apps/mobile/src/features/itinerarios/__tests__/validacion.test.ts`
- `docs/DECISIONES.md`
- `docs/PROGRESO.md`
- `MODIFICACIONES.md`

No se modifican archivos de API/móvil de producción, `.env`, configuración de gitleaks, ni otros paquetes o dependencias.

## 4. Tareas

1. Añadir el override exacto `cross-spawn: 7.1.1` en `pnpm.overrides` de `package.json` raíz y actualizar `pnpm-lock.yaml` con pnpm fijado por el proyecto.
2. Verificar que la resolución aplicada cubre la cadena de producción afectada y que `pnpm audit --prod --audit-level high` no devuelve hallazgos high/critical.
3. Una vez aprobado GEN-01, actualizar la expectativa del test móvil para incluir los dos campos y sus defaults, sin tocar lógica de producción.
4. Ejecutar el test móvil dirigido y la suite completa; ejecutar API typecheck, lint, lint:arch, test y build para comprobar que el override no rompe el CLI/migraciones.
5. Registrar la decisión, actualizar este paso en `PROGRESO.md` y añadir la evidencia a `MODIFICACIONES.md`.

## 5. Criterios de aceptación

- [x] `pnpm-lock.yaml` resuelve `cross-spawn` a `7.1.1` para la cadena vulnerable, sin actualizar dependencias no relacionadas.
- [x] `corepack pnpm audit --prod --audit-level high` termina correctamente sin hallazgos high/critical (quedan 10 moderados).
- [x] El test `validacion.test.ts` espera `ambiente: 'combinado'` y `medioTransporte: 'auto'` junto con los demás campos de E-12 aprobados.
- [x] El test dirigido y toda la suite móvil pasan: 68 suites, 341 pruebas.
- [x] API typecheck, lint, lint:arch, test (28 suites/261 pruebas API y 3 suites/19 del núcleo) y build pasan.
- [x] No se modificaron fuentes de producción móvil/API, otros paquetes, ni secretos.
- [x] QA-01 H2 continúa marcado como no aprobado hasta repetir los criterios no cubiertos y obtener la aprobación humana del corte.

**Estado:** aprobado por el humano el 2026-12-07 tras completar la implementación y verificaciones locales. Esto no aprueba QA-01 H2 ni inicia H3/H4.

## 6. Fuera de alcance

- Iniciar SEC-01 antes de aprobar GEN-01 y este documento.
- Cambiar la versión de TypeORM o realizar actualizaciones generales de dependencias.
- Corregir resultados dentro del propio paso QA-01 o borrar el hallazgo del reporte.
- Marcar QA-01 H2 aprobado, iniciar H3/H4 o desbloquear WEB-01 automáticamente.
- Leer o modificar `.env` o ejecutar escaneos que accedan a archivos locales sensibles.

La creación de esta especificación no autoriza su implementación. Requiere aprobación humana y sus prerrequisitos.
