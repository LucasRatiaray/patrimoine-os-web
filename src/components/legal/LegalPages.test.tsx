// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import LegalPages from './LegalPages';

describe('LegalPages Component', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders CGU by default', () => {
    const handleBack = vi.fn();
    render(<LegalPages onBack={handleBack} />);

    expect(screen.getByText(/Informations Légales & Conformité RGPD/i)).toBeDefined();
    expect(
      screen.getByRole('heading', { name: /Conditions Générales d’Utilisation \(CGU\)/i }),
    ).toBeDefined();
    expect(screen.getByText(/Article 1\. Objet et champ d’application/i)).toBeDefined();

    const backBtn = screen.getByRole('button', { name: /Retour à l’application/i });
    fireEvent.click(backBtn);
    expect(handleBack).toHaveBeenCalled();
  });

  it('switches between tabs (CGV, Privacy, Contact)', () => {
    render(<LegalPages onBack={() => {}} />);

    // Switch to CGV
    const cgvTab = screen.getByRole('tab', { name: /Conditions Générales de Vente/i });
    fireEvent.click(cgvTab);
    expect(screen.getByText(/Article 1\. Services proposés/i)).toBeDefined();

    // Switch to Privacy
    const privacyTab = screen.getByRole('tab', { name: /Politique de Confidentialité/i });
    fireEvent.click(privacyTab);
    expect(screen.getByText(/Responsable de Traitement et Délégué/i)).toBeDefined();
    expect(screen.getByText(/dpo@patrimoine-os\.fr/i)).toBeDefined();

    // Switch to Contact
    const contactTab = screen.getByRole('tab', { name: /Contact & DPO/i });
    fireEvent.click(contactTab);
    expect(screen.getByLabelText(/Votre nom complet/i)).toBeDefined();
    expect(screen.getByLabelText(/Votre adresse e-mail/i)).toBeDefined();
  });

  it('handles contact form submission', () => {
    render(<LegalPages initialTab="contact" onBack={() => {}} />);

    const nameInput = screen.getByLabelText(/Votre nom complet/i);
    const emailInput = screen.getByLabelText(/Votre adresse e-mail/i);
    const messageInput = screen.getByLabelText(/Votre message/i);
    const submitBtn = screen.getByRole('button', { name: /Envoyer ma demande/i });

    fireEvent.change(nameInput, { target: { value: 'Alice Smith' } });
    fireEvent.change(emailInput, { target: { value: 'alice@example.com' } });
    fireEvent.change(messageInput, { target: { value: 'Je souhaite exporter mes données.' } });

    fireEvent.click(submitBtn);

    expect(screen.getByText(/Message transmis avec succès !/i)).toBeDefined();
    expect(screen.getByText(/alice@example\.com/i)).toBeDefined();
  });
});
