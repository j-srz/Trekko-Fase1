# Builds EAS — configuración y secretos (FRONT-07)

**Fecha:** 2026-11-25 · **Rama:** `step/FRONT-07`
**Estado:** `eas.json` validado localmente. **No se ejecutó `eas build`**: esta
máquina no tiene cuenta Expo ni credenciales de firma, y el build nativo local
está bloqueado (F0101-19). No se versiona ningún secreto ni URL inventada.

## Perfiles (`apps/mobile/eas.json`)

| Perfil | Uso | Distribución | Android | iOS | Entorno |
|---|---|---|---|---|---|
| `development` | Dev client + Metro | Interna | APK | Dispositivo (sin simulador) | `development` |
| `preview` | QA/piloto instalable | Interna | APK | Dispositivo | `preview` |
| `production` | Tiendas | Tiendas | AAB + `autoIncrement` | Dispositivo | `production` |

- `cli.appVersionSource: "remote"`: EAS gestiona `versionCode`/`buildNumber`.
  No se edita `app.config.ts` para versionar.
- Firma gestionada por EAS (`eas credentials`); no hay keystore ni
  `*.jks`/`*.p8` en el repo.
- `submit.production` listo para `eas submit`.

## Variables y secretos (EAS)

Crear en el proyecto de EAS (no en `eas.json`, no en git):

```powershell
# URL pública del API (se incrusta en el bundle; no es un secreto)
eas env:create --name EXPO_PUBLIC_API_URL --value "https://<api-real>" `
  --environment preview --visibility plaintext
eas env:create --name EXPO_PUBLIC_API_URL --value "https://<api-produccion>" `
  --environment production --visibility plaintext

# Clave de Google Maps: se usa en tiempo de build (app.config.ts) y queda en el
# manifiesto nativo; restringirla por package/bundle ID en Google Cloud.
eas env:create --name GOOGLE_MAPS_API_KEY --value "<clave>" `
  --environment preview --visibility secret
eas env:create --name GOOGLE_MAPS_API_KEY --value "<clave>" `
  --environment production --visibility secret
```

`apps/mobile/src/core/config/env.ts` falla al compilar si `EXPO_PUBLIC_API_URL`
falta o no es HTTPS fuera de desarrollo. Sin `GOOGLE_MAPS_API_KEY`, iOS usa
Apple Maps y Android muestra el aviso de mapa no disponible (F0505-12); el
resto de la app funciona.

## Pasos para el primer build (cuando exista cuenta)

```powershell
cd apps/mobile
eas login
eas init                       # crea owner/projectId (no versionar secretos)
eas build --profile development --platform android
eas build --profile preview --platform android
eas build --profile preview --platform ios
```

Checklist:

- [ ] Proyecto EAS creado y `extra.eas.projectId` disponible en el build.
- [ ] `EXPO_PUBLIC_API_URL` definida por entorno (preview/producción).
- [ ] `GOOGLE_MAPS_API_KEY` restringida por app y API (Maps SDK for Android/iOS).
- [ ] Firma Android/iOS gestionada por EAS; descargar y custodiar credenciales.
- [ ] `preview` Android instalado en un dispositivo real (APK) y probado.
- [ ] `preview` iOS instalado vía TestFlight/ad hoc y probado.
- [ ] `production` genera AAB y pasa la validación de la consola.
- [ ] Revisar `expo-doctor` y el aviso de tamaño del bundle.
- [ ] Repetir el E2E de `qa/e2e/` contra el build `preview`.

## Limitaciones de esta máquina

- Sin `eas` CLI ni cuenta Expo: no se pueden ejecutar los comandos de build ni
  `eas init`.
- Sin certificados Apple/Google: la firma real queda pendiente.
- Sin URL de API desplegada: los valores se documentan como placeholders y se
  configuran al publicar (no se inventa un dominio).
- El build nativo Android local sigue bloqueado por CMake/rutas (F0101-19); no
  se reintentó Gradle en este paso.
