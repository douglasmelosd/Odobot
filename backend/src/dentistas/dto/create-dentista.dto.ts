import { MinLength, IsNotEmpty, IsEmail, IsString, IsEnum, MaxLength } from 'class-validator';
import { Sexo } from '../../pacientes/enums/sexo.enum';

export class CreateDentistaDto {

    @IsString({message: 'O campo nome deve ser uma string.'})
    @MinLength(3, { message: 'O campo nome deve ter no mínimo 3 caracteres.' })
    @IsNotEmpty({ message: 'O campo nome não deve permanecer vazio.' })
    nome!: string;

    @IsNotEmpty({ message: 'Selecione uma opção para o sexo.' })
    @IsEnum(Sexo, { message: 'Selecione uma opção válida para o sexo.' })
    sexo!: Sexo;

    @IsString({ message: 'Apesar de números, o campo cro deve ser uma string.' })
    @MaxLength(20, { message: 'O campo cro deve ter no máximo 20 caracteres.' })
    @IsNotEmpty({ message: 'O campo cro não deve permanecer vazio.' })
    cro!: string;

    @IsEmail({}, { message: 'O campo email precisa ter o formato válido de um endereço de e-mail.' })
    @IsNotEmpty({ message: 'O campo email não deve permanecer vazio.' })
    email!: string;

    @IsString({ message: 'Apesar de conter números, o campo telefone deve ser uma string.' })
    @IsNotEmpty({ message: 'O campo telefone não deve permanecer vazio.' })
    telefone!: string;

    @IsString({ message: 'O campo senha deve ser uma string.' })
    @MinLength(6, { message: 'O campo senha deve ter no mínimo 6 caracteres.' })
    senha!: string;
}
