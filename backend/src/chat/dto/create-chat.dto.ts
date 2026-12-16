import { IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';

export class CreateChatDto {
  @IsInt()
  @IsPositive()
  assistenteId!: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  pacienteId?: number | null;

  @IsOptional()
  @IsInt()
  @IsPositive()
  dentistaId?: number | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  threadId!: string;

  @IsOptional()
  @IsString()
  status?: string | null;
}




