import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('assistentes')
export class Assistente {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'dentista_id', type: 'int' })
  dentistaId!: number;

  @Column({ name: 'nome', type: 'varchar', length: 100 })
  nome!: string;

  @Column({ name: 'descricao', type: 'varchar', length: 255, nullable: true })
  descricao!: string | null;

  @Column({ name: 'ativo', type: 'tinyint', default: 1 })
  ativo!: boolean;
}
