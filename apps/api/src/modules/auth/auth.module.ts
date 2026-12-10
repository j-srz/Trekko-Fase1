import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoginThrottleGuard } from '../../common/guards/login-throttle.guard';
import { AppConfig } from '../../config/configuration';
import { AdminUsuariosController } from './controllers/admin-usuarios.controller';
import { AuthController } from './controllers/auth.controller';
import { PerfilController } from './controllers/perfil.controller';
import { RefreshToken } from './entities/refresh-token.entity';
import { Usuario } from './entities/usuario.entity';
import { RefreshTokenRepository } from './repositories/refresh-token.repository';
import { UsuarioRepository } from './repositories/usuario.repository';
import { AuthService } from './services/auth.service';
import { TokenService } from './services/token.service';
import { UsuariosService } from './services/usuarios.service';
import { JwtStrategy } from './strategies/jwt.strategy';

/** Módulo de autenticación y perfiles (BACK-02). */
@Module({
  imports: [
    TypeOrmModule.forFeature([Usuario, RefreshToken]),
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => ({
        secret: config.get('jwt.accessSecret', { infer: true }),
      }),
    }),
  ],
  controllers: [AuthController, PerfilController, AdminUsuariosController],
  providers: [
    AuthService,
    UsuariosService,
    TokenService,
    UsuarioRepository,
    RefreshTokenRepository,
    JwtStrategy,
    LoginThrottleGuard,
  ],
  exports: [AuthService],
})
export class AuthModule {}
