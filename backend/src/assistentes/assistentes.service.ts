import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Assistente } from './entities/assistente.entity';
import { CreateAssistenteDto } from './dto/create-assistente.dto';
import { UpdateAssistenteDto } from './dto/update-assistente.dto';

@Injectable()
export class AssistentesService {
  constructor(@InjectRepository(Assistente) private readonly repository: Repository<Assistente>) {}

  async create(dto: CreateAssistenteDto, dentistaId: number) {
    const existing = await this.repository.findOneBy({ dentistaId });
    if (existing) {
      throw new ConflictException('Este dentista já possui um assistente.');
    }

    const assistente = this.repository.create(dto);
    assistente.dentistaId = dentistaId;
    assistente.ativo = true;
    return this.repository.save(assistente);
  }

  findAll(dentistaId: number) {
    return this.repository.findBy({ dentistaId });
  }

  async findOne(id: number, dentistaId: number) {
    const assistente = await this.repository.findOneBy({ id, dentistaId });
    if (!assistente) throw new NotFoundException('Assistente não encontrado.');
    return assistente;
  }

  async update(id: number, dentistaId: number, dto: UpdateAssistenteDto) {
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
