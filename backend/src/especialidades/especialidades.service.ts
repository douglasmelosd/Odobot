import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Especialidade } from './entities/especialidade.entity';
import { CreateEspecialidadeDto } from './dto/create-especialidade.dto';
import { UpdateEspecialidadeDto } from './dto/update-especialidade.dto';

@Injectable()
export class EspecialidadesService {
  constructor(@InjectRepository(Especialidade) private readonly repository: Repository<Especialidade>) {}

  create(dto: CreateEspecialidadeDto) {
    return this.repository.save(this.repository.create(dto));
  }

  findAll() {
    return this.repository.find();
  }

  async findOne(id: number) {
    const item = await this.repository.findOneBy({ id });
    if (!item) throw new NotFoundException('Especialidade não encontrada.');
    return item;
  }

  async update(id: number, dto: UpdateEspecialidadeDto) {
    await this.findOne(id);
    await this.repository.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.repository.delete(id);
    return { deleted: true };
  }
}
