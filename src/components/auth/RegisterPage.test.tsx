// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import RegisterPage from './RegisterPage';

describe('RegisterPage Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders registration form fields', () => {
    render(<RegisterPage />);
    expect(screen.getByText('Créer votre compte')).toBeDefined();
    expect(screen.getByLabelText(/Prénom/i)).toBeDefined();
    expect(screen.getByLabelText(/^Nom$/i)).toBeDefined();
    expect(screen.getByLabelText(/Adresse e-mail/i)).toBeDefined();
    expect(screen.getByLabelText('Mot de passe')).toBeDefined();
    expect(screen.getByLabelText('Confirmer le mot de passe')).toBeDefined();
  });

  it('toggles role selection between OWNER and TENANT', () => {
    render(<RegisterPage />);
    const tenantRadio = screen.getByRole('radio', { name: /Locataire/i });
    const ownerRadio = screen.getByRole('radio', { name: /Propriétaire/i });

    expect(tenantRadio.getAttribute('aria-checked')).toBe('true');
    expect(ownerRadio.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(ownerRadio);
    expect(tenantRadio.getAttribute('aria-checked')).toBe('false');
    expect(ownerRadio.getAttribute('aria-checked')).toBe('true');
  });

  it('updates password strength rules as user types', () => {
    render(<RegisterPage />);
    const passwordInput = screen.getByLabelText('Mot de passe') as HTMLInputElement;

    // Check default state (unmet length rule)
    expect(screen.getByLabelText(/Au moins 8 caractères: non remplie/i)).toBeDefined();

    // Type lowercase short string
    fireEvent.change(passwordInput, { target: { value: 'abc' } });
    expect(screen.getByLabelText(/Une lettre minuscule \(a-z\): remplie/i)).toBeDefined();
    expect(screen.getByLabelText(/Au moins 8 caractères: non remplie/i)).toBeDefined();

    // Type complex strong string
    fireEvent.change(passwordInput, { target: { value: 'Abc12345!' } });
    expect(screen.getByLabelText(/Au moins 8 caractères: remplie/i)).toBeDefined();
    expect(screen.getByLabelText(/Une lettre majuscule \(A-Z\): remplie/i)).toBeDefined();
    expect(screen.getByLabelText(/Un chiffre \(0-9\): remplie/i)).toBeDefined();
    expect(
      screen.getByLabelText(/Un caractère spécial \(ex: \$, %, @, !\): remplie/i),
    ).toBeDefined();
  });

  it('displays error if passwords do not match on submit', () => {
    render(<RegisterPage />);
    const submitBtn = screen.getByRole('button', { name: /Créer mon compte/i });

    // Populate standard valid fields
    fireEvent.change(screen.getByLabelText(/Prénom/i), { target: { value: 'Jean' } });
    fireEvent.change(screen.getByLabelText(/^Nom$/i), { target: { value: 'Dupont' } });
    fireEvent.change(screen.getByLabelText(/Adresse e-mail/i), {
      target: { value: 'jean.dupont@test.com' },
    });

    // Mismatched passwords
    fireEvent.change(screen.getByLabelText('Mot de passe'), {
      target: { value: 'StrongP@ss1' },
    });
    fireEvent.change(screen.getByLabelText('Confirmer le mot de passe'), {
      target: { value: 'DifferentP@ss' },
    });

    fireEvent.click(submitBtn);

    expect(screen.getByText(/Les mots de passe ne correspondent pas/i)).toBeDefined();
  });

  it('shows success modal when form is correctly submitted', () => {
    render(<RegisterPage />);
    const submitBtn = screen.getByRole('button', { name: /Créer mon compte/i });

    // Populate all valid values
    fireEvent.change(screen.getByLabelText(/Prénom/i), { target: { value: 'Alice' } });
    fireEvent.change(screen.getByLabelText(/^Nom$/i), { target: { value: 'Martin' } });
    fireEvent.change(screen.getByLabelText(/Adresse e-mail/i), {
      target: { value: 'alice.martin@test.com' },
    });
    fireEvent.change(screen.getByLabelText('Mot de passe'), {
      target: { value: 'AliceP@ss123' },
    });
    fireEvent.change(screen.getByLabelText('Confirmer le mot de passe'), {
      target: { value: 'AliceP@ss123' },
    });

    fireEvent.click(submitBtn);

    // Verify success modal has opened
    expect(screen.getByText('Inscription Réussie !')).toBeDefined();
    expect(screen.getByText(/Félicitations Alice Martin/i)).toBeDefined();
  });
});
