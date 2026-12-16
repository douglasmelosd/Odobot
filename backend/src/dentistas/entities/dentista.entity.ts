import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";
import { Sexo } from "../../pacientes/enums/sexo.enum";

@Entity("dentistas")
export class Dentista {
    @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
    id!: number;

    @Column({ name: 'nome', type: 'varchar', length: 150 })
    nome!: string;

    @Column({ name: 'sexo', type: 'enum', enum: Sexo, default: Sexo.NAO_INFORMADO })
    sexo!: Sexo;

    @Column({ name: 'cro', type:'varchar', length: 20 })
    cro!: string;

    @Column({ name: 'email', type: 'varchar', length: 100 })
    email!: string;

    @Column({ name: 'telefone', type: 'varchar', length: 20 })
    telefone!: string;

    @Column({ name: 'senha', type: 'varchar' })
    senha!: string;
}
