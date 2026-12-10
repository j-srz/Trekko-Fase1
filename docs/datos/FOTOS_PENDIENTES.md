# Fotos pendientes del piloto

**Estado:** 10 POIs, 2 rutas y fotos cargadas en `trekko_dev`.
**Faltan:** reemplazar las fotos de internet por fotos propias o con licencia antes de producción.
**Fecha:** 2026-12-09

---

## Fotos cargadas

Se cargaron 3 fotos por lugar (2 en el Museo del Minero), servidas desde:

`http://192.168.3.7:8080/<slug>/<slug>-N.jpg`

Servidor local (debe seguir corriendo mientras se prueba):

```powershell
python -m http.server 8080 --bind 0.0.0.0 --directory docs/datos/piloto/fotos
```

| Lugar | Carpeta local | Fotos |
|---|---|---|
| Plaza Pública Ignacio Zaragoza | `plaza-sjg` | 3 |
| Santuario del Cristo Roto | `santuario-cristo-roto` | 3 |
| Presa Plutarco Elías Calles | `presa-sjg` | 3 |
| Parque Ecoturístico Boca de Túnel | `boca-de-tunel` | 3 |
| Parroquia de San José | `parroquia-sjg` | 3 |
| Plaza Principal de Calvillo | `plaza-calvillo` | 3 |
| Presa La Codorniz | `presa-codorniz` | 3 |
| Museo del Minero | `museo-minero` | 2 |
| Túneles de Asientos | `tuneles-asientos` | 3 |
| Parroquia de Nuestra Señora de Belén | `parroquia-asientos` | 3 |

> Las fotos son de referencia (algunas de internet). Para producción hay que usar fotos propias o con licencia y registrar crédito.

## Cómo mandarlas

### Opción A — URLs públicas (preferido)

Manda una lista así:

```
Plaza Pública Ignacio Zaragoza | https://.../plaza-1.jpg | https://.../plaza-2.jpg
Santuario del Cristo Roto | https://.../cristo-1.jpg
```

- HTTPS o HTTP accesible desde el teléfono.
- 1–2 fotos por lugar.
- Horizontal, mínimo 1200 × 800.
- Si es de Wikimedia Commons, mejor: licencia libre y URL estable.

### Opción B — Archivos

Si las descargas:

1. Nombra los archivos con el lugar: `plaza-sjg-1.jpg`, `presa-sjg-1.jpg`.
2. Mándalos en una carpeta o ZIP.
3. Las sirvo desde la laptop en `http://192.168.3.7:8080/...` durante la prueba.
4. El teléfono debe estar en la misma Wi-Fi.

---

## Lista de lugares y qué foto buscar

| # | Lugar | Municipio | Qué debe mostrar | Búsqueda sugerida |
|---|---|---|---|---|
| 1 | Plaza Pública Ignacio Zaragoza | San José de Gracia | Plaza, kiosco, templo | `Plaza Principal San José de Gracia Aguascalientes` |
| 2 | Santuario del Cristo Roto | San José de Gracia | Santuario, isla, presa | `Santuario Cristo Roto San José de Gracia` |
| 3 | Presa Plutarco Elías Calles | San José de Gracia | Presa, mirador, agua | `Presa Plutarco Elías Calles San José de Gracia` |
| 4 | Parque Ecoturístico Boca de Túnel | San José de Gracia | Puentes colgantes, cañón | `Boca de Túnel San José de Gracia` |
| 5 | Parroquia de San José | San José de Gracia | Fachada o interior del templo | `Parroquia San José de Gracia Aguascalientes` |
| 6 | Plaza Principal de Calvillo | Calvillo | Plaza, portales, quiosco | `Plaza Principal Calvillo Aguascalientes` |
| 7 | Presa La Codorniz | Calvillo | Presa, paisaje | `Presa La Codorniz Calvillo` |
| 8 | Museo del Minero | Real de Asientos | Museo, mina, entrada | `Museo del Minero Real de Asientos` |
| 9 | Túneles de Asientos | Real de Asientos | Túneles, galería | `Túneles de Asientos Real de Asientos` |
| 10 | Parroquia de Nuestra Señora de Belén | Real de Asientos | Templo, fachada | `Parroquia Nuestra Señora de Belén Real de Asientos` |

---

## Fuentes recomendadas

1. **Wikimedia Commons** — licencia libre, URL estable.
2. **Sitios oficiales de turismo** de Aguascalientes o del municipio.
3. **Página oficial del lugar** (si existe).
4. **Google Maps** — solo para prueba local; para producción hay que pedir permiso o usar una foto propia.

Evita fotos de Pinterest, Facebook o blogs sin permiso para producción. Para el piloto se pueden usar, pero hay que reemplazarlas antes de publicar.

---

## Qué haré cuando las mandes

1. Actualizar `poi.fotos` con las URLs o los archivos servidos localmente.
2. Verificar que la app las cargue en la ficha y en las tarjetas.
3. Re-sincronizar el emulador.
4. Pasarte capturas.

---

## Nota sobre eventos

`PLANTILLA_EVENTOS.csv` no se puede cargar todavía: el esquema actual no tiene tabla de eventos. Se guarda para la Ola 2 (ficha/eventos). No se pierde.
