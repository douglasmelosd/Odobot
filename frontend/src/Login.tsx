import { useState } from 'react';
import axios from 'axios'
import { useNavigate } from 'react-router-dom';

export default function Login() {

    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    const navigate = useNavigate();

    async function handleSignIn(e: React.FormEvent) {
        e.preventDefault();

        try {
            const response = await axios.post<{accessToken: string; user: { id: number, nome: string, email: string };}>("http://localhost:3000/auth/dentista/login", {
                    email,
                    password,
                },
            );

            sessionStorage.setItem('accessToken', response.data.accessToken);
            sessionStorage.setItem('user', JSON.stringify(response.data.user));
            navigate('/home');


        } catch {
            setError("E-mail ou senha inválidos.");
        }

    }


    return (
    <main className="login-page">
        <section className="login-card">
        <header className="login-heading">
            <span className="login-brand">Odobot</span>
            <h1>Bem-vindo</h1>
            <p>Entre para continuar</p>
        </header>

        {error && <p className="login-error">{error}</p>}

        <form className="login-form" onSubmit={handleSignIn}>
            <label className="login-field">
            <span>E-mail</span>
            <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
            />
            </label>

            <div className="login-field">
            <label htmlFor="password">Senha</label>
            <div className="login-password">
                <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
            </div>
            </div>

            <button className="login-submit" type="submit">
            Entrar
            </button>
        </form>
        </section>
    </main>
    );
  
}
