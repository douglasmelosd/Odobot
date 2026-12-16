import { IsEnum, IsEmail, IsPositive, IsNotEmpty, IsString, MinLength, MaxLength, Matches, IsOptional, IsDateString } from "class-validator";

import { Sexo } from '../enums/sexo.enum';


export class CreatePacienteDto {
   
    @IsNotEmpty({ message: 'O campo nome não deve permanecer vazio.' })
    @MinLength(3, { message: 'O campo nome deve ter no mínimo 3 caracteres.' })
    @IsString({ message: 'O campo nome deve ser uma string.' })
    nome!: string;

    @IsOptional()
    @IsEnum(Sexo)
    sexo?: Sexo;

    @IsNotEmpty({ message: 'O campo CPF não deve permanecer vazio.' })
    @IsString({message: 'O campo CPF deve ser uma string apesar dos números.'})
    @MaxLength(14, { message: 'O campo CPF deve ter no máximo 14 caracteres a contar - e .' })
    @Matches(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/, {
        message: 'O CPF deve seguir o formato 000.000.000-00.'
    })
    cpf!: string;

    @IsNotEmpty({ message: 'O campo e-mail não deve permanecer vazio.' })
    @IsEmail({}, { message: 'O campo deve ter o formato de e-mail.'})
    email!: string;

    @IsNotEmpty({})
    @IsString()
    @MaxLength(20, {})
    telefone!: string;

    @IsOptional()
    @IsDateString({}, { message: 'A data de nascimento deve estar no formato YYYY-MM-DD.' })
    dataNascimento?: string | null;

    @IsNotEmpty()
    @IsString()
    @MinLength(6, {message: 'A senha deve ter no mínimo 6 caracteres.'})
    senha!: string;

    @IsOptional()
    @IsPositive({message: 'O id do dentista cadastrador deve ser um número inteiro positivo.'})
    dentistaCadastradorId?: number;
}
