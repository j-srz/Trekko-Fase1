import { EstadoCuenta, Rol } from '@trekko/contracts';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Entidad `usuario` (DB-02). El DDL ya existe: aquí solo se mapea.
 *
 * `hashPassword` lleva `select: false` para que ninguna consulta normal lo
 * devuelva; el login lo pide explícitamente en el repository (BACK-02 t1).
 */
@Entity({ name: 'usuario' })
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 80 })
  nombre!: string;

  @Column({ type: 'citext' })
  correo!: string;

  @Column({ name: 'hash_password', type: 'text', nullable: true, select: false })
  hashPassword!: string | null;

  @Column({ name: 'proveedor_auth', type: 'text', default: 'local' })
  proveedorAuth!: string;

  @Column({ name: 'proveedor_id', type: 'text', nullable: true })
  proveedorId!: string | null;

  @Column({
    type: 'enum',
    enum: Rol,
    enumName: 'rol_usuario',
    array: true,
  })
  roles!: Rol[];

  @Column({
    name: 'modo_activo',
    type: 'enum',
    enum: Rol,
    enumName: 'rol_usuario',
  })
  modoActivo!: Rol;

  @Column({ type: 'numeric', precision: 3, scale: 2, default: 0 })
  reputacion!: string;

  @Column({ type: 'integer', default: 0 })
  puntos!: number;

  @Column({ name: 'perfil_verificado', type: 'boolean', default: false })
  perfilVerificado!: boolean;

  @Column({
    type: 'enum',
    enum: EstadoCuenta,
    enumName: 'estado_cuenta',
    default: EstadoCuenta.Activa,
  })
  estado!: EstadoCuenta;

  @Column({ name: 'acepto_aviso_en', type: 'timestamptz' })
  aceptoAvisoEn!: Date;

  @CreateDateColumn({ name: 'fecha_registro', type: 'timestamptz' })
  fechaRegistro!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
