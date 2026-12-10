import { Model } from '@nozbe/watermelondb';
import { field, text } from '@nozbe/watermelondb/decorators';

import type { EstadoOferta, EstadoPublicacion } from '@trekko/contracts';

/**
 * OLA-4-B2 — modelos del esquema local v4.
 *
 * La caché es una proyección del modelo final del servidor. Para no duplicar
 * decenas de columnas que la UI aún no consulta, los payloads completos se
 * guardan en columnas `*_json` (texto JSON) y las columnas reales cubren los
 * campos de listado, filtro y detalle.
 */

/** Ficha (supertipo) en caché local. */
export class Ficha extends Model {
  static override table = 'fichas';

  @text('tipo') tipo!: 'lugar' | 'evento' | 'actividad' | 'servicio';
  @text('nombre') nombre!: string;
  @text('subtitulo') subtitulo!: string | null;
  @field('categoria_id') categoriaId!: number | null;
  @text('categoria_slug') categoriaSlug!: string | null;
  @text('categoria_nombre') categoriaNombre!: string | null;
  @field('destino_id') destinoId!: number | null;
  @field('municipio_id') municipioId!: number | null;
  @field('ubicacion_lat') ubicacionLat!: number | null;
  @field('ubicacion_lng') ubicacionLng!: number | null;
  @text('estado') estado!: EstadoPublicacion | null;
  @field('es_ejemplo') esEjemplo!: boolean;
  @field('precio_min') precioMin!: number | null;
  @field('precio_max') precioMax!: number | null;
  @text('unidad_precio') unidadPrecio!: string | null;
  @field('duracion_min') duracionMin!: number | null;
  @field('duracion_max') duracionMax!: number | null;
  @text('telefono') telefono!: string | null;
  @text('whatsapp') whatsapp!: string | null;
  @text('sitio_web') sitioWeb!: string | null;
  @text('instagram') instagram!: string | null;
  @field('calificacion') calificacion!: number | null;
  @field('num_resenas') numResenas!: number;
  @text('detalle_json') detalleJson!: string | null;
  @field('actualizado_en') actualizadoEn!: number;
  @field('eliminado_en') eliminadoEn!: number | null;
}

/** Subtipo `lugar`. */
export class LugarLocal extends Model {
  static override table = 'lugares';

  @text('ficha_id') fichaId!: string;
  @text('negocio_id') negocioId!: string | null;
  @field('municipio_id') municipioId!: number | null;
  @field('ubicacion_lat') ubicacionLat!: number | null;
  @field('ubicacion_lng') ubicacionLng!: number | null;
  @text('direccion') direccion!: string | null;
  @field('costo_promedio') costoPromedio!: number | null;
  @text('horario_json') horarioJson!: string | null;
  @text('fotos_json') fotosJson!: string | null;
  @field('punto_seguro') puntoSeguro!: boolean | null;
  @field('es_ejemplo') esEjemplo!: boolean;
  @field('actualizado_en') actualizadoEn!: number;
}

/** Subtipo `servicio`. */
export class ServicioLocal extends Model {
  static override table = 'servicios';

  @text('ficha_id') fichaId!: string;
  @text('prestador_id') prestadorId!: string | null;
  @text('lugar_id') lugarId!: string | null;
  @text('clase') clase!: string;
  @text('modalidad') modalidad!: string;
  @field('precio') precio!: number | null;
  @text('unidad_precio') unidadPrecio!: string | null;
  @field('duracion_min') duracionMin!: number | null;
  @field('punto_encuentro_lat') puntoEncuentroLat!: number | null;
  @field('punto_encuentro_lng') puntoEncuentroLng!: number | null;
  @text('area_json') areaJson!: string | null;
  @text('estado') estado!: EstadoOferta;
  @field('es_ejemplo') esEjemplo!: boolean;
  @field('actualizado_en') actualizadoEn!: number;
}

/** Subtipo `actividad`. */
export class ActividadLocal extends Model {
  static override table = 'actividades';

