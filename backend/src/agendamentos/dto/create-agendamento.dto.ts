import { IsDateString, IsInt, IsOptional, IsPositive, IsString, Matches, Min } from 'class-validator';

export class CreateAgendamentoDto {
  @IsOptional() @IsInt() @IsPositive() dentistaId?: number;
  @IsInt() @IsPositive() pacienteId!: number;
  @IsInt() @IsPositive() atendimentoId!: number;
  @IsOptional() @IsInt() @IsPositive() conversaId?: number | null;
  @IsDateString() data!: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/) horaInicio!: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/) horaFim!: string;
  @IsInt() @Min(1) duracao!: number;
  @IsOptional() @IsString() status?: string;
}
