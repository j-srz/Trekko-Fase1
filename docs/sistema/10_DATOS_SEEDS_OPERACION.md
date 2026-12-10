# 10 · Datos, seeds y operación

**Estado:** ✅ 6 perfiles + 10 POIs y 2 rutas de piloto cargados · 🟡 captura de más datos reales pendiente

---

## 1. Política de datos

La base de desarrollo conserva el piloto cargado por el humano y no se vacía durante la Ola 1:

- 5 municipios, 5 destinos y 6 categorías.
- 10 POIs reales de piloto (fuente en `docs/datos/piloto/pois.csv`) con `es_ejemplo = false`.
- 2 rutas de piloto.
- 6 perfiles de usuario.

**Regla:** ningún dato sintético se presenta como real. Si se usa para demo, lleva `es_ejemplo = true` y la UI lo marca.

---

## 2. Perfiles creados

| Correo | Contraseña | Roles | Modo |
|---|---|---|---|
| `admin@trekko.local` | `TrekkoDev2026!` | explorador, admin | admin |
| `explorador@trekko.local` | `TrekkoDev2026!` | explorador | explorador |
| `creador@trekko.local` | `TrekkoDev2026!` | explorador, creador | creador |
| `anfitrion@trekko.local` | `TrekkoDev2026!` | explorador, anfitrion | anfitrion |
| `institucional@trekko.local` | `TrekkoDev2026!` | explorador, institucional | institucional |
| `sistema@trekko.local` | sin acceso | explorador | explorador |

> Solo desarrollo. Cambiar antes de compartir el entorno.

### SQL de referencia

```sql
-- Hash bcrypt (costo 12) de "TrekkoDev2026!".
-- NO usar esta contraseña fuera de desarrollo.
INSERT INTO usuario (nombre, correo, hash_password, roles, modo_activo, acepto_aviso_en) VALUES
('Administrador Trekko', 'admin@trekko.local',
 '$2b$12$0Jx3dha1nfI8JDL8jT0Tbeqtk7QQSQ/8bPrOotXHo23liwKi/6FM6',
 ARRAY['explorador','admin']::rol_usuario[], 'admin', now()),
('Perfil Explorador', 'explorador@trekko.local',
 '$2b$12$0Jx3dha1nfI8JDL8jT0Tbeqtk7QQSQ/8bPrOotXHo23liwKi/6FM6',
 ARRAY['explorador']::rol_usuario[], 'explorador', now()),
('Perfil Creador', 'creador@trekko.local',
 '$2b$12$0Jx3dha1nfI8JDL8jT0Tbeqtk7QQSQ/8bPrOotXHo23liwKi/6FM6',
 ARRAY['explorador','creador']::rol_usuario[], 'creador', now()),
('Perfil Anfitrion', 'anfitrion@trekko.local',
 '$2b$12$0Jx3dha1nfI8JDL8jT0Tbeqtk7QQSQ/8bPrOotXHo23liwKi/6FM6',
 ARRAY['explorador','anfitrion']::rol_usuario[], 'anfitrion', now()),
('Perfil Institucional', 'institucional@trekko.local',
 '$2b$12$0Jx3dha1nfI8JDL8jT0Tbeqtk7QQSQ/8bPrOotXHo23liwKi/6FM6',
 ARRAY['explorador','institucional']::rol_usuario[], 'institucional', now())
ON CONFLICT (correo) DO NOTHING;
```

La cuenta `sistema` se crea con un hash de un secreto aleatorio descartado: cumple la restricción pero no permite login.

---

## 3. Catálogos y seeds separados

Sin municipios, destinos ni categorías la app abre, pero el directorio y el generador quedan vacíos. **No son datos de prueba**; son configuración.

```powershell
corepack pnpm --filter api seed:catalogos   # 5 municipios, 5 destinos y 6 categorías
corepack pnpm --filter api seed:perfiles    # los 6 perfiles de desarrollo
corepack pnpm --filter api seed:dev         # perfiles + catálogos (sin POIs)
corepack pnpm --filter api seed:demo        # catálogo sintético + rutas, es_ejemplo=true
```

- `seed:catalogos` lee `seeds/data/municipios.csv` y `seeds/data/destinos.csv`.
- `municipio.clave` sigue siendo el slug; `clave_inegi` es la clave INEGI real.
- Pabellón de Hidalgo se vincula a Rincón de Romos (`01007`), no a Pabellón de Arteaga.
- `seed:dev` **no** crea POIs. `seed:demo` solo debe usarse en desarrollo y marca todo con `es_ejemplo = true`.