  @text('ficha_id') fichaId!: string;
  @text('lugar_id') lugarId!: string | null;
  @text('servicio_id') servicioId!: string | null;
  @text('modo') modo!: string;
  @text('dificultad') dificultad!: string | null;
  @field('duracion_min') duracionMin!: number | null;
  @field('costo') costo!: number | null;
  @text('sendero_json') senderoJson!: string | null;
  @text('estado') estado!: EstadoOferta;
  @field('es_ejemplo') esEjemplo!: boolean;
  @field('actualizado_en') actualizadoEn!: number;
}

/** Tarifa de boletos por ficha. */
export class TarifaLocal extends Model {
  static override table = 'tarifas';

  @text('ficha_id') fichaId!: string;
  @text('nombre') nombre!: string;
  @text('tipo_persona') tipoPersona!: string;
  @field('precio') precio!: number;
  @text('moneda') moneda!: string;
  @text('unidad') unidad!: string;
  @text('condiciones') condiciones!: string | null;
  @text('vigencia_inicio') vigenciaInicio!: string | null;
  @text('vigencia_fin') vigenciaFin!: string | null;
  @field('es_base') esBase!: boolean;
  @field('actualizado_en') actualizadoEn!: number;
}

/** Resumen de prestador en caché. */
export class PrestadorLocal extends Model {
  static override table = 'prestadores';

  @text('usuario_id') usuarioId!: string | null;
  @text('tipo') tipo!: string;
  @text('nombre') nombre!: string;
  @text('descripcion') descripcion!: string | null;
  @text('telefono') telefono!: string | null;
  @text('whatsapp') whatsapp!: string | null;
  @text('correo_contacto') correoContacto!: string | null;
  @text('sitio_web') sitioWeb!: string | null;
  @text('instagram') instagram!: string | null;
  @text('idiomas_json') idiomasJson!: string | null;
  @field('verificado') verificado!: boolean;
  @text('estado') estado!: string;
  @field('actualizado_en') actualizadoEn!: number;
}

/** Galería de una ficha. */
export class MediaLocal extends Model {
  static override table = 'media';

  @text('ficha_id') fichaId!: string | null;
  @text('poi_id') poiId!: string | null;
  @text('url') url!: string;
  @text('miniatura_url') miniaturaUrl!: string | null;
  @text('alt') alt!: string | null;
  @text('credito') credito!: string | null;
  @field('orden') orden!: number;
  @field('es_portada') esPortada!: boolean;
}

/** Horario semanal normalizado (día ISO 1–7). */
export class HorarioLocal extends Model {
  static override table = 'horarios';

  @text('ficha_id') fichaId!: string;
  @field('dia_semana') diaSemana!: number;
  @field('orden') orden!: number;
  @field('cerrado') cerrado!: boolean;
  @field('abierto_24h') abierto24h!: boolean;
  @text('abre') abre!: string | null;
  @text('cierra') cierra!: string | null;
}

/** Aporte propio pendiente o enviado. */
export class AporteLocal extends Model {
  static override table = 'aportes';

  @text('op_id') opId!: string | null;
  @text('ficha_id') fichaId!: string;
  @text('usuario_id') usuarioId!: string | null;
  @text('tipo') tipo!: string;
  @text('texto') texto!: string | null;
  @field('duracion_min') duracionMin!: number | null;
  @text('fotos_json') fotosJson!: string | null;
  @text('estado') estado!: string;
  @text('estado_sync') estadoSync!: 'pendiente' | 'ok' | 'rechazada';
  @field('creado_en') creadoEn!: number;
}

/** Reseña propia pendiente o enviada. */
export class ResenaLocal extends Model {
  static override table = 'resenas';

  @text('op_id') opId!: string | null;
  @text('ficha_id') fichaId!: string;
  @text('usuario_id') usuarioId!: string | null;
  @text('check_in_id') checkInId!: string | null;
  @field('calificacion') calificacion!: number;
  @text('texto') texto!: string | null;
  @text('origen') origen!: string;
  @field('oculta') oculta!: boolean;
  @text('estado_sync') estadoSync!: 'pendiente' | 'ok' | 'rechazada';
  @field('creado_en') creadoEn!: number;
}


