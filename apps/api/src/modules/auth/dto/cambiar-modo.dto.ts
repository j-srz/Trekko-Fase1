import { ApiProperty } from '@nestjs/swagger';
import { Rol } from '@trekko/contracts';
import { IsEnum } from 'class-validator';

/** POST /perfil/modo: solo un rol que el usuario ya posee (01 §4). */
export class CambiarModoDto {
  @ApiProperty({ enum: Rol, example: Rol.Explorador })
  @IsEnum(Rol)
  modo!: Rol;
}
