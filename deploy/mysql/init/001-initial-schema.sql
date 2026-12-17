-- Initial schema shared by the NestJS API and the LangGraph agent.
-- MySQL executes this file only while creating an empty data directory.

CREATE TABLE IF NOT EXISTS dentistas (
  id INT NOT NULL AUTO_INCREMENT,
  nome VARCHAR(150) NOT NULL,
  sexo ENUM('M', 'F', 'NAO_INFORMADO') NOT NULL DEFAULT 'NAO_INFORMADO',
  cro VARCHAR(20) NOT NULL,
  email VARCHAR(100) NOT NULL,
  telefone VARCHAR(20) NOT NULL,
  senha VARCHAR(255) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_dentistas_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pacientes (
  id INT NOT NULL AUTO_INCREMENT,
  nome VARCHAR(150) NOT NULL,
  sexo ENUM('M', 'F', 'NAO_INFORMADO') NOT NULL DEFAULT 'NAO_INFORMADO',
  cpf VARCHAR(14) NOT NULL,
  email VARCHAR(100) NOT NULL,
  telefone VARCHAR(20) NOT NULL,
  data_nascimento DATE NULL,
  senha VARCHAR(255) NOT NULL,
  dentista_cadastrador_id INT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pacientes_cpf (cpf),
  UNIQUE KEY uq_pacientes_email (email),
  KEY idx_pacientes_dentista (dentista_cadastrador_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assistentes (
  id INT NOT NULL AUTO_INCREMENT,
  dentista_id INT NOT NULL,
  nome VARCHAR(100) NOT NULL,
  descricao VARCHAR(255) NULL,
  ativo TINYINT NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY idx_assistentes_dentista_ativo (dentista_id, ativo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS atendimentos (
  id INT NOT NULL AUTO_INCREMENT,
  dentista_id INT NOT NULL,
  nome VARCHAR(150) NOT NULL,
  descricao TEXT NULL,
  duracao INT NOT NULL,
  valor DECIMAL(10, 2) NOT NULL,
  ativo TINYINT NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY idx_atendimentos_dentista_ativo (dentista_id, ativo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS especialidades (
  id INT NOT NULL AUTO_INCREMENT,
  nome VARCHAR(150) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_especialidades_nome (nome)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversas (
  id INT NOT NULL AUTO_INCREMENT,
  assistente_id INT NOT NULL,
  paciente_id INT NULL,
  dentista_id INT NULL,
  thread_id VARCHAR(100) NOT NULL,
  status VARCHAR(20) NULL DEFAULT 'ATIVA',
  data_criacao DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_conversas_thread_id (thread_id),
  KEY idx_conversas_dentista_assistente_status (dentista_id, assistente_id, status),
  KEY idx_conversas_paciente (paciente_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agendamentos (
  id INT NOT NULL AUTO_INCREMENT,
  dentista_id INT NOT NULL,
  paciente_id INT NOT NULL,
  atendimento_id INT NOT NULL,
  conversa_id INT NULL,
  data DATE NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fim TIME NOT NULL,
  duracao INT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDENTE',
  data_criacao DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_agendamentos_dentista_data (dentista_id, data),
  KEY idx_agendamentos_paciente (paciente_id),
  KEY idx_agendamentos_conversa (conversa_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS checkpoints (
  thread_id VARCHAR(100) NOT NULL,
  checkpoint_ns VARCHAR(255) NOT NULL DEFAULT '',
  checkpoint_id VARCHAR(100) NOT NULL,
  parent_checkpoint_id VARCHAR(100) NULL,
  type VARCHAR(32) NOT NULL,
  checkpoint LONGBLOB NOT NULL,
  metadata LONGBLOB NOT NULL,
  PRIMARY KEY (thread_id, checkpoint_ns, checkpoint_id),
  KEY idx_checkpoints_thread_latest (thread_id, checkpoint_ns, checkpoint_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS checkpoint_writes (
  thread_id VARCHAR(100) NOT NULL,
  checkpoint_ns VARCHAR(255) NOT NULL DEFAULT '',
  checkpoint_id VARCHAR(100) NOT NULL,
  task_id VARCHAR(100) NOT NULL,
  idx INT NOT NULL,
  channel VARCHAR(255) NOT NULL,
  type VARCHAR(32) NOT NULL,
  value LONGBLOB NOT NULL,
  task_path TEXT NOT NULL,
  PRIMARY KEY (thread_id, checkpoint_ns, checkpoint_id, task_id, idx),
  KEY idx_checkpoint_writes_checkpoint (thread_id, checkpoint_ns, checkpoint_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
