/**
 * API pública del módulo auth (01 §2.2 R1): servicios, DTO público y eventos.
 * Otros módulos (gamificación, anfitriones) usan `otorgarRol`/`retirarRol`
 * desde aquí; nunca importan repositories, entities ni dto internos.
 */
export { AuthModule } from './auth.module';
export { AuthService } from './services/auth.service';
export { UsuarioPublicoDto } from './dto/usuario-publico.dto';
export {
  EVENTO_USUARIO_REGISTRADO,
  UsuarioRegistradoEvent,
} from './events/usuario-registrado.event';