---

## 4. Carga de POIs reales

### 4.1 Requisitos

- Municipios y categorías cargados.
- Coordenadas dentro del bounding box de Aguascalientes.
- Contacto real (teléfono o WhatsApp).
- Foto real o ninguna.
- `verificado_en_campo = true` solo si se visitó.

### 4.2 Importador CSV

```powershell
corepack pnpm --filter api cli:import-pois ruta/al/archivo.csv --dry-run
corepack pnpm --filter api cli:import-pois ruta/al/archivo.csv
```

Encabezado base:

```csv
nombre,categoria_slug,municipio_clave,lat,lng,costo_promedio,duracion_visita_min,horario_json,telefono,whatsapp,direccion,descripcion
```

La tercera columna también puede ser `destino_slug` o `clave_inegi`; el importador la resuelve contra `destinos.csv`.

- Transaccional: si una fila falla, no escribe nada.
- Reporta línea y campo del error.
- Idempotente por nombre + municipio + ubicación.
- Rechaza coordenadas fuera del bbox (`POI_BBOX_*`).
- Los POIs importados son reales (`es_ejemplo = false`); el destino se deriva del municipio.
- Prohibido `picsum.photos` en datos reales: si no hay foto, se deja vacío.

### 4.3 Alta manual

`POST /admin/pois` o el panel admin. Requiere sesión `admin`.

### 4.4 Verificación

```sql
SELECT count(*) FROM poi;
SELECT count(*) FROM poi WHERE destino_id IS NULL;
SELECT count(*) FROM poi WHERE es_ejemplo;
SELECT count(*) FROM poi WHERE num_resenas > 0;
SELECT count(*) FROM poi WHERE telefono IS NULL AND whatsapp IS NULL;
SELECT count(*) FROM poi WHERE verificado_en_campo;
```

Los POIs sin contacto no deben considerarse terminados.

---

## 5. Negocios y suscripciones

El backend existe; el panel aún no tiene UI.

```text
POST /admin/negocios
POST /admin/negocios/:id/suscripciones
POST /admin/suscripciones/:id/activar
POST /admin/suscripciones/:id/cancelar
```

- `monto_mxn` por defecto 200.
- `enlace_pago` lo genera la pasarela (o el stub en desarrollo).
- Activar emite evento y marca el POI como destacado.
- Cancelar/vencer lo revierte.

---

## 6. Qué **no** ejecutar

No ejecutar `seed:demo` sobre una base con datos reales: crearía un catálogo sintético marcado `es_ejemplo = true`. `seed:dev` ya no siembra POIs; solo crea perfiles y catálogos.

```powershell
# Correcto para una base real vacía
corepack pnpm --filter api seed:catalogos
corepack pnpm --filter api seed:perfiles
# Después: importador CSV con datos reales
```

> `seed:demo` es exclusivamente para desarrollo y demos.

---

## 7. Respaldos

```powershell
# Respaldo
./infra/scripts/backup.sh

# Prueba de restauración
./infra/scripts/restore-test.sh
```

- Cifrado AES-256-CBC/PBKDF2.
- Retención 7 días.
- Restauración mensual en base temporal.
- El respaldo previo al vaciado está fuera del repo:
  `trekko_dev_backup_2026-12-09.sql`.

---

## 8. Entornos

| Entorno | Base | Datos |
|---|---|---|
| Desarrollo | `trekko_dev` | Vacía + perfiles |
| Pruebas | `trekko_test` | Se crea y limpia por suite |
| Producción | `trekko` | Solo datos reales |

Nunca apuntar pruebas a `trekko_dev`.

---

## 9. Comandos de operación

```powershell
corepack pnpm db:up
corepack pnpm db:down
corepack pnpm --filter api db:migrate
corepack pnpm --filter api db:revert
corepack pnpm --filter api db:migrate:test
corepack pnpm --filter api seed:dev      # prohibido con la política actual
corepack pnpm --filter api cli:import-pois <csv>
```

---

## 10. Reglas de calidad del dato

1. Todo POI real tiene municipio, categoría, ubicación y contacto.
2. La calificación solo existe si hay reseñas; si no, es `NULL`.
3. Las fotos son del lugar o no hay foto.
4. `verificado_en_campo` refleja una visita, no una suposición.
5. `es_ejemplo` es obligatorio para datos de demostración.
6. No se copian coordenadas “razonables”: se toman con GPS.
7. Los negocios afiliados tienen propietario y suscripción verificables.
