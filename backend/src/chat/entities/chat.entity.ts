import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'conversas' })
export class Chat {
    @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
    id!: number;

    @Column({ name: 'assistente_id', type: 'int' })
    assistenteId!: number;

    @Column({ name: 'paciente_id', type: 'int', nullable: true })
    pacienteId!: number | null;

    @Column({ name: 'dentista_id', type: 'int', nullable: true })
    dentistaId!: number | null;

    @Column({ name: 'thread_id', type: 'varchar', length: 100, unique: true })
    threadId!: string;

    @Column({ 
        name: 'status',
        type: 'varchar',
        length: 20,
        nullable: true,
        default: 'ATIVA',
     })
    status!: string | null;


    @Column({
        name: 'data_criacao',
        type: 'datetime',
        nullable: true,
        default: () => 'CURRENT_TIMESTAMP',
    })
    dataCriacao!: Date | null;

}
