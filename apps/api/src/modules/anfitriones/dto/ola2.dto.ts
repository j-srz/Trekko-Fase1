import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  PATRON_TELEFONO_E164,
  type Actividad,
  type AreaCoberturaGeoJson,
  type ClaseServicio,
  type ContactoFicha,
  type DificultadActividad,
  type EstadoOferta,
  type EstadoPublicacion,
  type FichaAdmin,
  type FichaDetalle,
  type Horario,
  type Lugar,
  type Media,
  type ModalidadServicio,
  type ModoActividad,
  type OrigenContactoFicha,
  type Servicio,
  type Tarifa,
  type TipoPersonaTarifa,
  type UnidadPrecio,
} from '@trekko/contracts';

const CLASES: ClaseServicio[] = [
  'guia',
  'tour',
  'taller',
  'renta',
  'transporte',
  'fotografia',
];
const MODALIDADES: ModalidadServicio[] = [
  'en_sitio',
  'punto_encuentro',
  'a_domicilio',
  'zona',
];
const UNIDADES: UnidadPrecio[] = ['persona', 'vehiculo', 'grupo'];
const ESTADOS_OFERTA: EstadoOferta[] = ['borrador', 'publicado', 'oculto'];
const ESTADOS_PUBLICACION: EstadoPublicacion[] = [
  'borrador',
  'en_revision',
  'publicado',
  'oculto',
];
const MODOS_ACTIVIDAD: ModoActividad[] = ['autoguiada', 'con_prestador'];
const DIFICULTADES: DificultadActividad[] = ['baja', 'media', 'alta'];
const TIPOS_PERSONA: TipoPersonaTarifa[] = [
  'adulto',
  'nino',
  'estudiante',
  'inapam',
  'general',
];

