import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AtendimentosService } from './atendimentos.service';
import { CreateAtendimentoDto } from './dto/create-atendimento.dto';
import { UpdateAtendimentoDto } from './dto/update-atendimento.dto';
import { DentistaAuthGuard } from '../auth/dentista-auth.guard';
import type { AuthenticatedRequest } from '../auth/authenticated-request';
import { AuthGuard } from '@nestjs/passport';

@Controller('atendimentos')
@UseGuards(AuthGuard('jwt'), DentistaAuthGuard)
export class AtendimentosController {
  constructor(private readonly atendimentosService: AtendimentosService) {}

  @Post()
  create(
    @Body() dto: CreateAtendimentoDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.atendimentosService.create(dto, request.user.userId);
  }

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.atendimentosService.findAll(request.user.userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.atendimentosService.findOne(+id, request.user.userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateAtendimentoDto: UpdateAtendimentoDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.atendimentosService.update(
      +id,
      request.user.userId,
      updateAtendimentoDto,
    );
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.atendimentosService.remove(+id, request.user.userId);
  }
}
