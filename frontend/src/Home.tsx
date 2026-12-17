import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from './api';
import ChatWidget from './ChatWidget';

type Patient = {
  id: number;
  nome: string;
  email: string;
  telefone: string;
};

type Appointment = {
  id: number;
  pacienteId: number;
  data: string;
  horaInicio: string;
  status: string;
};

type Dentist = {
  nome: string;
};

type Section = 'overview' | 'patients' | 'appointments';

function formatDate(value: string) {
  const date = value.slice(0, 10);
  const [year, month, day] = date.split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
}

export default function Home() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [section, setSection] = useState<Section>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const dentist: Dentist | null = useMemo(() => {
    const storedUser = sessionStorage.getItem('user');
    if (!storedUser) return null;

    try {
      return JSON.parse(storedUser) as Dentist;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [patientsResponse, appointmentsResponse] = await Promise.all([
          api.get<Patient[]>('/pacientes'),
          api.get<Appointment[]>('/agendamentos'),
        ]);

        if (active) {
          setPatients(patientsResponse.data);
          setAppointments(appointmentsResponse.data);
        }
      } catch {
        if (active) {
          setError('Não foi possível carregar os dados. Confira sua sessão e tente novamente.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const recentAppointments = [...appointments]
    .sort((left, right) =>
      `${left.data} ${left.horaInicio}`.localeCompare(
        `${right.data} ${right.horaInicio}`,
      ),
    )
    .slice(0, 5);

  function signOut() {
    sessionStorage.clear();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <img className="brand-mark" src="/odobot-mark.svg" alt="" />
          Odobot
        </div>

        <nav className="nav" aria-label="Navegação principal">
          <button
            className={`nav-item ${section === 'overview' ? 'active' : ''}`}
            onClick={() => setSection('overview')}
          >
            Visão geral
          </button>
          <button
            className={`nav-item ${section === 'patients' ? 'active' : ''}`}
            onClick={() => setSection('patients')}
          >
            Pacientes
          </button>
          <button
            className={`nav-item ${section === 'appointments' ? 'active' : ''}`}
            onClick={() => setSection('appointments')}
          >
            Agendamentos
          </button>
        </nav>

        <button className="logout-button" onClick={signOut}>
          Sair
        </button>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">Painel do dentista</p>
            <h1>
              {section === 'overview' && 'Visão geral'}
              {section === 'patients' && 'Pacientes'}
              {section === 'appointments' && 'Agendamentos'}
            </h1>
            {dentist?.nome && <p className="dashboard-greeting">Olá, {dentist.nome}</p>}
          </div>

          <div className="status">
            <span />
            Odobot disponível
          </div>
        </header>

        {error && <p className="dashboard-error" role="alert">{error}</p>}

        {section === 'overview' && (
          <>
            <section className="stats-grid">
              <article className="stat-card">
                <p>Pacientes cadastrados por você</p>
                <strong>{loading ? '…' : patients.length}</strong>
                <span>Dados da sua conta</span>
              </article>

              <article className="stat-card">
                <p>Agendamentos</p>
                <strong>{loading ? '…' : appointments.length}</strong>
                <span>Agendamentos do seu consultório</span>
              </article>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <h2>Agendamentos recentes</h2>
              </div>
              {loading ? (
                <p className="dashboard-message">Carregando…</p>
              ) : recentAppointments.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">O</div>
                  <h3>Nenhum agendamento encontrado</h3>
                  <p>Os agendamentos do seu consultório aparecerão aqui.</p>
                </div>
              ) : (
                <div className="dashboard-list">
                  {recentAppointments.map((appointment) => (
                    <div className="dashboard-list-row" key={appointment.id}>
                      <span>Paciente #{appointment.pacienteId}</span>
                      <span>{formatDate(appointment.data)} · {appointment.horaInicio}</span>
                      <span>{appointment.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {section === 'patients' && (
          <section className="panel">
            <div className="panel-heading">
              <h2>Pacientes cadastrados por você</h2>
            </div>
            {loading ? (
              <p className="dashboard-message">Carregando…</p>
            ) : patients.length === 0 ? (
              <div className="empty-state">
                <h3>Nenhum paciente cadastrado</h3>
                <p>Os pacientes que você cadastrar aparecerão aqui.</p>
              </div>
            ) : (
              <div className="dashboard-list">
                {patients.map((patient) => (
                  <div className="dashboard-list-row" key={patient.id}>
                    <span>{patient.nome}</span>
                    <span>{patient.email}</span>
                    <span>{patient.telefone}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {section === 'appointments' && (
          <section className="panel">
            <div className="panel-heading">
              <h2>Agendamentos do seu consultório</h2>
            </div>
            {loading ? (
              <p className="dashboard-message">Carregando…</p>
            ) : appointments.length === 0 ? (
              <div className="empty-state">
                <h3>Nenhum agendamento encontrado</h3>
                <p>Os agendamentos do seu consultório aparecerão aqui.</p>
              </div>
            ) : (
              <div className="dashboard-list">
                {appointments.map((appointment) => (
                  <div className="dashboard-list-row" key={appointment.id}>
                    <span>Paciente #{appointment.pacienteId}</span>
                    <span>{formatDate(appointment.data)} · {appointment.horaInicio}</span>
                    <span>{appointment.status}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <ChatWidget />
    </div>
  );
}
