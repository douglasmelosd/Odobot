import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Dentista } from '../dentistas/entities/dentista.entity';
import { Paciente } from '../pacientes/entities/paciente.entity';
import { LoginDto } from './dto/login.dto';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Dentista)
    private readonly dentistaRepository: Repository<Dentista>,
    @InjectRepository(Paciente)
    private readonly pacienteRepository: Repository<Paciente>,
    private readonly jwtService: JwtService,
  ) {}

  async validateDentist(credentials: LoginDto) {
    const dentist = await this.dentistaRepository.findOneBy({
      email: credentials.email,
    });

    if (
      !dentist ||
      !(await bcrypt.compare(credentials.password, dentist.senha))
    ) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: dentist.id,
      role: 'dentista',
    });

    return {
    accessToken, 
    user: {
      id: dentist.id,
      nome: dentist.nome,
      email: dentist.email,
    },
    };
  }

  async validatePatient(credentials: LoginDto) {
    const patient = await this.pacienteRepository.findOneBy({
      email: credentials.email,
    });

    if (!patient || !await bcrypt.compare(credentials.password, patient.senha)) {
      throw new UnauthorizedException("E-mail ou senha inválidos.");
    }

    return {
      id: patient.id,
      nome: patient.nome,
      email: patient.email,
    }
  }
}