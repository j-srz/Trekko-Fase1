# Evidencia de respaldo y restauración cifrados — BACK-07

**Fecha:** 2026-11-24 · **Entorno:** Docker Desktop 29.9.1, `docker-compose.prod.yml` local con TLS autofirmado y roles `trekko_owner`/`trekko_app`.
**Datos:** BD de staging local con 2 municipios/categorías de prueba (sin datos reales) y las migraciones aplicadas.

## Comandos ejecutados

```powershell
# Frase de paso fuera del repositorio (solo para la prueba)
printf 'frase-de-paso-solo-para-prueba-back07\n' > /tmp/trekko-backup.pass
chmod 600 /tmp/trekko-backup.pass

BACKUP_PASSPHRASE_FILE=/tmp/trekko-backup.pass `
BACKUP_DIR=/tmp/trekko-backups `
sh infra/scripts/backup.sh

BACKUP_PASSPHRASE_FILE=/tmp/trekko-backup.pass `
BACKUP_DIR=/tmp/trekko-backups `
sh infra/scripts/restore-test.sh
```

## Salida del respaldo

```text
[trekko] Respaldando trekko en /tmp/trekko-backups/trekko-20261124T223652Z.dump.enc ...
[trekko] Respaldo cifrado listo: /tmp/trekko-backups/trekko-20261124T223652Z.dump.enc (32592 bytes).
total 33
-rw-r--r-- 1 iosoi 197121 32592 nov. 24 16:36 trekko-20261124T223652Z.dump.enc
-rw-r--r-- 1 iosoi 197121   119 nov. 24 16:36 trekko-20261124T223652Z.dump.enc.sha256
```

## Salida de la restauración de prueba

```text
[trekko] Restaurando /tmp/trekko-backups/trekko-20261124T223652Z.dump.enc en trekko_restore_20261124223653 ...
[trekko] Verificando restauración ...
  PostGIS: 3.7USE_GEOS=1USE_PROJ=1USE_STATS=1
  migrations: 2 fila(s) OK
  municipio: 1 fila(s) OK
  categoria: 1 fila(s) OK
  usuario: 0 fila(s) OK
  poi: 0 fila(s) OK
  negocio: 0 fila(s) OK
  suscripcion: 0 fila(s) OK
[trekko] Restauración verificada con éxito (/tmp/trekko-backups/trekko-20261124T223652Z.dump.enc).
```

- El respaldo está cifrado con AES-256-CBC + PBKDF2 (200 000 iteraciones); no se generó ningún dump en claro en el repositorio.
- La BD temporal `trekko_restore_*` se eliminó al terminar y el archivo temporal descifrado también.
- La frase de paso y los respaldos viven fuera del repositorio (`/tmp` en la prueba; `/etc/trekko` y `/var/backups/trekko` en el VPS).
- Retención configurada: 7 días (`RETENCION_DIAS`), con `.sha256` por archivo.
- Programación documentada en `infra/README.md`: diario 03:15 y restauración de prueba mensual el día 1 a las 04:30.

**Resultado:** respaldo cifrado generado y restaurado con éxito, con verificación de PostGIS y conteos por tabla. ✔
