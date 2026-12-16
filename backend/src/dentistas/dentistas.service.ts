import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateDentistaDto } from './dto/create-dentista.dto';
import { UpdateDentistaDto } from './dto/update-dentista.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Dentista } from '../dentistas/entities/dentista.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';


@Injectable()
export class DentistasService {
  constructor (@InjectRepository(Dentista) private readonly dentistaRepository: Repository<Dentista>, ){}
  
  private toPublicDentista(dentist: Dentista) {
    return {
      id: dentist.id,
      nome: dentist.nome,
      cro: dentist.cro,
      email: dentist.email,
      telefone: dentist.telefone,
      sexo: dentist.sexo,
    }
  }

  async create(dto: CreateDentistaDto) {

    const emailFound = await this.dentistaRepository.findOneBy({ email: dto.email });
    
    if (emailFound) throw new ConflictException('E-mail já cadastrado.');

    const hashPassword = await bcrypt.hash(dto.senha, 10);
    const dentist = this.dentistaRepository.create({
      ...dto,
      senha: hashPassword,
    });

  
    const savedDentist = await this.dentistaRepository.save(dentist);

    return this.toPublicDentista(savedDentist);

  
  }

  async findAll(dentistaId: number) {
    const dentist = await this.dentistaRepository.findOneBy({ id: dentistaId });
    return dentist ? [this.toPublicDentista(dentist)] : [];
  }

  async findOne(id: number, dentistaId: number) {
    if (id !== dentistaId) {
      throw new NotFoundException('Dentista não encontrado.');
    }

    const dentista = await this.dentistaRepository.findOneBy({ id });
    if (!dentista) throw new NotFoundException('Dentista não encontrado.');
    return this.toPublicDentista(dentista);
  }

  async update(id: number, dentistaId: number, dto: UpdateDentistaDto) {
    await this.findOne(id, dentistaId);

    const updateData = { ...dto};

    if (dto.senha !== undefined) {
      updateData.senha = await bcrypt.hash(dto.senha, 10);
    }

    await this.dentistaRepository.update(id, updateData);
    return this.findOne(id, dentistaId);
  }

  async remove(id: number, dentistaId: number) {
    await this.findOne(id, dentistaId);
    await this.dentistaRepository.delete(id);
    return { deleted: true };
  }
}
