# 10 · Datos, seeds y operación

**Estado:** ✅ base vacía con perfiles · 🟡 catálogos y datos reales pendientes

---

## 1. Política de datos

La base de desarrollo se dejó **vacía** por decisión del equipo:

- Sin POIs de demostración.
- Sin negocios, suscripciones ni rutas.
- Sin municipios ni categorías sembrados.
- Solo perfiles de usuario.

**Regla:** ningún dato sintético se presenta como real. Si se usa para demo, debe llevar `es_ejemplo = true` (modelo v2) y marcarse en la UI.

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

## 3. Catálogos mínimos (opcional)

Sin municipios ni categorías la app abre, pero el directorio y el generador quedan vacíos. Para operar se necesitan estos catálogos. **No son datos de prueba**; son configuración.

```sql
INSERT INTO municipio (clave, nombre, es_pueblo_magico, centroide) VALUES
('aguascalientes',      'Aguascalientes',      false, ST_SetSRID(ST_MakePoint(-102.2960, 21.8798),4326)),
('calvillo',            'Calvillo',            true,  ST_SetSRID(ST_MakePoint(-102.7188, 21.8469),4326)),
('real-de-asientos',    'Real de Asientos',    true,  ST_SetSRID(ST_MakePoint(-102.0893, 22.2383),4326)),
('san-jose-de-gracia',  'San José de Gracia',  true,  ST_SetSRID(ST_MakePoint(-102.4156, 22.1502),4326)),
('pabellon-de-hidalgo', 'Pabellón de Hidalgo', true,  ST_SetSRID(ST_MakePoint(-102.3406, 22.1764),4326));

INSERT INTO categoria (slug, nombre, tipo_gasto, icono) VALUES
('restaurante', 'Restaurantes',         'comida',    'utensils'),
('hospedaje',   'Hospedaje',            'hospedaje', 'bed'),
('artesania',   'Artesanías',           'compra',    'shopping-bag'),
('atractivo',   'Atractivos y cultura', 'acceso',    'landmark'),
('aventura',    'Aventura',             'actividad', 'mountain'),
('guia',        'Guías',                'actividad', 'compass');
```

> En el modelo v2, `municipio.clave` seguirá siendo el slug y se agregará `clave_inegi`. Pabellón de Hidalgo se vincula a Rincón de Romos (`01007`), no a Pabellón de Arteaga.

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

Encabezado exacto:

```csv
nombre,categoria_slug,municipio_clave,lat,lng,costo_promedio,duracion_visita_min,horario_json,telefono,whatsapp,direccion,descripcion
```

- Transaccional: si una fila falla, no escribe nada.
- Reporta línea y campo del error.
- Idempotente por nombre + municipio.
- Rechaza coordenadas fuera del bbox (`POI_BBOX_*`).

### 4.3 Alta manual

`POST /admin/pois` o el panel admin. Requiere sesión `admin`.

### 4.4 Verificación

```sql
SELECT count(*) FROM poi;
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

`corepack pnpm --filter api seed:dev` sigue sembrando:

- 5 municipios y 6 categorías.
- Admin y usuario sistema.
- 12 POIs `[DEMO]` o el catálogo generado de 500, según la versión.

**No ejecutarlo** mientras la política sea base vacía: repoblaría datos de ejemplo.

> Pendiente: separar `seed:perfiles`, `seed:catalogos` y `seed:demo`, y eliminar el catálogo sintético.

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
