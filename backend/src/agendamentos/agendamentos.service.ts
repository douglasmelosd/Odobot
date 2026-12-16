import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Agendamento } from './entities/agendamento.entity';
import { CreateAgendamentoDto } from './dto/create-agendamento.dto';
import { UpdateAgendamentoDto } from './dto/update-agendamento.dto';

@Injectable()
export class AgendamentosService {
  constructor(@InjectRepository(Agendamento) private readonly repository: Repository<Agendamento>) {}

  create(dto: CreateAgendamentoDto, dentistaId: number) {
    return this.repository.save(this.repository.create({
      ...dto,
      dentistaId,
    }));
  }

  findAll(dentistaId: number) {
    return this.repository.findBy({ dentistaId });
  }

  async findOne(id: number, dentistaId: number) {
    const item = await this.repository.findOneBy({ id, dentistaId });
    if (!item) throw new NotFoundException('Agendamento não encontrado.');
    return item;
  }

  async update(id: number, dentistaId: number, dto: UpdateAgendamentoDto) {
    await this.findOne(id, dentistaId);
    const updateData = { ...dto };
    delete updateData.dentistaId;
    await this.repository.update({ id, dentistaId }, updateData);
    return this.findOne(id, dentistaId);
  }

  async remove(id: number, dentistaId: number) {
    await this.findOne(id, dentistaId);
    await this.repository.delete({ id, dentistaId });
    return { deleted: true };
  }
}
