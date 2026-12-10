/**
 * Payloads del portal de anfitriones (BACK-05).
 *
 * El contrato REST solo fija las rutas A-01…A-04, E-21 y E-22; las formas de
 * petición y respuesta se documentan aquí y en `docs/DECISIONES.md`
 * (B0105-02/B0105-03).
 */
import type { EstadoSuscripcion, PlanSuscripcion } from '../enums';
import type { PuntoGeo } from './comunes';
import type { Horario } from './pois';

/** Datos de contacto de un negocio (E.164 en ambos teléfonos si vienen). */
export interface ContactoNegocio {
  telefono?: string;
  whatsapp?: string;
}

/** Negocio tal como lo devuelve el panel interno (A-01). */
export interface NegocioAdmin {
  id: string;
  nombre: string;
  categoria: { id: number; slug: string; nombre: string };
  contacto: ContactoNegocio;
  verificado: boolean;
  propietarioId: string | null;
  creadoEn: string;
  actualizadoEn: string;
}

/** POST /admin/negocios */
export interface CrearNegocioPeticion {
  nombre: string;
  categoriaSlug: string;
  contacto?: ContactoNegocio;
  /** Asignación opcional del dueño; el rol `anfitrion` se otorga si falta. */
  propietarioId?: string;
}

/** PATCH /admin/negocios/:id */
export interface ActualizarNegocioPeticion {
  nombre?: string;
  categoriaSlug?: string;
  contacto?: ContactoNegocio;
  propietarioId?: string;
}

/** PATCH /negocios/:id (E-21: solo el dueño, solo nombre y contacto). */
export interface ActualizarNegocioPropioPeticion {
  nombre?: string;
  contacto?: ContactoNegocio;
}

/** Suscripción tal como la devuelve el panel interno (A-03/A-04). */
export interface SuscripcionAdmin {
  id: string;
  negocioId: string;
  plan: PlanSuscripcion;
  estado: EstadoSuscripcion;
  /** Fechas de calendario `YYYY-MM-DD`; null mientras no esté activa. */
  vigenciaInicio: string | null;
  vigenciaFin: string | null;
  montoMxn: number;
  enlacePago: string | null;
  referenciaPasarela: string | null;
  creadaEn: string;
}

/** POST /admin/negocios/:id/suscripciones (sin cuerpo). */
export interface CrearSuscripcionPeticion {
  /** Sin campos en Fase 1; el plan y el monto los fija el servidor. */
  readonly _vacio?: never;
}

/** Estados que puede reportar la pasarela en el webhook. */
export type EstadoPagoPasarela = 'aprobado' | 'rechazado' | 'pendiente';

/** Cuerpo esperado por `POST /pagos/webhook` (E-22). */
export interface WebhookPagoPeticion {
  referenciaPasarela: string;
  estadoPago: EstadoPagoPasarela;
}

/** Respuesta idempotente del webhook. */
export interface RespuestaWebhookPago {
  recibido: true;
}

/** Plan vigente de un negocio (API pública de `anfitriones`). */
export interface PlanVigente {
  plan: PlanSuscripcion;
  estado: EstadoSuscripcion | null;
  vigenciaFin: string | null;
}

/** Resumen de suscripción que consume el móvil (OLA-2-B5). */
export interface SuscripcionResumen {
  plan: PlanSuscripcion;
  estado: EstadoSuscripcion;
  vigenciaInicio: string | null;
  vigenciaFin: string | null;
}

/**
 * Negocio propio del prestador (`GET /negocios/mio`). Un prestador puede tener
 * varios negocios (prestador 1─* negocio), por eso el endpoint devuelve lista.
 */
export interface NegocioPropio {
  id: string;
  nombre: string;
  categoria: { id: number; slug: string; nombre: string };
  contacto: ContactoNegocio;
  verificado: boolean;
  propietarioId: string | null;
  prestadorId: string | null;
  suscripcion: SuscripcionResumen | null;
  creadoEn: string;
  actualizadoEn: string;
}

/** Datos de contacto que acepta A-02 (mismos que un POI). */
export interface ContactoPoiAdmin {
  telefono?: string;
  whatsapp?: string;
}

/** POST /admin/pois (A-02). `destacado` no se acepta. */
export interface CrearPoiAdminPeticion {
  nombre: string;
  descripcion?: string;
  categoriaSlug: string;
  municipioId: number;
  lat: number;
  lng: number;
  costoPromedio?: number;
  duracionVisitaMin?: number;
  horario?: Horario;
  telefono?: string;
  whatsapp?: string;
  direccion?: string;
  negocioId?: string;
}

/** PATCH /admin/pois/:id (A-02); todos los campos opcionales. */
export interface ActualizarPoiAdminPeticion {
  nombre?: string;
  descripcion?: string;
  categoriaSlug?: string;
  municipioId?: number;
  lat?: number;
  lng?: number;
  costoPromedio?: number;
  duracionVisitaMin?: number;
  horario?: Horario;
  telefono?: string;
  whatsapp?: string;
  direccion?: string;
  negocioId?: string;
}

/** POI tal como lo devuelve A-02. */
export interface PoiAdmin {
  id: string;
  nombre: string;
  descripcion: string | null;
  categoria: { id: number; slug: string; nombre: string };
  municipioId: number;
  destinoId: number;
  ubicacion: PuntoGeo;
  costoPromedio: number;
  duracionVisitaMin: number;
  horario: Horario;
  contacto: ContactoPoiAdmin;
  direccion: string | null;
  negocioId: string | null;
  activo: boolean;
  /** true = dato de demostración. */
  esEjemplo: boolean;
  creadoEn: string;
  actualizadoEn: string;
}
