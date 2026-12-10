import { ApiProperty } from '@nestjs/swagger';
import { EstadoCuenta, Rol } from '@trekko/contracts';

export interface AdminUsuario {
  id: string;
  nombre: string;
  correo: string;
  roles: Rol[];
  estado: EstadoCuenta;
  fechaRegistro: string;
}

export class AdminUsuarioDto implements AdminUsuario {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  nombre!: string;

  @ApiProperty({ format: 'email' })
  correo!: string;

  @ApiProperty({ enum: Rol, isArray: true })
  roles!: Rol[];

  @ApiProperty({ enum: EstadoCuenta })
  estado!: EstadoCuenta;

  @ApiProperty({ format: 'date-time' })
  fechaRegistro!: string;
}
