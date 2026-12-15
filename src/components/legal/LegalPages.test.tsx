// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import LegalPages from './LegalPages';

describe('LegalPages Component', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders CGU by default', () => {
    render(<LegalPages />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Informations légales et RGPD' }),
    ).toBeDefined();
    expect(
      screen.getByRole('heading', { name: /Conditions Générales d’Utilisation \(CGU\)/i }),
    ).toBeDefined();
    expect(screen.getByText(/Article 1\. Objet et champ d’application/i)).toBeDefined();
  });

  it('switches between tabs (CGV, Privacy, Contact)', () => {
    render(<LegalPages />);

    // Switch to CGV
    const cgvTab = screen.getByRole('tab', { name: /Conditions de vente/i });
    fireEvent.click(cgvTab);
    expect(screen.getByText(/Article 1\. Services proposés/i)).toBeDefined();

    // Switch to Privacy
    const privacyTab = screen.getByRole('tab', { name: /Confidentialité & RGPD/i });
    fireEvent.click(privacyTab);
    expect(screen.getByText(/Responsable de Traitement et Délégué/i)).toBeDefined();
    expect(screen.getByText(/Dernière mise à jour : 15 décembre 2026/)).toBeDefined();
    expect(screen.getByRole('heading', { name: /Destinataires et sous-traitants/i })).toBeDefined();
    expect(screen.getByText(/OVH SAS \(France\)/)).toBeDefined();

    // Switch to Contact
    const contactTab = screen.getByRole('tab', { name: /Contact & DPO/i });
    fireEvent.click(contactTab);
    expect(screen.getByLabelText(/Votre nom complet/i)).toBeDefined();
    expect(screen.getByLabelText(/Votre adresse e-mail/i)).toBeDefined();
  });

  it('opens the contact form from the privacy policy', () => {
    render(<LegalPages initialTab="privacy" />);

    fireEvent.click(screen.getByRole('button', { name: 'formulaire de contact' }));

    const contactTab = screen.getByRole('tab', { name: /Contact & DPO/i });
    expect(contactTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(contactTab);
    expect(screen.getByLabelText('Votre message')).toBeDefined();
  });
});
