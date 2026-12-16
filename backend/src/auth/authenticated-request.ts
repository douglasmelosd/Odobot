export interface AuthenticatedRequest {
  user: {
    userId: number;
    role: 'dentista' | 'paciente' | 'admin';
  };
}
