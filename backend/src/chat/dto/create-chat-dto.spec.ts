import { validate } from 'class-validator';
import { SendChatMessageDto } from './send-chat-message.dto';

describe('SendChatMessageDto', () => {
  it('aceita uma mensagem válida', async () => {
    const dto = Object.assign(new SendChatMessageDto(), { message: 'Olá' });

    expect(await validate(dto)).toHaveLength(0);
  });

  it('rejeita uma mensagem vazia', async () => {
    const dto = Object.assign(new SendChatMessageDto(), { message: '' });

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'message')).toBe(true);
  });

  it('rejeita mensagens acima do limite', async () => {
    const dto = Object.assign(new SendChatMessageDto(), {
      message: 'x'.repeat(2001),
    });

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'message')).toBe(true);
  });
});