// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { useState } from 'react';
import LegalPages, { type LegalTab } from './LegalPages';

/** Joue le rôle de l'application, qui garde la page ouverte. */
function Legal({ initialTab = 'cgu' }: { initialTab?: LegalTab }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  return <LegalPages activeTab={activeTab} onTabChange={setActiveTab} />;
}

describe('LegalPages Component', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders the CGU', () => {
    render(<Legal />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Informations légales et RGPD' }),
    ).toBeDefined();
    expect(
      screen.getByRole('heading', { name: /Conditions Générales d’Utilisation \(CGU\)/i }),
    ).toBeDefined();
    expect(screen.getByText(/Article 1\. Objet et champ d’application/i)).toBeDefined();
  });

  it('switches between tabs (CGV, Privacy, Contact)', () => {
    render(<Legal />);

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

  it('describes the free service actually offered in the CGV', () => {
    const { container } = render(<Legal initialTab="cgv" />);

    expect(screen.getByText(/Son utilisation est actuellement gratuite/)).toBeDefined();
    expect(screen.getByText(/ne propose pas de signature électronique/)).toBeDefined();
    expect(screen.getByText(/Dernière mise à jour : 15 décembre 2026/)).toBeDefined();
    // Prestataires et moyens de paiement qui n'existent pas dans l'application.
    expect(container.textContent).not.toMatch(/DocuSign|Yousign|Twilio|SMS|SEPA|carte bancaire/i);
  });

  it('names the publishers and the host in the legal notice', () => {
    render(<Legal initialTab="mentions-legales" />);

    expect(screen.getByText('Lucas Ratiaray')).toBeDefined();
    expect(screen.getByText('Aziz Nasraoui')).toBeDefined();
    expect(screen.getByText(/2 rue Kellermann, 59100 Roubaix/)).toBeDefined();
  });

  it.each([
    ['formulaire de contact', /Contact & DPO/],
    ['politique de confidentialité', /Confidentialité & RGPD/],
  ])('opens the %s from the legal notice', (link, name) => {
    render(<Legal initialTab="mentions-legales" />);

    fireEvent.click(screen.getByRole('button', { name: link }));
    const tab = screen.getByRole('tab', { name });
    expect(tab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tab);
  });

  it('opens the contact form from the privacy policy', () => {
    render(<Legal initialTab="privacy" />);

    fireEvent.click(screen.getByRole('button', { name: 'formulaire de contact' }));

    const contactTab = screen.getByRole('tab', { name: /Contact & DPO/i });
    expect(contactTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(contactTab);
    expect(screen.getByLabelText('Votre message')).toBeDefined();
  });
});
