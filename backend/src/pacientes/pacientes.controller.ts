import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req } from '@nestjs/common';
import { PacientesService } from './pacientes.service';
import { CreatePacienteDto } from './dto/create-paciente.dto';
import { UpdatePacienteDto } from './dto/update-paciente.dto';
import { AuthGuard } from '@nestjs/passport';
import type { AuthenticatedRequest } from '../auth/authenticated-request';
import { DentistaAuthGuard } from '../auth/dentista-auth.guard';

@Controller('pacientes')
@UseGuards(AuthGuard('jwt'), DentistaAuthGuard)
export class PacientesController {
  constructor(private readonly pacientesService: PacientesService) {}

  @Post()
  create(
    @Body() createPacienteDto: CreatePacienteDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.pacientesService.create(createPacienteDto, request.user.userId);
  }

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.pacientesService.findAll(request.user.userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.pacientesService.findOne(+id, request.user.userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updatePacienteDto: UpdatePacienteDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.pacientesService.update(+id, request.user.userId, updatePacienteDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.pacientesService.remove(+id, request.user.userId);
  }
}
