/**
 * Evento interno `auth.usuario.registrado` (01 §6). En Fase 1 solo alimenta
 * bitácora; se emite después de persistir la cuenta.
 */
export const EVENTO_USUARIO_REGISTRADO = 'auth.usuario.registrado';

export class UsuarioRegistradoEvent {
  constructor(
    public readonly usuarioId: string,
    public readonly correo: string,
    public readonly ocurridoEn: Date = new Date(),
  ) {}
}
