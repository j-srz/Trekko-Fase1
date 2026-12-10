# Guía para cargar datos reales (piloto)

**Objetivo:** poblar `trekko_dev` con lugares reales para probar el flujo completo en el emulador.
**No es producción:** los datos se cargan en desarrollo y se pueden borrar.

---

## 1. Qué necesito como mínimo

Para que la app se vea “viva” y se pueda probar:

| Dato | Mínimo |
|---|---|
| Municipios/destinos | Los 5 ya están definidos; no necesitas capturarlos |
| Categorías | Las 6 ya están definidas; solo eliges una por lugar |
| POIs | **10 a 20 lugares reales** |
| Distribución | Al menos 2 municipios y 1 lugar por categoría |
| Contacto | Al menos 5 con teléfono o WhatsApp autorizado |
| Fotos | Al menos 5 con URL pública (o mándalas y las sirvo desde la laptop) |
| Rutas | 1 o 2 rutas con 3–5 paradas |
| Verificación | Marcar si lo visitaste o si el dato viene de otra fuente |

Con 10 lugares ya se puede probar directorio, ficha, filtros y generador. Con 20 se ve mejor.

---

## 2. Cómo me los puedes pasar

### Opción A — Llenar el CSV (recomendado)

Archivo: `docs/datos/PLANTILLA_POIS.csv`

- Una fila por lugar.
- Si no sabes un dato, déjalo vacío.
- No borres el encabezado.
- Guarda en UTF-8.

### Opción B — Pegar una tabla en el chat

Puedes mandar algo así:

```
Nombre | Categoría | Municipio | Dirección | Lat | Lng | Tel | WhatsApp | Horario | Costo | Duración | Descripción | Fotos
```

Yo lo convierto al CSV.

### Opción C — Mandar un Excel/Word/foto

Si tienes la información en otro formato, mándala y la transcribo.

---

## 3. Campos y formato

| Campo | Obligatorio | Formato / ejemplo | Notas |
|---|---|---|---|
| `nombre` | Sí | `Plaza Principal` | Tal como se mostrará |
| `categoria` | Sí | `atractivo` | Ver tabla de categorías |
| `municipio` | Sí | `san-jose-de-gracia` | Ver tabla de municipios |
| `direccion` | No | `Plaza Principal s/n, Centro` | Texto libre |
| `lat` | Sí | `22.1467` | 4–6 decimales |
| `lng` | Sí | `-102.5253` | 4–6 decimales |
| `telefono` | No | `+524491234567` | E.164; solo si autorizan |
| `whatsapp` | No | `+524491234567` | E.164; solo si autorizan |
| `horario` | No | `Lun-Vie 09:00-18:00; Sab 09:00-14:00; Dom cerrado` | Texto; yo lo convierto |
| `costo_promedio_mxn` | No | `150` | 0 si es gratis |
| `duracion_min` | No | `90` | Minutos estimados de visita |
| `descripcion` | No | `Plaza y kiosco del centro...` | 1–3 líneas |
| `fotos` | No | `https://.../foto1.jpg\|https://.../foto2.jpg` | URLs separadas por `\|` |
| `verificado_en_campo` | No | `si` / `no` | Solo `si` si alguien fue |
| `fuente` | No | `Google Maps`, `Facebook`, `visita`, `INEGI` | Para trazabilidad |
| `autoriza_contacto` | No | `si` / `no` | Sin `si`, no publico teléfono/WhatsApp |

### Categorías permitidas

- `restaurante`
- `hospedaje`
- `artesania`
- `atractivo`
- `aventura`
- `guia`

### Municipios/destinos permitidos

- `aguascalientes`
- `calvillo`
- `real-de-asientos`
- `san-jose-de-gracia`
- `pabellon-de-hidalgo`

> Pabellón de Hidalgo se usa como destino; administrativamente pertenece a Rincón de Romos. Eso se corregirá en la Ola 1.

---

## 4. Coordenadas

La forma más rápida:

1. Abre Google Maps.
2. Busca el lugar.
3. Haz clic derecho sobre el pin.
4. Clic en las coordenadas (se copian).
5. Pégalas en `lat` y `lng`.

Si solo tienes la dirección, mándala y la geocodifico, pero la coordenada exacta es mejor.

---

## 5. Horarios

Puedes escribirlos como texto normal:

```
Lun-Vie 09:00-18:00; Sab 09:00-14:00; Dom cerrado
```

o

```
Todos los días 08:00-22:00
```

o

```
24 horas
```

Yo los convierto al JSON que espera el API.

---

## 6. Fotos

### Opción A — URLs públicas

Mándalas en `fotos`, separadas por `|`:

```
https://misitio.com/fotos/plaza-1.jpg|https://misitio.com/fotos/plaza-2.jpg
```

Deben ser HTTPS o HTTP accesible desde el teléfono.

### Opción B — Archivos

Si tienes las fotos en una carpeta:

1. Mándame la carpeta o un ZIP.
2. Las sirvo desde la laptop en `http://192.168.3.7:8080/...` durante la prueba.
3. El teléfono debe estar en la misma Wi-Fi.

No uses fotos de internet sin permiso. Si no hay foto, la app muestra “Sin foto”.

---

## 7. Rutas

Archivo: `docs/datos/PLANTILLA_RUTAS.csv`

| Campo | Ejemplo |
|---|---|
| `nombre` | `Tarde en San José de Gracia` |
| `autor` | `Trekko Originals` o tu nombre |
| `tipo` | `original` o `comunitaria` |
| `paradas` | `Plaza Principal\|Presa\|Restaurante El Mirador\|Boca de Túnel` |
| `duracion_min` | `300` |
| `costo_mxn` | `650` |
| `descripcion` | `Recorrido de medio día...` |

Las paradas deben coincidir **exactamente** con los nombres de los POIs cargados.

---

## 8. Qué haré con los datos

1. Validar categorías, municipios, coordenadas y teléfonos.
2. Convertir horarios y fotos.
3. Cargar los POIs en `trekko_dev`.
4. Crear las rutas.
5. Reiniciar la sesión en el emulador para que sincronice.
6. Probar el flujo y pasarte capturas.

No voy a inventar teléfonos, coordenadas ni fotos. Si falta un dato, queda vacío y la app lo maneja.

---

## 9. Qué **no** mandes

- Datos personales de terceros sin autorización.
- Teléfonos o WhatsApp de negocios que no hayan autorizado publicación.
- Fotos con derechos de autor sin permiso.
- Datos inventados o “aproximados” presentados como reales.

---

## 10. Ejemplo de fila

```csv
nombre,categoria,municipio,direccion,lat,lng,telefono,whatsapp,horario,costo_promedio_mxn,duracion_min,descripcion,fotos,verificado_en_campo,fuente,autoriza_contacto
Plaza Principal,atractivo,san-jose-de-gracia,Plaza Principal s/n,22.1467,-102.5253,,,Lun-Dom 08:00-22:00,0,30,Plaza y kiosco del centro.,,no,Google Maps,no
Presa Plutarco Elías Calles,atractivo,san-jose-de-gracia,Acceso por la carretera a la presa,22.1100,-102.5100,,,Lun-Dom 08:00-19:00,0,60,Presa y mirador natural.,,no,Google Maps,no
```

Si no tienes un dato, déjalo vacío entre comas. No pasa nada.
