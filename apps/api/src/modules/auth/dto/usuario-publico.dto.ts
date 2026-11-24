import { ApiProperty } from '@nestjs/swagger';
import { Rol } from '@trekko/contracts';
import type { Usuario } from '../entities/usuario.entity';

/**
 * Forma pública del usuario (CONTRATO_API_REST §4.1). Nunca expone
 * `hashPassword` ni datos internos de la cuenta.
 */
export class UsuarioPublicoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Ana Pérez' })
  nombre!: string;

  @ApiProperty({ format: 'email', example: 'ana@example.com' })
  correo!: string;

  @ApiProperty({ enum: Rol, isArray: true, example: [Rol.Explorador] })
  roles!: Rol[];

  @ApiProperty({ enum: Rol, example: Rol.Explorador })
  modoActivo!: Rol;

  @ApiProperty({ example: false })
  perfilVerificado!: boolean;

  static desde(usuario: Usuario): UsuarioPublicoDto {
    const dto = new UsuarioPublicoDto();
    dto.id = usuario.id;
    dto.nombre = usuario.nombre;
    dto.correo = usuario.correo;
    dto.roles = [...usuario.roles];
    dto.modoActivo = usuario.modoActivo;
    dto.perfilVerificado = usuario.perfilVerificado;
    return dto;
  }
}
