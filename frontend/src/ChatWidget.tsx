import { useState } from 'react';
import Chat from './Chat';

export default function ChatWidget() {

    const [isOpen, setIsOpen] = useState<boolean>(false);

    return (
        <div className="chat-widget">
            <section 
                id="chat-widget-panel"
                className="chat-widget-panel"
                hidden={!isOpen}
            >
                <Chat />
            </section>
            <button type="button" aria-expanded={isOpen}
                aria-controls="chat-widget-panel" 
                onClick={() => setIsOpen((open) => !open)}
            >
                {isOpen ? 'Fechar chat' : 'Abrir chat'}
            </button>
        </div>
    );
}
