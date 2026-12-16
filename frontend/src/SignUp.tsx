// import { useState } from 'react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

// export type IUser {
//     nome: string;
//     cro: string;
//     email: string;
// }

export default function SignUp() {

    const [name, setName] = useState<string>("");
    const [cro, setCro] = useState<string>("");
    const [email, setEmail] = useState<string>("");
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [success, setSuccess] = useState('');
    const [error, setError] = useState<string>("");
    // const [_, setUser] = useState<IUser | null>(null);

    async function handleSignUp(e: React.FormEvent) {
        e.preventDefault();
        setError("");
        setSuccess("");

        try {
            await axios.post(`http://localhost:3000/dentistas`, {
                nome: name,
                cro: cro,
                email: email,
                telefone: phone,
                senha: password,
            });

            setSuccess("Cadastro realizado.");
            setName("");
            setCro("");
            setEmail("");
            setPhone("");
            setPassword("");

        } catch {
            setError("Não foi possível cadastrar o dentista.");
        }
    }

  return (
    <main className="login-page">
        <section className="login-card">
            <header className="login-heading">
                <span className="login-brand">Odobot</span>
                <h1>Cadastro de dentista</h1>
                <p>Preencha seus dados para continuar</p>
            </header>

            <form onSubmit={handleSignUp} className="login-form">
                <label className="login-field">
                    <span>Nome</span>
                    <input name="nome" value={name} onChange={(e) => setName(e.target.value)} type="text" required />
                </label>

                <label className="login-field">
                    <span>CRO</span>
                    <input name="cro" value={cro} onChange={(e) => setCro(e.target.value)} type="text" required />
                </label>

                <label className="login-field">
                    <span>E-mail</span>
                    <input name="email" value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
                </label>

                <label className="login-field">
                    <span>Telefone</span>
                    <input name="telefone" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" required />
                </label>

                <label className="login-field">
                    <span>Senha</span>
                    <input name="senha" value={password} onChange={(e) => setPassword(e.target.value)} type="password" minLength={6} required />
                </label>

                <button className="login-submit" type="submit">
                    Criar cadastro
                </button>
            </form>

            <p>Já tem cadastro? <Link to="/login">Entrar</Link></p>

        </section>

        {error && <p>{error}</p>}
        {success && <p>{success}</p>}
    </main>
  );
}
