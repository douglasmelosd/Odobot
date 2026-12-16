import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";
import { Sexo } from '../enums/sexo.enum';

@Entity('pacientes')
export class Paciente {
    @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
    id!: number;

    @Column({ name: 'nome', type: 'varchar', length: 150 })
    nome!: string;

    @Column({ name: 'sexo', type: 'enum', enum: Sexo, default: Sexo.NAO_INFORMADO })
    sexo!: Sexo;

    @Column({ name: 'cpf', type: 'varchar', length: 14, unique: true })
    cpf!: string;

    @Column({ name: 'email', type: 'varchar', length: 100, unique: true })
    email!: string;

    @Column({ name: 'telefone', type: 'varchar', length: 20 })
    telefone!: string;

    @Column({ name: 'data_nascimento', type: 'date', nullable: true })
    dataNascimento!: Date | null;

    @Column({ name: 'senha', type: 'varchar', length: 255 })
    senha!: string;

    @Column({ name: 'dentista_cadastrador_id', type: 'int', nullable: true, })
    dentistaCadastradorId!: number | null;
}
