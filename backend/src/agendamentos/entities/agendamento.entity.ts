import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('agendamentos')
export class Agendamento {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'dentista_id', type: 'int' })
  dentistaId!: number;

  @Column({ name: 'paciente_id', type: 'int' })
  pacienteId!: number;

  @Column({ name: 'atendimento_id', type: 'int' })
  atendimentoId!: number;

  @Column({ name: 'conversa_id', type: 'int', nullable: true })
  conversaId!: number | null;

  @Column({ name: 'data', type: 'date' })
  data!: string;

  @Column({ name: 'hora_inicio', type: 'time' })
  horaInicio!: string;

  @Column({ name: 'hora_fim', type: 'time' })
  horaFim!: string;

  @Column({ name: 'duracao', type: 'int' })
  duracao!: number;

  @Column({ name: 'status', type: 'varchar', length: 20, default: 'PENDENTE' })
  status!: string;

  @Column({ name: 'data_criacao', type: 'datetime', nullable: true, default: () => 'CURRENT_TIMESTAMP' })
  dataCriacao!: Date | null;
}
