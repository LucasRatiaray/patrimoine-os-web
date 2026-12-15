// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../services/apiClient';
import ContactForm from './ContactForm';

const MESSAGE = 'Je souhaite exporter mes données.';
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

function fillAndSend() {
  fireEvent.change(field('Votre nom complet'), { target: { value: ' Alice Smith ' } });
  fireEvent.change(field('Votre adresse e-mail'), { target: { value: 'alice@example.com' } });
  fireEvent.change(field('Objet de votre demande'), { target: { value: 'technique' } });
  fireEvent.change(field('Votre message'), { target: { value: MESSAGE } });
  fireEvent.click(screen.getByRole('button', { name: 'Envoyer ma demande' }));
}

describe('formulaire de contact', () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(cleanup);

  it('envoie le message à l’API, puis confirme', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 204 });
    render(<ContactForm />);
    fillAndSend();

    const title = await screen.findByRole('heading', { name: /Message transmis avec succès/ });
    expect(post).toHaveBeenCalledExactlyOnceWith('/contact', {
      name: 'Alice Smith',
      email: 'alice@example.com',
      subject: 'technique',
      message: MESSAGE,
    });
    expect(screen.getByText('alice@example.com')).toBeDefined();
    expect(document.activeElement).toBe(title);

    fireEvent.click(screen.getByRole('button', { name: 'Envoyer un autre message' }));
    expect(field('Votre message').value).toBe('');
  });

  it('bloque le bouton pendant l’envoi', () => {
    vi.spyOn(apiClient, 'post').mockReturnValue(new Promise(() => undefined));
    render(<ContactForm />);
    fillAndSend();
    expect(
      (screen.getByRole('button', { name: 'Envoi en cours…' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it.each([
    [
      'un échec d’envoi',
      { response: { status: 503, data: { message: 'Votre message n’a pas pu être transmis.' } } },
      'Votre message n’a pas pu être transmis.',
    ],
    [
      'trop de messages',
      { response: { status: 429, data: { message: 'ThrottlerException: Too Many Requests' } } },
      /Réessayez dans une heure/,
    ],
    ['une API injoignable', new Error('Network Error'), /Serveur injoignable/],
  ])('n’annonce pas de succès et garde le texte : %s', async (_cas, error, attendu) => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(error);
    render(<ContactForm />);
    fillAndSend();

    expect((await screen.findByRole('alert')).textContent).toMatch(attendu);
    expect(screen.queryByText(/Message transmis avec succès/)).toBeNull();
    expect(field('Votre message').value).toBe(MESSAGE);
  });
});
