import { useEffect, useState } from 'react';
import api from './api';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

type SessionResponse = {
  threadId: string;
};

type ReplyResponse = {
  message: string;
};

export default function Chat() {
  const [threadId, setThreadId] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loadingSession, setLoadingSession] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;

    api.post<SessionResponse>('/chat/session')
      .then((response) => {
        if (active) setThreadId(response.data.threadId);
      })
      .catch(() => {
        if (active) setError('Não foi possível iniciar o chat do consultório.');
      })
      .finally(() => {
        if (active) setLoadingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function sendMessage(event: React.FormEvent) {
    event.preventDefault();
    const text = message.trim();
    if (!text || !threadId || sending) return;

    setError('');
    setMessage('');
    setMessages((current) => [...current, { role: 'user', content: text }]);
    setSending(true);

    try {
      const response = await api.post<ReplyResponse>(
        `/chat/${threadId}/message`,
        { message: text },
      );
      setMessages((current) => [
        ...current,
        { role: 'assistant', content: response.data.message },
      ]);
    } catch {
      setError('Não foi possível enviar a mensagem. Tente novamente.');
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="chat-page">
      <section className="chat-card">
        <header className="chat-header">
          <img className="chat-avatar" src="/odobot-mark.svg" alt="" />
          <div>
            <h1>Odobot</h1>
            <p>Assistente do seu consultório</p>
          </div>
        </header>

        <div className="chat-messages" aria-live="polite">
          {messages.length === 0 && (
            <p className="chat-welcome">
              {loadingSession
                ? 'Preparando seu chat…'
                : 'Olá! Como posso ajudar no seu consultório?'}
            </p>
          )}
          {messages.map((item, index) => (
            <div
              className={`chat-bubble ${item.role === 'user' ? 'chat-bubble-user' : ''}`}
              key={`${index}-${item.role}`}
            >
              {item.content}
            </div>
          ))}
          {sending && <p className="chat-welcome">O Odobot está respondendo…</p>}
        </div>

        {error && <p className="chat-error" role="alert">{error}</p>}

        <form className="chat-composer" onSubmit={sendMessage}>
          <input
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Digite sua mensagem"
            aria-label="Mensagem para o Odobot"
            disabled={loadingSession || !threadId || sending}
          />
          <button type="submit" disabled={loadingSession || !threadId || sending}>
            Enviar
          </button>
        </form>
      </section>
    </main>
  );
}
