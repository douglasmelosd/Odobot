import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Atendimento } from './entities/atendimento.entity';
import { CreateAtendimentoDto } from './dto/create-atendimento.dto';
import { UpdateAtendimentoDto } from './dto/update-atendimento.dto';

@Injectable()
export class AtendimentosService {
  constructor(@InjectRepository(Atendimento) private readonly repository: Repository<Atendimento>) {}

  create(dto: CreateAtendimentoDto, dentistaId: number) {
    const atendimento = this.repository.create(dto);
    atendimento.dentistaId = dentistaId;
    return this.repository.save(atendimento);
  }

  findAll(dentistaId: number) {
    return this.repository.findBy({ dentistaId });
  }

  async findOne(id: number, dentistaId: number) {
    const item = await this.repository.findOneBy({ id, dentistaId });
    if (!item) throw new NotFoundException('Atendimento não encontrado.');
    return item;
  }

  async update(id: number, dentistaId: number, dto: UpdateAtendimentoDto) {
    await this.findOne(id, dentistaId);
    await this.repository.update({ id, dentistaId }, dto);
    return this.findOne(id, dentistaId);
  }

  async remove(id: number, dentistaId: number) {
    await this.findOne(id, dentistaId);
    await this.repository.delete({ id, dentistaId });
    return { deleted: true };
  }
}
