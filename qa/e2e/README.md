# E2E Fase 1 — Maestro (FRONT-07)

Flujos de aceptación de Fase 1. **No se ejecutaron en esta máquina**: no hay
dispositivo/emulador con development build (F0101-19) ni Maestro CLI instalado.
El equivalente ejecutable en Jest es
`apps/mobile/src/features/itinerarios/services/__tests__/flujo-fase1.test.ts`.

## Requisitos

- `maestro` CLI (instalación externa; no se agregó al monorepo).
- App instalada (`com.trekko.app`) desde un build `development` o `preview`.
- API accesible desde el dispositivo (no `localhost` salvo emulador con `adb reverse`).
- Para `01` y `02`, definir:
  - `E2E_CORREO`: correo único de la ejecución.
  - `E2E_PASSWORD`: contraseña de 8–72 bytes.

## Comandos

```powershell
# Un flujo
maestro test qa/e2e/01-registro-ver-poi-contactar.yaml

# Toda la carpeta (orden alfabético)
maestro test qa/e2e

# Explorar selectores
maestro studio
```

En PowerShell, las variables de entorno se definen con `$env:E2E_CORREO = "..."`.

## Orden y limitaciones

1. `01` crea la cuenta y comprueba la ficha y los botones de contacto.
2. `02` requiere sesión/catálogo del paso anterior (o una cuenta existente) y
   comprueba generar → guardar → sincronizar.
3. `03` es **solo Android** (cambio de modo avión) y requiere la caché del `02`.

Limitaciones conocidas:

- «Contactar» sale a WhatsApp/teléfono; el flujo solo valida que los botones
  existan, no que la app externa complete la acción.
- iOS no permite alternar el modo avión desde Maestro; el caso offline de iOS
  queda como prueba manual en el guion de usabilidad.
- Los tiempos de sincronización dependen de la red; se usan esperas largas.
- Los flujos no sustituyen VoiceOver/TalkBack, que son manuales.
