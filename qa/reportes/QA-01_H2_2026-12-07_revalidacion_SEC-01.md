# QA-01 — Revalidación H2 posterior a SEC-01

**CORTE:** H2 · **FECHA:** 2026-12-07 · **RAMA:** `step/SEC-01` (desviación autorizada)  
**ENTORNO:** Windows, Node 24, pnpm 10; API e2e contra `trekko_test`.  
**RESUMEN:** 11 de 18 criterios con evidencia satisfactoria; 7 siguen pendientes. Auditoría de producción sin vulnerabilidades altas/críticas. **NO APROBADO**: faltan verificaciones de secretos, producción, distribución y dispositivo.

## Alcance y desviación

Esta revalidación comprueba el estado posterior a SEC-01. El reporte inicial [QA-01 H2](./QA-01_H2_2026-12-07.md) se conserva como evidencia histórica y no se modifica.

La rama `step/QA-01` existe, pero Git rechazó el cambio desde `step/SEC-01` porque sobrescribiría cambios locales preexistentes en UI-02/GEN-01/SEC-01. El intento fue abortado sin alterar el worktree. El usuario autorizó ejecutar esta revalidación en `step/SEC-01` y registrar la desviación. El corte no modificó fuentes de producción.

## Resultados

| ID | Prueba | Resultado | Evidencia | Severidad si ✘ |
|---|---|---|---|---|
| A01 | Control de acceso | ✔ | `corepack pnpm --filter api test`: 28 suites/261 pruebas; las suites de seguridad y autenticación pasan. | — |
| A02 | Criptografía, secretos y TLS | ✘ | Evidencia previa de bcrypt 12, refresh SHA-256 y TLS sigue en el reporte inicial. No se repitió `gitleaks`: el ejecutable no está disponible y no se leyó ni escaneó el `.env` local. | Media: evidencia incompleta |
| A03 | Inyección | ✔ | Las pruebas actuales de seguridad y catálogo pasan dentro de la suite API. | — |
| A04 | Diseño inseguro | ✔ | Suite API actual; límites de login, coordenadas y paginación cubiertos por pruebas. | — |
| A05 | Configuración incorrecta | ✘ | No se verificaron cabeceras, puertos ni configuración en VPS/producción en este corte. | Media: producción no verificada |
| A06 | Componentes vulnerables | ✔ | `corepack pnpm audit --prod --audit-level high`: exit 0; 10 moderadas, 0 altas y 0 críticas tras SEC-01. | — |
| A07 | Autenticación | ✔ | Suites actuales `auth.e2e-spec.ts` y `seguridad.e2e-spec.ts` pasan dentro de las 28 suites API. | — |
| A08 | Integridad | ✘ | Las pruebas locales del webhook pasan; la firma de imágenes de CI no tiene ejecución real en este repositorio sin remoto. | Media: CI no ejecutada |
| A09 | Registro y monitoreo | ✔ | Evidencia local previa de `requestId`, auditoría y redacción, más la suite de seguridad actual; monitoreo productivo no verificado. | — |
| A10 | SSRF | ✔ | Evidencia previa de host de pasarela fijo y suite de seguridad actual. | — |
| H2.2-01 | Registro → login → refresh → logout en API | ✔ | Suite API actual: 28 suites/261 pruebas pasan. | — |
| H2.2-02 | k6: 50 usuarios y ≥300 POIs, p95 <1 s | ✔ | Evidencia previa: 50 VUs, 312 POIs, p95 33.62 ms y 0 % de fallos; documentada en el reporte inicial. No se repitió k6 en esta revalidación. | — |
| H2.2-03 | Activación/vencimiento de suscripción y `destacado` | ✘ | No se verificó el ciclo en producción. | Media: producción no verificada |
| H2.2-04 | CSV de 300 filas y reporte de filas inválidas | ✔ | `corepack pnpm --filter api exec jest --runInBand test/anfitriones.e2e-spec.ts -t 'procesa 300 filas en una transacción y es idempotente|reporta errores por línea y no escribe nada'`: 2 pruebas pasan; valida 300 inserciones/idempotencia y filas inválidas con línea/campo, sin escritura. | — |
| H2.2-05 | Flujos del móvil, mapa y uso en modo avión | ✘ | Hay capturas locales y la suite móvil pasa; falta una verificación manual completa y reproducible en dispositivo. | Media: validación manual pendiente |
| H2.2-06 | Restauración cifrada del respaldo | ✔ | Evidencia previa de restauración en BD temporal y verificación de conteos, conservada en los reportes anteriores. | — |
| H2.2-07 | Puertos expuestos: solo 22/80/443 | ✘ | Se conserva evidencia de staging local; no se verificó un host productivo. | Media: producción no verificada |
| H2.2-08 | Build v0.1 instalable y ≥1 afiliado en producción | ✘ | No hay evidencia de build distribuido ni de un negocio afiliado en producción. | —: prerrequisitos operativos |

## Verificaciones posteriores a SEC-01

```text
corepack pnpm --filter api typecheck
corepack pnpm --filter api lint
corepack pnpm --filter api lint:arch
corepack pnpm --filter api test
Resultado: 28 suites/261 pruebas API y 3 suites/19 pruebas del núcleo pasan.
corepack pnpm --filter api build
Resultado: exit 0.

corepack pnpm --filter mobile typecheck
corepack pnpm --filter mobile lint
corepack pnpm --filter mobile test
Resultado: 68 suites/341 pruebas pasan.

corepack pnpm audit --prod --audit-level high
Resultado: exit 0; 10 moderadas, 0 altas y 0 críticas.
```

## Hallazgos abiertos

- **QA-H2-01 y QA-H2-02:** remediados por SEC-01 y aprobados por el humano; evidencia actualizada arriba.
- **QA-H2-03:** distribución, afiliado y validaciones de producción/dispositivo aún sin evidencia.
- **QA-H2-04:** falta ejecutar un escaneo de secretos seguro sobre el contenido pertinente sin acceder al `.env` local.
- A02, A05, A08, H2.2-03, H2.2-05, H2.2-07 y H2.2-08 siguen abiertos según la tabla.

**DECISIÓN:** **NO APROBADO.** La corrección de los hallazgos de código no satisface los criterios de salida de H2. Se requiere completar las evidencias abiertas y una aprobación humana del corte. Esta revalidación no inicia H3/H4 ni desbloquea WEB-01.
