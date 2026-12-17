import { Link } from 'react-router-dom';

export default function Entry() {
  return (
    <main className="entry-page">
      <section className="entry-card">
        <img className="entry-logo" src="/odobot-logo.svg" alt="Odobot" />
        <h1>Bem-vindo</h1>
        <p>Como você quer continuar?</p>

        <nav className="entry-options" aria-label="Escolha seu perfil">
          <Link className="entry-option" to="/login">
            Sou dentista
          </Link>

          <span className="entry-option entry-option-disabled" aria-disabled="true">
            Atendimento para pacientes em breve
          </span>
        </nav>
      </section>
    </main>
  );
}