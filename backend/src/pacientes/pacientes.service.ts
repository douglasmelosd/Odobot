import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreatePacienteDto } from './dto/create-paciente.dto';
import { UpdatePacienteDto } from './dto/update-paciente.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Paciente } from './entities/paciente.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

@Injectable()
export class PacientesService {

  constructor(
    @InjectRepository(Paciente) private readonly pacienteRepository: Repository<Paciente>,
  ) {}

  private toPublicPaciente(patient: Paciente) {
    return {
      id: patient.id,
      nome: patient.nome,
      sexo: patient.sexo,
      cpf: patient.cpf,
      email: patient.email,
      telefone: patient.telefone,
    }
  }

  async create(createPacienteDto: CreatePacienteDto, dentistaId: number) {
    const emailFound = await this.pacienteRepository.findOneBy({
      email: createPacienteDto.email
    });

    if (emailFound) throw new ConflictException("E-mail já cadastrado.");
    
    const hashPassword = await bcrypt.hash(createPacienteDto.senha, 10);

    // Cria uma instància da entidade Paciente em memória.
    const paciente = this.pacienteRepository.create({
      ...createPacienteDto, 
      senha: hashPassword,
      dentistaCadastradorId: dentistaId,
    });

    const savedPatient = await this.pacienteRepository.save(paciente);
    
    return this.toPublicPaciente(savedPatient);
  }

  async findAll(dentistaId: number) {
    const pacientes = await this.pacienteRepository.findBy({
      dentistaCadastradorId: dentistaId,
    });
    return pacientes.map((paciente) => this.toPublicPaciente(paciente));
  }

  async findOne(id: number, dentistaId: number) {
    const paciente = await this.pacienteRepository.findOneBy({
      id,
      dentistaCadastradorId: dentistaId,
    });
    if (!paciente) throw new NotFoundException('Paciente não encontrado.');
    return this.toPublicPaciente(paciente);
  }

  async update(id: number, dentistaId: number, dto: UpdatePacienteDto) {
    await this.findOne(id, dentistaId);

    const updateData = { ...dto};
    delete updateData.dentistaCadastradorId;

    if (dto.senha !== undefined) {
      updateData.senha = await bcrypt.hash(dto.senha, 10);
    }

    await this.pacienteRepository.update(
      { id, dentistaCadastradorId: dentistaId },
      updateData,
    );
    return this.findOne(id, dentistaId);
  }

  async remove(id: number, dentistaId: number) {
    await this.findOne(id, dentistaId);
    await this.pacienteRepository.delete({
      id,
      dentistaCadastradorId: dentistaId,
    });
    return { deleted: true };
  }
}
