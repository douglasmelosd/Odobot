import { Controller, Get, Post, Body, Patch, Param, Delete, Req, UseGuards } from '@nestjs/common';
import { DentistasService } from './dentistas.service';
import { CreateDentistaDto } from './dto/create-dentista.dto';
import { UpdateDentistaDto } from './dto/update-dentista.dto';
import { AuthGuard } from '@nestjs/passport';
import { DentistaAuthGuard } from '../auth/dentista-auth.guard';
import type { AuthenticatedRequest } from '../auth/authenticated-request';

@Controller('dentistas')
export class DentistasController {
  constructor(private readonly dentistasService: DentistasService) {}

  @Post()
  create(@Body() createDentistaDto: CreateDentistaDto) {
    return this.dentistasService.create(createDentistaDto);
  }

  @Get()
  @UseGuards(AuthGuard('jwt'), DentistaAuthGuard)
  findAll(@Req() request: AuthenticatedRequest) {
    return this.dentistasService.findAll(request.user.userId);
  }

  @Get(':id')
  @UseGuards(AuthGuard('jwt'), DentistaAuthGuard)
  findOne(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.dentistasService.findOne(+id, request.user.userId);
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'), DentistaAuthGuard)
  update(
    @Param('id') id: string,
    @Body() updateDentistaDto: UpdateDentistaDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dentistasService.update(+id, request.user.userId, updateDentistaDto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'), DentistaAuthGuard)
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.dentistasService.remove(+id, request.user.userId);
  }
}
