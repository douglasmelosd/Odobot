export type Dentist = {
  id: number;
  nome: string;
  email: string;
};

export type AuthResponse = {
  accessToken: string;
  user: Dentist;
};

export type Patient = {
  id: number;
  nome: string;
  email: string;
  telefone: string;
};

export type Appointment = {
  id: number;
  pacienteId: number;
  data: string;
  horaInicio: string;
  status: string;
};

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};