export class PuntoGeoDto {
  @ApiProperty({ example: 21.88 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @ApiProperty({ example: -102.3 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;
}

/** Campos comunes de un servicio (sin `prestadorId`). */
export class ServicioCamposDto {
  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  lugarId?: string | null;

  @ApiProperty({ example: 'Recorrido guiado por el centro' })
  @IsString()
  @Length(1, 150)
  nombre!: string;

  @ApiProperty({ enum: CLASES, example: 'guia' })
  @IsIn(CLASES)
  clase!: ClaseServicio;

  @ApiProperty({ enum: MODALIDADES, example: 'punto_encuentro' })
  @IsIn(MODALIDADES)
  modalidad!: ModalidadServicio;

  @ApiPropertyOptional({ type: PuntoGeoDto, nullable: true })
  @IsOptional()
  @IsObject()
  puntoEncuentro?: PuntoGeoDto | null;

  @ApiPropertyOptional({ type: Object, nullable: true })
  @IsOptional()
  @IsObject()
  areaCobertura?: AreaCoberturaGeoJson | null;

  @ApiPropertyOptional({ maxLength: 4000 })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  descripcion?: string;

  @ApiPropertyOptional({ example: 'guia' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  categoriaSlug?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  destinoId?: number;

  @ApiPropertyOptional({ example: 90, minimum: 1, maximum: 1440 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  duracionMin?: number | null;

  @ApiPropertyOptional({ example: 120, minimum: 1, maximum: 1440 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  duracionMax?: number | null;

  @ApiPropertyOptional({ example: 250, minimum: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio?: number | null;

  @ApiPropertyOptional({ enum: UNIDADES })
  @IsOptional()
  @IsIn(UNIDADES)
  unidadPrecio?: UnidadPrecio | null;

  @ApiPropertyOptional({ example: 12, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  capacidad?: number | null;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  idiomas?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  incluye?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  requiereReserva?: boolean;

  @ApiPropertyOptional({ type: Object, nullable: true })
  @IsOptional()
  @IsObject()
  horario?: Horario | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  temporada?: string | null;

  @ApiPropertyOptional({ enum: ESTADOS_OFERTA })
  @IsOptional()
  @IsIn(ESTADOS_OFERTA)
  estado?: EstadoOferta;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  esEjemplo?: boolean;

  @ApiPropertyOptional({ example: '+524491234567' })
  @IsOptional()
  @Matches(PATRON_TELEFONO_E164)
  telefono?: string;

  @ApiPropertyOptional({ example: '+524491234567' })
  @IsOptional()
  @Matches(PATRON_TELEFONO_E164)
  whatsapp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  sitioWeb?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  instagram?: string;
}

/** POST /servicios. */
export class CrearServicioDto extends ServicioCamposDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Solo admin puede asignar un prestador distinto.',
  })
  @IsOptional()
  @IsUUID()
  prestadorId?: string;
}

/** PATCH /servicios/:id. */
export class ActualizarServicioDto extends PartialType(ServicioCamposDto) {}

/** Campos comunes de una actividad. */
export class ActividadCamposDto {
  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  lugarId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  servicioId?: string | null;

  @ApiProperty({ example: 'Sendero del cañón' })
  @IsString()
  @Length(1, 150)
  nombre!: string;

  @ApiProperty({ enum: MODOS_ACTIVIDAD, example: 'autoguiada' })
  @IsIn(MODOS_ACTIVIDAD)
  modo!: ModoActividad;

  @ApiPropertyOptional({ type: Object, nullable: true })
  @IsOptional()
  @IsObject()
  sendero?: Actividad['sendero'];

  @ApiPropertyOptional({ enum: DIFICULTADES })
  @IsOptional()
  @IsIn(DIFICULTADES)
  dificultad?: DificultadActividad | null;

  @ApiPropertyOptional({ maxLength: 4000 })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  descripcion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  categoriaSlug?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  destinoId?: number;

  @ApiPropertyOptional({ example: 90 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  duracionMin?: number | null;

  @ApiPropertyOptional({ example: 120 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  duracionMax?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  temporada?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  requiereEquipo?: boolean;

  @ApiPropertyOptional({ example: 8, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  edadMin?: number | null;

  @ApiPropertyOptional({ example: 0, minimum: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costo?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  esRecomendacion?: boolean;

  @ApiPropertyOptional({ enum: ESTADOS_OFERTA })
  @IsOptional()
  @IsIn(ESTADOS_OFERTA)
  estado?: EstadoOferta;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  esEjemplo?: boolean;
}

/** POST /actividades. */
export class CrearActividadDto extends ActividadCamposDto {}

/** PATCH /actividades/:id. */
export class ActualizarActividadDto extends PartialType(
  ActividadCamposDto,
) {}

/** POST /negocios/:id/lugares. */
export class CrearLugarDto {
  @ApiProperty({ example: 'Muelle de la presa' })
  @IsString()
  @Length(1, 150)
  nombre!: string;

  @ApiPropertyOptional({ maxLength: 4000 })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  descripcion?: string;

  @ApiProperty({ example: 'atractivo' })
  @IsString()
  @Length(1, 60)
  categoriaSlug!: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  municipioId!: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  destinoId?: number;

  @ApiProperty({ example: 21.88 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @ApiProperty({ example: -102.3 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  direccion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  calle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  numExterior?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  numInterior?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  colonia?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  zona?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  localidad?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(10)
  codigoPostal?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  referencias?: string;

  @ApiPropertyOptional({ example: 120, minimum: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costoPromedio?: number;

  @ApiPropertyOptional({ example: 90 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  duracionVisitaMin?: number;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  horario?: Horario;

  @ApiPropertyOptional({ example: '+524491234567' })
  @IsOptional()
  @Matches(PATRON_TELEFONO_E164)
  telefono?: string;

  @ApiPropertyOptional({ example: '+524491234567' })
  @IsOptional()
  @Matches(PATRON_TELEFONO_E164)
  whatsapp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  sitioWeb?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  instagram?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  fotos?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  puntoSeguro?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  esEjemplo?: boolean;

  @ApiPropertyOptional({ enum: ['publicado', 'oculto'] })
  @IsOptional()
  @IsIn(['publicado', 'oculto'])
  estado?: 'publicado' | 'oculto';
}

/** PATCH /lugares/:id. */
export class ActualizarLugarDto extends PartialType(
  OmitType(CrearLugarDto, ['estado'] as const),
) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional({ enum: ESTADOS_PUBLICACION })
  @IsOptional()
  @IsIn(ESTADOS_PUBLICACION)
  estado?: EstadoPublicacion;
}

/** POST /fichas/:id/tarifas. */
export class CrearTarifaDto {
  @ApiProperty({ example: 'Adulto' })
  @IsString()
  @Length(1, 80)
  nombre!: string;

  @ApiProperty({ enum: TIPOS_PERSONA, example: 'adulto' })
  @IsIn(TIPOS_PERSONA)
  tipoPersona!: TipoPersonaTarifa;

  @ApiProperty({ example: 120, minimum: 0 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio!: number;

  @ApiPropertyOptional({ example: 'MXN' })
  @IsOptional()
  @IsString()
  @Length(3, 3)
  moneda?: string;

  @ApiPropertyOptional({ enum: UNIDADES })
  @IsOptional()
  @IsIn(UNIDADES)
  unidad?: UnidadPrecio;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  condiciones?: string;

  @ApiPropertyOptional({ example: '2026-01-01' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  vigenciaInicio?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  vigenciaFin?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  esBase?: boolean;
}

/** PATCH /tarifas/:id. */
export class ActualizarTarifaDto extends PartialType(CrearTarifaDto) {}

/** POST /media. */
export class CrearMediaDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  fichaId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  poiId?: string;

  @ApiProperty({ example: 'https://cdn.trekko.mx/foto.jpg' })
  @IsString()
  @MaxLength(2000)
  url!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  miniaturaUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  alt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  credito?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  orden?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  esPortada?: boolean;
}

// ---------------------------------------------------------------------------
// Respuestas (Swagger)
// ---------------------------------------------------------------------------

export class ContactoFichaDto implements ContactoFicha {
  @ApiPropertyOptional()
  telefono?: string;

  @ApiPropertyOptional()
  whatsapp?: string;

  @ApiPropertyOptional()
  sitioWeb?: string;

  @ApiPropertyOptional()
  instagram?: string;

  @ApiPropertyOptional()
  correoContacto?: string;
}

export class ServicioResumenDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  prestadorId!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  lugarId!: string | null;

  @ApiProperty()
  nombre!: string;

  @ApiProperty({ enum: CLASES })
  clase!: ClaseServicio;

  @ApiProperty({ enum: MODALIDADES })
  modalidad!: ModalidadServicio;

  @ApiPropertyOptional({ nullable: true })
  precio!: number | null;

  @ApiPropertyOptional({ enum: UNIDADES, nullable: true })
  unidadPrecio!: UnidadPrecio | null;

  @ApiPropertyOptional({ nullable: true })
  duracionMin!: number | null;

  @ApiProperty({ enum: ESTADOS_OFERTA })
  estado!: EstadoOferta;

  @ApiProperty()
  esEjemplo!: boolean;
}

export class ServicioDto extends ServicioResumenDto implements Servicio {
  @ApiPropertyOptional({ nullable: true })
  descripcion!: string | null;

  @ApiPropertyOptional({ nullable: true })
  categoriaId!: number | null;

  @ApiPropertyOptional({ nullable: true })
  destinoId!: number | null;

  @ApiPropertyOptional({ type: PuntoGeoDto, nullable: true })
  puntoEncuentro!: PuntoGeoDto | null;

  @ApiPropertyOptional({ type: Object, nullable: true })
  areaCobertura!: AreaCoberturaGeoJson | null;

  @ApiPropertyOptional({ nullable: true })
  duracionMax!: number | null;

  @ApiPropertyOptional({ nullable: true })
  capacidad!: number | null;

  @ApiProperty({ type: [String] })
  idiomas!: string[];

  @ApiProperty({ type: [String] })
  incluye!: string[];

  @ApiProperty()
  requiereReserva!: boolean;

  @ApiPropertyOptional({ type: Object, nullable: true })
  horario!: Horario | null;

  @ApiPropertyOptional({ nullable: true })
  temporada!: string | null;

  @ApiPropertyOptional({ nullable: true })
  telefono!: string | null;

  @ApiPropertyOptional({ nullable: true })
  whatsapp!: string|null;

  @ApiPropertyOptional({ nullable: true })
  sitioWeb!: string | null;

  @ApiPropertyOptional({ nullable: true })
  instagram!: string | null;

  @ApiProperty({ format: 'date-time' })
  creadoEn!: string;

  @ApiProperty({ format: 'date-time' })
  actualizadoEn!: string;

  @ApiProperty({ type: ContactoFichaDto })
  contacto!: ContactoFichaDto;

  @ApiPropertyOptional({ enum: ['ficha', 'negocio', 'prestador'], nullable: true })
  contactoOrigen!: OrigenContactoFicha | null;
}

export class ServicioPaginaDto {
  @ApiProperty({ type: [ServicioDto] })
  data!: ServicioDto[];

  @ApiProperty({ type: Object })
  meta!: { page: number; limit: number; total: number };
}

export class ActividadDto implements Actividad {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  lugarId!: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  servicioId!: string | null;

  @ApiProperty()
  nombre!: string;

  @ApiProperty({ enum: MODOS_ACTIVIDAD })
  modo!: ModoActividad;

  @ApiPropertyOptional({ type: Object, nullable: true })
  sendero!: Actividad['sendero'];

  @ApiPropertyOptional({ enum: DIFICULTADES, nullable: true })
  dificultad!: DificultadActividad | null;

  @ApiPropertyOptional({ nullable: true })
  descripcion!: string | null;

  @ApiPropertyOptional({ nullable: true })
  categoriaId!: number | null;

  @ApiPropertyOptional({ nullable: true })
  destinoId!: number | null;

  @ApiPropertyOptional({ nullable: true })
  duracionMin!: number | null;

  @ApiPropertyOptional({ nullable: true })
  duracionMax!: number | null;

  @ApiPropertyOptional({ nullable: true })
  temporada!: string | null;

  @ApiProperty()
  requiereEquipo!: boolean;

  @ApiPropertyOptional({ nullable: true })
  edadMin!: number | null;

  @ApiPropertyOptional({ nullable: true })
  costo!: number | null;

  @ApiProperty()
  esRecomendacion!: boolean;

  @ApiProperty({ enum: ESTADOS_OFERTA })
  estado!: EstadoOferta;

  @ApiProperty()
  esEjemplo!: boolean;

  @ApiProperty({ format: 'date-time' })
  creadoEn!: string;

  @ApiProperty({ format: 'date-time' })
  actualizadoEn!: string;

  @ApiProperty({ type: ContactoFichaDto })
  contacto!: ContactoFichaDto;

  @ApiPropertyOptional({ enum: ['ficha', 'negocio', 'prestador'], nullable: true })
  contactoOrigen!: OrigenContactoFicha | null;
}

export class ActividadPaginaDto {
  @ApiProperty({ type: [ActividadDto] })
  data!: ActividadDto[];

  @ApiProperty({ type: Object })
  meta!: { page: number; limit: number; total: number };
}

export class LugarDto implements Lugar {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  negocioId!: string | null;

  @ApiProperty()
  nombre!: string;

  @ApiPropertyOptional({ nullable: true })
  descripcion!: string | null;

  @ApiProperty({ type: Object })
  categoria!: { id: number; slug: string; nombre: string };

  @ApiProperty()
  municipioId!: number;

  @ApiProperty()
  destinoId!: number;

  @ApiProperty({ type: PuntoGeoDto })
  ubicacion!: PuntoGeoDto;

  @ApiPropertyOptional({ nullable: true })
  direccion!: string | null;

  @ApiPropertyOptional({ nullable: true })
  calle!: string | null;

  @ApiPropertyOptional({ nullable: true })
  numExterior!: string | null;

  @ApiPropertyOptional({ nullable: true })
  numInterior!: string | null;

  @ApiPropertyOptional({ nullable: true })
  colonia!: string | null;

  @ApiPropertyOptional({ nullable: true })
  zona!: string | null;

  @ApiPropertyOptional({ nullable: true })
  localidad!: string | null;

  @ApiPropertyOptional({ nullable: true })
  codigoPostal!: string | null;

  @ApiPropertyOptional({ nullable: true })
  referencias!: string | null;

  @ApiProperty()
  costoPromedio!: number;

  @ApiProperty()
  duracionVisitaMin!: number;

  @ApiProperty({ type: Object })
  horario!: Horario;

  @ApiPropertyOptional({ nullable: true })
  telefono!: string | null;

  @ApiPropertyOptional({ nullable: true })
  whatsapp!: string | null;

  @ApiPropertyOptional({ nullable: true })
  sitioWeb!: string | null;

  @ApiPropertyOptional({ nullable: true })
  instagram!: string | null;

  @ApiProperty({ type: [String] })
  fotos!: string[];

  @ApiProperty()
  puntoSeguro!: boolean;

  @ApiProperty()
  esEjemplo!: boolean;

  @ApiProperty({ enum: ESTADOS_PUBLICACION })
  estado!: EstadoPublicacion;

  @ApiProperty({ format: 'date-time' })
  creadoEn!: string;

  @ApiProperty({ format: 'date-time' })
  actualizadoEn!: string;

  @ApiProperty({ type: ContactoFichaDto })
  contacto!: ContactoFichaDto;

  @ApiPropertyOptional({ enum: ['ficha', 'negocio', 'prestador'], nullable: true })
  contactoOrigen!: OrigenContactoFicha | null;
}

export class TarifaDto implements Tarifa {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  fichaId!: string;

  @ApiProperty()
  nombre!: string;

  @ApiProperty({ enum: TIPOS_PERSONA })
  tipoPersona!: TipoPersonaTarifa;

  @ApiProperty()
  precio!: number;

  @ApiProperty({ example: 'MXN' })
  moneda!: string;

  @ApiProperty({ enum: UNIDADES })
  unidad!: UnidadPrecio;

  @ApiPropertyOptional({ nullable: true })
  condiciones!: string | null;

  @ApiPropertyOptional({ nullable: true })
  vigenciaInicio!: string | null;

  @ApiPropertyOptional({ nullable: true })
  vigenciaFin!: string | null;

  @ApiProperty()
  esBase!: boolean;
}

export class MediaDto implements Media {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  fichaId!: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  poiId!: string | null;

  @ApiProperty()
  url!: string;

  @ApiPropertyOptional({ nullable: true })
  miniaturaUrl!: string | null;

  @ApiPropertyOptional({ nullable: true })
  alt!: string | null;

  @ApiPropertyOptional({ nullable: true })
  credito!: string | null;

  @ApiProperty()
  orden!: number;

  @ApiProperty()
  esPortada!: boolean;

  @ApiProperty({ format: 'date-time' })
  creadoEn!: string;
}

export class FichaAdminDto implements FichaAdmin {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: ['lugar', 'evento', 'actividad', 'servicio'] })
  tipo!: FichaAdmin['tipo'];

  @ApiProperty()
  nombre!: string;

  @ApiProperty({ enum: ESTADOS_PUBLICACION })
  estado!: EstadoPublicacion;

  @ApiProperty()
  esEjemplo!: boolean;

  @ApiPropertyOptional({ nullable: true })
  categoriaId!: number | null;

  @ApiPropertyOptional({ nullable: true })
  categoriaSlug!: string | null;

  @ApiPropertyOptional({ nullable: true })
  destinoId!: number | null;

  @ApiPropertyOptional({ nullable: true })
  precioMin!: number | null;

  @ApiPropertyOptional({ nullable: true })
  precioMax!: number | null;

  @ApiPropertyOptional({ nullable: true })
  unidadPrecio!: string | null;

  @ApiProperty({ format: 'date-time' })
  creadoEn!: string;

  @ApiProperty({ format: 'date-time' })
  actualizadoEn!: string;
}

export class FichaPaginaDto {
  @ApiProperty({ type: [FichaAdminDto] })
  data!: FichaAdminDto[];

  @ApiProperty({ type: Object })
  meta!: { page: number; limit: number; total: number };
}

export class FichaDetalleDto implements FichaDetalle {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: ['lugar', 'evento', 'actividad', 'servicio'] })
  tipo!: FichaDetalle['tipo'];

  @ApiProperty()
  nombre!: string;

  @ApiProperty({ enum: ESTADOS_PUBLICACION })
  estado!: EstadoPublicacion;

  @ApiProperty()
  esEjemplo!: boolean;

  @ApiProperty({ type: ContactoFichaDto })
  contacto!: ContactoFichaDto;

  @ApiPropertyOptional({ enum: ['ficha', 'negocio', 'prestador'], nullable: true })
  contactoOrigen!: OrigenContactoFicha | null;

  @ApiProperty({ type: [MediaDto] })
  media!: MediaDto[];

  @ApiPropertyOptional({ type: LugarDto })
  lugar?: LugarDto;

  @ApiPropertyOptional({ type: ServicioDto })
  servicio?: ServicioDto;

  @ApiPropertyOptional({ type: ActividadDto })
  actividad?: ActividadDto;
}
