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
import { AuthGuard } from '@nestjs/passport';
import { AssistentesService } from './assistentes.service';
import { CreateAssistenteDto } from './dto/create-assistente.dto';
import { UpdateAssistenteDto } from './dto/update-assistente.dto';
import { DentistaAuthGuard } from '../auth/dentista-auth.guard';
import type { AuthenticatedRequest } from '../auth/authenticated-request';

@Controller('assistentes')
@UseGuards(AuthGuard('jwt'), DentistaAuthGuard)
export class AssistentesController {
  constructor(private readonly assistentesService: AssistentesService) {}

  @Post()
  create(
    @Body() createAssistenteDto: CreateAssistenteDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.assistentesService.create(
      createAssistenteDto,
      request.user.userId,
    );
  }

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.assistentesService.findAll(request.user.userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.assistentesService.findOne(+id, request.user.userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateAssistenteDto: UpdateAssistenteDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.assistentesService.update(
      +id,
      request.user.userId,
      updateAssistenteDto,
    );
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.assistentesService.remove(+id, request.user.userId);
  }
}
