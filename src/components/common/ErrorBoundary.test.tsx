// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import ErrorBoundary from './ErrorBoundary';
import { reportError } from '../../services/monitoring';

vi.mock('../../services/monitoring', () => ({ reportError: vi.fn() }));

const ProblemChild = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error('Test crash in child component');
  }
  return <div>Contenu sécurisé sans erreur</div>;
};

describe('ErrorBoundary Component', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders children when no error is thrown', () => {
    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByText('Contenu sécurisé sans erreur')).toBeDefined();
  });

  it('catches render error and displays error UI', () => {
    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={true} />
      </ErrorBoundary>,
    );

    expect(
      screen.getByRole('heading', { name: /Une anomalie inattendue est survenue/i }),
    ).toBeDefined();
    expect(screen.getByText(/Test crash in child component/i)).toBeDefined();
    expect(screen.getByRole('button', { name: /Rafraîchir la page/i })).toBeDefined();
  });

  it('reports the error to the error tracker', () => {
    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={true} />
      </ErrorBoundary>,
    );

    expect(reportError).toHaveBeenCalledWith(expect.any(Error), expect.any(String));
  });
});
