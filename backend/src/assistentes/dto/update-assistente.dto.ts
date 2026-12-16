import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateAssistenteDto } from './create-assistente.dto';

export class UpdateAssistenteDto extends PartialType(CreateAssistenteDto) {
  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
