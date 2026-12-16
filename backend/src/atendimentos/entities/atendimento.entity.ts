import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('atendimentos')
export class Atendimento {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'dentista_id', type: 'int' })
  dentistaId!: number;

  @Column({ name: 'nome', type: 'varchar', length: 150 })
  nome!: string;

  @Column({ name: 'descricao', type: 'text', nullable: true })
  descricao!: string | null;

  @Column({ name: 'duracao', type: 'int' })
  duracao!: number;

  @Column({ name: 'valor', type: 'decimal', precision: 10, scale: 2 })
  valor!: number | string;

  @Column({ name: 'ativo', type: 'tinyint', default: 1 })
  ativo!: boolean;
}
