import { Controller, Get, Post, Body, Patch, Param, Delete, Req, UseGuards } from '@nestjs/common';
import { AgendamentosService } from './agendamentos.service';
import { CreateAgendamentoDto } from './dto/create-agendamento.dto';
import { UpdateAgendamentoDto } from './dto/update-agendamento.dto';
import { AuthGuard } from '@nestjs/passport';
import { DentistaAuthGuard } from '../auth/dentista-auth.guard';
import type { AuthenticatedRequest } from '../auth/authenticated-request';

@Controller('agendamentos')
@UseGuards(AuthGuard('jwt'), DentistaAuthGuard)
export class AgendamentosController {
  constructor(private readonly agendamentosService: AgendamentosService) {}

  @Post()
  create(
    @Body() createAgendamentoDto: CreateAgendamentoDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.agendamentosService.create(createAgendamentoDto, request.user.userId);
  }

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.agendamentosService.findAll(request.user.userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.agendamentosService.findOne(+id, request.user.userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateAgendamentoDto: UpdateAgendamentoDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.agendamentosService.update(+id, request.user.userId, updateAgendamentoDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.agendamentosService.remove(+id, request.user.userId);
  }
}
